import { describe, it, expect } from 'vitest';
import { ENUNCIADO_DE_LEER, HUELLA_DE_LEER, PAREJAS_POR_LOTE, leerRespuestaDeLeer, lotesDeParejas, promptDeLeer } from './leer';

describe('los lotes de parejas', () => {
  it('de 20 en 20, en orden, cada pareja una vez', () => {
    expect(PAREJAS_POR_LOTE).toBe(20);
    const lotes = lotesDeParejas(45);
    expect(lotes.map(l => l.length)).toEqual([20, 20, 5]);
    expect(lotes.flat()).toEqual(Array.from({ length: 45 }, (_, i) => i));
    expect(lotesDeParejas(40).map(l => l.length)).toEqual([20, 20]);
    expect(lotesDeParejas(0)).toEqual([]);
  });
});

describe('el prompt de leer', () => {
  it('cada pareja numerada desde 1, con el título de los dos documentos', () => {
    expect(promptDeLeer([
      { a: { titulo: 'NOR-11_x', texto: 'TA' }, b: { titulo: 'FIN-01_y', texto: 'TB' } },
      { a: { titulo: 'NOR-11_x', texto: 'TC' }, b: { titulo: 'OPE-17_z', texto: 'TD' } },
    ])).toBe(`${ENUNCIADO_DE_LEER}\n\n=== PAREJA 1 ===\nA (documento «NOR-11_x»): TA\nB (documento «FIN-01_y»): TB\n\n=== PAREJA 2 ===\nA (documento «NOR-11_x»): TC\nB (documento «OPE-17_z»): TD`);
  });
  it('la huella es la de este enunciado', () => {
    expect(HUELLA_DE_LEER).toBe('8275083890155485');
  });
});

describe('la respuesta de leer', () => {
  it('por posición: true, false o null si falta; lo que no vale se cuenta y no pisa lo leído', () => {
    const r = leerRespuestaDeLeer(JSON.stringify({ parejas: [
      { pareja: 1, choque: true }, { pareja: 3, choque: false }, { pareja: 1, choque: false },
      { pareja: 0, choque: true }, { pareja: 5, choque: true }, { pareja: 2.5, choque: true }, { pareja: 4, choque: 'sí' },
    ] }), 4);
    expect(r).toEqual({
      ok: true, respuestas: [true, null, false, null],
      invalidas: { pareja_repetida: 1, pareja_fuera_del_lote: 3, choque_no_booleano: 1 },
    });
  });
  it('sin JSON, o sin la lista, no se lee', () => {
    expect(leerRespuestaDeLeer('nada', 2)).toEqual({ ok: false, motivo: 'no_es_json' });
    expect(leerRespuestaDeLeer('{"parejas":3}', 2)).toEqual({ ok: false, motivo: 'sin_lista_de_parejas' });
  });
});
