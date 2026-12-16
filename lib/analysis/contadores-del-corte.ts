import type { CuentasDelCorte } from '@/lib/llm/corte-por-tokens';
import type { PipelineCounters } from './counters';

/**
 * LOS CONTADORES DEL CORTE POR `max_tokens` (16/12/2026; `lib/llm/corte-por-tokens.ts`). Su contrato, en
 * claude/Contrato_Contadores.md. Van aparte de `counters.ts` por el mismo motivo que los del árbitro; el catálogo los
 * incluye. Se emiten SÓLO con el interruptor encendido, y entonces todos, también a cero: apagado, el análisis sale
 * igual que el de la etiqueta `rapido-estable-2026-12-16`, sin claves nuevas.
 *   · `averia.respuesta_cortada_<etapa>`: respuestas que la API terminó por `max_tokens`, por etapa. Una avería, no una
 *     decisión (cláusula 2). `_otra` recoge cualquier etapa fuera de las seis, que dentro del análisis no debería haber.
 *   · `juez.continuacion_*`: lo que pasó tras un corte del juez. `lanzada` = `completa` + `cortada` + `por_tiempo` +
 *     `fallida`; `sin_tiempo`, las que no se lanzaron. `sin_tiempo`, `cortada` y `por_tiempo` son LÍMITES (se cobra,
 *     `limite-de-longitud.ts`); `fallida`, un fallo de verdad (se devuelve, como hoy); `repetidas_quitadas`, entradas de la continuación que ya estaban (`hashCitationPair` o idénticas).
 * Sólo cuentas: ningún texto del cliente, ningún id.
 */
export const CONTADORES_DEL_CORTE = [
  'averia.respuesta_cortada_juez', 'averia.respuesta_cortada_rerank', 'averia.respuesta_cortada_verificador',
  'averia.respuesta_cortada_sintesis', 'averia.respuesta_cortada_double_check', 'averia.respuesta_cortada_estilo',
  'averia.respuesta_cortada_otra',
  'juez.continuacion_lanzada', 'juez.continuacion_completa', 'juez.continuacion_sin_tiempo', 'juez.continuacion_cortada',
  'juez.continuacion_por_tiempo', 'juez.continuacion_fallida',
  'juez.continuacion_repetidas_quitadas',
] as const;

const ETAPAS_CON_NOMBRE = ['juez', 'rerank', 'verificador', 'sintesis', 'double_check', 'estilo'] as const;

export function contadoresDelCorte(c: CuentasDelCorte): PipelineCounters {
  let otra = 0;
  for (const [etapa, n] of Object.entries(c.cortadas)) {
    if (!(ETAPAS_CON_NOMBRE as readonly string[]).includes(etapa)) otra += n ?? 0;
  }
  return {
    'averia.respuesta_cortada_juez': c.cortadas.juez ?? 0,
    'averia.respuesta_cortada_rerank': c.cortadas.rerank ?? 0,
    'averia.respuesta_cortada_verificador': c.cortadas.verificador ?? 0,
    'averia.respuesta_cortada_sintesis': c.cortadas.sintesis ?? 0,
    'averia.respuesta_cortada_double_check': c.cortadas.double_check ?? 0,
    'averia.respuesta_cortada_estilo': c.cortadas.estilo ?? 0,
    'averia.respuesta_cortada_otra': otra,
    'juez.continuacion_lanzada': c.continuacion.lanzada,
    'juez.continuacion_completa': c.continuacion.completa,
    'juez.continuacion_sin_tiempo': c.continuacion.sin_tiempo,
    'juez.continuacion_cortada': c.continuacion.cortada,
    'juez.continuacion_por_tiempo': c.continuacion.por_tiempo,
    'juez.continuacion_fallida': c.continuacion.fallida,
    'juez.continuacion_repetidas_quitadas': c.continuacion.repetida_quitada,
  };
}
