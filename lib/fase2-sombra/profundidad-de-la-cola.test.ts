import { describe, it, expect } from 'vitest';
import { controlDeM, documentosConK, elHueco, ocupantes, PROFUNDIDADES } from './profundidad-de-la-cola';
import type { Trozo } from './profundidad';

const PROPIO = 'propio';
const generaciones = new Map([[PROPIO, 1], ['A', 1], ['B', 2], ['C', 1], ['D', 1]]);
const t = (documentId: string, trozo: number, score: number, generacion = generaciones.get(documentId) ?? 1): Trozo => ({ documentId, trozo, generacion, score });

// Dos consultas. En la 0, el propio ocupa dos de los tres primeros puestos; C sólo aparece en el puesto 4.
const listas = [
  { consulta: 0, lista: [t(PROPIO, 0, 1), t(PROPIO, 1, 0.95), t('A', 3, 0.9), t('C', 0, 0.85), t('D', 2, 0.8)] },
  { consulta: 1, lista: [t('A', 1, 0.92), t('B', 0, 0.9, 1), t('B', 4, 0.88), t('D', 5, 0.7)] },
];

describe('M con K resultados por consulta', () => {
  it('las profundidades son 25, 50 y 100', () => {
    expect([...PROFUNDIDADES]).toEqual([25, 50, 100]);
  });

  it('es la unión de los pasajes de los K primeros de cada consulta, sin el propio ni otras generaciones', () => {
    // K = 3: consulta 0 → A (el propio, fuera); consulta 1 → A, y B sólo con su trozo de generación 2.
    expect(documentosConK(listas, 3, PROPIO, generaciones)).toEqual(['A', 'B']);
    // K = 4 trae C (puesto 4 de la consulta 0); D sigue fuera.
    expect(documentosConK(listas, 4, PROPIO, generaciones)).toEqual(['A', 'C', 'B', 'D']);
    expect(documentosConK(listas, 5, PROPIO, generaciones)).toEqual(['A', 'C', 'D', 'B']);
  });

  it('un trozo de otra generación ocupa puesto pero no trae su documento', () => {
    expect(documentosConK(listas, 2, PROPIO, generaciones)).toEqual(['A']);
  });

  it('quitar un documento del índice lo saca ANTES de cortar: los de detrás suben', () => {
    // Sin el propio en el índice, C pasa al puesto 2 de la consulta 0 y entra con K = 2.
    expect(documentosConK(listas, 2, PROPIO, generaciones, new Set([PROPIO]))).toEqual(['A', 'C']);
    // Sin A, C sube al puesto 3 de la consulta 0 y D al puesto 3 de la consulta 1.
    expect(documentosConK(listas, 3, PROPIO, generaciones, new Set(['A']))).toEqual(['C', 'B', 'D']);
  });
});

describe('el control de M', () => {
  it('reproduce sólo si salen exactamente los de la cola guardada', () => {
    expect(controlDeM(['A', 'B'], new Set(['B', 'A']))).toEqual({ guardada: 2, calculada: 2, reproduce: true });
    expect(controlDeM(['A'], new Set(['A', 'B'])).reproduce).toBe(false);
    expect(controlDeM(['A', 'B', 'C'], new Set(['A', 'B'])).reproduce).toBe(false);
    expect(controlDeM(['A', 'C'], new Set(['A', 'B'])).reproduce).toBe(false);
  });
});

describe('quién ocupa los huecos', () => {
  it('cuenta los trozos por documento en los K primeros, el propio incluido, y los de otra generación aparte', () => {
    expect(ocupantes(listas[1].lista, 3, generaciones)).toEqual([
      { documentId: 'B', trozos: 2, deOtraGeneracion: 1 }, { documentId: 'A', trozos: 1, deOtraGeneracion: 0 },
    ]);
    expect(ocupantes(listas[0].lista, 3, generaciones)[0]).toEqual({ documentId: PROPIO, trozos: 2, deOtraGeneracion: 0 });
  });

  it('el hueco de un documento: su mejor consulta, el parecido del puesto K y quién ocupa los K primeros', () => {
    const h = elHueco(listas, 'D', 3, generaciones);
    // D: puesto 5 en la consulta 0 y 4 en la 1; la mejor es la 1.
    expect(h.mejor).toMatchObject({ consulta: 1, puesto: 4, trozo: 5 });
    expect(h.delPuestoK).toBe(0.88);
    expect(h.ocupantes.map(o => o.documentId)).toEqual(['B', 'A']);
  });

  it('un documento que no sale en ninguna lista no tiene hueco', () => {
    expect(elHueco(listas, 'Z', 3, generaciones)).toEqual({ documentId: 'Z', mejor: null, delPuestoK: null, ocupantes: [] });
  });

  it('con una lista más corta que K no hay parecido del puesto K', () => {
    expect(elHueco(listas, 'D', 25, generaciones).delPuestoK).toBeNull();
  });
});
