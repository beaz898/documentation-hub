import { CITA_MINIMA_DE_LA_CORTA, compararLado } from '@/lib/analysis/regla-del-tramo';
import { prepararTexto, ubicarCita, type Aparicion } from '@/lib/analysis/ubicar-cita';
import type { Tarjeta } from './casos-del-arbitro';

/**
 * LA PUERTA (director, 14/12/2026, 12:54), TEMPORAL como toda la carpeta: la usa el examen del árbitro para saber qué
 * tarjetas le enseña juntas. LA PUERTA SÓLO SEPARA, NUNCA JUNTA. Dos tarjetas del MISMO CANDIDATO PUEDEN ser el mismo
 * error sólo si sus citas comparten, POR POSICIÓN, al menos 20 caracteres normalizados seguidos
 * (`CITA_MINIMA_DE_LA_CORTA`, el mínimo que ya existe) EN LOS DOS LADOS: la del analizado en el texto analizado y la
 * del candidato en el texto del candidato. Si no, son errores distintos y no se pregunta a nadie. Es la definición del
 * director: un error es un sitio del analizado contra un sitio del otro documento. Los grupos se encadenan; lo que hay
 * dentro de un grupo lo decide el árbitro.
 * Lo compartido es el solape de la mejor pareja de apariciones (`compararLado`, la misma medida que la regla del tramo),
 * en caracteres. Una tarjeta con alguna cita que no está en su texto queda sola y sale en `sinUbicar`. Quien la llama
 * da tarjetas de un solo candidato; la regla no lo comprueba porque la tarjeta no lo lleva.
 * La ruta no la llama (no lee documentos): los grupos del examen están escritos en `casos-de-la-puerta.ts`, y la prueba
 * los vuelve a calcular con esta regla sobre los textos.
 */
export const MINIMO_DE_LA_PUERTA = CITA_MINIMA_DE_LA_CORTA;

type Ubicada = { apariciones: readonly Aparicion[]; cita: string };
/** Los caracteres normalizados que comparten por posición dos citas ya ubicadas en el mismo texto. */
export function compartidos(a: Ubicada, b: Ubicada): number {
  const l = compararLado(a, b);
  return Math.round(l.porcentaje * l.corta);
}

/** Lo que comparten dos tarjetas en cada lado, o null si alguna cita no está en su texto. */
export function enCadaLado(x: Tarjeta, y: Tarjeta, analizado: string, candidato: string): { analizado: number; candidato: number } | null {
  const [a, c] = [prepararTexto(analizado), prepararTexto(candidato)];
  const ub = (texto: typeof a, cita: string): Ubicada | null => { const u = ubicarCita(texto, cita); return u.estado === 'ubicada' ? { apariciones: u.apariciones, cita } : null; };
  const [xa, ya, xc, yc] = [ub(a, x.analizado), ub(a, y.analizado), ub(c, x.candidato), ub(c, y.candidato)];
  if (!xa || !ya || !xc || !yc) return null;
  return { analizado: compartidos(xa, ya), candidato: compartidos(xc, yc) };
}

/** Los grupos de la puerta de unas tarjetas de un mismo candidato, en el orden de sus primeras tarjetas. */
export function gruposDe(tarjetas: readonly Tarjeta[], analizado: string, candidato: string): { grupos: Tarjeta[][]; sinUbicar: Tarjeta[] } {
  const [a, c] = [prepararTexto(analizado), prepararTexto(candidato)];
  const ap = (texto: typeof a, cita: string) => { const u = ubicarCita(texto, cita); return u.estado === 'ubicada' ? u.apariciones : null; };
  const lados = tarjetas.map(t => ({ a: ap(a, t.analizado), c: ap(c, t.candidato) }));
  const raiz = tarjetas.map((_, i) => i);
  const buscar = (x: number): number => (raiz[x] === x ? x : buscar(raiz[x]));
  for (let i = 0; i < tarjetas.length; i++) for (let j = i + 1; j < tarjetas.length; j++) {
    const [x, y] = [lados[i], lados[j]];
    if (!x.a || !x.c || !y.a || !y.c) continue;
    const enA = compartidos({ apariciones: x.a, cita: tarjetas[i].analizado }, { apariciones: y.a, cita: tarjetas[j].analizado });
    const enC = compartidos({ apariciones: x.c, cita: tarjetas[i].candidato }, { apariciones: y.c, cita: tarjetas[j].candidato });
    if (enA >= MINIMO_DE_LA_PUERTA && enC >= MINIMO_DE_LA_PUERTA) raiz[buscar(j)] = buscar(i);
  }
  const porRaiz = new Map<number, Tarjeta[]>();
  tarjetas.forEach((t, i) => porRaiz.set(buscar(i), [...(porRaiz.get(buscar(i)) ?? []), t]));
  return { grupos: [...porRaiz.values()], sinUbicar: tarjetas.filter((_, i) => !lados[i].a || !lados[i].c) };
}
