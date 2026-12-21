import { NextRequest, NextResponse } from 'next/server';
import { entrarComoCasa } from '@/lib/admin/puerta-de-la-casa';
import { buildCorpusFilter, buildVectorId, contarVectoresDelNamespace, fetchVectors } from '@/lib/pinecone/vectors';
import { queryVectorsConUso } from '@/lib/pinecone/consulta-con-uso';
import { runInBatches } from '@/lib/run-in-batches';
import { getDocumentChunks } from '@/lib/read-chunks';
import { organizacionQueSeLee, CADUCA_EL } from '@/lib/fase2-sombra/organizaciones';
import { leerElUltimoRapido, leerElUltimoRapidoDeLaSubida, leerLosDocumentos } from '@/lib/fase2-sombra/leer-de-la-base';
import { elAnalizado } from '@/lib/fase2-sombra/armar';
import { ANALIZADOS, FRASES, codigoDelNombre, normalizar, type CodigoDelAnalizado } from '@/lib/fase2-sombra/exigencias';
import {
  HIPOTESIS, TOP_K_DEL_RAPIDO, comoTrozos, controlDeLasHipotesis, laMejor, listaDeLaHipotesis, profundidadEnLaLista,
  type ConsultaBuscada, type PasajeGuardado,
} from '@/lib/fase2-sombra/profundidad';
import { PROFUNDIDADES, controlDeM as controlDelM, documentosConK, elHueco } from '@/lib/fase2-sombra/profundidad-de-la-cola';

/**
 * POST /api/admin/fase2-sombra/profundidad?leer=ensayo&analizado=NOR-11|NOR-10 — A QUÉ PROFUNDIDAD APARECE CADA DOCUMENTO,
 * Y CUÁNTO VALDRÍA M CON 25, 50 Y 100 RESULTADOS POR CONSULTA, SIN MODELO (arquitecto, 20/12/2026, 20:15 punto c y 20:40
 * punto 3; ampliada el 21/12/2026, 18:30 punto 3).
 *
 * ⚠️ ES LA ÚNICA RUTA DE LA CASA QUE LEE OTRA ORGANIZACIÓN QUE LA DE SU SESIÓN, con la de la lectura y la de las
 * afirmaciones: quien llama pasa por `entrarComoCasa`; la organización sale de la lista cerrada de
 * `lib/fase2-sombra/organizaciones.ts`, que caduca el 31/01/2027. Primero la puerta (404) y después la caducidad (410).
 *
 * EL RÁPIDO QUE SE REPRODUCE: el último de la SUBIDA DEL CHAT con el texto del analizado (sin documento, por la huella:
 * los del ensayo de la cola del 21/12); si no hay, el último del documento. Repite sus búsquedas con los vectores YA
 * GUARDADOS de los trozos de la copia del corpus (son sus consultas: cabecera de `lib/fase2-sombra/profundidad.ts`), con
 * el filtro del corpus y con un topK igual a todo el namespace (como mucho 10.000), sólo ids y parecidos.
 * DOS CONTROLES POSITIVOS: los 25 primeros de cada consulta reproducen lo que guardó el rápido (la hipótesis sobre la
 * copia del analizado: dentro de la lista o no), y con 25 sale EXACTAMENTE la cola guardada. Sin los dos, no da cifras.
 * CON ELLOS: M con 25, 50 y 100, hoy y sin algunos documentos en el índice (la copia del analizado; con NOR-11, también
 * NOR-10, como el 20/12); quién ocupa los huecos de los que faltaron el 21/12; y las unidades de lectura que cobra
 * Pinecone por buscar con 25, 50 y 100, consulta a consulta (la respuesta las trae, no se calculan).
 * No embebe, no llama a ningún modelo, no cobra créditos y no escribe en ningún sitio.
 */

export const maxDuration = 300;

const A_LA_VEZ = 5;
const TOPE_DEL_SERVICIO = 10_000;
const SEMBRADO = 'TIC-01';
/** Los que faltaron en la cola del 21/12 frente a la predicha (lectura del ensayo, 17:56). */
const LOS_QUE_FALTARON: Readonly<Record<CodigoDelAnalizado, readonly string[]>> = {
  'NOR-11': ['OPE-16', 'RRHH-05', 'OPE-01'],
  'NOR-10': ['FIN-01'],
};

