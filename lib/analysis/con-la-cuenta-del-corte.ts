import { conCuentasDelCorte, interruptorDelCorte } from '@/lib/llm/corte-por-tokens';
import { mergeCounters } from './counters';
import { contadoresDelCorte } from './contadores-del-corte';
import { marcarLimiteDeLongitud } from './limite-de-longitud';
import type { FinalAnalysis } from './types';

/**
 * Abre la cuenta del corte por `max_tokens` para un análisis (rápido o exhaustivo) y, con el interruptor encendido,
 * deja sus contadores en `pipelineCounters` y pone la marca «límite de longitud» si alguna etapa llegó a él
 * (`limite-de-longitud.ts`). Apagado, el análisis sale tal cual (`contadores-del-corte.ts`).
 * Fichero aparte para que `counters.ts` y `contadores-del-corte.ts` no se importen en círculo.
 */
export async function conLaCuentaDelCorte(fn: () => Promise<FinalAnalysis>): Promise<FinalAnalysis> {
  const { resultado, cuentas } = await conCuentasDelCorte(fn);
  if (!interruptorDelCorte()) return resultado;
  const marcado = marcarLimiteDeLongitud(resultado, cuentas.limites);
  return { ...marcado, pipelineCounters: mergeCounters(marcado.pipelineCounters, contadoresDelCorte(cuentas)) };
}
