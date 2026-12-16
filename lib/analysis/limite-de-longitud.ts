import type { LimiteDeLongitud } from '@/lib/llm/corte-por-tokens';
import type { FinalAnalysis } from './types';

/**
 * LA MARCA «LÍMITE DE LONGITUD» (director, 16/12/2026, 22:29; arquitecto, 22:40). Un corte por `max_tokens` es un
 * límite alcanzado, no un fallo nuestro: SE COBRA. El análisis conserva lo encontrado y avisa de que puede faltar algo.
 *
 * ES LA GEMELA DE `markIncompleteAnalysis` (synthesize.ts) SIN SU REEMBOLSO. El reembolso no lo decide aquella función:
 * lo decide quien lee `stageFailures` no vacío (`app/api/analyze-v2/route.ts`, `worker/src/index.ts`). Por eso esta
 * marca escribe en un campo propio, `limitesDeLongitud`, y nunca en `stageFailures`.
 *
 * Igual que aquélla: recomendación 'REVISAR' (un 'INDEXAR' afirma la ausencia de hallazgos, y esa ausencia no está
 * comprobada) y el resumen lo dice. Si además hubo un fallo de verdad, manda el aviso del fallo, que es el que explica
 * el reembolso: el resumen y la recomendación se quedan como los dejó `markIncompleteAnalysis`.
 *
 * Se aplica UNA vez, al final del análisis (`con-la-cuenta-del-corte.ts`), cuando ya han corrido todas las etapas.
 */
export function marcarLimiteDeLongitud(final: FinalAnalysis, limites: LimiteDeLongitud[]): FinalAnalysis {
  if (limites.length === 0) return final;
  const conLaLista: FinalAnalysis = { ...final, limitesDeLongitud: limites };
  if ((final.stageFailures?.length ?? 0) > 0) return conLaLista;

  const etapas = [...new Set(limites.map(l => l.stage))].join(', ');
  return {
    ...conLaLista,
    recommendation: 'REVISAR',
    // En PASADO, como el de `markIncompleteAnalysis`: se persiste y se relee días después.
    summary:
      `El análisis llegó a su límite de longitud (${etapas}): lo que aparece aquí está comprobado, ` +
      `pero puede faltar algo que no cupo. Se cobró como un análisis normal.`,
  };
}
