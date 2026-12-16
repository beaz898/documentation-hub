import { conCuentasDelCorte, interruptorDelCorte } from '@/lib/llm/corte-por-tokens';
import { mergeCounters } from './counters';
import { contadoresDelCorte } from './contadores-del-corte';
import type { FinalAnalysis } from './types';

/**
 * Abre la cuenta del corte por `max_tokens` para un análisis (rápido o exhaustivo) y, con el interruptor encendido,
 * deja sus contadores en `pipelineCounters`. Apagado, el análisis sale tal cual (`contadores-del-corte.ts`).
 * Fichero aparte para que `counters.ts` y `contadores-del-corte.ts` no se importen en círculo.
 */
export async function conLaCuentaDelCorte(fn: () => Promise<FinalAnalysis>): Promise<FinalAnalysis> {
  const { resultado, cuentas } = await conCuentasDelCorte(fn);
  if (!interruptorDelCorte()) return resultado;
  return { ...resultado, pipelineCounters: mergeCounters(resultado.pipelineCounters, contadoresDelCorte(cuentas)) };
}
