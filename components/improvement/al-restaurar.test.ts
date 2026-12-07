import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { huellaDeDescarte, marcarDescartadas } from '@/lib/analysis/descartes';
import { alRestaurar } from './al-restaurar';
import { problemsFromAnalysis, type RawAnalysis } from './problems';

/**
 * «RESTAURAR» MANDA LAS HUELLAS DE TODOS LOS DESCARTES QUE RECONOCEN EL HALLAZGO (director, 07/12/2026, paso 3). Lo
 * que añade al cuerpo, el camino del campo desde el marcado del servidor hasta el problema de la pantalla, y el
 * cableado del modal (se lee el código: el hook no se ejecuta aquí).
 */
const h = (c: string) => c.repeat(64);

describe('alRestaurar', () => {
  it('al restaurar, las huellas que trajo el hallazgo', () => {
    expect(alRestaurar({ descartesQueLoReconocen: [h('a'), h('b')] }, false)).toEqual({ descartesQueLoReconocen: [h('a'), h('b')] });
  });

  it('al descartar, nada', () => {
    expect(alRestaurar({ descartesQueLoReconocen: [h('a')] }, true)).toEqual({});
  });

  it('sin huellas (o vacías), nada: el cuerpo de siempre', () => {
    expect(alRestaurar({}, false)).toEqual({});
    expect(alRestaurar({ descartesQueLoReconocen: [] }, false)).toEqual({});
  });
});

describe('el camino del campo: marcado del servidor → JSON → problema de la pantalla', () => {
  const DOC = 'aaaaaaaa-0000-0000-0000-000000000000';
  const OTRO = 'bbbbbbbb-0000-0000-0000-000000000000';
  const hallazgo = { topic: 't', newDocSays: 'dice esto', existingDocSays: 'dice lo otro', existingDocument: 'Otro.docx', existingDocumentId: OTRO };
  const huella = huellaDeDescarte({ documentoEnRevision: DOC, coordenadas: { existingDocumentId: OTRO, newDocSays: hallazgo.newDocSays, existingDocSays: hallazgo.existingDocSays } })!;

  it('contradicciones e inconsistencias menores llegan al problema con sus huellas', () => {
    const marcadas = marcarDescartadas([hallazgo], { documentoEnRevision: DOC, descartes: new Set([huella]) });
    const analisis = JSON.parse(JSON.stringify({ discrepancies: marcadas, minorInconsistencies: marcadas })) as RawAnalysis;
    const problemas = problemsFromAnalysis(analisis);
    expect(problemas.map(p => [p.type, p.dismissed, p.descartesQueLoReconocen])).toEqual([
      ['contradiccion', true, [huella]],
      ['inconsistencia_menor', true, [huella]],
    ]);
    expect(alRestaurar(problemas[0], false)).toEqual({ descartesQueLoReconocen: [huella] });
  });
});

describe('el cableado del modal', () => {
  const hook = readFileSync('components/improvement/useCrossDocAnalysis.ts', 'utf8');

  it('los dos cuerpos de /api/findings/dismiss (tabular y prosa) llevan alRestaurar del hallazgo que se toca', () => {
    expect(hook.split('...alRestaurar(target, isDismissing),').length - 1).toBe(2);
    expect(hook).toContain('const target = prev.find(p => p.id === problemId);');
  });
});
