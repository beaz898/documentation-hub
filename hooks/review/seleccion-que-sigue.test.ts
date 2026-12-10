import { describe, it, expect } from 'vitest';
import { seleccionQueSigue } from './seleccion-que-sigue';

describe('seleccionQueSigue', () => {
  it('si todo lo marcado sigue en la lista, devuelve la misma selección (sin repintado)', () => {
    const prev = new Set(['a', 'b']);
    expect(seleccionQueSigue(prev, ['a', 'b', 'c'])).toBe(prev);
  });

  it('suelta lo que ya no está y conserva el resto', () => {
    const prev = new Set(['a', 'b', 'c']);
    const next = seleccionQueSigue(prev, ['a', 'c', 'd']);
    expect(next).not.toBe(prev);
    expect([...next].sort()).toEqual(['a', 'c']);
  });

  it('sin nada marcado, sigue sin nada', () => {
    const prev = new Set<string>();
    expect(seleccionQueSigue(prev, ['a']).size).toBe(0);
  });

  it('si la lista viene vacía, suelta todo', () => {
    expect(seleccionQueSigue(new Set(['a']), []).size).toBe(0);
  });
});
