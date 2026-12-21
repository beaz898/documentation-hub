import { NextRequest, NextResponse } from 'next/server';
import { callLLM } from '@/lib/analysis/llm-client';
import { HAIKU_55_MODEL } from '@/lib/llm/modelos';
import { generateEmbeddings } from '@/lib/embeddings';
import { getDocumentChunks } from '@/lib/read-chunks';
import { conRegistroDeLlamadas, type RegistroDeLlamadas } from '@/lib/observability/registro-de-llamadas';
import { entrarComoCasa } from '@/lib/admin/puerta-de-la-casa';
import { aLaVez } from '@/lib/fase2-sombra/a-la-vez';
import { organizacionQueSeLee, CADUCA_EL } from '@/lib/fase2-sombra/organizaciones';
import { leerLosDocumentos } from '@/lib/fase2-sombra/leer-de-la-base';
import { elAnalizado } from '@/lib/fase2-sombra/armar';
import { ANALIZADOS, codigoDelNombre, type CodigoDelAnalizado } from '@/lib/fase2-sombra/exigencias';
import {
  ENUNCIADO_DE_EXTRAER, HUELLA_DE_EXTRAER, CARACTERES_POR_PARTE, leerRespuestaDeExtraer, partesDelDocumento, promptDeExtraer,
  tituloDelNombre, type Afirmacion, type Parte, type TrozoDelDocumento,
} from '@/lib/fase2-sombra/afirmaciones/extraer';
import { buscarVecinas, puestoReal, VECINAS } from '@/lib/fase2-sombra/afirmaciones/buscar';
import { ENUNCIADO_DE_LEER, HUELLA_DE_LEER, PAREJAS_POR_LOTE, leerRespuestaDeLeer, lotesDeParejas, promptDeLeer } from '@/lib/fase2-sombra/afirmaciones/leer';
import { contarLaPasada, type EstadoDeLaPareja } from '@/lib/fase2-sombra/afirmaciones/contar';

/**
 * POST /api/admin/fase2-sombra/afirmaciones?leer=ensayo&analizado=NOR-11|NOR-10 — COMPARAR AFIRMACIONES Y NO TROZOS, EN EL
 * BANCO (arquitecto, 21/12/2026, 00:40). Sin tocar el pipeline ni el índice.
 *
 * ⚠️ ES LA ÚNICA RUTA DE LA CASA QUE LEE OTRA ORGANIZACIÓN QUE LA DE SU SESIÓN, con la de la lectura y la de la
 * profundidad: misma puerta (`entrarComoCasa`, 404), misma lista cerrada (`lib/fase2-sombra/organizaciones.ts`) y misma
 * caducidad (31/01/2027, 410).
 *
 * UNA PETICIÓN ES UNA PASADA ENTERA DE UN ANALIZADO, para que quepa en los 300 s: (1) EXTRAER, con Haiku 5.5 y esfuerzo
 * medio, las afirmaciones con dato de TODOS los documentos de la organización, por partes de trozos de la generación
 * activa; (2) EMBEBERLAS como el índice ('passage', `generateEmbeddings`), sin escribir en Pinecone; (3) BUSCAR en memoria,
 * para cada afirmación del analizado, sus 5 más parecidas de los otros documentos; (4) LEER cada pareja con Haiku 5.5 y
 * esfuerzo bajo, en lotes de 20; (5) CONTAR contra lo que ya sabemos (`lib/fase2-sombra/afirmaciones/contar.ts`). Cada
 * pasada extrae otra vez: la variación de la extracción entra en la medida. Las tres pasadas de los dos NOR las pide la
 * página, una detrás de otra. Con `?ensayo=1`, las partes y el primer prompt, sin modelo y sin embeber.
 * NO COBRA CRÉDITOS Y NO ESCRIBE EN LA BASE NI EN EL ÍNDICE. La respuesta lleva textos del ensayo (corpus sintético); el
 * registro, sólo cifras.
 */

export const maxDuration = 300;

const A_LA_VEZ = 12;
const INTENTOS = 2;
/** El de Haiku 5.5, el mismo que la lectura (`../lectura/route.ts`). */
const PRECIO = { entrada: 0.1, salida: 0.5 };
const EXTRAER = { esfuerzo: 'medium', maxTokens: 16_000, noLanzarDesdeMs: 90_000, topePorLlamadaMs: 100_000 } as const;
const LEER = { esfuerzo: 'low', maxTokens: 8_000, noLanzarDesdeMs: 225_000, topePorLlamadaMs: 45_000 } as const;
/** Los embeddings van en este número de tiras a la vez; cada tira, en lotes de 20 como la indexación. */
const TIRAS_DE_EMBEDDING = 4;
const [SIN_LANZAR, TOPE, FALLIDA] = ['sin_lanzar_por_tiempo', 'tope_por_llamada', 'llamada_fallida'] as const;

const conTope = <T,>(p: Promise<T>, ms: number) =>
  Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error(TOPE)), ms))]);

