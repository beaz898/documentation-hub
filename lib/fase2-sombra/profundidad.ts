import { parseVectorId } from '@/lib/pinecone/vectors';

/**
 * LA PROFUNDIDAD: A QUÉ PUESTO DE CADA CONSULTA DE NOR-10 APARECE UN DOCUMENTO, SIN MODELO (arquitecto, 20/12/2026, 20:15
 * punto c y 20:40 punto 3). Pura: recibe los matches crudos de cada consulta, sólo ids y parecidos, y los ordena.
 *
 * ⚠️ LA BÚSQUEDA DEL RÁPIDO SE REPITE CON EL VECTOR GUARDADO, SIN VOLVER A EMBEBER. Las consultas del rápido son los
 * textos de sus trozos guardados (`app/api/analyze-v2/route.ts:421` y `:597-599`), embebidos como `'passage'`
 * (`lib/analysis/retrieval.ts:318` → `generateEmbeddingsConSello` → `planDeEmbedding('indexacion')`), igual que el índice
 * (`app/api/ingest/route.ts:263-264`). Así que el vector del trozo i en Pinecone ES la consulta i. Lo dijo el arquitecto
 * a las 20:40; Code había dicho lo contrario a las 20:04, y se equivocó. El control de los 25 primeros lo comprueba.
 *
 * ⚠️ LAS DOS HIPÓTESIS SOBRE LOS PROPIOS. El rápido pidió 25 y quitó DESPUÉS los trozos del propio documento
 * (`criba-de-matches.ts`, paso 2). Si los vectores de NOR-10 ya estaban en el índice al analizar, ocuparon puestos de
 * esos 25 («con_propios»); si se indexó después, no («sin_propios»). No se sabe desde aquí: la ruta prueba las dos y sólo
 * da profundidades con la que reproduce las 67 consultas.
 */

export type Hipotesis = 'con_propios' | 'sin_propios';
export const HIPOTESIS: readonly Hipotesis[] = ['con_propios', 'sin_propios'];
export const TOP_K_DEL_RAPIDO = 25;
/** La tolerancia del parecido al comparar con lo guardado: cuatro decimales. */
export const TOLERANCIA = 0.0001;

export interface MatchCrudo { id: string; score?: number }
export interface Trozo { documentId: string; trozo: number; generacion: number; score: number }

/** Los matches como trozos, en el orden de Pinecone (de más a menos parecido). Un id que no se entiende, o sin parecido, fuera. */
export function comoTrozos(crudos: readonly MatchCrudo[]): Trozo[] {
  return crudos.flatMap(m => {
    const p = parseVectorId(m.id);
    return p && typeof m.score === 'number' ? [{ documentId: p.documentId, trozo: p.chunkIndex, generacion: p.generation, score: m.score }] : [];
  });
}

/** La lista de la que el rápido tomó sus 25, según la hipótesis: con los propios dentro o sin ellos. */
export function listaDeLaHipotesis(trozos: readonly Trozo[], propio: string, h: Hipotesis): Trozo[] {
  return h === 'con_propios' ? [...trozos] : trozos.filter(t => t.documentId !== propio);
}

/** Lo que la criba se queda de una lista: sin el propio, con fila viva y de la generación activa; el mejor trozo por documento. */
export function pasajesDeLaLista(lista: readonly Trozo[], propio: string, generaciones: ReadonlyMap<string, number>): Trozo[] {
  const mejor = new Map<string, Trozo>();
  for (const t of lista) {
    if (t.documentId === propio || generaciones.get(t.documentId) !== t.generacion) continue;
    if (!mejor.has(t.documentId)) mejor.set(t.documentId, t);
  }
  return [...mejor.values()];
}

export interface PasajeGuardado { documentId: string; trozo: number; score: number }

/**
 * ¿Reproducen los 25 primeros de la lista lo que guardó el rápido en esa consulta? Cuántos documentos distintos encontró
 * (`documentosPorConsulta`), y, de los que tienen pasajes guardados (la criba no se los guarda a todos), el mismo trozo
 * con el mismo parecido; y ninguno de ésos de más.
 */
