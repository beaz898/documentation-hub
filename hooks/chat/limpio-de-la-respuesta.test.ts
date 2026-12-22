import { describe, expect, it } from 'vitest';
import { anadirSolo } from './limpio-de-la-respuesta';

describe('anadirSolo: el chat pregunta «limpio» al servidor', () => {
  it('con pendientes en la cola (limpio false) y sin problemas, NO se añade solo', () => {
    expect(anadirSolo({ limpio: false, hasIssues: false })).toBe(false);
  });
  it('limpio true se añade solo', () => {
    expect(anadirSolo({ limpio: true, hasIssues: false })).toBe(true);
  });
  it('manda limpio aunque hasIssues dijera otra cosa', () => {
    expect(anadirSolo({ limpio: true, hasIssues: true })).toBe(true);
  });
  it('sin limpio (respuesta de antes de 4a): lo de siempre, !hasIssues', () => {
    expect(anadirSolo({ hasIssues: true })).toBe(false);
    expect(anadirSolo({ hasIssues: false })).toBe(true);
    expect(anadirSolo({})).toBe(true);
  });
  it('un limpio que no es booleano no cuenta: se usa hasIssues', () => {
    expect(anadirSolo({ limpio: 'false', hasIssues: true })).toBe(false);
    expect(anadirSolo({ limpio: null, hasIssues: false })).toBe(true);
  });
});
