import { describe, expect, it } from 'vitest';
import { ubicarCita, prepararTexto } from './ubicar-cita';
import { findBestMatch } from './coincidencia-de-cita';

const TEXTO =
  'El Director Clínico firma las auditorías.  La decisión de retirar un autoclave\nno es delegable. ' +
  'El Director Clínico firma las auditorías.';
const FIRMA = 'El Director Clínico firma las auditorías.';

describe('ubicarCita (paso 1 del plan de descartes por tramo)', () => {
  it('una cita literal: su tramo en el texto normalizado y en el original', () => {
    const r = ubicarCita('Primero esto. ' + FIRMA + ' Y luego.', FIRMA);
    expect(r).toEqual({
      estado: 'ubicada',
      // normalizado: «primero esto el director…» — sin el punto, «primero esto » mide 13
      apariciones: [{ normalizado: { inicio: 13, fin: 13 + 'el director clínico firma las auditorías'.length }, original: { inicio: 14, fin: 14 + FIRMA.length - 1 } }],
    });
  });

  it('TODAS las apariciones, y el tramo original de cada una es su pasaje', () => {
    const r = ubicarCita(TEXTO, FIRMA);
    if (r.estado !== 'ubicada') throw new Error(r.estado);
    expect(r.apariciones).toHaveLength(2);
    // el punto final se lo come la normalización: el pasaje acaba en la «s»
    for (const a of r.apariciones) expect(TEXTO.slice(a.original.inicio, a.original.fin)).toBe(FIRMA.slice(0, -1));
    expect(r.apariciones[1].original.inicio).toBe(TEXTO.lastIndexOf(FIRMA));
  });

  it('las que se pisan también cuentan: «aa» está dos veces en «aaa»', () => {
    const r = ubicarCita('aaa', 'aa');
    if (r.estado !== 'ubicada') throw new Error(r.estado);
    expect(r.apariciones.map(a => a.normalizado)).toEqual([{ inicio: 0, fin: 2 }, { inicio: 1, fin: 3 }]);
  });

  it('con otros espacios, mayúsculas y signos la encuentra, y el pasaje es el del original', () => {
    const r = ubicarCita(TEXTO, 'la DECISIÓN de retirar un autoclave no es delegable');
    if (r.estado !== 'ubicada') throw new Error(r.estado);
    const [a] = r.apariciones;
    expect(TEXTO.slice(a.original.inicio, a.original.fin)).toBe('La decisión de retirar un autoclave\nno es delegable');
  });

  it('coincide con la puerta de citas: donde findBestMatch da el recorte normalizado, el primer tramo es ese recorte', () => {
    const cita = 'la decisión de retirar un autoclave no es delegable';
    const r = ubicarCita(TEXTO, cita);
    if (r.estado !== 'ubicada') throw new Error(r.estado);
    expect(TEXTO.slice(r.apariciones[0].original.inicio, r.apariciones[0].original.fin)).toBe(findBestMatch(TEXTO, cita));
  });

  it('se buscó y no está: la frase editada no se encuentra, ni con otra tilde (la normalización no las quita)', () => {
    expect(ubicarCita(TEXTO, 'El Director Médico firma las auditorías.')).toEqual({ estado: 'no_encontrada' });
    expect(ubicarCita(TEXTO, 'El Director Clinico firma las auditorias.')).toEqual({ estado: 'no_encontrada' });
  });

  it('no se buscó: la cita vacía, o la que se queda en nada al normalizar, no es «no está»', () => {
    expect(ubicarCita(TEXTO, '')).toEqual({ estado: 'cita_vacia' });
    expect(ubicarCita(TEXTO, ' «…» ')).toEqual({ estado: 'cita_vacia' });
  });

  it('el texto preparado una vez da lo mismo que el texto crudo', () => {
    const preparado = prepararTexto(TEXTO);
    for (const cita of [FIRMA, 'no es delegable', 'nada de esto']) expect(ubicarCita(preparado, cita)).toEqual(ubicarCita(TEXTO, cita));
  });
});
