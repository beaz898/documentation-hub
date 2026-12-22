import type { ReviewAnalysisSummary } from '@/hooks/review/useReviewList';
import { fraseDeLaCola } from '@/lib/analysis/frase-de-la-cola';
import { colaPendiente } from '@/lib/analysis/puerta-de-la-cola';

/**
 * Fase 2b de los grupos (director, 09/12/2026): la cifra de contradicciones es la del servidor por problema y sin lo
 * descartado (`counts.problems`, `cuenta-de-problemas.ts`). Si no viene —servidor anterior, o análisis sin detalle—,
 * la de siempre (`contradictions_found`, que lo cuenta todo). La usan las dos líneas de la fila (aquí desde 4b).
 */
export function textoDeContradicciones(c: ReviewAnalysisSummary['counts']): string | null {
  const n = c.problems ?? c.contradictions;
  return n > 0 ? `${n} ${n === 1 ? 'contradicción' : 'contradicciones'}` : null;
}

/**
 * EL TEXTO DE UNA VERSIÓN NUEVA QUE EL PORTERO NO ACTIVÓ, en la fila de la bandeja (commit 4b; arquitecto, 22/12/2026,
 * 09:00, punto 2.1, y 14:45, punto 3.1). Dice POR QUÉ no se activó, leído del análisis guardado:
 *   · sólo porque quedan documentos con indicios sin comparar: «Versión nueva sin activar: <frase de la cola>»;
 *   · con hallazgos de corpus: «Versión nueva con hallazgos: <hallazgos>», y si además quedan, « · <frase de la cola>».
 * Hasta 4b decía «con hallazgos» también cuando la retenía sólo la cola.
 *
 * «Hay hallazgos» es el criterio del portero sobre lo que la fila tiene: contradicciones (por problema y sin lo descartado,
 * como el resto de la fila), duplicados, solapamientos o una recomendación que no sea INDEXAR. El estilo no frena una
 * versión (F-4-rev), así que no cuenta. Si se retuvo sólo por la recomendación, sale el texto de siempre.
 */
export function hallazgosDeCorpus(a: ReviewAnalysisSummary): string[] {
  const c = a.counts;
  const partes: string[] = [];
  const contradicciones = textoDeContradicciones(c);
  if (contradicciones) partes.push(contradicciones);
  if (c.duplicates > 0) partes.push(`${c.duplicates} duplicado${c.duplicates === 1 ? '' : 's'}`);
  if (c.overlaps > 0) partes.push(`${c.overlaps} solapamiento${c.overlaps === 1 ? '' : 's'}`);
  return partes;
}

export function textoDeLaVersionRetenida(a: ReviewAnalysisSummary): string {
  const partes = hallazgosDeCorpus(a);
  const frase = a.cola && colaPendiente({ cola: a.cola }) ? fraseDeLaCola(a.cola) : null;
  if (frase && partes.length === 0 && a.recommendation === 'INDEXAR') return `Versión nueva sin activar: ${frase}`;
  const hallazgos = partes.length > 0 ? partes.join(' · ') : 'hallazgos en el corpus';
  return `Versión nueva con hallazgos: ${hallazgos}${frase ? ` · ${frase}` : ''}`;
}
