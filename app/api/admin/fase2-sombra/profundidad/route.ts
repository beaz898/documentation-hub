import { NextRequest, NextResponse } from 'next/server';
import { entrarComoCasa } from '@/lib/admin/puerta-de-la-casa';
import { buildCorpusFilter, buildVectorId, contarVectoresDelNamespace, fetchVectors, queryVectors } from '@/lib/pinecone/vectors';
import { runInBatches } from '@/lib/run-in-batches';
import { getDocumentChunks } from '@/lib/read-chunks';
import { organizacionQueSeLee, CADUCA_EL } from '@/lib/fase2-sombra/organizaciones';
import { leerElUltimoRapido, leerLosDocumentos } from '@/lib/fase2-sombra/leer-de-la-base';
import { elAnalizado } from '@/lib/fase2-sombra/armar';
import { FRASES, codigoDelNombre, normalizar } from '@/lib/fase2-sombra/exigencias';
import {
  HIPOTESIS, TOP_K_DEL_RAPIDO, comoTrozos, controlDeLasHipotesis, laMejor, listaDeLaHipotesis, profundidadEnLaLista,
  type ConsultaBuscada, type PasajeGuardado,
} from '@/lib/fase2-sombra/profundidad';

/**
 * POST /api/admin/fase2-sombra/profundidad?leer=ensayo — A QUÉ PROFUNDIDAD APARECE TIC-01 DESDE NOR-10, SIN MODELO
 * (versión mínima para medir, `claude/Plan_Fase2_En_Sombra.md`; arquitecto, 20/12/2026, 20:15 punto c y 20:40 punto 3).
 *
 * ⚠️ ES LA ÚNICA RUTA DE LA CASA QUE LEE OTRA ORGANIZACIÓN QUE LA DE SU SESIÓN, con la de la lectura: quien llama pasa por
 * `entrarComoCasa`; la organización sale de la lista cerrada de `lib/fase2-sombra/organizaciones.ts`, que caduca el
 * 31/01/2027. Primero la puerta (404) y después la caducidad (410).
 *
 * Repite la búsqueda del último rápido de NOR-10 con los vectores YA GUARDADOS de sus trozos (son sus consultas: cabecera
 * de `lib/fase2-sombra/profundidad.ts`), con el filtro del corpus y con un topK igual a todo el namespace (como mucho
 * 10.000), sólo ids y parecidos. No embebe nada, no llama a ningún modelo, no cobra créditos y no escribe en ningún sitio.
 * CONTROL POSITIVO: los 25 primeros de cada consulta tienen que reproducir lo que guardó el rápido; si ninguna de las dos
 * hipótesis sobre los propios lo hace en todas, no da profundidades. Además, el radio de los trozos de TIC-01: buscando
 * con su vector, en qué puesto sale el trozo de NOR-10 con el que choca. Ese radio no tiene control propio: usa la misma
 * maquinaria que el control de NOR-10.
 */

export const maxDuration = 300;

const A_LA_VEZ = 5;
const TOPE_DEL_SERVICIO = 10_000;
const ANALIZADO = 'NOR-10' as const;
const SEMBRADO = 'TIC-01';

