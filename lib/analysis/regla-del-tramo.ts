import { normalize } from './normalize';
import type { Aparicion } from './ubicar-cita';

/**
 * LA REGLA DEL 40 %, EN UN SOLO SITIO (arquitecto, 07/12/2026: «la regla sale a una pieza común; no se escribe dos
 * veces»). La usan los dos que preguntan si dos hallazgos son el mismo: el reconocimiento de un descarte por tramo
 * (`descarte-por-tramo.ts`) y la memoria del rápido (`memoria-de-hallazgos.ts`). Ninguno la recalcula.
 *
 * LA REGLA DEL DIRECTOR, la de `SQL_CHG_07` (04/12): en cada lado, caracteres compartidos / longitud de la cita MÁS
 * CORTA, sobre el texto normalizado (`normalize`, la de la puerta de citas); es el mismo hallazgo si llega al 40 % EN
 * LOS DOS LADOS, o si las dos citas son iguales en los dos lados. Cita mínima, 40 caracteres normalizados: por debajo,
 * el 40 % no vale (dos citas cortas pueden «compartir» por azar), pero dos citas iguales sí.
 * «Caracteres compartidos» es el solape de la MEJOR pareja de apariciones de las dos citas en el mismo texto.
 */
export const UMBRAL_DEL_TRAMO = 0.4;
export const CITA_MINIMA_DEL_TRAMO = 40;
/**
 * LAS CITAS CORTAS EN LOS GRUPOS (director, 10/12/2026, opción B; NOR-11: «ubicado en la clínica de Chamberí», 33).
 * SÓLO PARA AGRUPAR, nunca para la identidad (`esElMismo` sigue exigiendo la cita mínima de 40). Una cita de 20 a 39
 * caracteres normalizados une su lado si está ENTERA dentro de la otra cita, en el mismo sitio del mismo documento: la
 * misma frase recortada, no un parecido. Por debajo de 20, la tarjeta sigue suelta. El 20 es el suelo que ya usa la
 * regla de casos de las consultas (`SQL_34_06`: cita de 20 o más).
 */
export const CITA_MINIMA_DE_LOS_GRUPOS = 20;

export interface LadoComparado { porcentaje: number; igual: boolean; corta: number }

/** Un lado: las apariciones de cada cita en el MISMO texto, y sus dos citas. */
export function compararLado(
  a: { apariciones: readonly Aparicion[]; cita: string },
  b: { apariciones: readonly Aparicion[]; cita: string },
): LadoComparado {
  const na = normalize(a.cita);
  const nb = normalize(b.cita);
  const corta = Math.min(na.length, nb.length);
  let compartidos = 0;
  for (const x of a.apariciones) {
    for (const y of b.apariciones) {
      compartidos = Math.max(compartidos, Math.min(x.normalizado.fin, y.normalizado.fin) - Math.max(x.normalizado.inicio, y.normalizado.inicio));
    }
  }
  return { porcentaje: corta > 0 ? compartidos / corta : 0, igual: na === nb, corta };
}

/** Una cita, sola, ¿mide al menos la cita mínima? Por debajo, ningún lado suyo puede llegar (los grupos la dejan sola). */
export function alcanzaLaCitaMinima(cita: string): boolean {
  return normalize(cita).length >= CITA_MINIMA_DEL_TRAMO;
}

/** Un lado llega: las dos citas miden al menos la cita mínima y comparten el 40 % de la más corta. Lo usa la identidad
 *  (los dos lados); los grupos, a través de `llegaElLadoDelGrupo` (alguno de los dos). */
export function llegaElLado(l: LadoComparado): boolean {
  return l.corta >= CITA_MINIMA_DEL_TRAMO && l.porcentaje >= UMBRAL_DEL_TRAMO;
}

/** Una cita, sola, ¿puede entrar en un grupo? (20 o más normalizados; por debajo, la tarjeta va suelta.) */
export function alcanzaLaCitaDelGrupo(cita: string): boolean {
  return normalize(cita).length >= CITA_MINIMA_DE_LOS_GRUPOS;
}

/** Un lado une dos tarjetas en un GRUPO: llega como en la identidad, o la más corta (20 o más) está entera dentro de la
 *  otra. «Entera dentro» es compartir el 100 % de la corta: las apariciones miden lo que la cita normalizada. */
export function llegaElLadoDelGrupo(l: LadoComparado): boolean {
  return llegaElLado(l) || (l.corta >= CITA_MINIMA_DE_LOS_GRUPOS && l.porcentaje >= 1);
}

/** Los dos lados comparados: ¿es el mismo hallazgo? */
export function esElMismo(nuevo: LadoComparado, existente: LadoComparado): boolean {
  if (nuevo.igual && existente.igual) return true;
  return llegaElLado(nuevo) && llegaElLado(existente);
}
