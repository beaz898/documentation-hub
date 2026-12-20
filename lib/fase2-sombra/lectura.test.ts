import { describe, it, expect } from 'vitest';
import { leerRespuestaDelLote } from './lectura';
import type { Lote } from './lotes';

// Dos consultas: la 4 con los pasajes 1 (a#0) y 2 (b#3); la 7 con el 2 (b#3, repetido) y el 3 (c#1).
const lote: Lote = {
  consultas: [
    { consulta: 4, texto: 'T4', pasajes: [{ numero: 1, documentId: 'a', trozo: 0, score: 0.9 }, { numero: 2, documentId: 'b', trozo: 3, score: 0.8 }] },
    { consulta: 7, texto: 'T7', pasajes: [{ numero: 2, documentId: 'b', trozo: 3, score: 0.8 }, { numero: 3, documentId: 'c', trozo: 1, score: 0.7 }] },
  ],
  pasajes: [], tokensEstimados: 0,
};

describe('la lectura de la respuesta de un lote', () => {
  it('traduce cada número de pasaje al documento y su trozo, por consulta', () => {
    const l = leerRespuestaDelLote('{"consultas":[{"consulta":4,"marcados":[2]},{"consulta":7,"marcados":[2,3]}]}', lote);
    expect(l).toEqual({
      ok: true,
      marcadas: [{ consulta: 4, documentId: 'b', trozo: 3 }, { consulta: 7, documentId: 'b', trozo: 3 }, { consulta: 7, documentId: 'c', trozo: 1 }],
      contestadas: [4, 7], sinRespuesta: [], invalidas: [],
    });
  });

  it('acepta el JSON dentro de un bloque de código y con texto alrededor', () => {
    const l = leerRespuestaDelLote('Aquí va:\n```json\n{"consultas":[{"consulta":4,"marcados":[]},{"consulta":7,"marcados":[3]}]}\n```\nfin', lote);
    expect(l.ok && l.marcadas).toEqual([{ consulta: 7, documentId: 'c', trozo: 1 }]);
  });

  it('un pasaje que no es de esa consulta es una marca inválida y no se guarda', () => {
    const l = leerRespuestaDelLote('{"consultas":[{"consulta":4,"marcados":[3,9]},{"consulta":7,"marcados":[]}]}', lote);
    expect(l.ok && l.marcadas).toEqual([]);
    expect(l.ok && l.invalidas).toEqual([{ consulta: 4, marca: 3, motivo: 'pasaje_fuera_de_la_consulta' }, { consulta: 4, marca: 9, motivo: 'pasaje_fuera_de_la_consulta' }]);
  });

  it('una marca que no es un entero es inválida', () => {
    const l = leerRespuestaDelLote('{"consultas":[{"consulta":4,"marcados":["1",1.5,1]},{"consulta":7,"marcados":[]}]}', lote);
    expect(l.ok && l.marcadas).toEqual([{ consulta: 4, documentId: 'a', trozo: 0 }]);
    expect(l.ok && l.invalidas.map(i => i.motivo)).toEqual(['marca_no_entera', 'marca_no_entera']);
  });

  it('una consulta que no es del lote es inválida, y la que falta se cuenta sin respuesta', () => {
    const l = leerRespuestaDelLote('{"consultas":[{"consulta":5,"marcados":[1]},{"consulta":4,"marcados":[1]}]}', lote);
    expect(l.ok && l.marcadas).toEqual([{ consulta: 4, documentId: 'a', trozo: 0 }]);
    expect(l.ok && l.invalidas).toEqual([{ consulta: 5, marca: null, motivo: 'consulta_fuera_del_lote' }]);
    expect(l.ok && l.contestadas).toEqual([4]);
    expect(l.ok && l.sinRespuesta).toEqual([7]);
  });

  it('una consulta repetida vale la primera vez; una marca repetida, una vez', () => {
    const l = leerRespuestaDelLote('{"consultas":[{"consulta":4,"marcados":[1,1]},{"consulta":4,"marcados":[2]},{"consulta":7,"marcados":[]}]}', lote);
    expect(l.ok && l.marcadas).toEqual([{ consulta: 4, documentId: 'a', trozo: 0 }]);
    expect(l.ok && l.invalidas).toEqual([{ consulta: 4, marca: null, motivo: 'consulta_repetida' }]);
  });

  it('lo que no es JSON, o no trae la lista, pierde el lote', () => {
    expect(leerRespuestaDelLote('no sé', lote)).toEqual({ ok: false, motivo: 'no_es_json' });
    expect(leerRespuestaDelLote('{"consultas": [ {"consulta": 4,', lote)).toEqual({ ok: false, motivo: 'no_es_json' });
    expect(leerRespuestaDelLote('{"marcados":[1]}', lote)).toEqual({ ok: false, motivo: 'sin_lista_de_consultas' });
  });
});
