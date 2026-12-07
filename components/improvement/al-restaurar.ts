import type { Problem } from './problems';

/**
 * LO QUE «RESTAURAR» AÑADE AL CUERPO DE `/api/findings/dismiss` (director, 07/12/2026): las huellas de todos los
 * descartes guardados que reconocen el hallazgo, que trajo el servidor. Así el servidor los borra todos, y lo restaurado
 * no vuelve tachado en el siguiente análisis aunque se hubiera tachado por tramo.
 *
 * Sólo al RESTAURAR, y sólo si el hallazgo las trae: al descartar no se mandan (el servidor guarda la huella de las
 * citas, como hoy), y sin ellas el cuerpo es el de siempre.
 */
export function alRestaurar(
  p: Pick<Problem, 'descartesQueLoReconocen'>,
  descartando: boolean,
): { descartesQueLoReconocen?: string[] } {
  if (descartando || !p.descartesQueLoReconocen || p.descartesQueLoReconocen.length === 0) return {};
  return { descartesQueLoReconocen: p.descartesQueLoReconocen };
}
