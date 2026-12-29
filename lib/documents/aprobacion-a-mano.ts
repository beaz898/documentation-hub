/**
 * ACTIVAR O DESCARTAR A MANO UNA VERSIÓN EN ESPERA (arquitecto, 23/12/2026, 09:45, punto 2, y 09:58, punto 3). El usuario
 * decide sobre lo que ve: la pantalla manda el id del análisis que enseña, y sólo se activa o se descarta si la versión en
 * espera sigue apuntando a ÉL (`document_staged.analysis_result_id`). La sincronización borra ese puntero al traer otra
 * versión, y un análisis nuevo lo cambia; en los dos casos, lo que se decidiría no es sobre lo que se ha revisado.
 *
 * Sin id no se hace nada: no se sabe qué ha visto el usuario. Es el caso de una pestaña abierta desde antes de este cambio;
 * en pantalla, los dos botones sólo salen en la ventana de decisión, que exige un análisis (`stagedDecided`,
 * `ReviewDocumentRow.tsx`).
 */
export type GestoSobreLaVersion = 'activar' | 'descartar';
export type DecisionAMano = { sigue: true } | { sigue: false; mensaje: string };

const NO_SE_HA: Record<GestoSobreLaVersion, string> = {
  activar: 'No se ha activado', descartar: 'No se ha descartado',
};

export const mensajeLlegoOtra = (g: GestoSobreLaVersion): string =>
  `Ha llegado una versión nueva mientras revisabas esta. ${NO_SE_HA[g]}: analízala.`;
export const mensajeSeAnalizoOtraVez = (g: GestoSobreLaVersion): string =>
  `Esta versión se ha vuelto a analizar mientras la revisabas. ${NO_SE_HA[g]}: ábrela otra vez para ver el análisis nuevo.`;
export const mensajeSinAnalisis = (g: GestoSobreLaVersion): string =>
  `${NO_SE_HA[g]}: recarga la página y vuelve a abrir el documento.`;

/** Se pide activar y ya no hay ninguna en espera: se descartó en otra pestaña, o Drive volvió atrás y la sincronización la
 *  retiró (arquitecto, 29/12/2026, 17:02). */
export const MENSAJE_YA_NO_ESPERA = 'Esta versión ya no está en espera. No se ha activado.';

/** El `errorType` del 409, el mismo en las dos rutas: la bandeja lo reconoce para cerrar la ventana y recargar. */
export const VERSION_NO_REVISADA = 'version_no_revisada';

/** PURA. `puntero`: el de la versión en espera; `analisisQueSeEnsena`: lo que manda la pantalla, sin comprobar. */
export function decisionAMano(gesto: GestoSobreLaVersion, puntero: string | null, analisisQueSeEnsena: unknown): DecisionAMano {
  if (typeof analisisQueSeEnsena !== 'string' || analisisQueSeEnsena === '') return { sigue: false, mensaje: mensajeSinAnalisis(gesto) };
  if (puntero === null) return { sigue: false, mensaje: mensajeLlegoOtra(gesto) };
  if (puntero !== analisisQueSeEnsena) return { sigue: false, mensaje: mensajeSeAnalizoOtraVez(gesto) };
  return { sigue: true };
}
