import { normalize } from './normalize';
import type { Aparicion } from './ubicar-cita';

/**
 * LA REGLA DEL TRAMO, EN UN SOLO SITIO (arquitecto, 07/12/2026: «la regla sale a una pieza común; no se escribe dos
 * veces»). La usan los tres que preguntan por el tramo: el reconocimiento de un descarte (`descarte-por-tramo.ts`), la
 * memoria del rápido (`memoria-de-hallazgos.ts`) y los grupos (`grupos-de-hallazgos.ts`). Ninguno la recalcula.
 *
 * LA REGLA DEL DIRECTOR, la de `SQL_CHG_07` (04/12): en cada lado, caracteres compartidos / longitud de la cita MÁS
 * CORTA, sobre el texto normalizado (`normalize`, la de la puerta de citas). «Caracteres compartidos» es el solape de la
 * MEJOR pareja de apariciones de las dos citas en el mismo texto.
 *
 * UN LADO LLEGA (`llegaElLado`) por una de dos vías:
 *   · EL 40 %: la más corta mide 40 o más caracteres normalizados y se comparte el 40 % de ella;
 *   · LA CORTA ENTERA DENTRO (director, opción B el 10/12 para los grupos; opción C el 11/12, también para la
 *     identidad): la más corta mide de 20 a 39 y está ENTERA dentro de la otra, en el mismo sitio del mismo documento
 *     (compartir el 100 %: las apariciones miden lo que la cita normalizada). La misma frase recortada, no un parecido.
 *     Por debajo de 20, ningún lado llega por aquí. El 20 es el suelo de la regla de casos de las consultas
 *     (`SQL_34_06`); el 40 % y el 20 no se tocan (arquitecto, 11/12).
 * LA IDENTIDAD (`esElMismo`) pide que lleguen LOS DOS lados, o que las dos citas sean iguales en los dos. LOS GRUPOS
 * piden UN lado. Es la misma regla del lado para los dos: lo que cambia es cuántos lados.
 */
export const UMBRAL_DEL_TRAMO = 0.4;
export const CITA_MINIMA_DEL_TRAMO = 40;
/** La cita más corta que puede llegar por estar ENTERA dentro de la otra (y la más corta que puede entrar en un grupo). */
export const CITA_MINIMA_DE_LA_CORTA = 20;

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

/** Una cita, sola, ¿mide al menos la cita mínima del 40 %? */
export function alcanzaLaCitaMinima(cita: string): boolean {
  return normalize(cita).length >= CITA_MINIMA_DEL_TRAMO;
}

/** Una cita, sola, ¿puede llegar por alguna vía? (20 o más normalizados; por debajo, los grupos la dejan suelta.) */
export function alcanzaLaCitaDelGrupo(cita: string): boolean {
  return normalize(cita).length >= CITA_MINIMA_DE_LA_CORTA;
}

const porElCuarenta = (l: LadoComparado) => l.corta >= CITA_MINIMA_DEL_TRAMO && l.porcentaje >= UMBRAL_DEL_TRAMO;

/** UN LADO LLEGA: por el 40 %, o la más corta (20 o más) está entera dentro de la otra. */
export function llegaElLado(l: LadoComparado): boolean {
  return porElCuarenta(l) || (l.corta >= CITA_MINIMA_DE_LA_CORTA && l.porcentaje >= 1);
}

/** Los dos lados comparados: ¿es el mismo hallazgo? */
export function esElMismo(nuevo: LadoComparado, existente: LadoComparado): boolean {
  if (nuevo.igual && existente.igual) return true;
  return llegaElLado(nuevo) && llegaElLado(existente);
}

/**
 * ¿Es el mismo SÓLO porque una corta está entera dentro de la otra? Es decir: el mismo, sin ser iguales en los dos
 * lados, y sin llegar por el 40 % en alguno. NO es otra regla: dice por qué vía llegó `esElMismo`, para los dos
 * contadores que miden cuánto decide el 20 (`memoria.fundidos_por_cita_corta` y `descartes.por_cita_corta`).
 */
export function esElMismoPorLaCorta(nuevo: LadoComparado, existente: LadoComparado): boolean {
  if (!esElMismo(nuevo, existente) || (nuevo.igual && existente.igual)) return false;
  return !porElCuarenta(nuevo) || !porElCuarenta(existente);
}
