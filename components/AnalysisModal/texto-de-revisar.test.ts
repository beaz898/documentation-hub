import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { claveDeRevisar } from './texto-de-revisar';

const SOLAPA = 'recommendationRevisarSolapamientos';
const SIEMPRE = 'recommendationRevisar';

describe('claveDeRevisar: el texto que acompaña a REVISAR', () => {
  it.each([
    ['sólo solapamientos', { overlaps: [{}] }, SOLAPA],
    ['solapamientos y listas vacías', { overlaps: [{}], discrepancies: [], minorInconsistencies: [], stageFailures: [] }, SOLAPA],
    ['solapamientos y contradicciones descartadas: la ventana no las cuenta', { overlaps: [{}], discrepancies: [{ dismissed: true }] }, SOLAPA],
    ['solapamientos y una contradicción', { overlaps: [{}], discrepancies: [{}] }, SIEMPRE],
    ['sólo contradicciones', { discrepancies: [{}] }, SIEMPRE],
    ['solapamientos e inconsistencias menores', { overlaps: [{}], minorInconsistencies: [{}] }, SIEMPRE],
    ['solapamientos con el análisis incompleto', { overlaps: [{}], stageFailures: [{}] }, SIEMPRE],
    ['sin nada', {}, SIEMPRE],
  ])('%s', (_n, a, clave) => { expect(claveDeRevisar(a)).toBe(clave); });

  const textos = (idioma: 'es' | 'en') =>
    (JSON.parse(readFileSync(`messages/${idioma}.json`, 'utf8')) as { analysis: Record<string, string> }).analysis;
  it('los textos: el del arquitecto, y está en los dos idiomas', () => {
    expect(textos('es')[SOLAPA]).toBe('Parte del contenido ya está en tus documentos. Revísalo antes de decidir.');
    expect(textos('en')[SOLAPA]).toBe('Part of the content is already in your documents. Review it before deciding.');
  });
  it('el cableado (se lee el código)', () => {
    expect(readFileSync('components/AnalysisModal.tsx', 'utf8')).toContain('? t(claveDeRevisar(analysis))');
  });
});
