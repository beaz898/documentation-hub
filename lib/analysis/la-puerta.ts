import { CITA_MINIMA_DE_LA_CORTA, compararLado } from './regla-del-tramo';
import type { Aparicion } from './ubicar-cita';

/**
 * LA PUERTA (director, 14/12/2026, 12:54; en el producto desde la fase 2 del identificador, 14/12, 16:45). UNA REGLA, NO
 * LA IA, Y SÓLO SEPARA: dos tarjetas del MISMO CANDIDATO pueden ser el mismo error sólo si sus citas comparten, POR
 * POSICIÓN, al menos 20 caracteres normalizados seguidos (`CITA_MINIMA_DE_LA_CORTA`, el mínimo que ya existe) EN LOS DOS
 * LADOS: la del analizado en el texto analizado y la del candidato en el texto del candidato. Si no, son errores
 * distintos y no se pregunta a nadie. Es la definición del director: un error es un sitio del analizado contra un sitio
 * del otro documento. Los grupos se encadenan; lo que hay dentro de un grupo lo decide el árbitro.
 * Lo compartido es el solape de la mejor pareja de apariciones (`compararLado`, la misma medida que la regla del tramo).
 * Una tarjeta con alguna cita sin ubicar no pasa la puerta con nadie: queda sola.
 * Quien la llama da tarjetas de un solo candidato; la regla no lo comprueba porque no lo sabe.
 * La usan el identificador con el árbitro (`identidad-con-arbitro.ts`) y el examen (`medida-f130/la-puerta.ts`, que la
 * envuelve con sus tarjetas). Ninguno la recalcula.
 */
export const MINIMO_DE_LA_PUERTA = CITA_MINIMA_DE_LA_CORTA;

/** Una cita ya ubicada en su texto: sus apariciones y la cita. */
export interface LadoUbicado { apariciones: readonly Aparicion[]; cita: string }
/** Los dos lados de una tarjeta; `null` el que no está en su texto. */
export interface LadosDeLaTarjeta { analizado: LadoUbicado | null; candidato: LadoUbicado | null }

/** Los caracteres normalizados que comparten por posición dos citas ya ubicadas en el mismo texto. */
export function compartidos(a: LadoUbicado, b: LadoUbicado): number {
  const l = compararLado(a, b);
  return Math.round(l.porcentaje * l.corta);
}

/** ¿Pasan la puerta? Las dos ubicadas en los dos lados, y 20 o más compartidos en cada uno. */
export function pasanLaPuerta(x: LadosDeLaTarjeta, y: LadosDeLaTarjeta): boolean {
  if (!x.analizado || !x.candidato || !y.analizado || !y.candidato) return false;
  return compartidos(x.analizado, y.analizado) >= MINIMO_DE_LA_PUERTA && compartidos(x.candidato, y.candidato) >= MINIMO_DE_LA_PUERTA;
}

/** Los grupos de la puerta, encadenados, como índices; en el orden de su primera tarjeta, y dentro, en el de llegada. */
export function gruposDeLaPuerta(tarjetas: readonly LadosDeLaTarjeta[]): number[][] {
  const raiz = tarjetas.map((_, i) => i);
  const buscar = (x: number): number => (raiz[x] === x ? x : buscar(raiz[x]));
  for (let i = 0; i < tarjetas.length; i++) {
    for (let j = i + 1; j < tarjetas.length; j++) if (pasanLaPuerta(tarjetas[i], tarjetas[j])) raiz[buscar(j)] = buscar(i);
  }
  const porRaiz = new Map<number, number[]>();
  tarjetas.forEach((_, i) => { const r = buscar(i); porRaiz.set(r, [...(porRaiz.get(r) ?? []), i]); });
  return [...porRaiz.values()];
}
