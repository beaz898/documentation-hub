import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * F-128 (19/10/2026): el interruptor del modelo del juez. Sin la variable, el juez llama con
 * Haiku 4.5 y sin `output_config`, exactamente como antes; con `claude-haiku-5-5`, con Haiku 5.5 y
 * el dial de esfuerzo fijado en `medium`. Y el modelo usado queda en la lectura de cada pareja.
 */
const opciones: Record<string, unknown>[] = [];
// 28/10: lo que el cliente leyó del cuerpo enviado; el juez lo guarda tal cual, sin calcularlo él
const PARAMETROS = { maxTokens: 777, temperatura: 'sin_enviar', esfuerzo: 'marca' };
vi.mock('./llm-client', () => ({
  callLLMJson: async (_prompt: string, opts: Record<string, unknown>) => {
    opciones.push(opts);
    // La API respondió con 123 tokens de salida: el juez tiene que guardarlos en la lectura.
    (opts.alTerminar as ((u: { outputTokens: number; parametros: unknown }) => void) | undefined)?.({ outputTokens: 123, parametros: PARAMETROS });
    return { overlapPercent: 0, verdict: 'tema_distinto', contradictions: [], overlappingContent: [], uniqueToNewDoc: [] };
  },
  callLLM: async () => '',
  callLLMWithUsage: async () => ({ text: '', usage: {} }),
}));

import { judgeAllDocuments } from './judge';
import { modeloDelJuez, VARIABLE_ESFUERZO_DEL_JUEZ, VARIABLE_MODELO_DEL_JUEZ } from './modelo-del-juez';
import { HAIKU_55_MODEL, HAIKU_MODEL } from '@/lib/llm/modelos';

async function juzgar() {
  opciones.length = 0;
  const r = await judgeAllDocuments({
    newDocumentName: 'A.docx', newDocumentSample: 'texto del analizado',
    candidates: [{ documentId: 'c', documentName: 'C.docx', source: 'manual', rerankReason: '', rerankConfidence: 'alta',
      fragments: [{ text: 'texto del candidato', documentId: 'c', documentName: 'C.docx', source: 'manual', score: 0.9, chunkIndex: 0 }] }],
  });
  expect(opciones).toHaveLength(1);
  const { alTerminar, etiqueta, ...opts } = opciones[0];
  expect(typeof alTerminar).toBe('function');
  // 3.1.1, paso 3 (21/10): la etiqueta del registro por llamada, aparte para que lo de F-128 siga exacto
  expect(etiqueta).toEqual({ etapa: 'juez', pareja: 'c' });
  return { opts, lectura: r.lecturaDeLasParejas[0] };
}

describe('el modelo del juez', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });

  it('SIN la variable: Haiku 4.5, sin output_config, y lo mismo en la lectura guardada', async () => {
    vi.stubEnv(VARIABLE_MODELO_DEL_JUEZ, undefined as unknown as string);
    delete process.env[VARIABLE_MODELO_DEL_JUEZ];
    expect(modeloDelJuez()).toEqual({ modelo: HAIKU_MODEL, maxOutputTokens: 4096, temperature: 0.1 });
    const { opts, lectura } = await juzgar();
    expect(opts).toEqual({ maxOutputTokens: 4096, temperature: 0.1, modeloExacto: HAIKU_MODEL });
    expect(opts).not.toHaveProperty('outputConfig');
    expect(opts).not.toHaveProperty('sinTemperatura');
    expect(lectura.modelo).toBe(HAIKU_MODEL);
    expect(lectura.tokensDeSalida).toBe(123);
    expect(lectura.parametros).toEqual(PARAMETROS);
  });

  it('con claude-haiku-5-5: Haiku 5.5, SIN temperatura, 16.000 de salida y el dial en medium; la lectura lo dice', async () => {
    vi.stubEnv(VARIABLE_MODELO_DEL_JUEZ, HAIKU_55_MODEL);
    const { opts, lectura } = await juzgar();
    expect(opts).toEqual({ maxOutputTokens: 16000, sinTemperatura: true, modeloExacto: HAIKU_55_MODEL, outputConfig: { effort: 'medium' } });
    expect(opts).not.toHaveProperty('temperature');
    expect(lectura.modelo).toBe(HAIKU_55_MODEL);
    expect(lectura.tokensDeSalida).toBe(123);
    expect(lectura.parametros).toEqual(PARAMETROS);
  });

  // 02/12/2026: ANALYSIS_JUDGE_EFFORT. Sin ella, medium (el caso de arriba); con un nivel, ese nivel
  // en la llamada; con cualquier otra cosa, medium y aviso; con Haiku 4.5, nada viaja y aviso.
  it('con claude-haiku-5-5 y ANALYSIS_JUDGE_EFFORT=high: el dial en high, y lo demás igual', async () => {
    vi.stubEnv(VARIABLE_MODELO_DEL_JUEZ, HAIKU_55_MODEL);
    vi.stubEnv(VARIABLE_ESFUERZO_DEL_JUEZ, 'high');
    const { opts } = await juzgar();
    expect(opts).toEqual({ maxOutputTokens: 16000, sinTemperatura: true, modeloExacto: HAIKU_55_MODEL, outputConfig: { effort: 'high' } });
    vi.stubEnv(VARIABLE_ESFUERZO_DEL_JUEZ, 'low');
    expect(modeloDelJuez().outputConfig).toEqual({ effort: 'low' });
  });

  it('⚠️ CONTROL — un esfuerzo que no es un nivel deja medium y lo dice en el log', () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubEnv(VARIABLE_MODELO_DEL_JUEZ, HAIKU_55_MODEL);
    vi.stubEnv(VARIABLE_ESFUERZO_DEL_JUEZ, 'High');
    expect(modeloDelJuez().outputConfig).toEqual({ effort: 'medium' });
    expect(aviso).toHaveBeenCalledTimes(1);
    vi.stubEnv(VARIABLE_ESFUERZO_DEL_JUEZ, 'medium');
    expect(modeloDelJuez().outputConfig).toEqual({ effort: 'medium' });
    expect(aviso).toHaveBeenCalledTimes(1);
  });

  it('⚠️ CONTROL — con Haiku 4.5 el esfuerzo no viaja, y si está puesto lo dice en el log', () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubEnv(VARIABLE_MODELO_DEL_JUEZ, HAIKU_MODEL);
    vi.stubEnv(VARIABLE_ESFUERZO_DEL_JUEZ, 'high');
    expect(modeloDelJuez()).toEqual({ modelo: HAIKU_MODEL, maxOutputTokens: 4096, temperature: 0.1 });
    expect(aviso).toHaveBeenCalledTimes(1);
  });

  it('⚠️ CONTROL — cualquier otro valor deja Haiku 4.5 y lo dice en el log', () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubEnv(VARIABLE_MODELO_DEL_JUEZ, 'claude-haiku-5');
    expect(modeloDelJuez()).toEqual({ modelo: HAIKU_MODEL, maxOutputTokens: 4096, temperature: 0.1 });
    expect(aviso).toHaveBeenCalledTimes(1);
    vi.stubEnv(VARIABLE_MODELO_DEL_JUEZ, HAIKU_MODEL);
    expect(modeloDelJuez()).toEqual({ modelo: HAIKU_MODEL, maxOutputTokens: 4096, temperature: 0.1 });
    expect(aviso).toHaveBeenCalledTimes(1);
  });
});
