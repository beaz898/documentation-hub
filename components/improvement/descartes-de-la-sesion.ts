import type { Problem } from './problems';

/**
 * Genera huella para una discrepancia/duplicidad descartada.
 * Combina texto del documento nuevo + nombre del documento del corpus.
 * Debe coincidir con makeDiscrepancyFingerprint en double-check.ts.
 */
export function makeDiscrepancyFingerprint(newDocSays: string, existingDocument: string): string {
  const textNorm = newDocSays
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.,;:!?""''«»()[\]{}]/g, '')
    .trim()
    .slice(0, 80);
  const docNorm = existingDocument.toLowerCase().trim();
  return `${docNorm}|${textNorm}`;
}

/**
 * Marca problemas como dismissed si su huella está en la memoria de descartados.
 */
export function applyDismissedState(problems: Problem[], dismissed: Set<string>): Problem[] {
  if (dismissed.size === 0) return problems;
  return problems.map(p => {
    if (p.textRef && p.relatedDoc) {
      const fp = makeDiscrepancyFingerprint(p.textRef, p.relatedDoc);
      if (dismissed.has(fp)) {
        return { ...p, dismissed: true };
      }
    }
    return p;
  });
}

/**
 * QUIÉN DICE QUÉ ESTÁ DESCARTADO tras un reanálisis (director, 07/12/2026).
 *
 * Si el cuerpo llevó `documentoDeLosDescartes` (el rápido del modal de la bandeja, `cuerpoDelModo`), el servidor ya
 * marcó con los descartes GUARDADOS (por la huella y por tramo) y la pantalla enseña su `dismissed` tal cual: la
 * memoria de sesión no lo contradice. El caso: «Restaurar» borra la huella de sesión de la cita que se restaura, y la
 * del descarte original (otra cita de la misma frase) se quedaba y volvía a tachar lo que el servidor daba por activo.
 *
 * Sin ese campo (la subida del chat, que no tiene descartes guardados todavía, y el exhaustivo), la memoria de sesión
 * es la única que hay, y marca como siempre.
 */
export function marcarDescartes(
  problemas: Problem[],
  a: { cuerpo: { documentoDeLosDescartes?: string }; sesion: Set<string> },
): Problem[] {
  return a.cuerpo.documentoDeLosDescartes ? problemas : applyDismissedState(problemas, a.sesion);
}
