import { describe, it, expect } from 'vitest';
import {
  MANERAS, NIVELES, REGLAS, buscador, clave, coseno, deLaClave, ordenDeLectura, parejasDeLaRegla, type ConDosVectores, type Manera, type Regla,
} from './buscar';

const v = (grados: number) => [Math.cos((grados * Math.PI) / 180), Math.sin((grados * Math.PI) / 180)];
const igual = (documentId: string, grados: number): ConDosVectores => ({ documentId, frase: v(grados), asunto: v(grados) });

describe('el coseno', () => {
  it('uno con sí mismo, cero en perpendicular; dimensiones distintas, error; un vector nulo, cero', () => {
    expect(coseno([1, 0], [2, 0])).toBeCloseTo(1);
    expect(coseno([1, 0], [0, 3])).toBeCloseTo(0);
    expect(coseno([0, 0], [1, 0])).toBe(0);
    expect(() => coseno([1], [1, 0])).toThrow();
  });
});

describe('las tres maneras', () => {
  // La 0 (del analizado N) se parece a la 1 por la frase y a la 2 por el asunto.
  const afs: ConDosVectores[] = [
    { documentId: 'N', frase: [1, 0], asunto: [0, 1] },
    { documentId: 'A', frase: [1, 0], asunto: [1, 0] },
    { documentId: 'B', frase: [0, 1], asunto: [0, 1] },
  ];
  const bus = buscador(afs);
  it('frase, asunto y la mejor de las dos', () => {
    expect([bus.parecido('frase', 0, 1), bus.parecido('asunto', 0, 1), bus.parecido('mejor', 0, 1)]).toEqual([1, 0, 1]);
    expect([bus.parecido('frase', 0, 2), bus.parecido('asunto', 0, 2), bus.parecido('mejor', 0, 2)]).toEqual([0, 1, 1]);
    expect(bus.parecido('frase', 1, 0)).toBe(bus.parecido('frase', 0, 1));
  });
  it('el orden cambia con la manera; en un empate, por documento', () => {
    expect(bus.orden('frase', 0)).toEqual([1, 2]);
    expect(bus.orden('asunto', 0)).toEqual([2, 1]);
    expect(bus.orden('mejor', 0)).toEqual([1, 2]);
    expect(MANERAS).toEqual(['frase', 'asunto', 'mejor']);
  });
  it('el puesto desde los dos lados; del mismo documento, null', () => {
    expect(bus.puesto('asunto', 0, 2)).toBe(1);
    expect(bus.puesto('asunto', 2, 0)).toBe(1);
    expect(bus.puesto('frase', 2, 0)).toBe(2);
    const dos = buscador([igual('N', 0), igual('N', 1), igual('A', 2)]);
    expect(dos.puesto('frase', 0, 1)).toBeNull();
    expect(dos.orden('frase', 0)).toEqual([2]);
  });
  it('en un empate dentro del mismo documento, por orden de extracción', () => {
    const t = buscador([igual('N', 0), igual('A', 10), igual('A', 10), igual('B', 10)]);
    expect(t.orden('frase', 0)).toEqual([1, 2, 3]);
  });
});

describe('las reglas', () => {
  // El analizado N en 0°, veinticinco documentos D01…D25 a 3° cada uno, y Z en −70°, solo: Z queda en el puesto 24 desde N,
  // pero desde Z, N es la primera.
  const afs = [igual('N', 0), ...Array.from({ length: 25 }, (_, k) => igual(`D${String(k + 1).padStart(2, '0')}`, 3 * (k + 1))), igual('Z', -70)];
  const n = afs.length;
  const bus = buscador(afs);
  const docs = (r: Regla, m: Manera = 'frase') => [...parejasDeLaRegla(bus, afs, 'N', m, r)].map(k => afs[deLaClave(k, n).b].documentId).sort();
  it('5, 10 y 20 vecinas desde el analizado', () => {
    expect(REGLAS).toEqual(['5', '10', '20', 'mutua']);
    expect(docs('5')).toEqual(['D01', 'D02', 'D03', 'D04', 'D05']);
    expect(docs('10')).toHaveLength(10);
    expect(docs('20')).toEqual(Array.from({ length: 20 }, (_, k) => `D${String(k + 1).padStart(2, '0')}`));
    expect(bus.puesto('frase', 0, n - 1)).toBe(24);
  });
  it('la mutua: las 5 desde el analizado, más las que tienen al analizado entre sus 5', () => {
    expect(docs('mutua')).toEqual(['D01', 'D02', 'D03', 'D04', 'D05', 'Z']);
    expect(bus.puesto('frase', n - 1, 0)).toBe(1);
  });
  it('la pareja es siempre (analizado, otro), también la que entra por el otro lado', () => {
    for (const k of parejasDeLaRegla(bus, afs, 'N', 'asunto', 'mutua')) expect(afs[deLaClave(k, n).a].documentId).toBe('N');
  });
  it('la clave va y vuelve', () => {
    expect(deLaClave(clave(3, 7, 10), 10)).toEqual({ a: 3, b: 7 });
  });
});

describe('el orden de lectura por niveles', () => {
  const reglas = (porRegla: Partial<Record<Regla, number[]>>) => new Map(REGLAS.map(r => [r, new Set(porRegla[r] ?? [])]));
  it('cada pareja una vez, con el nivel más bajo en que sale en alguna manera; dentro del nivel, por clave', () => {
    const porManera = new Map<Manera, Map<Regla, Set<number>>>([
      ['frase', reglas({ '5': [9, 4], '10': [9, 4, 7], '20': [9, 4, 7, 8, 2], mutua: [9, 4, 6] })],
      ['asunto', reglas({ '5': [7], '10': [7, 3], '20': [7, 3, 1], mutua: [7] })],
      ['mejor', reglas({})],
    ]);
    expect(ordenDeLectura(porManera)).toEqual([
      { clave: 4, nivel: 1 }, { clave: 7, nivel: 1 }, { clave: 9, nivel: 1 },
      { clave: 6, nivel: 2 },
      { clave: 3, nivel: 3 },
      { clave: 1, nivel: 4 }, { clave: 2, nivel: 4 }, { clave: 8, nivel: 4 },
    ]);
    expect(NIVELES.map(x => x.regla)).toEqual(['5', 'mutua', '10', '20']);
  });
});
