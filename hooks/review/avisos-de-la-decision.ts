/**
 * Lo que dice la bandeja cuando una versión nueva se activa o se descarta A MANO (arquitecto, 29/12/2026, 12:07, punto 3):
 * hasta el 30/12 la ventana se cerraba sin decir nada. Sólo se dicen después de que el servidor conteste que sí.
 */
export const mensajeDeActivadaAMano = (name: string): string =>
  `La versión nueva de «${name}» se ha activado. El chat ya responde con ella.`;

export const mensajeDeDescartada = (name: string): string =>
  `La versión nueva de «${name}» se ha descartado. El chat sigue respondiendo con la anterior.`;
