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
 * Igual que aquélla, recomendación 'REVISAR' (un 'INDEXAR' afirma la ausencia de hallazgos, y esa ausencia no está
 * comprobada). A diferencia de aquélla, el resumen NO se sustituye: el aviso va delante y el resumen de lo encontrado
 * detrás. Si la etapa cortada es la síntesis, su resumen de reserva sale sin «Puede indexarse.» (`synthesize.ts`). Si además hubo un fallo de verdad, manda el aviso del fallo, que es el que explica
 * el reembolso: el resumen y la recomendación se quedan como los dejó `markIncompleteAnalysis`.
 *
 * Se aplica UNA vez, al final del análisis (`con-la-cuenta-del-corte.ts`), cuando ya han corrido todas las etapas.
 */
export function marcarLimiteDeLongitud(final: FinalAnalysis, limites: LimiteDeLongitud[]): FinalAnalysis {
  if (limites.length === 0) return final;
  const conLaLista: FinalAnalysis = { ...final, limitesDeLongitud: limites };
  if ((final.stageFailures?.length ?? 0) > 0) return conLaLista;

  const resumen = final.summary?.trim() ?? '';
  return {
    ...conLaLista,
    recommendation: 'REVISAR',
    summary: resumen ? `${AVISO_DEL_LIMITE} ${resumen}` : AVISO_DEL_LIMITE,
  };
}

/**
 * EL AVISO, DELANTE DEL RESUMEN DEL MODELO, QUE SE QUEDA COMO VENGA (arquitecto, 16/12/2026, 23:50). Sin el nombre interno
 * de la etapa, que va en `limitesDeLongitud` y el usuario no ve. No promete que volver a analizar lo arregle. Se persiste
 * y se relee días después: «se ha cobrado» se lee bien entonces.
 */
export const AVISO_DEL_LIMITE =
  'Este análisis llegó a su límite de longitud. Lo que aparece aquí está comprobado, pero puede faltar algo que no ' +
  'cupo. Se ha cobrado como un análisis normal.';
