import { describe, expect, it } from 'vitest';
import { leerDecisiones } from './decisiones-del-arbitro';
import type { IdentidadDelHallazgo, JuntadoAlHallazgo } from './identidad-del-hallazgo';
import type { Contradiccion, PasadaRecordada } from './lo-recordado';

/** LO QUE EL ÁRBITRO YA DECIDIÓ, leído de toda la ventana. Sólo ids: las tarjetas no importan. */
const juntado = (id: string): JuntadoAlHallazgo => ({ id, alias: [], desde: '2026-12-01T00:00:00.000Z', cuando: '2026-12-14T00:00:00.000Z', tarjeta: { topic: id, newDocSays: '', existingDocSays: '', existingDocument: '' } as JuntadoAlHallazgo['tarjeta'] });
const con = (h: Partial<IdentidadDelHallazgo> & { id: string }): Contradiccion => ({ topic: h.id, newDocSays: '', existingDocSays: '', existingDocument: '', hallazgo: { alias: [], por: 'arbitro', ...h } } as Contradiccion);
const pasada = (...ds: Contradiccion[]): PasadaRecordada => ({ creado: '2026-12-14T00:00:00.000Z', discrepancias: ds });

describe('leerDecisiones', () => {
  it('nada decidido: undefined', () => {
    expect(leerDecisiones([pasada(con({ id: 'a' }), con({ id: 'b' }))]).decidido('a', 'b')).toBeUndefined();
  });

  it('iguales por los juntados, siguiendo la cadena y en cualquier pasada de la ventana', () => {
    const d = leerDecisiones([pasada(con({ id: 'c', juntados: [juntado('b')] })), pasada(con({ id: 'b', juntados: [juntado('a')] }))]);
    expect(d.canon('a')).toBe('c');
    expect(d.decidido('a', 'c')).toBe('iguales');
    expect(d.decidido('c', 'b')).toBe('iguales');
  });

  it('distintos por cualquiera de los dos lados, y heredados por quien absorbe', () => {
    const d = leerDecisiones([pasada(con({ id: 'x', distintos: ['a'] }), con({ id: 'c', juntados: [juntado('a')] }))]);
    expect(d.decidido('a', 'x')).toBe('distintos');
    expect(d.decidido('x', 'a')).toBe('distintos');
    expect(d.decidido('c', 'x')).toBe('distintos');
  });

  it('EN LA DUDA, DISTINTOS: un par que sale a la vez igual y distinto (no debería pasar) es distinto', () => {
    const d = leerDecisiones([pasada(con({ id: 'b', juntados: [juntado('a')], distintos: ['a'] }))]);
    expect(d.decidido('a', 'b')).toBe('distintos');
  });

  it('una cadena con un ciclo no se cuelga', () => {
    const d = leerDecisiones([pasada(con({ id: 'a', juntados: [juntado('b')] }), con({ id: 'b', juntados: [juntado('a')] }))]);
    expect(typeof d.canon('a')).toBe('string');
  });
});
