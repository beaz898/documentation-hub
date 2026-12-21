import { NextRequest, NextResponse } from 'next/server';
import { HAIKU_55_MODEL } from '@/lib/llm/modelos';
import { generateEmbeddings } from '@/lib/embeddings';
import { getDocumentChunks } from '@/lib/read-chunks';
import { conRegistroDeLlamadas } from '@/lib/observability/registro-de-llamadas';
import { entrarComoCasa } from '@/lib/admin/puerta-de-la-casa';
import { aLaVez } from '@/lib/fase2-sombra/a-la-vez';
import { organizacionQueSeLee, CADUCA_EL } from '@/lib/fase2-sombra/organizaciones';
import { leerLosDocumentos } from '@/lib/fase2-sombra/leer-de-la-base';
import { elAnalizado } from '@/lib/fase2-sombra/armar';
import { ANALIZADOS, codigoDelNombre, type CodigoDelAnalizado } from '@/lib/fase2-sombra/exigencias';
import {
  ENUNCIADO_DE_EXTRAER, HUELLA_DE_EXTRAER, CARACTERES_POR_PARTE, leerRespuestaDeExtraer, partesDelDocumento, promptDeExtraer,
  tituloDelNombre, trozosSinAfirmaciones, type Afirmacion, type LecturaDeLaParte, type Parte, type TrozoDelDocumento,
} from '@/lib/fase2-sombra/afirmaciones/extraer';
import {
  MANERAS, NIVELES, REGLAS, buscador, deLaClave, ordenDeLectura, parejasDeLaRegla, type Manera, type Regla,
} from '@/lib/fase2-sombra/afirmaciones/buscar';
import { ENUNCIADO_DE_LEER, HUELLA_DE_LEER, PAREJAS_POR_LOTE, leerRespuestaDeLeer, lotesDeParejas, promptDeLeer } from '@/lib/fase2-sombra/afirmaciones/leer';
import { contarLaPasada, type EstadoDeLaPareja } from '@/lib/fase2-sombra/afirmaciones/contar';
import { EXTRAER, FALLIDA, LEER, PRECIO, REINTENTO, SIN_LANZAR, gasto, llamar, sumar } from '@/lib/fase2-sombra/afirmaciones/llamar';

/**
 * POST /api/admin/fase2-sombra/afirmaciones?leer=ensayo&analizado=NOR-11|NOR-10 — COMPARAR AFIRMACIONES Y NO TROZOS, EN EL
 * BANCO (arquitecto, 21/12/2026, 00:40; SEGUNDA RONDA, 14:45 punto 5, 14:55 y 15:00). Sin tocar el pipeline ni el índice.
 *
 * ⚠️ ES LA ÚNICA RUTA DE LA CASA QUE LEE OTRA ORGANIZACIÓN QUE LA DE SU SESIÓN, con la de la lectura y la de la
 * profundidad: misma puerta (`entrarComoCasa`, 404), misma lista cerrada (`lib/fase2-sombra/organizaciones.ts`) y misma
 * caducidad (31/01/2027, 410).
 *
 * UNA PETICIÓN ES UNA PASADA ENTERA DE UN ANALIZADO, para que quepa en los 300 s:
 * (1) EXTRAER, con Haiku 5.5 y esfuerzo medio, las afirmaciones con dato de TODOS los documentos de la organización, cada
 *     una con su ASUNTO, por partes de trozos de la generación activa; una parte que sale vacía se reintenta UNA vez, y se
 *     cuentan las partes vacías y los trozos sin afirmaciones.
 * (2) EMBEBER la frase y el asunto como el índice ('passage', `generateEmbeddings`), sin escribir en Pinecone.
 * (3) BUSCAR en memoria de tres maneras (frase, asunto, la mejor de las dos) y con cuatro reglas (5, 10 y 20 vecinas desde
 *     el analizado, y la mutua), y el puesto de cada pareja desde los dos lados (`lib/fase2-sombra/afirmaciones/buscar.ts`).
 * (4) LEER la unión de todas las parejas, una vez cada una, con Haiku 5.5 y esfuerzo bajo, en lotes de 20, por NIVELES:
 *     lo que no quepa en el tiempo se queda sin leer por el final, y se cuenta por regla.
 * (5) CONTAR contra lo que ya sabemos (`lib/fase2-sombra/afirmaciones/contar.ts`).
 * Cada pasada extrae otra vez: la variación de la extracción entra en la medida. Las tres pasadas de los dos NOR las pide
 * la página, una detrás de otra. Con `?ensayo=1`, las partes y el primer prompt, sin modelo y sin embeber.
 * NO COBRA CRÉDITOS Y NO ESCRIBE EN LA BASE NI EN EL ÍNDICE. La respuesta lleva textos del ensayo (corpus sintético); el
 * registro, sólo cifras.
 */

