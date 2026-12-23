import { readFileSync } from 'node:fs';
import { describe, it, expect, vi, afterEach } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { runAnalysisPipeline, runExhaustiveAnalysisPipeline } from './pipeline';
import { huellaDelTexto } from './comparaciones-de-parejas';
import { generateContentHash } from './hash-check';

/**
 * LA HUELLA DEL ANALIZADO EN EL ANÁLISIS (arquitecto, 18/12/2026, 10:15, punto 4c): las dos entradas del pipeline
 * dejan `huellaDelAnalizado` en el resultado, también en el duplicado exacto. Se ejercita el duplicado exacto (no llama
 * al modelo); el camino completo, leyendo el código.
 */
afterEach(() => { vi.restoreAllMocks(); });

/** Supabase con lo justo: la consulta del hash devuelve un duplicado; cualquier otra lectura, vacía. */
function conDuplicado(): SupabaseClient {
  const consulta: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'neq', 'limit', 'in', 'order']) consulta[m] = () => consulta;
  consulta.then = (ok: (r: unknown) => unknown) => ok({ data: [{ id: 'd1', name: 'IGUAL.docx' }], error: null });
  return { from: () => consulta } as unknown as SupabaseClient;
}

const TEXTO = 'Primer párrafo␞Segundo párrafo';
const input = { newDocumentText: TEXTO, newDocumentName: 'N.docx', sampleTexts: [], orgId: 'o', supabase: conDuplicado() };

describe('huellaDelAnalizado', () => {
  it('el rápido la pone en el duplicado exacto, con la expresión de content_hash', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const r = await runAnalysisPipeline(input);
    expect(r.isDuplicate).toBe(true);
    expect(r.huellaDelAnalizado).toBe(huellaDelTexto(TEXTO));
    expect(r.huellaDelAnalizado).toBe(generateContentHash('Primer párrafo\n\nSegundo párrafo'));
  });

  it('el exhaustivo también', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const r = await runExhaustiveAnalysisPipeline(input);
    expect(r.isDuplicate).toBe(true);
    expect(r.huellaDelAnalizado).toBe(huellaDelTexto(TEXTO));
  });

  it('arquitectura: las tres salidas la ponen, y la ruta guarda el análisis entero', () => {
    const p = readFileSync('lib/analysis/pipeline.ts', 'utf8').replace(/\r\n/g, '\n');
    expect(p.split('huellaDelAnalizado: huellaDelTexto(input.newDocumentText)').length - 1).toBe(3);
    expect(p).toContain("return { ...buildExactDuplicateResponse(hashResult.duplicateOfName!, 'quick'), huellaDelAnalizado: huellaDelTexto(input.newDocumentText) };");
    expect(p).toContain('llamadasAlModelo: registro, huellaDelAnalizado: huellaDelTexto(input.newDocumentText) };');
    const ruta = readFileSync('app/api/analyze-v2/route.ts', 'utf8').replace(/\r\n/g, '\n');
    expect(ruta).toContain('analysis: { ...analysis, pipelineCounters: mergeCounters(analysis.pipelineCounters, contadoresDeLosTrozos, marcado.contadores, puerta.contadores) },');
  });
});
