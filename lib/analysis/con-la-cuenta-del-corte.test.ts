import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { conLaCuentaDelCorte } from './con-la-cuenta-del-corte';
import { contarCortada, contarContinuacion, INTERRUPTOR_DEL_CORTE } from '@/lib/llm/corte-por-tokens';
import { CONTADORES_DEL_CORTE } from './contadores-del-corte';
import type { FinalAnalysis } from './types';

/**
 * LA CUENTA DEL CORTE EN EL ANÁLISIS (16/12/2026). Apagado, el análisis sale tal cual, sin una clave nueva; encendido,
 * con los catorce contadores, también a cero. Y el cableado que la suite no puede ejecutar (necesita Supabase y Pinecone),
 * vigilado en el código como en `registro-en-el-pipeline.test.ts`.
 */
const analisis = { recommendation: 'INDEXAR', pipelineCounters: { 'juez.citas_recompuestas': 2 } } as unknown as FinalAnalysis;

describe('la cuenta del corte en el análisis', () => {
  afterEach(() => { vi.unstubAllEnvs(); });

  it('APAGADO: el análisis sale tal cual, aunque haya habido cortes que contar', async () => {
    const r = await conLaCuentaDelCorte(async () => { contarCortada('juez'); return analisis; });
    expect(r).toBe(analisis);
  });

  it('ENCENDIDO: los catorce, también a cero, junto a los que ya había', async () => {
    vi.stubEnv(INTERRUPTOR_DEL_CORTE, '1');
    const r = await conLaCuentaDelCorte(async () => {
      contarCortada('verificador'); contarCortada('juez'); contarCortada('sin_etapa');
      contarContinuacion('sin_tiempo');
      return analisis;
    });
    expect(Object.keys(r.pipelineCounters ?? {}).filter(k => (CONTADORES_DEL_CORTE as readonly string[]).includes(k)).sort())
      .toEqual([...CONTADORES_DEL_CORTE].sort());
    expect(r.pipelineCounters).toMatchObject({
      'juez.citas_recompuestas': 2, 'averia.respuesta_cortada_verificador': 1, 'averia.respuesta_cortada_juez': 1,
      'averia.respuesta_cortada_otra': 1, 'averia.respuesta_cortada_rerank': 0, 'juez.continuacion_sin_tiempo': 1,
      'juez.continuacion_lanzada': 0,
    });
  });
});

describe('el cableado que la suite no ejecuta', () => {
  const pipeline = readFileSync('lib/analysis/pipeline.ts', 'utf8').replace(/\r\n/g, '\n');
  const ruta = readFileSync('app/api/analyze-v2/route.ts', 'utf8').replace(/\r\n/g, '\n');

  it('las dos entradas del pipeline abren la cuenta', () => {
    for (const nombre of ['runAnalysisPipeline', 'runExhaustiveAnalysisPipeline']) {
      const i = pipeline.indexOf(`export async function ${nombre}(`);
      const cuerpo = pipeline.slice(i, pipeline.indexOf('\n}\n', i));
      expect(cuerpo).toContain('return conLaCuentaDelCorte(');
    }
  });

  it('la hora límite va de la ruta del rápido al juez', () => {
    expect(ruta).toContain('horaLimiteDelJuez: horaLimiteDelJuez(startedAt, maxDuration),');
    expect(ruta).toMatch(/export async function POST\(req: NextRequest\) \{\n {2}const startedAt = Date\.now\(\);/);
    expect(pipeline).toContain('horaLimite: input.horaLimiteDelJuez,');
  });
});