export const maxDuration = 300;

const A_LA_VEZ = 12;
/** La lectura va más ancha que la extracción: la unión de las reglas es mucho mayor que las 5 vecinas de la primera ronda. */
const A_LA_VEZ_DE_LEER = 20;
/** Los embeddings van en este número de tiras a la vez; cada tira, en lotes de 20 como la indexación. */
const TIRAS_DE_EMBEDDING = 4;
/** Las parejas marcadas con sus textos: sólo las del nivel 1, y como mucho éstas, para que la salida se pueda pegar. */
const MARCADAS_CON_TEXTO = 80;

type LecturaBuena = Extract<LecturaDeLaParte, { ok: true }>;
type Extraida = { parte: Parte; lectura: LecturaBuena } | { parte: Parte; fallo: string; crudo?: string };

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
  const nor = elAnalizado(docs.docs, analizado);
  if (!nor.ok) return NextResponse.json({ error: nor.error }, { status: 409 });
  const codigoDe = new Map(docs.docs.map(d => [d.id, codigoDelNombre(d.name) ?? d.id]));
  const tituloDe = new Map(docs.docs.map(d => [d.id, tituloDelNombre(d.name)]));

  const leidos = await aLaVez(docs.docs, async d =>
    (await getDocumentChunks(supabase, { orgId: org.orgId, documentId: d.id, generation: d.generacion }))
      .map((t): TrozoDelDocumento => ({ chunkIndex: t.chunkIndex, text: t.text })), 5);
  const sinTrozos = docs.docs.filter((_, i) => leidos[i].length === 0).map(d => codigoDe.get(d.id));
  if (sinTrozos.length > 0) return NextResponse.json({ error: `sin trozos guardados (o la lectura falló): ${sinTrozos.join(', ')}` }, { status: 409 });
  const trozosDe = new Map(docs.docs.map((d, i) => [d.id, leidos[i]]));
  const partes: Parte[] = docs.docs.flatMap(d => partesDelDocumento(d.id, tituloDe.get(d.id) as string, trozosDe.get(d.id) ?? []));

  const medida = `LAS AFIRMACIONES EN EL BANCO, SEGUNDA RONDA, una pasada de ${analizado}, organización ${org.nombre}: extraer con su asunto (${HAIKU_55_MODEL}, esfuerzo ${EXTRAER.esfuerzo}, partes de ${CARACTERES_POR_PARTE} caracteres, la vacía se reintenta una vez), embeber frase y asunto como 'passage', buscar de ${MANERAS.length} maneras con las reglas ${REGLAS.join(', ')}, y leer la unión por niveles (${HAIKU_55_MODEL}, esfuerzo ${LEER.esfuerzo}, lotes de ${PAREJAS_POR_LOTE}, ${A_LA_VEZ_DE_LEER} a la vez)`;
  const huellas = { extraer: HUELLA_DE_EXTRAER, leer: HUELLA_DE_LEER };
  const documentos = docs.docs.map(d => ({
    codigo: codigoDe.get(d.id), trozos: trozosDe.get(d.id)?.length ?? 0,
    caracteres: (trozosDe.get(d.id) ?? []).reduce((s, t) => s + t.text.length, 0), partes: partes.filter(p => p.documentId === d.id).length,
  }));

  if (req.nextUrl.searchParams.get('ensayo') === '1') {
    const primera = partes.find(p => p.documentId === nor.doc.id);
    return NextResponse.json({
      medida, analizado, ensayo: 'sin llamar al modelo y sin embeber', huellas, documentos: { cuantos: docs.docs.length, partes: partes.length, detalle: documentos },
      enunciados: { extraer: ENUNCIADO_DE_EXTRAER, leer: ENUNCIADO_DE_LEER },
      primerPrompt: primera ? promptDeExtraer(primera) : null,
    });
  }

  // (1) EXTRAER, y reintentar una vez la parte que sale vacía.
  const extraerUna = async (parte: Parte, p: typeof EXTRAER | typeof REINTENTO): Promise<Extraida> => {
    if (Date.now() - inicio > p.noLanzarDesdeMs) return { parte, fallo: SIN_LANZAR };
    const r = await llamar(promptDeExtraer(parte), p);
    if ('fallo' in r) return { parte, fallo: r.fallo };
    const l = leerRespuestaDeExtraer(r.texto, parte);
    return l.ok ? { parte, lectura: l } : { parte, fallo: l.motivo, crudo: r.texto.slice(0, 300) };
  };
  const ext = await conRegistroDeLlamadas(async () => {
    const primera = await aLaVez(partes, p => extraerUna(p, EXTRAER), A_LA_VEZ);
    const vacias = primera.flatMap((r, i) => ('lectura' in r && r.lectura.afirmaciones.length === 0 ? [i] : []));
    const segunda = await aLaVez(vacias, i => extraerUna(partes[i], REINTENTO), A_LA_VEZ);
    return { primera, vacias, segunda };
  });
  const finales = [...ext.resultado.primera];
  const reintento: Record<string, number> = {};
  ext.resultado.vacias.forEach((i, k) => {
    const r = ext.resultado.segunda[k];
    if ('lectura' in r) {
      sumar(reintento, r.lectura.afirmaciones.length > 0 ? 'recuperada' : 'sigue_vacia');
      if (r.lectura.afirmaciones.length > 0) finales[i] = r;
    } else sumar(reintento, r.fallo);
  });
  const msExtraer = Date.now() - inicio;
  const afirmaciones: Afirmacion[] = [];
  const partesFallidas: Record<string, number> = {};
  const fallidasPorDocumento: Record<string, number> = {};
  const invalidasDeExtraer: Record<string, number> = {};
  const ilegibles: { paso: 'extraer' | 'leer'; motivo: string; texto: string }[] = [];
  const partesLeidas: Parte[] = [];
  let sinAsunto = 0;
  for (const r of finales) {
    if ('lectura' in r) {
      partesLeidas.push(r.parte);
      afirmaciones.push(...r.lectura.afirmaciones);
      sinAsunto += r.lectura.sinAsunto;
      for (const [m, n] of Object.entries(r.lectura.invalidas)) sumar(invalidasDeExtraer, m, n ?? 0);
    } else {
      sumar(partesFallidas, r.fallo);
      sumar(fallidasPorDocumento, codigoDe.get(r.parte.documentId) ?? '?');
      if (r.crudo !== undefined && ilegibles.length < 3) ilegibles.push({ paso: 'extraer', motivo: r.fallo, texto: r.crudo });
    }
  }
  const sinAfirmaciones = Object.fromEntries(Object.entries(trozosSinAfirmaciones(partesLeidas, afirmaciones)).map(([id, ts]) => [codigoDe.get(id) ?? id, ts]));
  const pasoExtraer = {
    ms: msExtraer, partes: partes.length, partesFallidas, fallidasPorDocumento,
    partesVacias: { alPrimerIntento: ext.resultado.vacias.length, reintento, alFinal: finales.filter(r => 'lectura' in r && r.lectura.afirmaciones.length === 0).length },
    trozosSinAfirmaciones: { cuantos: Object.values(sinAfirmaciones).reduce((s, ts) => s + ts.length, 0), porDocumento: sinAfirmaciones },
    afirmaciones: afirmaciones.length, sinAsunto, invalidas: invalidasDeExtraer, ...gasto(ext.registro),
  };
  if (!afirmaciones.some(x => x.documentId === nor.doc.id)) {
    console.log(`[fase2-sombra/afirmaciones] sin_afirmaciones_del_analizado | partes=${partes.length} | fallidas=${Object.values(partesFallidas).reduce((s, n) => s + n, 0)} | duracion_ms=${Date.now() - inicio}`);
    return NextResponse.json({ medida, analizado, huellas, error: 'el analizado no tiene ninguna afirmación extraída', pasos: { extraer: pasoExtraer }, respuestasIlegibles: ilegibles }, { status: 502 });
  }

  // (2) EMBEBER la frase y el asunto, en memoria.
  const t1 = Date.now();
  const n = afirmaciones.length;
  const textos = [...afirmaciones.map(x => x.texto), ...afirmaciones.map(x => x.asunto)];
  const ancho = Math.ceil(textos.length / TIRAS_DE_EMBEDDING);
  let vectores: number[][];
  try {
    const tiras = Array.from({ length: Math.ceil(textos.length / ancho) }, (_, k) => textos.slice(k * ancho, (k + 1) * ancho));
    vectores = (await Promise.all(tiras.map(t => generateEmbeddings(t)))).flat();
  } catch {
    console.log(`[fase2-sombra/afirmaciones] embeddings_fallidos | textos=${textos.length} | duracion_ms=${Date.now() - inicio}`);
    return NextResponse.json({ medida, analizado, huellas, error: 'los embeddings fallaron', pasos: { extraer: pasoExtraer } }, { status: 502 });
  }
  if (vectores.length !== textos.length) {
    return NextResponse.json({ medida, analizado, huellas, error: `${vectores.length} vectores para ${textos.length} textos`, pasos: { extraer: pasoExtraer } }, { status: 502 });
  }
  const pasoEmbeber = { ms: Date.now() - t1, textos: textos.length, caracteres: textos.reduce((s, t) => s + t.length, 0), tokens: 'no los devuelve generateEmbeddings' };

  // (3) BUSCAR, de tres maneras y con cuatro reglas.
  const t2 = Date.now();
  const conVectores = afirmaciones.map((x, i) => ({ documentId: x.documentId, frase: vectores[i], asunto: vectores[n + i] }));
  const bus = buscador(conVectores);
  const reglas = new Map<Manera, Map<Regla, Set<number>>>(MANERAS.map(m =>
    [m, new Map(REGLAS.map(r => [r, parejasDeLaRegla(bus, conVectores, nor.doc.id, m, r)]))]));
  const orden = ordenDeLectura(reglas);
  const pasoBuscar = {
    ms: Date.now() - t2, parejasDeLaUnion: orden.length,
    porNivel: NIVELES.map(v => ({ nivel: v.nivel, regla: v.regla, parejas: orden.filter(o => o.nivel === v.nivel).length })),
  };

  // (4) LEER la unión, por niveles.
  const t3 = Date.now();
  const lotes = lotesDeParejas(orden.length);
  const lado = (i: number) => ({ titulo: tituloDe.get(afirmaciones[i].documentId) as string, texto: afirmaciones[i].texto });
  const lec = await conRegistroDeLlamadas(() => aLaVez(lotes, async lote => {
    if (Date.now() - inicio > LEER.noLanzarDesdeMs) return { lote, fallo: SIN_LANZAR };
    const r = await llamar(promptDeLeer(lote.map(k => { const { a, b } = deLaClave(orden[k].clave, n); return { a: lado(a), b: lado(b) }; })), LEER);
    if ('fallo' in r) return { lote, fallo: r.fallo };
    const l = leerRespuestaDeLeer(r.texto, lote.length);
    return l.ok ? { lote, lectura: l } : { lote, fallo: l.motivo, crudo: r.texto.slice(0, 300) };
  }, A_LA_VEZ_DE_LEER));
  const estados = new Map<number, EstadoDeLaPareja>();
  const lotesFallidos: Record<string, number> = {};
  const invalidasDeLeer: Record<string, number> = {};
  let sinRespuesta = 0;
  for (const r of lec.resultado) {
    if ('lectura' in r && r.lectura) {
      r.lote.forEach((k, pos) => {
        const v = r.lectura.respuestas[pos];
        if (v === null) sinRespuesta++;
        else estados.set(orden[k].clave, v ? 'marcada' : 'no_marcada');
      });
      for (const [m, c] of Object.entries(r.lectura.invalidas)) sumar(invalidasDeLeer, m, c ?? 0);
    } else {
      sumar(lotesFallidos, r.fallo);
      if ('crudo' in r && r.crudo !== undefined && ilegibles.length < 6) ilegibles.push({ paso: 'leer', motivo: r.fallo, texto: r.crudo });
    }
  }
  const porNivel = NIVELES.map(v => {
    const del = orden.filter(o => o.nivel === v.nivel);
    return { nivel: v.nivel, parejas: del.length, leidas: del.filter(o => estados.has(o.clave)).length, marcadas: del.filter(o => estados.get(o.clave) === 'marcada').length };
  });
  const pasoLeer = {
    ms: Date.now() - t3, lotes: lotes.length, lotesFallidos, lotesSinLanzarPorTiempo: lotesFallidos[SIN_LANZAR] ?? 0,
    lotesQueFallaron: lotesFallidos[FALLIDA] ?? 0, parejasSinRespuesta: sinRespuesta, porNivel, invalidas: invalidasDeLeer, ...gasto(lec.registro),
  };

  // (5) CONTAR.
  const cuenta = contarLaPasada({ analizado, analizadoId: nor.doc.id, codigoDe, trozosDe, afirmaciones, buscador: bus, reglas, estados });
  const marcadas = orden.filter(o => o.nivel === 1 && estados.get(o.clave) === 'marcada').slice(0, MARCADAS_CON_TEXTO).map(o => {
    const { a, b } = deLaClave(o.clave, n);
    return {
      codigo: codigoDe.get(afirmaciones[b].documentId), trozoDelAnalizado: afirmaciones[a].trozo, trozoDelCandidato: afirmaciones[b].trozo,
      puestos: Object.fromEntries(MANERAS.map(m => [m, bus.puesto(m, a, b)])), a: afirmaciones[a].texto, b: afirmaciones[b].texto,
    };
  });
  const duracionMs = Date.now() - inicio;
  const dolares = Number((pasoExtraer.dolares + pasoLeer.dolares).toFixed(4));
  console.log(`[fase2-sombra/afirmaciones] partes=${partes.length} | afirmaciones=${n} | parejas=${orden.length} | ` +
    `leidas=${estados.size} | marcadas=${[...estados.values()].filter(v => v === 'marcada').length} | duracion_ms=${duracionMs}`);
  return NextResponse.json({
    medida, huellas, cuando: new Date().toISOString(), duracionMs,
    documentos: { cuantos: docs.docs.length, partes: partes.length, detalle: documentos },
    pasos: { extraer: pasoExtraer, embeber: pasoEmbeber, buscar: pasoBuscar, leer: pasoLeer },
    coste: { precioPorMillon: PRECIO, dolares },
    ...cuenta,
    marcadas: { nota: `las del nivel 1 (entre las 5 en alguna manera), como mucho ${MARCADAS_CON_TEXTO}`, lista: marcadas },
    respuestasIlegibles: ilegibles,
  });
}
