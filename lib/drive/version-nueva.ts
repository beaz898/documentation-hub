/**
 * ¿LO QUE TRAE DRIVE ES UNA VERSIÓN NUEVA? LO DECIDE EL TEXTO, NO LA FECHA (arquitecto, 29/12/2026, 16:14). La fecha sólo
 * decide si hace falta mirar el fichero: Google puede dar primero una atrasada y después la buena, y así una versión
 * descartada volvía a salir como nueva (`SQL_COLA_05`, caso B).
 *
 * Las huellas son la misma, `huellaDeLaVersion` (`huellas-de-las-versiones.ts`), sobre el texto entero: en lo que trae
 * Drive, en la fila activa, en la que espera y en lo descartado. Distingue las mayúsculas. LÍMITE CONOCIDO: no mira los
 * espacios ni los saltos de más, así que un cambio sólo de eso en Drive no actualiza el texto del corpus.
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
  /** El texto que ya se sirve, o el último que el usuario descartó. Con `retira`, la versión que esperaba ya no existe en
   *  Drive y se quita (`retirar-version-en-espera.ts`). */
  | { especie: 'sin_cambios'; igualA: 'activa' | 'descartada'; retira: boolean };

export interface HuellasDelDocumento {
  activa: string | null | undefined;
  descartada: string | null | undefined;
  enEspera: string | null | undefined;
}

export function decidirVersion(deDrive: string, h: HuellasDelDocumento): DecisionDeVersion {
  if (h.enEspera && deDrive === h.enEspera) return { especie: 'la_que_espera' };
  // Una fila en espera con el MISMO texto que la activa no es otra versión: es un reindexado a medias (`reparar.ts`).
  // Quitarla podría dejar el documento sin vectores.
  const retira = Boolean(h.enEspera) && h.enEspera !== h.activa;
  if (deDrive === h.activa) return { especie: 'sin_cambios', igualA: 'activa', retira };
  if (deDrive === h.descartada) return { especie: 'sin_cambios', igualA: 'descartada', retira };
  return { especie: 'nueva' };
}
