import type { SupabaseClient } from '@supabase/supabase-js';
import type { PipelineCounters } from './counters';
import { contadoresDeLaCriba } from './contadores-de-la-criba';
import { ESTADO_DEL_CORPUS } from '@/lib/documents/estado';

/**
 * LA CRIBA EN SOMBRA — fase 0 del plan de la criba (arquitecto, 17/12/2026, 11:20).
 *
 * Mide, sin decidir nada, cómo ordenaría el corpus una criba por «el mejor pasaje de cada documento»: con las
 * consultas que el rápido YA hace (una por trozo muestreado del analizado), sin consultas nuevas y sin modelo. Por
 * cada consulta se toma el mejor pasaje de cada documento ANTES de juntar las consultas y ANTES del corte a los 25
 * más afines; con eso, por documento: cuántos trozos del analizado lo encuentran, su mejor score, sus tres mejores
 * parejas (índices, sin texto) y su puesto en la cola ordenada por mejor pasaje.
 *
 * ⚠️ NO ES `criba-de-matches.ts`: aquélla descarta matches (existencia, propio, generación) y decide; ésta sólo
 * mira lo que aquélla dejó. Lo que sobrevive en cada consulta lo dice `cribarMatches`, preguntado consulta a
 * consulta en `retrieval.ts`: el criterio de qué match vale no se repite aquí.
 *
 * Sólo el rápido y sólo con `ANALYSIS_CRIBA_SOMBRA=1` (falla cerrado). Apagado no hay campo ni contadores.
 * Encendido se añaden `analysis.criba` y los `criba.*`, y nada más: el resultado de esta función no lo lee
 * ninguna etapa, SALVO LA COLA (21/12/2026, commit 3b, `cola-de-parejas.ts`): con `ANALYSIS_COLA=1` su cola es el orden de
 * las tandas, que sustituyen al rerank. Ningún texto del cliente: ids, índices y scores.
 *
 * VERSIÓN 2 (arquitecto, 17/12/2026, 16:35, commit 1 de la fase 1): para poder contar con SQL cualquier regla del
 * indicio y cualquier suelo sobre lo guardado, cada documento lleva además TODAS sus parejas (una por consulta que
 * lo encuentra), hasta un tope de pasajes por pasada; y el relleno va MARCADO, no quitado: las consultas del
 * preámbulo (las de antes de la primera sección del analizado) y, por consulta, cuántos documentos encuentra, con
 * el tamaño del corpus para elegir después la fracción a partir de la cual una consulta es genérica.
 */

export const INTERRUPTOR_DE_LA_CRIBA_EN_SOMBRA = 'ANALYSIS_CRIBA_SOMBRA';

/** Los primeros de la cola que se guardan; los totales cuentan la cola entera. Tope del tamaño de lo guardado. */
export const TOPE_DE_LA_COLA_GUARDADA = 100;

/** Las parejas que se guardan por documento. */
export const PAREJAS_POR_DOCUMENTO = 3;

/** v2: tope de los pasajes de toda la pasada (`pasajes` de cada documento), en el orden de la cola. Un documento
 *  entra entero o no entra; los que no entran se cuentan en `criba.pasajes_recortados`. */
export const TOPE_DE_PASAJES_GUARDADOS = 2000;

/** Un trozo que EMPIEZA por un encabezado de sección, como lo escribe el troceado («# 3. …», «## 3.5. …»). */
const EMPIEZA_POR_SECCION = /^\s*#{1,6}\s/;

/**
 * v2: cuántas consultas del principio de la muestra van antes del primer trozo que EMPIEZA por una sección del
 * analizado: el preámbulo (la portada con la cabecera de la plantilla). Si ningún trozo empieza por sección (una
 * hoja, un texto sin secciones), 0: no hay preámbulo que marcar. PURA; no guarda texto, sólo el número.
 * ⚠️ «EMPIEZA POR», NO «CONTIENE»: la portada de la plantilla de la casa lleva la fecha de revisión con estilo de
 * encabezado («# 9 de febrero de 2026») en mitad del trozo 0, y con «contiene» el preámbulo salía 0 en los cuatro
 * .docx de la plantilla (lo cazó `criba-en-sombra-v2.test.ts` con los documentos del corpus).
 * Lo que no marca: la portada de un documento que empieza por su título como sección («# Formación obligatoria…»).
 */
