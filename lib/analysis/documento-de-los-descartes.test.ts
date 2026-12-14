import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { resolverDocumentoDeLosDescartes, sujetosDelAnalisis } from './sujetos';

/**
 * EL SUJETO NUEVO: DE QUÉ DOCUMENTO SON LOS DESCARTES (director, 07/12/2026, paso 4 de 5). Sólo decide el marcado. En
 * la bandeja manda el documento en revisión, como hasta hoy; en el rápido del modal, el pedido si es el propietario
 * ya comprobado en la organización. El reparto en la ruta se lee (el alcance de vitest no ejecuta rutas).
 */
const DOC = 'aaaaaaaa-0000-0000-0000-000000000000';
const OTRO = 'bbbbbbbb-0000-0000-0000-000000000000';

describe('resolverDocumentoDeLosDescartes', () => {
  it('la bandeja: el documento en revisión, pida lo que pida', () => {
    expect(resolverDocumentoDeLosDescartes({ enRevision: DOC, pedido: undefined, propietarioComprobado: DOC })).toEqual({ documento: DOC, pedidoRechazado: false });
    expect(resolverDocumentoDeLosDescartes({ enRevision: DOC, pedido: OTRO, propietarioComprobado: DOC })).toEqual({ documento: DOC, pedidoRechazado: false });
  });

  it('el modal: el pedido, si es el propietario comprobado', () => {
    expect(resolverDocumentoDeLosDescartes({ enRevision: null, pedido: DOC, propietarioComprobado: DOC })).toEqual({ documento: DOC, pedidoRechazado: false });
    expect(resolverDocumentoDeLosDescartes({ enRevision: null, pedido: `  ${DOC} `, propietarioComprobado: DOC }).documento).toBe(DOC);
  });

  it('un pedido que no es el propietario comprobado (ajeno, o sin propietario) no entra, y se dice', () => {
    expect(resolverDocumentoDeLosDescartes({ enRevision: null, pedido: OTRO, propietarioComprobado: DOC })).toEqual({ documento: null, pedidoRechazado: true });
    expect(resolverDocumentoDeLosDescartes({ enRevision: null, pedido: DOC, propietarioComprobado: null })).toEqual({ documento: null, pedidoRechazado: true });
  });

  it('sin pedido (el chat), nadie, y no es un rechazo', () => {
    for (const pedido of [undefined, null, '', '   ', 42]) {
      expect(resolverDocumentoDeLosDescartes({ enRevision: null, pedido, propietarioComprobado: DOC }), String(pedido)).toEqual({ documento: null, pedidoRechazado: false });
    }
  });

  it('no toca los otros sujetos: ni excluye, ni revisa, ni da estructura', () => {
    const sin = sujetosDelAnalisis({ documentoPropietario: DOC });
    expect(sujetosDelAnalisis({ documentoPropietario: DOC, documentoDeLosDescartes: OTRO } as Parameters<typeof sujetosDelAnalisis>[0])).toEqual(sin);
  });
});

describe('el reparto en analyze-v2 (se lee el código)', () => {
  const ruta = readFileSync('app/api/analyze-v2/route.ts', 'utf8');

  it('se resuelve con el en revisión, el pedido y el propietario comprobado', () => {
    expect(ruta).toContain('enRevision: documentoEnRevision, pedido: body.documentoDeLosDescartes, propietarioComprobado: documentoPropietario,');
  });

  it('decide el marcado y sólo el marcado (y, desde el 14/12, los descartes que mira el árbitro, que son los mismos: D2)', () => {
    expect(ruta).toContain('documentoEnRevision: descartesDe.documento,');
    expect(ruta).toContain('analizado: descartesDe.documento ? { id: descartesDe.documento, texto: stripSegmentationMarkers(text) } : undefined,');
    // 4 del marcado y 3 del árbitro, en las mismas dos líneas de arriba, repetidas una vez cada una.
    expect(ruta.split('documentoEnRevision: descartesDe.documento,').length - 1).toBe(2);
    expect(ruta.split('analizado: descartesDe.documento ? { id: descartesDe.documento, texto: stripSegmentationMarkers(text) } : undefined,').length - 1).toBe(2);
    expect(ruta.split('descartesDe.').length - 1).toBe(7);
  });
});
