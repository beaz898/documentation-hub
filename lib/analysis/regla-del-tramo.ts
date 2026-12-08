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

/** Un lado llega: las dos citas miden al menos la cita mínima y comparten el 40 % de la más corta. Lo usan la
 *  identidad (los dos lados) y los grupos (`grupos-de-hallazgos.ts`, alguno de los dos). */
export function llegaElLado(l: LadoComparado): boolean {
  return l.corta >= CITA_MINIMA_DEL_TRAMO && l.porcentaje >= UMBRAL_DEL_TRAMO;
}

/** Los dos lados comparados: ¿es el mismo hallazgo? */
export function esElMismo(nuevo: LadoComparado, existente: LadoComparado): boolean {
  if (nuevo.igual && existente.igual) return true;
  return llegaElLado(nuevo) && llegaElLado(existente);
}