export function consultasDelPreambulo(muestras: ReadonlyArray<string>): number {
  const primera = muestras.findIndex(t => EMPIEZA_POR_SECCION.test(t));
  return primera === -1 ? 0 : primera;
}

/**
 * v2: el tamaño del corpus de la organización en el momento de la pasada (documentos en el estado del corpus), el
 * denominador de «una consulta que encuentra a más de una fracción del corpus». Los ids de tanda (vía nominal) no
 * se suman. Si la cuenta falla, null y `criba.corpus_sin_contar`; la criba sigue.
 */
export async function documentosEnElCorpus(supabase: SupabaseClient, orgId: string): Promise<number | null> {
  try {
    const { count, error } = await supabase
      .from('documents')
      .select('id', { count: 'exact', head: true })
      .eq('org_id', orgId)
      .eq('analysis_status', ESTADO_DEL_CORPUS);
    return error || typeof count !== 'number' ? null : count;
  } catch {
    return null;
  }
}

/**
 * ¿Estuvo encendida la sombra en ESTA pasada? Lo decidió la recuperación (rápido y con el interruptor); quien lo
 * necesita después le pregunta a su estado y no vuelve a mirar el interruptor. Encendida aunque la criba fallara.
 */
export function laSombraEstaEncendida(estado: EstadoDeLaCriba): boolean {
  return estado.estado !== 'apagada';
}

export function interruptorDeLaCribaEnSombra(): boolean {
  const valor = process.env[INTERRUPTOR_DE_LA_CRIBA_EN_SOMBRA];
  if (valor === '1') return true;
  if (valor !== undefined) {
    console.warn(`[criba] ${INTERRUPTOR_DE_LA_CRIBA_EN_SOMBRA}="${valor}" no es "1": el interruptor se queda APAGADO`);
  }
  return false;
}

/** Un match de una consulta que sobrevivió a `cribarMatches`. */
export interface PasajeDeUnaConsulta {
  documentId: string;
  /** Índice del trozo del candidato. */
  chunkIndex: number;
  score: number;
}

/** Una pareja: qué consulta del analizado encontró qué trozo del candidato, y con qué score. */
export interface ParejaDeLaCriba {
  /** Posición de la consulta en la muestra del analizado. Con 120 trozos o menos es el índice del trozo. */
  consulta: number;
  /** Índice del trozo del candidato. */
  trozo: number;
  score: number;
}

export interface DocumentoDeLaCola {
  documentId: string;
  /** 1 = el de mejor pasaje. Desempates: más trozos, y después el id. */
  puesto: number;
  /** Consultas del analizado que lo encuentran (como mucho, las consultas de la pasada). */
  trozos: number;
  mejorScore: number;
  /** Las mejores, por score, hasta `PAREJAS_POR_DOCUMENTO`; una por consulta. */
  parejas: ParejaDeLaCriba[];
  /** Pasó el corte a los más afines de la recuperación (`MAX_CANDIDATOS_DE_RECUPERACION`). */
  afin: boolean;
  /** Llegó al juez en esta pasada. */
  alJuez: boolean;
  /** v2: todas sus parejas, una por consulta que lo encuentra, por orden de consulta. Sólo en los primeros de la
   *  cola mientras caben en `TOPE_DE_PASAJES_GUARDADOS`; en los demás no está. */
  pasajes?: ParejaDeLaCriba[];
}

