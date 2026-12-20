import { describe, it, expect } from 'vitest';
import {
  comoTrozos, controlDeLasHipotesis, laMejor, listaDeLaHipotesis, pasajesDeLaLista, profundidadEnLaLista, reproduce,
  TOP_K_DEL_RAPIDO, type Trozo,
} from './profundidad';

const PROPIO = 'aaaaaaaa-1111-2222-3333-444444444444';
const A = 'bbbbbbbb-1111-2222-3333-444444444444';
const B = 'cccccccc-1111-2222-3333-444444444444';
const generaciones = new Map([[PROPIO, 1], [A, 2], [B, 1]]);
const t = (documentId: string, trozo: number, score: number, generacion = generaciones.get(documentId) ?? 1): Trozo => ({ documentId, trozo, generacion, score });

describe('la profundidad', () => {
  it('los ids se leen como trozos, con su generación; el que no se entiende, fuera', () => {
    expect(comoTrozos([{ id: `${PROPIO}-3`, score: 0.9 }, { id: `${A}-g2-7`, score: 0.8 }, { id: 'raro', score: 0.7 }, { id: `${B}-1` }])).toEqual([
      { documentId: PROPIO, trozo: 3, generacion: 1, score: 0.9 }, { documentId: A, trozo: 7, generacion: 2, score: 0.8 },
    ]);
  });

  it('las dos hipótesis: con los propios dentro de la lista, o quitados antes', () => {
    const l = [t(PROPIO, 0, 1), t(A, 1, 0.9), t(PROPIO, 2, 0.85), t(B, 0, 0.8)];
    expect(listaDeLaHipotesis(l, PROPIO, 'con_propios')).toHaveLength(4);
    expect(listaDeLaHipotesis(l, PROPIO, 'sin_propios').map(x => x.documentId)).toEqual([A, B]);
  });

  it('la criba se queda el mejor trozo vivo de cada documento ajeno', () => {
    const l = [t(PROPIO, 0, 1), t(A, 1, 0.9, 1), t(A, 4, 0.88), t(A, 5, 0.86), t('borrado', 0, 0.85), t(B, 2, 0.8)];
    expect(pasajesDeLaLista(l, PROPIO, generaciones).map(x => `${x.documentId}#${x.trozo}`)).toEqual([`${A}#4`, `${B}#2`]);
  });

  it('reproduce: mismos documentos, trozos y parecidos a 4 decimales, y el número de documentos de la consulta', () => {
    const l = [t(A, 4, 0.88), t(B, 2, 0.80001)];
    const guardados = [{ documentId: A, trozo: 4, score: 0.88 }, { documentId: B, trozo: 2, score: 0.8 }];
    const todos = new Set([A, B]);
    expect(reproduce(l, PROPIO, generaciones, guardados, todos, 2)).toBe(true);
    expect(reproduce(l, PROPIO, generaciones, guardados, todos, 3)).toBe(false);
    expect(reproduce(l, PROPIO, generaciones, [{ ...guardados[0], trozo: 5 }, guardados[1]], todos, 2)).toBe(false);
    expect(reproduce(l, PROPIO, generaciones, [{ ...guardados[0], score: 0.8802 }, guardados[1]], todos, 2)).toBe(false);
    // B sin pasajes guardados (tope de la criba): cuenta en el número, no en la comparación.
    expect(reproduce(l, PROPIO, generaciones, [guardados[0]], new Set([A]), 2)).toBe(true);
    expect(reproduce(l, PROPIO, generaciones, [guardados[0]], todos, 2)).toBe(false);
  });

  it('reproduce mira sólo los 25 primeros', () => {
    const relleno = Array.from({ length: TOP_K_DEL_RAPIDO - 1 }, (_, i) => t(A, i, 0.95 - i / 1000));
    const l = [...relleno, t(A, 99, 0.5), t(B, 0, 0.4)];
    expect(reproduce(l, PROPIO, generaciones, [{ documentId: A, trozo: 0, score: 0.95 }], new Set([A, B]), 1)).toBe(true);
  });

  it('el control elige la ÚNICA hipótesis que reproduce todas; con las dos, o con ninguna, no elige', () => {
    // Consulta 0: con los propios dentro, B queda fuera de los 25 (el puesto 26); sin ellos, entra.
    const propios = Array.from({ length: 10 }, (_, i) => t(PROPIO, i, 0.99 - i / 1000));
    const deA = Array.from({ length: 15 }, (_, i) => t(A, i, 0.9 - i / 1000));
    const buscadas = [{ consulta: 0, trozos: [...propios, ...deA, t(B, 3, 0.7)] }];
    const comun = { buscadas, propio: PROPIO, generaciones, conPasajes: new Set([A, B]) };
    const conB = new Map([[0, [{ documentId: A, trozo: 0, score: 0.9 }, { documentId: B, trozo: 3, score: 0.7 }]]]);
    const sinB = new Map([[0, [{ documentId: A, trozo: 0, score: 0.9 }]]]);
    expect(controlDeLasHipotesis({ ...comun, guardadosPorConsulta: conB, documentosPorConsulta: [2] }).elegida).toBe('sin_propios');
    expect(controlDeLasHipotesis({ ...comun, guardadosPorConsulta: sinB, documentosPorConsulta: [1] }).elegida).toBe('con_propios');
    const ninguna = controlDeLasHipotesis({ ...comun, guardadosPorConsulta: sinB, documentosPorConsulta: [2] });
    expect(ninguna.elegida).toBeNull();
    expect(ninguna.controles.map(c => `${c.hipotesis}:${c.reproducidas}/${c.de}:${c.primerasQueNo}`)).toEqual(['con_propios:0/1:0', 'sin_propios:0/1:0']);
    const lasDos = controlDeLasHipotesis({ ...comun, buscadas: [{ consulta: 0, trozos: deA }], guardadosPorConsulta: sinB, documentosPorConsulta: [1] });
    expect(lasDos.elegida).toBeNull();
    expect(controlDeLasHipotesis({ ...comun, buscadas: [], guardadosPorConsulta: sinB, documentosPorConsulta: [] }).elegida).toBeNull();
  });

  it('la profundidad de un documento: su primer trozo vivo y el parecido del puesto 25', () => {
    const l = [...Array.from({ length: 30 }, (_, i) => t(A, i, 0.95 - i / 100)), t(B, 7, 0.5, 2), t(B, 8, 0.4)];
    expect(profundidadEnLaLista(4, l, B, generaciones)).toEqual({ consulta: 4, puesto: 32, trozo: 8, score: 0.4, delPuesto25: l[24].score });
    expect(profundidadEnLaLista(4, l.slice(0, 10), B, generaciones)).toEqual({ consulta: 4, puesto: null, trozo: null, score: null, delPuesto25: null });
  });

  it('la mejor: el puesto más alto; empate, el mayor parecido; sin ninguna, null', () => {
    const p = (consulta: number, puesto: number | null, score: number | null) => ({ consulta, puesto, trozo: 0, score, delPuesto25: 0.8 });
    expect(laMejor([p(0, 40, 0.7), p(1, 31, 0.71), p(2, 31, 0.72), p(3, null, null)])?.consulta).toBe(2);
    expect(laMejor([p(0, null, null)])).toBeNull();
  });
});
