import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  ENUNCIADO, HUELLA_DE_LA_PREGUNTA, HUELLA_DEL_ENUNCIADO, LETRAS, REPARTIR_TAREA, enTexto, leerReparto, prepararReparto, type TarjetaDelArbitro,
} from './enunciado-del-arbitro';

/**
 * EL ENUNCIADO DEL PRODUCTO, CONGELADO (fase 2, director, 14/12/2026, 16:45). A5 es el del examen, letra a letra: su
 * huella es `e6c024a7196af12d`. La pregunta entera (enunciado, tarea de repartir y forma de la tarjeta) tiene su propia
 * huella, también congelada: si cambia una coma de cualquiera de las tres, la prueba lo dice.
 * El lector es el del examen: sólo JSON, tal cual o en una valla de código; con texto alrededor, ilegible (la regla del
 * examen, que no se cambia; en el producto, ilegible es «no se junta nada y se vuelve a preguntar»).
 */
let n = 0;
const t = (id: string): TarjetaDelArbitro => { n += 1; return { id, titulo: `título ${n}`, analizado: `analizado ${n}`, candidato: `candidato ${n}` }; };

describe('el enunciado del árbitro en el producto', () => {
  it('A5, congelado: la huella del enunciado es e6c024a7196af12d, y es la del sha256 del texto', () => {
    expect(HUELLA_DEL_ENUNCIADO).toBe('e6c024a7196af12d');
    expect(createHash('sha256').update(ENUNCIADO).digest('hex').slice(0, 16)).toBe(HUELLA_DEL_ENUNCIADO);
  });

  it('la pregunta entera, congelada con su huella; y la huella cambia con una coma de la tarea o de la forma', () => {
    expect(HUELLA_DE_LA_PREGUNTA).toBe('fc534aeb699ed4ea');
    const otra = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 16);
    const base = `${ENUNCIADO}\n\n${REPARTIR_TAREA}\n\nGrupo G1:\n${enTexto('A', { titulo: 'T', analizado: 'X', candidato: 'Y' })}`;
    expect(otra(base)).toBe(HUELLA_DE_LA_PREGUNTA);
    expect(otra(base.replace('Reparte sus tarjetas', 'Reparte, sus tarjetas'))).not.toBe(HUELLA_DE_LA_PREGUNTA);
    expect(otra(base.replace('Título:', 'Titulo:'))).not.toBe(HUELLA_DE_LA_PREGUNTA);
  });

  it('la pregunta del producto: un solo grupo, G1, las tarjetas en el orden dado, sin su id', () => {
    const p = prepararReparto('el lugar', [t('id-uno'), t('id-dos'), t('id-tres')]);
    expect([...p.etiquetas]).toEqual([['A', 'id-uno'], ['B', 'id-dos'], ['C', 'id-tres']]);
    expect([...p.grupos]).toEqual([['G1', { nombre: 'el lugar', etiquetas: ['A', 'B', 'C'] }]]);
    expect(p.prompt.startsWith(`${ENUNCIADO}\n\n${REPARTIR_TAREA}\n\nGrupo G1:\n[A] Título: «título ${n - 2}»`)).toBe(true);
    expect(p.prompt).not.toContain('id-uno');
    expect(p.prompt.split('Grupo ').length).toBe(2);
    expect(() => prepararReparto('x', Array.from({ length: LETRAS.length + 1 }, (_, i) => t(`n${i}`)))).toThrow(RangeError);
    expect(() => prepararReparto('x', Array.from({ length: LETRAS.length }, (_, i) => t(`n${i}`)))).not.toThrow();
  });

  it('el lector: el JSON, también en una valla; con texto alrededor, ilegible', () => {
    const p = prepararReparto('g', [t('a'), t('b'), t('c')]);
    expect(leerReparto('{"G1": [["A","C"],["B"]]}', p)).toEqual({ ok: true, valor: new Map([['g', [['a', 'c'], ['b']]]]) });
    expect(leerReparto('```json\n{"G1": [["A","B","C"]]}\n```', p)).toEqual({ ok: true, valor: new Map([['g', [['a', 'b', 'c']]]]) });
    // el caso de la cuarta pulsación (14/12): un párrafo antes del JSON
    expect(leerReparto('Looking at these cards, they are the same.\n{"G1": [["A","B","C"]]}', p).ok).toBe(false);
    expect(leerReparto('{"G1": [["A","B","C"]]}\nNota: las tres son la misma.', p).ok).toBe(false);
  });

  it('el lector: falta o sobra una tarjeta, se repite, o es de otro grupo: ilegible', () => {
    const p = prepararReparto('g', [t('a'), t('b')]);
    expect(leerReparto('{"G1": [["A"]]}', p)).toEqual({ ok: false, motivo: 'falta_una_tarjeta' });
    expect(leerReparto('{"G1": [["A","B","C"]]}', p)).toEqual({ ok: false, motivo: 'tarjeta_de_otro_grupo_o_inexistente' });
    expect(leerReparto('{"G1": [["A"],["A","B"]]}', p)).toEqual({ ok: false, motivo: 'tarjeta_repetida' });
    expect(leerReparto('{"G2": [["A","B"]]}', p)).toEqual({ ok: false, motivo: 'grupo_que_no_existe' });
    expect(leerReparto('{"G1": [[]]}', p)).toEqual({ ok: false, motivo: 'forma' });
    expect(leerReparto('{}', p)).toEqual({ ok: false, motivo: 'falta_un_grupo' });
  });
});