/** Lo que se guarda en `analysis.criba`. */
export interface CribaDeLaPasada {
  version: 2;
  consultas: number;
  topK: number;
  /** Tiempo de las consultas a Pinecone de la pasada, en ms (sin los embeddings). Una magnitud: por eso va aquí y
   *  no en un contador (cláusula 2 de claude/Contrato_Contadores.md). */
  msBusqueda: number;
  /** Documentos con al menos un pasaje en alguna consulta: la cola entera. */
  documentosConIndicios: number;
  /** Índice n = cuántas consultas encontraron n documentos distintos. Longitud topK + 1. */
  documentosPorTrozo: number[];
  topeDeLaColaGuardada: number;
  /** Los primeros `topeDeLaColaGuardada` de la cola, en orden. */
  cola: DocumentoDeLaCola[];
  /** v2: documentos en el estado del corpus al empezar la pasada; null si no se pudo contar. */
  documentosEnElCorpus: number | null;
  /** v2: las consultas 0 … n−1 son el preámbulo del analizado (relleno marcado, no quitado). */
  consultasDelPreambulo: number;
  /** v2: por consulta, cuántos documentos distintos encuentra. Longitud = `consultas`. */
  documentosPorConsulta: number[];
  topeDePasajesGuardados: number;
  /** v2: de la cola guardada, cuántos llevan `pasajes`. */
  documentosConPasajes: number;
}

export type DocumentoCalculado = Omit<DocumentoDeLaCola, 'alJuez' | 'pasajes'> & {
  /** Todas sus parejas, por orden de consulta; el tope se aplica al cerrar. */
  pasajes: ParejaDeLaCriba[];
};

export interface CribaCalculada {
  consultas: number;
  topK: number;
  msBusqueda: number;
  documentosPorTrozo: number[];
  documentosPorConsulta: number[];
  consultasDelPreambulo: number;
  documentosEnElCorpus: number | null;
  /** La cola ENTERA, sin tope: el tope se aplica al cerrar, después de contar. */
  cola: DocumentoCalculado[];
}

export type EstadoDeLaCriba =
  | { estado: 'apagada' }
  | { estado: 'fallo' }
  | { estado: 'calculada'; criba: CribaCalculada };

function mejorPareja(a: ParejaDeLaCriba, b: ParejaDeLaCriba): number {
  return b.score - a.score || a.consulta - b.consulta || a.trozo - b.trozo;
}

/** PURA. No modifica lo que recibe. */
export function calcularLaCriba(args: {
  porConsulta: ReadonlyArray<ReadonlyArray<PasajeDeUnaConsulta>>;
  afines: ReadonlySet<string>;
  topK: number;
  msBusqueda: number;
  /** v2: `consultasDelPreambulo(muestras)`. */
  consultasDelPreambulo: number;
  /** v2: `documentosEnElCorpus(...)`. */
  documentosEnElCorpus: number | null;
}): CribaCalculada {
  const topK = Math.max(0, Math.floor(args.topK));
  const documentosPorTrozo = new Array<number>(topK + 1).fill(0);
  const documentosPorConsulta: number[] = [];
  const parejasPorDocumento = new Map<string, ParejaDeLaCriba[]>();

  args.porConsulta.forEach((pasajes, consulta) => {
    // El mejor pasaje de cada documento EN ESTA consulta, antes de juntarlas.
    const mejorAqui = new Map<string, ParejaDeLaCriba>();
    for (const p of pasajes) {
      if (!Number.isFinite(p.score)) continue;
      const candidata: ParejaDeLaCriba = { consulta, trozo: p.chunkIndex, score: p.score };
      const previa = mejorAqui.get(p.documentId);
      if (previa === undefined || mejorPareja(candidata, previa) < 0) mejorAqui.set(p.documentId, candidata);
    }
    documentosPorTrozo[Math.min(mejorAqui.size, topK)] += 1;
    documentosPorConsulta.push(mejorAqui.size);
    for (const [documentId, pareja] of mejorAqui) {
      const lista = parejasPorDocumento.get(documentId) ?? [];
      lista.push(pareja);
      parejasPorDocumento.set(documentId, lista);
    }
  });

  const cola: DocumentoCalculado[] = [...parejasPorDocumento].map(([documentId, parejas]) => {
    const ordenadas = [...parejas].sort(mejorPareja);
    return {
      documentId,
      puesto: 0,
      trozos: parejas.length,
      mejorScore: ordenadas[0].score,
      parejas: ordenadas.slice(0, PAREJAS_POR_DOCUMENTO),
      afin: args.afines.has(documentId),
      // Se llenan por orden de consulta: ya van ordenadas.
      pasajes: parejas.map(p => ({ ...p })),
    };
  });
  cola.sort((a, b) =>
    b.mejorScore - a.mejorScore || b.trozos - a.trozos || (a.documentId < b.documentId ? -1 : a.documentId > b.documentId ? 1 : 0));
  cola.forEach((d, i) => { d.puesto = i + 1; });

  return {
    consultas: args.porConsulta.length, topK, msBusqueda: args.msBusqueda, documentosPorTrozo, cola,
    documentosPorConsulta,
    consultasDelPreambulo: Math.max(0, Math.min(Math.floor(args.consultasDelPreambulo), args.porConsulta.length)),
    documentosEnElCorpus: args.documentosEnElCorpus,
  };
}

