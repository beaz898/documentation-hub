import { describe, expect, it } from 'vitest';
import { pasanLaPuerta, type LadoUbicado, type LadosDeLaTarjeta } from './la-puerta';
import { compararLado, esElMismo } from './regla-del-tramo';
import { prepararTexto, ubicarCita } from './ubicar-cita';
import { dentroDe, esVariante, laMisma, piezasDeLaVariante } from './variante-por-regla';

/**
 * LA VARIANTE POR REGLA (a′, 14/12/2026, 19:45), sola. Textos inventados: una fila de palabras de 6 letras; tres palabras
 * seguidas son 20 caracteres normalizados (pasan la puerta), dos no.
 */
const PALABRAS = Array.from({ length: 40 }, (_, i) => `voz${String(i).padStart(3, '0')}`);
const TEXTO = prepararTexto(PALABRAS.join(' '));
const lado = (desde: number, hasta: number): LadoUbicado => {
  const cita = PALABRAS.slice(desde, hasta).join(' ');
  const u = ubicarCita(TEXTO, cita);
  if (u.estado !== 'ubicada') throw new Error('sin ubicar');
  return { apariciones: u.apariciones, cita };
};
const tarjeta = (a: [number, number], c: [number, number]): LadosDeLaTarjeta => ({ analizado: lado(...a), candidato: lado(...c) });

describe('la variante', () => {
  it('la misma y dentro, por posición', () => {
    expect(laMisma(lado(0, 5), lado(0, 5))).toBe(true);
    expect(laMisma(lado(0, 5), lado(1, 5))).toBe(false);
    expect(dentroDe(lado(1, 4), lado(0, 5))).toBe(true);
    expect(dentroDe(lado(0, 5), lado(1, 4))).toBe(false);
    expect(dentroDe(lado(3, 7), lado(0, 5))).toBe(false); // se solapan, pero no está dentro
  });

  it('T7 y su variante: el mismo candidato, el analizado de una dentro del de la otra → variante', () => {
    expect(esVariante(tarjeta([0, 12], [20, 30]), tarjeta([2, 12], [20, 30]))).toBe(true);
    expect(esVariante(tarjeta([20, 30], [0, 12]), tarjeta([20, 30], [2, 12]))).toBe(true); // y por el otro lado
  });

  it('LA a) ANCHA NO: dentro en los dos lados, sin ninguno igual, no es variante (el caso de la reunión)', () => {
    expect(esVariante(tarjeta([0, 12], [20, 32]), tarjeta([2, 10], [22, 30]))).toBe(false);
  });

  it('solapadas sin estar dentro no son variante; la misma en un lado y nada en el otro, tampoco', () => {
    expect(esVariante(tarjeta([0, 12], [20, 30]), tarjeta([0, 12], [25, 35]))).toBe(false);
    expect(esVariante(tarjeta([0, 12], [20, 30]), tarjeta([0, 12], [31, 39]))).toBe(false);
  });

  it('LA PUERTA SE EXIGE, salvo con las dos citas iguales: dentro con dos palabras (13 caracteres) no basta', () => {
    expect(esVariante(tarjeta([0, 12], [20, 30]), tarjeta([0, 12], [20, 22]))).toBe(false);
    expect(esVariante(tarjeta([0, 12], [20, 30]), tarjeta([0, 12], [20, 23]))).toBe(true);
    expect(esVariante(tarjeta([0, 2], [20, 22]), tarjeta([0, 2], [20, 22]))).toBe(true); // iguales en los dos: sin puerta
    expect(pasanLaPuerta(tarjeta([0, 2], [20, 22]), tarjeta([0, 2], [20, 22]))).toBe(false);
  });

  it('sin un lado ubicado no hay variante', () => {
    expect(esVariante({ analizado: null, candidato: lado(20, 30) }, tarjeta([0, 12], [20, 30]))).toBe(false);
  });
});

describe('APAGAR NO DESHACE LO QUE JUNTA: todo par de la variante es «el mismo» para la regla del tramo', () => {
  it('sobre una rejilla entera de tarjetas (todas las citas de 1 a 8 palabras en 0–8 y unas cuantas del candidato)', () => {
    const tramos: Array<[number, number]> = [];
    for (let i = 0; i < 8; i++) for (let j = i + 1; j <= 8; j++) tramos.push([i, j]);
    const candidatos: Array<[number, number]> = [[20, 23], [20, 26], [21, 25], [20, 30], [22, 30], [25, 29]];
    const ts = tramos.flatMap(a => candidatos.map(c => tarjeta(a, c)));
    let variantes = 0;
    let delTramoSinSerVariante = 0;
    const malos: string[] = [];
    for (let x = 0; x < ts.length; x++) for (let y = x + 1; y < ts.length; y++) {
      const [a, b] = [ts[x], ts[y]];
      const mismo = esElMismo(compararLado(a.analizado!, b.analizado!), compararLado(a.candidato!, b.candidato!));
      if (esVariante(a, b)) {
        variantes += 1;
        if (!mismo) malos.push(`${a.analizado!.cita} / ${b.analizado!.cita}`);
      } else if (mismo) delTramoSinSerVariante += 1;
    }
    expect(malos).toEqual([]);
    // Los controles: la rejilla tiene variantes, y la propiedad no es trivial (el tramo junta más que la variante).
    expect(variantes).toBeGreaterThan(500);
    expect(delTramoSinSerVariante).toBeGreaterThan(500);
  });
});

describe('las piezas', () => {
  it('encadena, la cabeza es la más larga, y cuenta lo que entra sólo por la cadena', () => {
    const largo = new Map([['a', 10], ['b', 30], ['c', 5], ['d', 1]]);
    const p = piezasDeLaVariante(['a', 'b', 'c', 'd'], [['a', 'b'], ['a', 'c']], k => largo.get(k)!);
    expect(p.pieza('c')).toBe(p.pieza('b'));
    expect(p.cabezaDe('c')).toBe('b');
    expect(p.cabezaDe('d')).toBe('d');
    expect(p.porCadena).toBe(1); // c va con b sólo a través de a
    expect(p.pares).toEqual([['a', 'b'], ['a', 'c']]);
  });

  it('LA CADENA NO SALTA UN D2: b y c prohibidos, a con los dos; a se queda con el primero', () => {
    const p = piezasDeLaVariante(['a', 'b', 'c'], [['a', 'b'], ['a', 'c']], () => 1, (x, y) => [x, y].sort().join() === 'b,c');
    expect(p.pieza('a')).toBe(p.pieza('b'));
    expect(p.pieza('c')).not.toBe(p.pieza('b'));
    expect(p.pares).toEqual([['a', 'b']]);
  });
});
