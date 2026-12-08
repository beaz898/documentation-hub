import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contarProblemas, type PuntoQueCuenta } from './cuenta-de-problemas';

/** La cuenta de problemas (fase 2a de los grupos, 08/12/2026): cada regla con el caso que la decide. */
const g = (id: string, extra: Partial<PuntoQueCuenta> = {}): PuntoQueCuenta => ({ grupo: { id }, ...extra });

describe('contarProblemas', () => {
  it('un grupo de varios puntos cuenta uno; dos grupos, dos', () => {
    expect(contarProblemas([g('a'), g('a'), g('a'), g('b')])).toBe(2);
  });

  it('un grupo con algún punto sin descartar cuenta; con todo descartado, no', () => {
    expect(contarProblemas([g('a', { dismissed: true }), g('a'), g('b', { dismissed: true }), g('b', { dismissed: true })])).toBe(1);
  });

  it('una tarjeta sin grupo es un grupo de una, y dos sin grupo son dos', () => {
    expect(contarProblemas([{}, {}, g('a')])).toBe(3);
    expect(contarProblemas([{ dismissed: true }, {}])).toBe(1);
  });

  it('una fila de tabla sin descartar cuenta una, aunque traiga el groupId de su tabla; descartada, no', () => {
    const fila = { origen: 'diff_tabular', groupId: 'tabla-1' } as PuntoQueCuenta;
    expect(contarProblemas([fila, fila, { ...fila, dismissed: true }, g('a')])).toBe(3);
  });

  it('las «posible» no cuentan, ni solas ni dentro de un grupo', () => {
    expect(contarProblemas([{ confidence: 'posible' }, g('a', { confidence: 'posible' }), g('b', { confidence: 'alta' })])).toBe(1);
  });

  it('un id de grupo con forma de tarjeta no se confunde con una tarjeta sin grupo', () => {
    expect(contarProblemas([{}, g('0')])).toBe(2);
    expect(contarProblemas([{}, g('tarjeta:0')])).toBe(2);
  });

  it('sin contradicciones, cero', () => {
    expect(contarProblemas([])).toBe(0);
  });

  it('no importa nada: la usará también el navegador (fase 2b)', () => {
    expect(readFileSync('lib/analysis/cuenta-de-problemas.ts', 'utf8')).not.toMatch(/^import /m);
  });
});