/**
 * Lo que se añade al análisis: el campo y los contadores. Apagada, nada. Con fallo, sólo `criba.fallo`. Si algo
 * lanza aquí, lo mismo que un fallo: el análisis sale igual, sin el campo.
 */
export function cerrarLaCriba(
  estado: EstadoDeLaCriba,
  alJuez: ReadonlySet<string>,
): { campo?: CribaDeLaPasada; contadores: PipelineCounters } {
  if (estado.estado === 'apagada') return { contadores: {} };
  if (estado.estado === 'fallo') return { contadores: { 'criba.fallo': 1 } };
  try {
    const { criba } = estado;
    const enLaCola = new Set(criba.cola.map(d => d.documentId));
    let noComparados = 0;
    for (const d of criba.cola) if (!alJuez.has(d.documentId)) noComparados += 1;
    let alJuezFuera = 0;
    for (const id of alJuez) if (!enLaCola.has(id)) alJuezFuera += 1;
    // v2: los pasajes, documento entero o nada, en el orden de la cola, hasta el tope de la pasada.
    let pasajesGuardados = 0;
    let pasajesRecortados = 0;
    const cola: DocumentoDeLaCola[] = criba.cola.slice(0, TOPE_DE_LA_COLA_GUARDADA).map(d => {
      const { pasajes, ...resto } = d;
      const caben = pasajesRecortados === 0 && pasajesGuardados + pasajes.length <= TOPE_DE_PASAJES_GUARDADOS;
      if (caben) pasajesGuardados += pasajes.length; else pasajesRecortados += 1;
      return {
        ...resto,
        parejas: d.parejas.map(p => ({ ...p })),
        alJuez: alJuez.has(d.documentId),
        ...(caben ? { pasajes: pasajes.map(p => ({ ...p })) } : {}),
      };
    });
    const campo: CribaDeLaPasada = {
      version: 2,
      consultas: criba.consultas,
      topK: criba.topK,
      msBusqueda: criba.msBusqueda,
      documentosConIndicios: criba.cola.length,
      documentosPorTrozo: [...criba.documentosPorTrozo],
      topeDeLaColaGuardada: TOPE_DE_LA_COLA_GUARDADA,
      cola,
      documentosEnElCorpus: criba.documentosEnElCorpus,
      consultasDelPreambulo: criba.consultasDelPreambulo,
      documentosPorConsulta: [...criba.documentosPorConsulta],
      topeDePasajesGuardados: TOPE_DE_PASAJES_GUARDADOS,
      documentosConPasajes: cola.length - pasajesRecortados,
    };
    return {
      campo,
      contadores: contadoresDeLaCriba({
        documentosConIndicios: criba.cola.length,
        conIndiciosNoComparados: noComparados,
        alJuezFueraDeLaCola: alJuezFuera,
        pasajesRecortados,
        corpusSinContar: criba.documentosEnElCorpus === null ? 1 : 0,
      }),
    };
  } catch (e) {
    console.error('[criba] al cerrar la criba en sombra: falló, el análisis sale sin ella:', e instanceof Error ? e.name : typeof e);
    return { contadores: { 'criba.fallo': 1 } };
  }
}