export async function POST(req: NextRequest) {
  const entrada = await entrarComoCasa(req);
  if (!entrada.ok) return entrada.respuesta;
  const org = organizacionQueSeLee(req.nextUrl.searchParams.get('leer'), new Date());
  if (!org.ok) {
    return org.motivo === 'caducada'
      ? NextResponse.json({ error: `La lectura en sombra caducó el ${CADUCA_EL}: hay que borrarla.` }, { status: 410 })
      : NextResponse.json({ error: 'leer tiene que ser casa o ensayo' }, { status: 400 });
  }
  const pedido = req.nextUrl.searchParams.get('analizado');
  if (pedido === null || !(ANALIZADOS as readonly string[]).includes(pedido)) {
    return NextResponse.json({ error: `analizado tiene que ser ${ANALIZADOS.join(' o ')}` }, { status: 400 });
  }
  const analizado = pedido as CodigoDelAnalizado;
  const supabase = entrada.supabase;
  const inicio = Date.now();
  const docs = await leerLosDocumentos(supabase, org.orgId);
  if (!docs.ok) return NextResponse.json({ error: docs.error }, { status: 500 });
  const generaciones = new Map(docs.docs.map(d => [d.id, d.generacion]));
  const codigoDe = new Map(docs.docs.map(d => [d.id, codigoDelNombre(d.name) ?? d.id]));
  const idDe = (codigo: string) => docs.docs.find(d => codigoDe.get(d.id) === codigo)?.id;

  const nor = elAnalizado(docs.docs, analizado);
  if (!nor.ok) return NextResponse.json({ error: nor.error }, { status: 409 });
  if (!nor.doc.contentHash) return NextResponse.json({ error: `${analizado}: sin content_hash` }, { status: 409 });
  const deLaSubida = await leerElUltimoRapidoDeLaSubida(supabase, org.orgId, nor.doc.contentHash, analizado);
  if (!deLaSubida.ok) return NextResponse.json({ error: deLaSubida.error }, { status: 500 });
  let fila = deLaSubida.fila;
  const origenDelRapido = fila ? 'la subida del chat' : 'el documento';
  if (!fila) {
    const delDoc = await leerElUltimoRapido(supabase, org.orgId, nor.doc.id, analizado);
    if (!delDoc.ok) return NextResponse.json({ error: delDoc.error }, { status: 409 });
    fila = delDoc.fila;
  }
  if (fila.huella !== nor.doc.contentHash) return NextResponse.json({ error: `${analizado}: la huella del rápido no es el content_hash` }, { status: 409 });
  const criba = fila.criba as { version?: unknown; consultas?: unknown; documentosPorConsulta?: unknown; cola?: unknown } | null;
  if (!criba || criba.version !== 2 || typeof criba.consultas !== 'number' || !Array.isArray(criba.documentosPorConsulta) || !Array.isArray(criba.cola)) {
    return NextResponse.json({ error: `${analizado}: el rápido no tiene criba de la versión 2` }, { status: 409 });
  }
  const trozosNor = await getDocumentChunks(supabase, { orgId: org.orgId, documentId: nor.doc.id, generation: generaciones.get(nor.doc.id) ?? 1 });
  if (trozosNor.length !== criba.consultas) {
    return NextResponse.json({ error: `${analizado}: ${criba.consultas} consultas y ${trozosNor.length} trozos` }, { status: 409 });
  }

  const guardadosPorConsulta = new Map<number, PasajeGuardado[]>();
  const conPasajes = new Set<string>();
  for (const e of criba.cola as { documentId?: unknown; pasajes?: unknown }[]) {
    if (typeof e.documentId !== 'string' || !Array.isArray(e.pasajes)) continue;
    conPasajes.add(e.documentId);
    for (const p of e.pasajes as { consulta: number; trozo: number; score: number }[]) {
      const l = guardadosPorConsulta.get(p.consulta) ?? [];
      l.push({ documentId: e.documentId, trozo: p.trozo, score: p.score });
      guardadosPorConsulta.set(p.consulta, l);
    }
  }

  const cuenta = await contarVectoresDelNamespace(org.orgId);
  if (cuenta.delNamespace === null || cuenta.delNamespace === 0) return NextResponse.json({ error: 'el namespace no tiene vectores contados' }, { status: 500 });
  const topK = Math.min(cuenta.delNamespace, TOPE_DEL_SERVICIO);
  const filtro = buildCorpusFilter();
  const unidades = (xs: (number | null)[]) => ({
    consultas: xs.length, unidadesDeLectura: Number(xs.reduce<number>((s, x) => s + (x ?? 0), 0).toFixed(4)),
    sinDato: xs.filter(x => x === null).length,
  });

  const vectoresDe = async (documentId: string, indices: number[]) => {
    const ids = indices.map(i => buildVectorId(documentId, generaciones.get(documentId) ?? 1, i));
    const v = await fetchVectors(org.orgId, ids);
    const faltan = ids.filter(id => !v[id]);
    return faltan.length > 0 ? `${codigoDe.get(documentId)}: ${faltan.length} de ${ids.length} vectores no están en el índice` : ids.map(id => v[id].values);
  };
  const buscar = async (vectores: number[][], indices: number[], k: number, metadatos: boolean) =>
    runInBatches(indices, async (i, n) => {
      const r = await queryVectorsConUso(org.orgId, { vector: vectores[n], topK: k, includeMetadata: metadatos, filter: filtro });
      return { consulta: i, trozos: comoTrozos(r.matches), unidades: r.unidadesDeLectura };
    }, { batchSize: A_LA_VEZ });

  const indicesNor = trozosNor.map(t => t.chunkIndex);
  const vectoresNor = await vectoresDe(nor.doc.id, indicesNor);
  if (typeof vectoresNor === 'string') return NextResponse.json({ error: vectoresNor }, { status: 409 });
  const enteras = await buscar(vectoresNor, indicesNor, topK, false);
  const buscadas: ConsultaBuscada[] = enteras.map(b => ({ consulta: b.consulta, trozos: b.trozos }));
  const { controles, elegida } = controlDeLasHipotesis({
    buscadas, propio: nor.doc.id, generaciones, guardadosPorConsulta, conPasajes, documentosPorConsulta: criba.documentosPorConsulta as number[],
  });
  const base = {
    medida: `LA PROFUNDIDAD DESDE ${analizado}, sin modelo, organización ${org.nombre}: ${buscadas.length} consultas con los vectores guardados, topK ${topK}, filtro del corpus; el rápido de ${origenDelRapido}`,
    cuando: new Date().toISOString(), rapido: fila.created_at, origenDelRapido, vectoresDelNamespace: cuenta.delNamespace, topK,
    control: { controles, elegida },
  };
  if (elegida === null) {
    console.log(`[fase2-sombra/profundidad] control=no_reproduce | consultas=${buscadas.length} | duracion_ms=${Date.now() - inicio}`);
    return NextResponse.json({ ...base, veredicto: 'NO SE DAN PROFUNDIDADES: ninguna hipótesis (o las dos) reproduce lo que guardó el rápido en todas las consultas' });
  }

  const listas = buscadas.map(b => ({ consulta: b.consulta, lista: listaDeLaHipotesis(b.trozos, nor.doc.id, elegida) }));
  const codigos = (ids: readonly string[]) => ids.map(id => codigoDe.get(id) ?? id);
  const conVeinticinco = documentosConK(listas, TOP_K_DEL_RAPIDO, nor.doc.id, generaciones);
  const controlDeM = controlDelM(conVeinticinco, conPasajes);
  if (!controlDeM.reproduce) {
    console.log(`[fase2-sombra/profundidad] control_de_m=no_reproduce | guardada=${controlDeM.guardada} | calculada=${controlDeM.calculada} | duracion_ms=${Date.now() - inicio}`);
    return NextResponse.json({ ...base, controlDeM, veredicto: 'NO SE DA M: con 25 no sale la cola guardada' });
  }

  const nor10 = idDe('NOR-10');
  const simulaciones: { nombre: string; quitar: string[] }[] = [
    { nombre: 'hoy', quitar: [] },
    { nombre: `sin la copia de ${analizado} en el índice`, quitar: [nor.doc.id] },
    ...(analizado === 'NOR-11' && nor10 ? [
      { nombre: 'sin NOR-10 en el índice (como el 20/12)', quitar: [nor10] },
      { nombre: `sin NOR-10 ni la copia de ${analizado}`, quitar: [nor10, nor.doc.id] },
    ] : []),
  ];
  const m = simulaciones.map(s => ({
    simulacion: s.nombre,
    porProfundidad: PROFUNDIDADES.map(k => {
      const ds = documentosConK(listas, k, nor.doc.id, generaciones, new Set(s.quitar));
      return { k, m: ds.length, documentos: codigos(ds) };
    }),
  }));
  const huecos = LOS_QUE_FALTARON[analizado].map(c => {
    const id = idDe(c);
    if (!id) return { codigo: c, error: 'no está en la organización' };
    const h = elHueco(listas, id, TOP_K_DEL_RAPIDO, generaciones);
    return {
      codigo: c, mejor: h.mejor, delPuesto25: h.delPuestoK,
      ocupantes: h.ocupantes.map(o => ({ codigo: o.documentId === nor.doc.id ? `${analizado} (la copia del corpus)` : codigoDe.get(o.documentId) ?? o.documentId, trozos: o.trozos, deOtraGeneracion: o.deOtraGeneracion })),
    };
  });
  const porDocumento = docs.docs.filter(d => d.id !== nor.doc.id)
    .map(d => ({ codigo: codigoDe.get(d.id), mejor: laMejor(listas.map(l => profundidadEnLaLista(l.consulta, l.lista, d.id, generaciones))) }))
    .sort((a, b) => (a.mejor?.puesto ?? Infinity) - (b.mejor?.puesto ?? Infinity));

  // Lo que cobra Pinecone: las mismas consultas con 25, 50 y 100, con metadatos como el rápido (`lib/analysis/retrieval.ts`).
  const coste = [];
  for (const k of PROFUNDIDADES) coste.push({ k, ...unidades((await buscar(vectoresNor, indicesNor, k, true)).map(b => b.unidades)) });
  const deEstaMedida = unidades(enteras.map(b => b.unidades));

  // El radio de los trozos de TIC-01 (sólo desde NOR-10): buscando con su vector, dónde sale el trozo del choque.
  let radios: unknown = null;
  const tic = analizado === 'NOR-10' ? idDe(SEMBRADO) : undefined;
  if (tic) {
    const trozosTic = await getDocumentChunks(supabase, { orgId: org.orgId, documentId: tic, generation: generaciones.get(tic) ?? 1 });
    const f = FRASES[SEMBRADO];
    const trozoDelChoque = trozosNor.find(t => normalizar(t.text).includes(f.choque[analizado] as string))?.chunkIndex ?? null;
    const indicesTic = trozosTic.map(t => t.chunkIndex);
    const vectoresTic = await vectoresDe(tic, indicesTic);
    if (typeof vectoresTic !== 'string') {
      radios = (await buscar(vectoresTic, indicesTic, topK, false)).map(b => ({
        trozoDeTic: b.consulta, conLaSiembra: normalizar(trozosTic.find(t => t.chunkIndex === b.consulta)?.text ?? '').includes(f.marca),
        porHipotesis: HIPOTESIS.map(h => {
          const lista = listaDeLaHipotesis(b.trozos, tic, h);
          const i = trozoDelChoque === null ? -1 : lista.findIndex(t => t.documentId === nor.doc.id && t.trozo === trozoDelChoque);
          return {
            hipotesis: h, primerTrozoDeNor10: profundidadEnLaLista(b.consulta, lista, nor.doc.id, generaciones),
            trozoDelChoque: { trozo: trozoDelChoque, puesto: i >= 0 ? i + 1 : null, score: i >= 0 ? lista[i].score : null },
            entraEntreSus25: i >= 0 && i < TOP_K_DEL_RAPIDO,
          };
        }),
      }));
    } else radios = { error: vectoresTic };
  }

  console.log(`[fase2-sombra/profundidad] analizado=${analizado} | control=${elegida} | m25=${controlDeM.calculada} | consultas=${buscadas.length} | duracion_ms=${Date.now() - inicio}`);
  return NextResponse.json({
    ...base, controlDeM, duracionMs: Date.now() - inicio,
    m, huecos,
    costeEnPinecone: { nota: 'unidades de lectura que dice la respuesta de cada consulta; el precio por unidad es el del plan de Pinecone', porProfundidad: coste, deEstaMedida },
    porDocumento,
    ...(analizado === 'NOR-10' ? { radiosDeTic01: radios } : {}),
  });
}
