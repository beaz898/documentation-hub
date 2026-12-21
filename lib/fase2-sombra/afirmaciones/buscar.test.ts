import { describe, it, expect } from 'vitest';
import { buscarVecinas, coseno, puestoReal, VECINAS } from './buscar';

describe('el coseno', () => {
  it('no depende del largo; ortogonales dan 0; opuestos, -1', () => {
    expect(coseno([1, 0], [3, 0])).toBeCloseTo(1);
    expect(coseno([1, 0], [0, 2])).toBeCloseTo(0);
    expect(coseno([1, 1], [-2, -2])).toBeCloseTo(-1);
    expect(coseno([3, 4], [4, 3])).toBeCloseTo(24 / 25);
  });
  it('dimensiones distintas es un error, no un número', () => {
    expect(() => coseno([1, 0], [1, 0, 0])).toThrow();
  });
});

describe('las vecinas de cada afirmación del analizado', () => {
  const v = (deg: number) => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
  it('las 5 más parecidas de OTROS documentos, por parecido, con su puesto; las del analizado no buscan entre las suyas', () => {
    const afs = [
      { documentId: 'nor', vector: v(0) },
      { documentId: 'nor', vector: v(1) }, // la más parecida a la 0, pero es del analizado
      ...[10, 50, 20, 40, 30, 60].map(d => ({ documentId: `c${d}`, vector: v(d) })),
    ];
    const ps = buscarVecinas(afs, 'nor');
    expect(VECINAS).toBe(5);
    expect(ps.filter(p => p.a === 0).map(p => [p.b, p.puesto])).toEqual([[2, 1], [4, 2], [6, 3], [5, 4], [3, 5]]);
    expect(ps.every(p => afs[p.a].documentId === 'nor' && afs[p.b].documentId !== 'nor')).toBe(true);
    expect(ps).toHaveLength(10);
    expect(ps[0].score).toBeCloseTo(Math.cos((10 * Math.PI) / 180));
  });
  it('empates: el documento por id y, dentro, el orden de extracción', () => {
    const afs = [
      { documentId: 'nor', vector: [1, 0] },
      { documentId: 'zz', vector: [1, 0] }, { documentId: 'aa', vector: [1, 0] }, { documentId: 'aa', vector: [1, 0] },
    ];
    expect(buscarVecinas(afs, 'nor', 3).map(p => p.b)).toEqual([2, 3, 1]);
  });
  it('EL PUESTO REAL sale del mismo orden que las vecinas, también fuera de las 5; null para una del analizado', () => {
    const afs = [
      { documentId: 'nor', vector: v(0) }, { documentId: 'nor', vector: v(1) },
      ...[10, 50, 20, 40, 30, 60, 70].map(d => ({ documentId: `c${d}`, vector: v(d) })),
    ];
    const real = puestoReal(afs, 'nor');
    for (const q of buscarVecinas(afs, 'nor')) expect(real(q.a, q.b)).toEqual({ puesto: q.puesto, score: q.score });
    expect(real(0, 7)?.puesto).toBe(6); // c60
    expect(real(0, 8)?.puesto).toBe(7); // c70
    expect(real(1, 8)?.puesto).toBe(7); // otra a, su propio orden
    expect(real(0, 1)).toBeNull();
    expect(real(0, 7)?.puesto).toBe(6); // preguntar dos veces da lo mismo
  });
  it('con menos de 5 en los otros documentos, las que haya', () => {
    expect(buscarVecinas([{ documentId: 'nor', vector: [1, 0] }, { documentId: 'x', vector: [0, 1] }], 'nor')).toHaveLength(1);
  });
});
