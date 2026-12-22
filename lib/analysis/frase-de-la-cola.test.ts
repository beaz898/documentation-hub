import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cifrasDeLaCola, fraseDeLaCola, quedanPorComparar } from './frase-de-la-cola';

/**
 * LA FRASE DE LA COLA (commit 4b; arquitecto, 22/12/2026, 14:45, punto 3). La tabla entera: cada fila es N, M y X, y
 * la frase que tiene que salir. El singular va en todos los números.
 */
const TABLA: Array<[n: number, m: number, x: number, frase: string | null]> = [
  // M = 0: sin frase; el aviso sale como sin la cola.
  [0, 0, 0, null],
  // N = M
  [1, 1, 0, 'Comparado a fondo con el único documento con indicios.'],
  [2, 2, 0, 'Comparado a fondo con los 2 documentos con indicios.'],
  [13, 13, 0, 'Comparado a fondo con los 13 documentos con indicios.'],
  // Quedan Y, sin X
  [0, 1, 0, 'Comparado a fondo con 0 de 1 documento con indicios. Queda 1.'],
  [5, 6, 0, 'Comparado a fondo con 5 de 6 documentos con indicios. Queda 1.'],
  [5, 13, 0, 'Comparado a fondo con 5 de 13 documentos con indicios. Quedan 8.'],
  // Quedan Y y X no se pudieron comparar
  [5, 13, 1, 'Comparado a fondo con 5 de 13 documentos con indicios. Quedan 7. 1 no se ha podido comparar.'],
  [5, 13, 2, 'Comparado a fondo con 5 de 13 documentos con indicios. Quedan 6. 2 no se han podido comparar.'],
  [5, 7, 1, 'Comparado a fondo con 5 de 7 documentos con indicios. Queda 1. 1 no se ha podido comparar.'],
  // No queda ninguno por comparar y X no se pudieron comparar
  [12, 13, 1, 'Comparado a fondo con 12 de 13 documentos con indicios. 1 no se ha podido comparar.'],
  [10, 13, 3, 'Comparado a fondo con 10 de 13 documentos con indicios. 3 no se han podido comparar.'],
  [0, 1, 1, 'Comparado a fondo con 0 de 1 documento con indicios. 1 no se ha podido comparar.'],
];

describe('fraseDeLaCola', () => {
  for (const [n, m, x, frase] of TABLA) {
    it(`N ${n}, M ${m}, X ${x}`, () => {
      expect(fraseDeLaCola({ comparadas: n, conIndicios: m, sinCandidato: x })).toBe(frase);
    });
  }
  it('con cifras imposibles (N + X > M) no dice «quedan» negativos', () => {
    expect(fraseDeLaCola({ comparadas: 10, conIndicios: 12, sinCandidato: 5 }))
      .toBe('Comparado a fondo con 10 de 12 documentos con indicios. 5 no se han podido comparar.');
  });
});

describe('quedanPorComparar', () => {
  it('Y = M − N − X, nunca negativo', () => {
    expect(quedanPorComparar({ comparadas: 5, conIndicios: 13, sinCandidato: 2 })).toBe(6);
    expect(quedanPorComparar({ comparadas: 5, conIndicios: 13, sinCandidato: 0 })).toBe(8);
    expect(quedanPorComparar({ comparadas: 13, conIndicios: 13, sinCandidato: 0 })).toBe(0);
    expect(quedanPorComparar({ comparadas: 10, conIndicios: 12, sinCandidato: 5 })).toBe(0);
  });
});

describe('cifrasDeLaCola, del análisis guardado', () => {
  const campo = { version: 1, tamanoDeLaTanda: 5, conIndicios: 13, comparadas: 5, sinCandidato: 2, pendientes: 8 };
  it('lee N, M y X del campo `cola`', () => {
    expect(cifrasDeLaCola({ cola: campo, discrepancies: [] })).toEqual({ comparadas: 5, conIndicios: 13, sinCandidato: 2 });
  });
  it('sin la cola, o sin análisis, nada', () => {
    for (const a of [null, undefined, 'texto', 3, {}, { cola: null }, { cola: 'x' }]) expect(cifrasDeLaCola(a)).toBeNull();
  });
  it('un campo roto no da cifras: falta una, no es entero o es negativo', () => {
    const sinX: Record<string, unknown> = { ...campo };
    delete sinX.sinCandidato;
    expect(cifrasDeLaCola({ cola: sinX })).toBeNull();
    expect(cifrasDeLaCola({ cola: { ...campo, comparadas: '5' } })).toBeNull();
    expect(cifrasDeLaCola({ cola: { ...campo, conIndicios: 1.5 } })).toBeNull();
    expect(cifrasDeLaCola({ cola: { ...campo, sinCandidato: -1 } })).toBeNull();
  });
});

describe('el cableado (se lee el código)', () => {
  it('review-list devuelve las cifras del análisis guardado en cada bloque, el del staged incluido', () => {
    const ruta = readFileSync('app/api/documents/review-list/route.ts', 'utf8');
    expect(ruta).toContain('    cola: cifrasDeLaCola(a.analysis),\n'.replace('\n', ruta.includes('\r\n') ? '\r\n' : '\n'));
    expect(ruta).toContain('stagedAnalysis: stagedRow ? buildAnalysisBlock(stagedRow) : null,');
    expect(ruta).toContain("'org_id, document_id, document_name, analysis, ");
  });
  it('el portero no escribe su propia frase: la pregunta a fraseDeLaCola', () => {
    const puerta = readFileSync('lib/analysis/puerta-de-la-cola.ts', 'utf8');
    expect(puerta).toContain("import { fraseDeLaCola, type CifrasDeLaCola } from './frase-de-la-cola';");
    expect(puerta).not.toContain('Comparado a fondo');
  });
});
