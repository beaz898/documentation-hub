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

  it('LA VARIANTE MANDA (14/12, 19:45): un «distintos» entre dos ids que una pasada posterior juntó ya no cuenta', () => {
    // La pasada de e): T7 y su variante, distintos. La siguiente: la variante, juntada a T7 por la regla.
    const antes = pasada(con({ id: 't7', distintos: ['v'] }), con({ id: 'v', distintos: ['t7'] }));
    const despues = pasada(con({ id: 't7', juntados: [{ ...juntado('v'), regla: 'variante' }], distintos: ['v'] }));
    expect(leerDecisiones([antes]).decidido('v', 't7')).toBe('distintos');
    expect(leerDecisiones([despues, antes]).decidido('v', 't7')).toBe('iguales');
    // Y con un tercero, el «distintos» se sigue heredando.
    const conX = pasada(con({ id: 'x', distintos: ['v'] }), ...despues.discrepancias);
    expect(leerDecisiones([conX]).decidido('t7', 'x')).toBe('distintos');
  });

  it('la huella de la pregunta de un juntado por el árbitro, y ninguna de uno por la variante', () => {
    const d = leerDecisiones([pasada(con({ id: 'c', enunciado: 'h1', juntados: [juntado('a'), { ...juntado('b'), regla: 'variante' }] }))]);
    expect(d.enunciadoDe('a')).toBe('h1');
    expect(d.enunciadoDe('b')).toBeUndefined();
    expect(d.enunciadoDe('c')).toBeUndefined();
  });

  it('una cadena con un ciclo no se cuelga', () => {
    const d = leerDecisiones([pasada(con({ id: 'a', juntados: [juntado('b')] }), con({ id: 'b', juntados: [juntado('a')] }))]);
    expect(typeof d.canon('a')).toBe('string');
  });
});
