import type { PipelineCounters } from './counters';

/**
 * LOS CONTADORES DE LA CRIBA EN SOMBRA (17/12/2026; `criba-en-sombra.ts`). Su contrato, en
 * claude/Contrato_Contadores.md. Van aparte de `counters.ts` por el mismo motivo que los del árbitro y los del corte;
 * el catálogo los incluye. Se emiten SÓLO con `ANALYSIS_CRIBA_SOMBRA=1` y sólo en el rápido; entonces los cinco
 * primeros van siempre, también a cero, y `criba.fallo` va solo (1) si la criba no se pudo calcular o cerrar.
 *   · `criba.documentos_con_indicios`: documentos con al menos un pasaje en alguna consulta de la pasada.
 *   · `criba.con_indicios_no_comparados`: de ésos, los que no llegaron al juez.
 *   · `criba.al_juez_fuera_de_la_cola`: documentos que llegaron al juez y no están en la cola. ESPERADO CERO: el
 *     juez sólo ve candidatos de la recuperación, y la cola sale de las mismas consultas.
 *   · `criba.pasajes_recortados` (v2): documentos de la cola guardada que se quedan sin `pasajes` por el tope de
 *     pasajes de la pasada (`TOPE_DE_PASAJES_GUARDADOS`).
 *   · `criba.corpus_sin_contar` (v2): 1 si no se pudo contar el corpus (`documentosEnElCorpus` va null).
 * El tiempo de la búsqueda NO es un contador (es una magnitud; cláusula 2): va en `analysis.criba.msBusqueda`.
 * Sólo cuentas: ningún texto del cliente, ningún id.
 */
export const CONTADORES_DE_LA_CRIBA = [
  'criba.documentos_con_indicios',
  'criba.con_indicios_no_comparados',
  'criba.al_juez_fuera_de_la_cola',
  'criba.pasajes_recortados',
  'criba.corpus_sin_contar',
  'criba.fallo',
] as const;

export function contadoresDeLaCriba(c: {
  documentosConIndicios: number;
  conIndiciosNoComparados: number;
  alJuezFueraDeLaCola: number;
  pasajesRecortados: number;
  corpusSinContar: number;
}): PipelineCounters {
  return {
    'criba.documentos_con_indicios': c.documentosConIndicios,
    'criba.con_indicios_no_comparados': c.conIndiciosNoComparados,
    'criba.al_juez_fuera_de_la_cola': c.alJuezFueraDeLaCola,
    'criba.pasajes_recortados': c.pasajesRecortados,
    'criba.corpus_sin_contar': c.corpusSinContar,
  };
}
