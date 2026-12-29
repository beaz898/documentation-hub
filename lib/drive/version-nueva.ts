/**
 * ¿LO QUE TRAE DRIVE ES UNA VERSIÓN NUEVA? LO DECIDE EL TEXTO, NO LA FECHA (arquitecto, 29/12/2026, 16:14). La fecha sólo
 * decide si hace falta mirar el fichero: Google puede dar primero una atrasada y después la buena, y así una versión
 * descartada volvía a salir como nueva (`SQL_COLA_05`, caso B).
 *
 * Las huellas son la misma: `generateContentHash(stripSegmentationMarkers(texto))` sobre el texto entero, en la
 * sincronización, en la fila activa y en la que espera. LÍMITE CONOCIDO: esa huella no mira mayúsculas ni espacios de más,
 * así que un cambio sólo de forma en Drive no actualiza el texto del corpus.
 *
 * LA DIRECCIÓN PELIGROSA es decir «sin cambios» de un texto que sí ha cambiado: el corpus se quedaría viejo sin avisar. Por
 * eso una huella que falta no se parece a ninguna.
 *
 * Vale para los documentos ya analizados: los pendientes se sobrescriben en su sitio, como siempre.
 */
export type DecisionDeVersion =
  /** Otro texto: se guarda como versión en espera (y sustituye a la que hubiera). */
  | { especie: 'nueva' }
  /** El mismo texto que ya espera: se queda como está, con su análisis (F-16 Q2). */
  | { especie: 'la_que_espera' }
  /** El texto que ya se sirve, o el último que el usuario descartó. */
  | { especie: 'sin_cambios'; igualA: 'activa' | 'descartada' };

export interface HuellasDelDocumento {
  activa: string | null | undefined;
  descartada: string | null | undefined;
  enEspera: string | null | undefined;
}

export function decidirVersion(deDrive: string, h: HuellasDelDocumento): DecisionDeVersion {
  if (h.enEspera) return deDrive === h.enEspera ? { especie: 'la_que_espera' } : { especie: 'nueva' };
  if (deDrive === h.activa) return { especie: 'sin_cambios', igualA: 'activa' };
  if (deDrive === h.descartada) return { especie: 'sin_cambios', igualA: 'descartada' };
  return { especie: 'nueva' };
}
