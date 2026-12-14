import { CITA_MINIMA_DE_LA_CORTA, compararLado } from '@/lib/analysis/regla-del-tramo';
import { prepararTexto, ubicarCita, type Aparicion } from '@/lib/analysis/ubicar-cita';
import type { Tarjeta } from './casos-del-arbitro';

/**
 * LA REGLA DEL SITIO (director, 14/12/2026), TEMPORAL como toda la carpeta: la usa el examen del árbitro para saber
 * qué tarjetas le enseña juntas. EL SITIO LO DECIDE ESTA REGLA, NO LA IA: dos tarjetas del MISMO CANDIDATO son del
 * mismo sitio si sus citas del analizado comparten, POR POSICIÓN en el texto analizado, al menos 20 caracteres
 * normalizados seguidos (`CITA_MINIMA_DE_LA_CORTA`, el mínimo que ya existe); los sitios se encadenan. Con el 40 % no
 * vale: L1 y L2 del lugar comparten el 39,8 %.
 * Lo compartido es el solape de la mejor pareja de apariciones (`compararLado`, la misma medida que la regla del tramo),
 * en caracteres. Una tarjeta cuya cita del analizado no está en el texto queda sola, en su propio sitio, y sale en
 * `sinUbicar`. Quien la llama da tarjetas de un solo candidato; la regla no lo comprueba porque la tarjeta no lo lleva.
 * La ruta no la llama (no lee documentos): los sitios del examen están escritos en `casos-por-sitio.ts`, y la prueba
 * los vuelve a calcular con esta regla sobre los textos del corpus.
 */
export const MINIMO_DEL_SITIO = CITA_MINIMA_DE_LA_CORTA;

/** Los caracteres normalizados que comparten por posición dos citas del analizado ya ubicadas. */
export function compartidos(a: { apariciones: readonly Aparicion[]; cita: string }, b: { apariciones: readonly Aparicion[]; cita: string }): number {
  const l = compararLado(a, b);
  return Math.round(l.porcentaje * l.corta);
}

/** Los sitios de unas tarjetas de un mismo candidato, en el orden de sus primeras tarjetas. */
export function sitiosDe(tarjetas: readonly Tarjeta[], analizado: string): { sitios: Tarjeta[][]; sinUbicar: Tarjeta[] } {
  const texto = prepararTexto(analizado);
  const ap = tarjetas.map(t => { const u = ubicarCita(texto, t.analizado); return u.estado === 'ubicada' ? u.apariciones : null; });
  const raiz = tarjetas.map((_, i) => i);
  const buscar = (x: number): number => (raiz[x] === x ? x : buscar(raiz[x]));
  for (let i = 0; i < tarjetas.length; i++) for (let j = i + 1; j < tarjetas.length; j++) {
    const [x, y] = [ap[i], ap[j]];
    if (!x || !y) continue;
    if (compartidos({ apariciones: x, cita: tarjetas[i].analizado }, { apariciones: y, cita: tarjetas[j].analizado }) >= MINIMO_DEL_SITIO) {
      raiz[buscar(j)] = buscar(i);
    }
  }
  const porRaiz = new Map<number, Tarjeta[]>();
  tarjetas.forEach((t, i) => porRaiz.set(buscar(i), [...(porRaiz.get(buscar(i)) ?? []), t]));
  return { sitios: [...porRaiz.values()], sinUbicar: tarjetas.filter((_, i) => !ap[i]) };
}
