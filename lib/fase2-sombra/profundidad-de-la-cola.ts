import { laMejor, pasajesDeLaLista, profundidadEnLaLista, type ProfundidadEnUnaConsulta, type Trozo } from './profundidad';

/**
 * M CON 25, 50 Y 100 RESULTADOS POR CONSULTA, Y QUIÉN OCUPA LOS HUECOS (arquitecto, 21/12/2026, 18:05 punto 4a y 18:30
 * punto 3). Puro. Recibe, por consulta, la lista ENTERA de Pinecone ya ordenada (la de la hipótesis que reprodujo el
 * rápido, `./profundidad.ts`) y cuenta qué documentos habría traído la búsqueda con otro número de resultados.
 *
 * M ES LA UNIÓN: un documento entra en la cola si tiene un pasaje en los K primeros de ALGUNA consulta, quitados el propio
 * y los de otra generación (`pasajesDeLaLista`, el mismo filtro que reproduce el rápido). El control de la ruta comprueba
 * que con K = 25 sale exactamente la cola guardada.
 *
 * `quitar` simula un índice sin esos documentos: se quitan de la lista ANTES de cortar, como si no estuvieran (la
 * pregunta del 20/12, cuando NOR-10 no estaba en el corpus).
 */

export const PROFUNDIDADES = [25, 50, 100] as const;

export interface ListaDeUnaConsulta { consulta: number; lista: readonly Trozo[] }

const sin = (lista: readonly Trozo[], quitar: ReadonlySet<string>) =>
  quitar.size === 0 ? lista : lista.filter(t => !quitar.has(t.documentId));

/** Los documentos que trae la búsqueda con `k` resultados por consulta, por orden de aparición (consulta y puesto). */
export function documentosConK(
  listas: readonly ListaDeUnaConsulta[], k: number, propio: string, generaciones: ReadonlyMap<string, number>,
  quitar: ReadonlySet<string> = new Set(),
): string[] {
  const vistos = new Set<string>();
  for (const l of listas) {
    for (const p of pasajesDeLaLista(sin(l.lista, quitar).slice(0, k), propio, generaciones)) vistos.add(p.documentId);
  }
  return [...vistos];
}

/** EL CONTROL DE M: con 25 tienen que salir exactamente los documentos de la cola guardada, ni uno más ni uno menos. */
export function controlDeM(calculados: readonly string[], guardados: ReadonlySet<string>) {
  return {
    guardada: guardados.size, calculada: calculados.length,
    reproduce: calculados.length === guardados.size && calculados.every(id => guardados.has(id)),
  };
}

export interface Ocupante { documentId: string; trozos: number; deOtraGeneracion: number }

/** Quién ocupa los `k` primeros puestos de una lista: trozos por documento, el propio incluido (es lo que se mide). */
export function ocupantes(lista: readonly Trozo[], k: number, generaciones: ReadonlyMap<string, number>): Ocupante[] {
  const porDoc = new Map<string, Ocupante>();
  for (const t of lista.slice(0, k)) {
    const o = porDoc.get(t.documentId) ?? { documentId: t.documentId, trozos: 0, deOtraGeneracion: 0 };
    o.trozos++;
    if (generaciones.get(t.documentId) !== t.generacion) o.deOtraGeneracion++;
    porDoc.set(t.documentId, o);
  }
  return [...porDoc.values()].sort((a, b) => b.trozos - a.trozos || (a.documentId < b.documentId ? -1 : a.documentId > b.documentId ? 1 : 0));
}

export interface ElHueco {
  documentId: string;
  /** La consulta donde el documento sale más arriba, con su puesto en la lista entera; null si no sale en ninguna. */
  mejor: ProfundidadEnUnaConsulta | null;
  /** En esa consulta, el parecido del puesto `k`: lo que había que superar para entrar. */
  delPuestoK: number | null;
  /** En esa consulta, quién ocupa los `k` primeros. */
  ocupantes: Ocupante[];
}

/** Dónde se quedó un documento que no entró con `k`, y quién ocupaba su sitio. */
export function elHueco(
  listas: readonly ListaDeUnaConsulta[], documentId: string, k: number, generaciones: ReadonlyMap<string, number>,
): ElHueco {
  const mejor = laMejor(listas.map(l => profundidadEnLaLista(l.consulta, l.lista, documentId, generaciones)));
  if (mejor === null) return { documentId, mejor: null, delPuestoK: null, ocupantes: [] };
  const lista = listas.find(l => l.consulta === mejor.consulta)?.lista ?? [];
  return { documentId, mejor, delPuestoK: lista.length >= k ? lista[k - 1].score : null, ocupantes: ocupantes(lista, k, generaciones) };
}