export async function POST(req: NextRequest) {
  const entrada = await entrarComoCasa(req);
  if (!entrada.ok) return entrada.respuesta;
  const org = organizacionQueSeLee(req.nextUrl.searchParams.get('leer'), new Date());
  if (!org.ok) {
    return org.motivo === 'caducada'
      ? NextResponse.json({ error: `La lectura en sombra caducó el ${CADUCA_EL}: hay que borrarla.` }, { status: 410 })
      : NextResponse.json({ error: 'leer tiene que ser casa o ensayo' }, { status: 400 });
  }
  const supabase = entrada.supabase;
  const inicio = Date.now();
  const docs = await leerLosDocumentos(supabase, org.orgId);
  if (!docs.ok) return NextResponse.json({ error: docs.error }, { status: 500 });
  const generaciones = new Map(docs.docs.map(d => [d.id, d.generacion]));
  const codigoDe = new Map(docs.docs.map(d => [d.id, codigoDelNombre(d.name) ?? d.id]));

  const nor = elAnalizado(docs.docs, ANALIZADO);
  if (!nor.ok) return NextResponse.json({ error: nor.error }, { status: 409 });
  const tic = docs.docs.filter(d => codigoDelNombre(d.name) === SEMBRADO);
  if (tic.length !== 1) return NextResponse.json({ error: `${SEMBRADO} resuelve a ${tic.length} documentos: tiene que ser uno` }, { status: 409 });
  const rapido = await leerElUltimoRapido(supabase, org.orgId, nor.doc.id, ANALIZADO);
  if (!rapido.ok) return NextResponse.json({ error: rapido.error }, { status: 409 });
  if (rapido.fila.huella !== nor.doc.contentHash) return NextResponse.json({ error: `${ANALIZADO}: la huella del rápido no es el content_hash` }, { status: 409 });
  const criba = rapido.fila.criba as { version?: unknown; consultas?: unknown; documentosPorConsulta?: unknown; cola?: unknown } | null;
  if (!criba || criba.version !== 2 || typeof criba.consultas !== 'number' || !Array.isArray(criba.documentosPorConsulta) || !Array.isArray(criba.cola)) {
    return NextResponse.json({ error: `${ANALIZADO}: el rápido no tiene criba de la versión 2` }, { status: 409 });
  }
  const trozosNor = await getDocumentChunks(supabase, { orgId: org.orgId, documentId: nor.doc.id, generation: generaciones.get(nor.doc.id) ?? 1 });
  const trozosTic = await getDocumentChunks(supabase, { orgId: org.orgId, documentId: tic[0].id, generation: generaciones.get(tic[0].id) ?? 1 });
  if (trozosNor.length !== criba.consultas || trozosTic.length === 0) {
    return NextResponse.json({ error: `${ANALIZADO}: ${criba.consultas} consultas y ${trozosNor.length} trozos; ${SEMBRADO}: ${trozosTic.length} trozos` }, { status: 409 });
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

  const buscar = async (documentId: string, indices: number[]): Promise<ConsultaBuscada[] | string> => {
    const ids = indices.map(i => buildVectorId(documentId, generaciones.get(documentId) ?? 1, i));
    const vectores = await fetchVectors(org.orgId, ids);
    const faltan = ids.filter(id => !vectores[id]);
    if (faltan.length > 0) return `${codigoDe.get(documentId)}: ${faltan.length} de ${ids.length} vectores no están en el índice`;
    return runInBatches(indices, async (i, k) => ({
      consulta: i,
      trozos: comoTrozos(await queryVectors(org.orgId, { vector: vectores[ids[k]].values, topK, includeMetadata: false, filter: filtro })),
    }), { batchSize: A_LA_VEZ });
  };

  const buscadas = await buscar(nor.doc.id, trozosNor.map(t => t.chunkIndex));
  if (typeof buscadas === 'string') return NextResponse.json({ error: buscadas }, { status: 409 });
  const { controles, elegida } = controlDeLasHipotesis({
    buscadas, propio: nor.doc.id, generaciones, guardadosPorConsulta, conPasajes, documentosPorConsulta: criba.documentosPorConsulta as number[],
  });
  const base = {
    medida: `LA PROFUNDIDAD DESDE ${ANALIZADO}, sin modelo, organización ${org.nombre}: ${buscadas.length} consultas con los vectores guardados, topK ${topK}, filtro del corpus`,
    cuando: new Date().toISOString(), rapido: rapido.fila.created_at, vectoresDelNamespace: cuenta.delNamespace, topK,
    control: { controles, elegida },
  };
  if (elegida === null) {
    console.log(`[fase2-sombra/profundidad] control=no_reproduce | consultas=${buscadas.length} | duracion_ms=${Date.now() - inicio}`);
    return NextResponse.json({ ...base, veredicto: 'NO SE DAN PROFUNDIDADES: ninguna hipótesis (o las dos) reproduce lo que guardó el rápido en todas las consultas' });
  }

  const listas = buscadas.map(b => ({ consulta: b.consulta, lista: listaDeLaHipotesis(b.trozos, nor.doc.id, elegida) }));
  const porConsulta = (documentId: string) => listas.map(l => profundidadEnLaLista(l.consulta, l.lista, documentId, generaciones));
  const delSembrado = porConsulta(tic[0].id);
  const porDocumento = docs.docs.filter(d => d.id !== nor.doc.id)
    .map(d => ({ codigo: codigoDe.get(d.id), mejor: laMejor(porConsulta(d.id)) }))
    .sort((a, b) => (a.mejor?.puesto ?? Infinity) - (b.mejor?.puesto ?? Infinity));

  // El radio de los trozos de TIC-01: buscando con su vector, dónde sale el trozo de NOR-10 con la frase que choca.
  const f = FRASES[SEMBRADO];
  const trozoDelChoque = trozosNor.find(t => normalizar(t.text).includes(f.choque[ANALIZADO] as string))?.chunkIndex ?? null;
  const radiosBuscados = await buscar(tic[0].id, trozosTic.map(t => t.chunkIndex));
  if (typeof radiosBuscados === 'string') return NextResponse.json({ ...base, error: radiosBuscados }, { status: 409 });
  const radios = radiosBuscados.map(b => {
    const conLaSiembra = normalizar(trozosTic.find(t => t.chunkIndex === b.consulta)?.text ?? '').includes(f.marca);
    return {
      trozoDeTic: b.consulta, conLaSiembra,
      porHipotesis: HIPOTESIS.map(h => {
        const lista = listaDeLaHipotesis(b.trozos, tic[0].id, h);
        const i = trozoDelChoque === null ? -1 : lista.findIndex(t => t.documentId === nor.doc.id && t.trozo === trozoDelChoque);
        return {
          hipotesis: h, primerTrozoDeNor10: profundidadEnLaLista(b.consulta, lista, nor.doc.id, generaciones),
          trozoDelChoque: { trozo: trozoDelChoque, puesto: i >= 0 ? i + 1 : null, score: i >= 0 ? lista[i].score : null },
          entraEntreSus25: i >= 0 && i < TOP_K_DEL_RAPIDO,
        };
      }),
    };
  });

  const mejorDelSembrado = laMejor(delSembrado);
  console.log(`[fase2-sombra/profundidad] control=${elegida} | consultas=${buscadas.length} | topK=${topK} | mejor_puesto_del_sembrado=${mejorDelSembrado?.puesto ?? 'ninguno'} | duracion_ms=${Date.now() - inicio}`);
  return NextResponse.json({
    ...base, duracionMs: Date.now() - inicio,
    sembrado: {
      codigo: SEMBRADO, mejor: mejorDelSembrado,
      /** Las 10 consultas donde sale más arriba. */
      mejoresConsultas: [...delSembrado].filter(p => p.puesto !== null).sort((a, b) => (a.puesto as number) - (b.puesto as number)).slice(0, 10),
      consultaDelChoque: trozoDelChoque === null ? null : delSembrado.find(p => p.consulta === trozoDelChoque) ?? null,
    },
    radios,
    porDocumento,
  });
}