export function reproduce(
  lista: readonly Trozo[], propio: string, generaciones: ReadonlyMap<string, number>,
  guardados: readonly PasajeGuardado[], conPasajes: ReadonlySet<string>, documentosEnLaConsulta: number,
): boolean {
  const calculados = pasajesDeLaLista(lista.slice(0, TOP_K_DEL_RAPIDO), propio, generaciones);
  if (calculados.length !== documentosEnLaConsulta) return false;
  const deLosGuardados = calculados.filter(c => conPasajes.has(c.documentId));
  if (deLosGuardados.length !== guardados.length) return false;
  const porDoc = new Map(deLosGuardados.map(c => [c.documentId, c]));
  return guardados.every(g => {
    const c = porDoc.get(g.documentId);
    return c !== undefined && c.trozo === g.trozo && Math.abs(c.score - g.score) <= TOLERANCIA;
  });
}

export interface ProfundidadEnUnaConsulta {
  consulta: number;
  /** Puesto (desde 1) del primer trozo vivo del documento en la lista de la hipótesis; null si no aparece en todo el índice. */
  puesto: number | null;
  trozo: number | null;
  score: number | null;
  /** El parecido del puesto 25 de esa lista: lo que había que superar para entrar. */
  delPuesto25: number | null;
}

export function profundidadEnLaLista(
  consulta: number, lista: readonly Trozo[], documentId: string, generaciones: ReadonlyMap<string, number>,
): ProfundidadEnUnaConsulta {
  const i = lista.findIndex(t => t.documentId === documentId && generaciones.get(t.documentId) === t.generacion);
  const t = i >= 0 ? lista[i] : null;
  return {
    consulta, puesto: i >= 0 ? i + 1 : null, trozo: t?.trozo ?? null, score: t?.score ?? null,
    delPuesto25: lista.length >= TOP_K_DEL_RAPIDO ? lista[TOP_K_DEL_RAPIDO - 1].score : null,
  };
}

export interface ConsultaBuscada { consulta: number; trozos: Trozo[] }

export interface ControlDeLaHipotesis { hipotesis: Hipotesis; reproducidas: number; de: number; primerasQueNo: number[] }

/**
 * El control positivo de las dos hipótesis, sobre TODAS las consultas. La elegida es la única que reproduce todas; si las
 * dos, o ninguna, no hay elegida y no se dan profundidades (con las dos a la vez no se sabría qué lista usar).
 */
export function controlDeLasHipotesis(args: {
  buscadas: readonly ConsultaBuscada[]; propio: string; generaciones: ReadonlyMap<string, number>;
  guardadosPorConsulta: ReadonlyMap<number, readonly PasajeGuardado[]>; conPasajes: ReadonlySet<string>;
  documentosPorConsulta: readonly number[];
}): { controles: ControlDeLaHipotesis[]; elegida: Hipotesis | null } {
  const controles = HIPOTESIS.map(hipotesis => {
    const noReproducen = args.buscadas.filter(b => !reproduce(
      listaDeLaHipotesis(b.trozos, args.propio, hipotesis), args.propio, args.generaciones,
      args.guardadosPorConsulta.get(b.consulta) ?? [], args.conPasajes, args.documentosPorConsulta[b.consulta] ?? -1,
    )).map(b => b.consulta);
    return { hipotesis, reproducidas: args.buscadas.length - noReproducen.length, de: args.buscadas.length, primerasQueNo: noReproducen.slice(0, 10) };
  });
  const buenas = controles.filter(c => c.reproducidas === c.de);
  return { controles, elegida: buenas.length === 1 ? buenas[0].hipotesis : null };
}

/** La mejor de un documento entre todas las consultas: el puesto más alto; empate, el mayor parecido. */
export function laMejor(ps: readonly ProfundidadEnUnaConsulta[]): ProfundidadEnUnaConsulta | null {
  const con = ps.filter(p => p.puesto !== null);
  if (con.length === 0) return null;
  return con.reduce((a, b) => ((b.puesto as number) < (a.puesto as number) || (b.puesto === a.puesto && (b.score as number) > (a.score as number)) ? b : a));
}