const sumar = (m: Record<string, number>, k: string, n = 1) => { m[k] = (m[k] ?? 0) + n; };

function gasto(registro: RegistroDeLlamadas) {
  const fuera = registro.fueraDelDetalle;
  const entrada = registro.peticiones.reduce((s, x) => s + x.tokens.entrada + x.tokens.escrituraCache + x.tokens.lecturaCache, 0)
    + (fuera ? fuera.tokens.entrada + fuera.tokens.escrituraCache + fuera.tokens.lecturaCache : 0);
  const salida = registro.peticiones.reduce((s, x) => s + x.tokens.salida, 0) + (fuera ? fuera.tokens.salida : 0);
  const paradas: Record<string, number> = {};
  for (const x of registro.peticiones) if (x.motivoDeParada) sumar(paradas, x.motivoDeParada);
  return {
    tokens: { entrada, salida },
    dolares: Number(((entrada * PRECIO.entrada + salida * PRECIO.salida) / 1e6).toFixed(4)),
    peticiones: registro.peticiones.length + (fuera ? fuera.peticiones : 0),
    reintentos: registro.peticiones.filter(x => x.intento > 1).length,
    noOk: registro.peticiones.filter(x => x.resultado !== 'ok').length,
    motivosDeParada: paradas,
  };
}

