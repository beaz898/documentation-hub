/**
 * LOS DOS REANÁLISIS DE «MEJORAR CON IA» (director, 07/12/2026): el RÁPIDO, como principal, y el EXHAUSTIVO, que se
 * queda como estaba (su cuerpo, su cobro y su reembolso no cambian). Los dos sobre el texto del editor.
 *
 * Lo único que separa sus cuerpos vive aquí:
 *   · `exhaustive`, que elige el motor y el precio (5 o 30 créditos, `CREDIT_COSTS`);
 *   · `documentoDeLosDescartes`, sólo en el rápido y sólo si el modal revisa un documento de la bandeja: sin él el
 *     rápido no aplicaría ningún descarte guardado (`resolverDocumentoDeLosDescartes`, `lib/analysis/sujetos.ts`). El
 *     exhaustivo no lo lee, y no se le manda para que su cuerpo siga siendo el de siempre.
 */
/** 'seguir' (4c-2, 23/12/2026): un rápido con la marca y la huella del último análisis; el servidor las comprueba antes de cobrar. */
export type ModoDelReanalisis = 'rapido' | 'exhaustivo' | 'seguir';

export function cuerpoDelModo(
  modo: ModoDelReanalisis,
  reviewedDocumentId: string | undefined,
  huellaDelAnalizado: string | null = null,
): { exhaustive: boolean; documentoDeLosDescartes?: string; seguirComparando?: true; huellaDelAnalizado?: string } {
  if (modo === 'exhaustivo') return { exhaustive: true };
  if (modo === 'seguir') return { exhaustive: false, seguirComparando: true, ...(huellaDelAnalizado ? { huellaDelAnalizado } : {}) };
  return reviewedDocumentId ? { exhaustive: false, documentoDeLosDescartes: reviewedDocumentId } : { exhaustive: false };
}