async function llamar(prompt: string, p: typeof EXTRAER | typeof LEER): Promise<{ texto: string } | { fallo: string }> {
  try {
    return {
      texto: await conTope(callLLM(prompt, {
        maxOutputTokens: p.maxTokens, sinTemperatura: true, modeloExacto: HAIKU_55_MODEL, outputConfig: { effort: p.esfuerzo },
        etiqueta: { etapa: 'sin_etapa' }, intentos: INTENTOS,
      }), p.topePorLlamadaMs),
    };
  } catch (err) {
    return { fallo: err instanceof Error && err.message === TOPE ? TOPE : FALLIDA };
  }
}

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

  const medida = `LAS AFIRMACIONES EN EL BANCO, una pasada de ${analizado}, organización ${org.nombre}: extraer (${HAIKU_55_MODEL}, esfuerzo ${EXTRAER.esfuerzo}, partes de ${CARACTERES_POR_PARTE} caracteres), embeber como 'passage', las ${VECINAS} más parecidas de los otros documentos, y leer (${HAIKU_55_MODEL}, esfuerzo ${LEER.esfuerzo}, lotes de ${PAREJAS_POR_LOTE})`;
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

  // (1) EXTRAER.
  const ext = await conRegistroDeLlamadas(() => aLaVez(partes, async parte => {
    if (Date.now() - inicio > EXTRAER.noLanzarDesdeMs) return { parte, fallo: SIN_LANZAR };
    const r = await llamar(promptDeExtraer(parte), EXTRAER);
    if ('fallo' in r) return { parte, fallo: r.fallo };
    const l = leerRespuestaDeExtraer(r.texto, parte);
    return l.ok ? { parte, lectura: l } : { parte, fallo: l.motivo, crudo: r.texto.slice(0, 300) };
  }, A_LA_VEZ));
  const msExtraer = Date.now() - inicio;
  const afirmaciones: Afirmacion[] = [];
  const partesFallidas: Record<string, number> = {};
  const fallidasPorDocumento: Record<string, number> = {};
  const invalidasDeExtraer: Record<string, number> = {};
  const ilegibles: { paso: 'extraer' | 'leer'; motivo: string; texto: string }[] = [];
  for (const r of ext.resultado) {
    if ('lectura' in r && r.lectura) {
      afirmaciones.push(...r.lectura.afirmaciones);
      for (const [m, n] of Object.entries(r.lectura.invalidas)) sumar(invalidasDeExtraer, m, n ?? 0);
    } else {
      sumar(partesFallidas, r.fallo);
      sumar(fallidasPorDocumento, codigoDe.get(r.parte.documentId) ?? '?');
      if ('crudo' in r && r.crudo !== undefined && ilegibles.length < 3) ilegibles.push({ paso: 'extraer', motivo: r.fallo, texto: r.crudo });
    }
  }
  const pasoExtraer = {
    ms: msExtraer, partes: partes.length, partesFallidas, fallidasPorDocumento, afirmaciones: afirmaciones.length,
    invalidas: invalidasDeExtraer, ...gasto(ext.registro),
  };
  if (!afirmaciones.some(x => x.documentId === nor.doc.id)) {
    console.log(`[fase2-sombra/afirmaciones] sin_afirmaciones_del_analizado | partes=${partes.length} | fallidas=${Object.values(partesFallidas).reduce((s, n) => s + n, 0)} | duracion_ms=${Date.now() - inicio}`);
    return NextResponse.json({ medida, analizado, huellas, error: 'el analizado no tiene ninguna afirmación extraída', pasos: { extraer: pasoExtraer }, respuestasIlegibles: ilegibles }, { status: 502 });
  }

  // (2) EMBEBER, en memoria.
  const t1 = Date.now();
  const textos = afirmaciones.map(x => x.texto);
  const ancho = Math.ceil(textos.length / TIRAS_DE_EMBEDDING);
  let vectores: number[][];
  try {
    const tiras = Array.from({ length: Math.ceil(textos.length / ancho) }, (_, k) => textos.slice(k * ancho, (k + 1) * ancho));
    vectores = (await Promise.all(tiras.map(t => generateEmbeddings(t)))).flat();
  } catch {
    console.log(`[fase2-sombra/afirmaciones] embeddings_fallidos | textos=${textos.length} | duracion_ms=${Date.now() - inicio}`);
    return NextResponse.json({ medida, analizado, huellas, error: 'los embeddings fallaron', pasos: { extraer: pasoExtraer } }, { status: 502 });
  }
  if (vectores.length !== afirmaciones.length) {
    return NextResponse.json({ medida, analizado, huellas, error: `${vectores.length} vectores para ${afirmaciones.length} afirmaciones`, pasos: { extraer: pasoExtraer } }, { status: 502 });
  }
  const pasoEmbeber = { ms: Date.now() - t1, textos: textos.length, caracteres: textos.reduce((s, t) => s + t.length, 0), tokens: 'no los devuelve generateEmbeddings' };

  // (3) BUSCAR.
  const t2 = Date.now();
  const conVector = afirmaciones.map((x, i) => ({ documentId: x.documentId, vector: vectores[i] }));
  const parejas = buscarVecinas(conVector, nor.doc.id);
  const pasoBuscar = { ms: Date.now() - t2, parejas: parejas.length };

  // (4) LEER.
  const t3 = Date.now();
  const lotes = lotesDeParejas(parejas.length);
  const lado = (i: number) => ({ titulo: tituloDe.get(afirmaciones[i].documentId) as string, texto: afirmaciones[i].texto });
  const lec = await conRegistroDeLlamadas(() => aLaVez(lotes, async lote => {
    if (Date.now() - inicio > LEER.noLanzarDesdeMs) return { lote, fallo: SIN_LANZAR };
    const r = await llamar(promptDeLeer(lote.map(k => ({ a: lado(parejas[k].a), b: lado(parejas[k].b) }))), LEER);
    if ('fallo' in r) return { lote, fallo: r.fallo };
    const l = leerRespuestaDeLeer(r.texto, lote.length);
    return l.ok ? { lote, lectura: l } : { lote, fallo: l.motivo, crudo: r.texto.slice(0, 300) };
  }, A_LA_VEZ));
  const estados: EstadoDeLaPareja[] = new Array(parejas.length).fill('sin_leer');
  const lotesFallidos: Record<string, number> = {};
  const invalidasDeLeer: Record<string, number> = {};
  let sinRespuesta = 0;
  for (const r of lec.resultado) {
    if ('lectura' in r && r.lectura) {
      r.lote.forEach((k, pos) => {
        const v = r.lectura.respuestas[pos];
        estados[k] = v === null ? 'sin_leer' : v ? 'marcada' : 'no_marcada';
        if (v === null) sinRespuesta++;
      });
      for (const [m, n] of Object.entries(r.lectura.invalidas)) sumar(invalidasDeLeer, m, n ?? 0);
    } else {
      sumar(lotesFallidos, r.fallo);
      if ('crudo' in r && r.crudo !== undefined && ilegibles.length < 6) ilegibles.push({ paso: 'leer', motivo: r.fallo, texto: r.crudo });
    }
  }
  const pasoLeer = { ms: Date.now() - t3, lotes: lotes.length, lotesFallidos, parejasSinRespuesta: sinRespuesta, invalidas: invalidasDeLeer, ...gasto(lec.registro) };

  // (5) CONTAR.
  const cuenta = contarLaPasada({ analizado, analizadoId: nor.doc.id, codigoDe, trozosDe, afirmaciones, parejas, estados, puestoReal: puestoReal(conVector, nor.doc.id) });
  const duracionMs = Date.now() - inicio;
  const dolares = Number((pasoExtraer.dolares + pasoLeer.dolares).toFixed(4));
  console.log(`[fase2-sombra/afirmaciones] partes=${partes.length} | afirmaciones=${afirmaciones.length} | parejas=${parejas.length} | ` +
    `leidas=${cuenta.resumen.leidas} | marcadas=${cuenta.resumen.marcadas} | choques=${cuenta.choques.cumplen.replace(' de ', '/')} | duracion_ms=${duracionMs}`);
  return NextResponse.json({
    medida, huellas, cuando: new Date().toISOString(), duracionMs,
    documentos: { cuantos: docs.docs.length, partes: partes.length, detalle: documentos },
    pasos: { extraer: pasoExtraer, embeber: pasoEmbeber, buscar: pasoBuscar, leer: pasoLeer },
    coste: { precioPorMillon: PRECIO, dolares },
    ...cuenta,
    respuestasIlegibles: ilegibles,
  });
}
