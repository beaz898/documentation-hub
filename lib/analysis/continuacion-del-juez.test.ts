import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * LA CONTINUACIÓN DEL JUEZ TRAS UN CORTE (16/12/2026; `continuacion-del-juez.ts`). El cliente es el de verdad y el
 * modelo está simulado (nada sale a la red): el corte lo detecta `anthropic-client.ts`, el juez continúa, y lo que se
 * publica pasa por su puerta de citas como siempre. Cada caso separa el diseño aprobado de uno equivocado:
 *   · el control de hoy: APAGADO, el corte se recorta hasta la última llave y lo que faltaba se pierde en silencio;
 *   · ENCENDIDO con continuación buena: las de antes y las de después, sin repetidas, y la petición normal idéntica;
 *   · continuación cortada, sin tiempo para lanzarla o sin terminar a tiempo: LÍMITE (se cobra, sin fallo de etapa) y lo
 *     encontrado se queda; y el control: una continuación que falla de verdad sigue yendo al fallo de etapa `judge`;
 *   · ENCENDIDO sin corte: lo mismo que apagado, con la misma petición;
 *   · los dos números (el margen y el mínimo), con su caso decisivo.
 */
vi.mock('@/lib/llm/rate-limiter', () => ({
  acquireRateLimit: async () => '0',
  recordUsage: async () => {},
  currentWindowStart: () => '0',
  EST_OUTPUT_TOKENS: { json: 1000, texto: 1000, agente: 1000 },
}));

import { judgeAllDocuments } from './judge';
import { stageFailureContext } from './stage-failures';
import { conCuentasDelCorte, INTERRUPTOR_DEL_CORTE, RespuestaCortada } from '@/lib/llm/corte-por-tokens';
import { contadoresDelCorte } from './contadores-del-corte';
import {
  continuarTrasElCorte, entradasCompletas, horaLimiteDelJuez, unirConLaContinuacion,
  MARGEN_TRAS_EL_JUEZ_MS, MINIMO_PARA_CONTINUAR_MS,
} from './continuacion-del-juez';
import type { JudgeResponse, ObtenerRespuestaDelJuez } from './judge';
import type { StageFailure } from './types';

const A = [
  'Los contenedores del grupo tres se retiran cada setenta y dos horas como máximo desde su cierre.',
  'El punto de retirada centralizado está en el sótano del edificio norte, junto al muelle de carga.',
  'Las gasas y los guantes usados se depositan en la bolsa negra de residuos asimilables a urbanos.',
];
const C = [
  'Los contenedores del grupo tres se retiran cada cuarenta y ocho horas como máximo desde su cierre.',
  'El punto de retirada centralizado está en la planta baja del edificio sur, junto a la entrada.',
  'Las gasas y los guantes usados se depositan en la bolsa amarilla de residuos biosanitarios.',
];
const contra = (i: number) => ({ topic: `tema ${i}`, newDocSays: A[i], existingDocSays: C[i], severity: 'contradiction' });
const entera = (is: number[]) => JSON.stringify({ overlapPercent: 10, verdict: 'tema_similar', contradictions: is.map(contra), overlappingContent: [], uniqueToNewDoc: [] });
/** Cortada dentro de la cita del candidato de la tercera: «…en la bolsa». */
const CORTADA = `{"overlapPercent": 10, "verdict": "tema_similar", "contradictions": [${JSON.stringify(contra(0))}, ${JSON.stringify(contra(1))}, {"topic": "tema 2", "newDocSays": "${A[2]}", "existingDocSays": "Las gasas y los guantes usados se depositan en la bolsa`;

function simularApi(respuestas: [string, string][]) {
  const cola = [...respuestas];
  const cuerpos: string[] = [];
  vi.stubGlobal('fetch', async (_url: string, init: { body: string }) => {
    cuerpos.push(init.body);
    const [texto, parada] = cola.shift() ?? [entera([]), 'end_turn'];
    return { ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text: texto }], usage: { input_tokens: 7, output_tokens: 900 }, stop_reason: parada }) };
  });
  return cuerpos;
}

async function juzgar(horaLimite?: number) {
  const fallos: StageFailure[] = [];
  const { resultado, cuentas } = await conCuentasDelCorte(() => stageFailureContext.run(fallos, () => judgeAllDocuments({
    newDocumentName: 'A.docx', newDocumentSample: A.join(' '),
    candidates: [{ documentId: 'c', documentName: 'C.docx', source: 'manual', rerankReason: '', rerankConfidence: 'alta',
      fragments: C.map((text, i) => ({ text, documentId: 'c', documentName: 'C.docx', source: 'manual' as const, score: 0.9, chunkIndex: i })) }],
    chunksByDocument: new Map([['c', C.map((text, i) => ({ chunkIndex: i, chunkType: 'text' as const, text, sheetName: null, tableId: null, rowIndex: null, cells: null, columnOrder: null }))]]),
    horaLimite,
  })));
  const publicadas = resultado.judgments[0].contradictions.map(c => [c.newDocSays, c.existingDocSays]);
  return { publicadas, fallos: fallos.map(f => f.stage), limites: cuentas.limites.map(l => l.stage), contadores: contadoresDelCorte(cuentas) };
}

describe('la continuación del juez, con el cliente de verdad y el modelo simulado', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it('CONTROL DE HOY: apagado, el corte se recorta hasta la última llave y lo que faltaba se pierde EN SILENCIO', async () => {
    simularApi([[CORTADA, 'max_tokens']]);
    const { publicadas, fallos } = await juzgar();
    expect(publicadas).toEqual([[A[0], C[0]], [A[1], C[1]]]);
    expect(fallos).toEqual([]);   // ni incompleto ni aviso: es lo que deja de pasar con el interruptor encendido
  });

  it('encendido, continuación buena: las de antes y las de después, sin repetidas; la petición normal, idéntica a la de apagado', async () => {
    const apagado = simularApi([[entera([0, 1, 2]), 'end_turn']]);
    await juzgar();
    vi.stubEnv(INTERRUPTOR_DEL_CORTE, '1');
    // La continuación repite la segunda (ya recogida) y trae la tercera entera.
    const cuerpos = simularApi([[CORTADA, 'max_tokens'], [entera([1, 2]), 'end_turn']]);
    const { publicadas, fallos, contadores } = await juzgar(Date.now() + 60_000);
    expect(publicadas).toEqual([[A[0], C[0]], [A[1], C[1]], [A[2], C[2]]]);
    expect(fallos).toEqual([]);
    expect(cuerpos).toHaveLength(2);
    expect(cuerpos[0]).toBe(apagado[0]);
    expect(cuerpos[1]).toContain('CONTINUACIÓN. Tu respuesta anterior');
    // lo recogido va en la continuación (los títulos sólo existen en la respuesta del juez, no en los documentos)
    expect(cuerpos[0]).not.toContain('tema 0');
    expect(cuerpos[1]).toContain('tema 0');
    expect(cuerpos[1]).toContain('tema 1');
    expect(cuerpos[1]).not.toContain('Las gasas y los guantes usados se depositan en la bolsa"');   // la cortada no se manda como recogida
    expect(contadores).toMatchObject({
      'averia.respuesta_cortada_juez': 1, 'juez.continuacion_lanzada': 1, 'juez.continuacion_completa': 1,
      'juez.continuacion_fallida': 0, 'juez.continuacion_sin_tiempo': 0, 'juez.continuacion_repetidas_quitadas': 1,
    });
  });

  it('encendido, continuación cortada: LÍMITE (se cobra, sin fallo de etapa), y lo encontrado antes se queda', async () => {
    vi.stubEnv(INTERRUPTOR_DEL_CORTE, '1');
    simularApi([[CORTADA, 'max_tokens'], ['{"contradictions": [', 'max_tokens']]);
    const { publicadas, fallos, limites, contadores } = await juzgar(Date.now() + 60_000);
    expect(publicadas).toEqual([[A[0], C[0]], [A[1], C[1]]]);
    expect(fallos).toEqual([]);
    expect(limites).toEqual(['judge']);
    expect(contadores).toMatchObject({
      'averia.respuesta_cortada_juez': 2, 'juez.continuacion_lanzada': 1, 'juez.continuacion_cortada': 1,
      'juez.continuacion_fallida': 0, 'juez.continuacion_completa': 0,
    });
  });

  it('encendido, sin tiempo para continuar: no se lanza; LÍMITE (se cobra), y lo encontrado se queda', async () => {
    vi.stubEnv(INTERRUPTOR_DEL_CORTE, '1');
    const cuerpos = simularApi([[CORTADA, 'max_tokens']]);
    const { publicadas, fallos, limites, contadores } = await juzgar(Date.now() + 5_000);
    expect(cuerpos).toHaveLength(1);
    expect(publicadas).toEqual([[A[0], C[0]], [A[1], C[1]]]);
    expect(fallos).toEqual([]);
    expect(limites).toEqual(['judge']);
    expect(contadores).toMatchObject({ 'juez.continuacion_sin_tiempo': 1, 'juez.continuacion_lanzada': 0 });
  });

  it('encendido sin corte: lo mismo que apagado, con la misma petición y una sola llamada', async () => {
    const apagado = simularApi([[entera([0, 1]), 'end_turn']]);
    const antes = await juzgar();
    vi.stubEnv(INTERRUPTOR_DEL_CORTE, '1');
    const encendido = simularApi([[entera([0, 1]), 'end_turn']]);
    const despues = await juzgar(Date.now() + 60_000);
    expect(despues.publicadas).toEqual(antes.publicadas);
    expect(encendido).toEqual(apagado);
    expect(despues.fallos).toEqual([]);
  });
});

describe('las piezas de la continuación', () => {
  it('entradasCompletas tira la última sólo de la lista abierta en el corte; un texto ilegible no deja nada', () => {
    const r = entradasCompletas('{"overlapPercent": 30, "verdict": "tema_similar", "contradictions": [1, 2], "uniqueToNewDoc": ["x", "y"');
    expect(r.contradictions).toEqual([1, 2]);
    expect(r.uniqueToNewDoc).toEqual(['x']);
    // una lista CERRADA está entera y no pierde nada; la abierta pierde la última, aunque el corte caiga en una clave
    const enUnaClave = entradasCompletas('{"contradictions": [1, 2], "uniqueToNewDoc": ["x", "y"], "overlappingContent": [{"a": 1}, {"b');
    expect(enUnaClave.contradictions).toEqual([1, 2]);
    expect(enUnaClave.uniqueToNewDoc).toEqual(['x', 'y']);
    expect(enUnaClave.overlappingContent).toEqual([{ a: 1 }]);
    expect(entradasCompletas('{"contradictions": [{"topic": "t", "severity": "contr').contradictions).toEqual([]);
    expect(r.overlapPercent).toBe(30);
    expect(entradasCompletas('')).toEqual({ overlapPercent: 0, verdict: 'sin_relacion', contradictions: [], overlappingContent: [], uniqueToNewDoc: [] });
  });

  it('unir quita lo repetido literal (las contradicciones por sus dos citas) y deja lo reformulado', () => {
    const recogido = { overlapPercent: 5, verdict: 'tema_similar', contradictions: [contra(0)], overlappingContent: [{ d: 1 }], uniqueToNewDoc: ['u'] } as unknown as JudgeResponse;
    const otraRedaccion = { ...contra(0), topic: 'otro tema', newDocSays: A[0].replace('setenta', '70') };
    const llegada = { overlapPercent: 9, verdict: 'tema_similar', contradictions: [{ ...contra(0), topic: 'otro título' }, otraRedaccion], overlappingContent: [{ d: 1 }, { d: 2 }], uniqueToNewDoc: ['u', 'v'] } as unknown as JudgeResponse;
    const { unida, repetidas } = unirConLaContinuacion(recogido, llegada);
    expect(unida.contradictions).toEqual([contra(0), otraRedaccion]);
    expect(unida.overlappingContent).toEqual([{ d: 1 }, { d: 2 }]);
    expect(unida.uniqueToNewDoc).toEqual(['u', 'v']);
    expect(unida.overlapPercent).toBe(9);
    expect(repetidas).toBe(3);
  });

  const cortadaVacia = () => new RespuestaCortada('juez', '{"contradictions": [{"topic": "t0"}, {"topic": "t1"', { etiqueta: { etapa: 'juez', pareja: 'c' } }, { inputTokens: 0, outputTokens: 0, cacheCreationTokens: 0, cacheReadTokens: 0, parametros: { maxTokens: 1, temperatura: 'sin_enviar', esfuerzo: 'sin_enviar' } });
  async function continuar(obtener: ObtenerRespuestaDelJuez, crearSenal?: (ms: number) => AbortSignal) {
    const fallos: StageFailure[] = [];
    const { resultado, cuentas } = await conCuentasDelCorte(() => stageFailureContext.run(fallos, () =>
      continuarTrasElCorte(cortadaVacia(), { obtener, prompt: 'p', horaLimite: 100_000, ahora: () => 50_000, crearSenal })));
    return { resultado, fallos: fallos.map(f => f.stage), limites: cuentas.limites.map(l => l.stage), contadores: contadoresDelCorte(cuentas) };
  }

  it('la continuación que no termina a la hora límite: LÍMITE (se cobra), con lo encontrado', async () => {
    const control = new AbortController();
    const r = await continuar(async (_p, o) => {
      control.abort();                                   // la hora límite llega mientras la continuación corre
      expect(o.signal).toBe(control.signal);
      throw new DOMException('The operation was aborted due to timeout', 'TimeoutError');
    }, () => control.signal);
    expect(r.resultado.contradictions).toEqual([{ topic: 't0' }]);
    expect(r.fallos).toEqual([]);
    expect(r.limites).toEqual(['judge']);
    expect(r.contadores).toMatchObject({ 'juez.continuacion_por_tiempo': 1, 'juez.continuacion_fallida': 0 });
  });

  it('CONTROL: la continuación que FALLA DE VERDAD (la red, el modelo) va al fallo de etapa, con su reembolso, como hoy', async () => {
    const r = await continuar(async () => { throw new Error('HTTP 529: overloaded'); }, () => new AbortController().signal);
    expect(r.resultado.contradictions).toEqual([{ topic: 't0' }]);
    expect(r.fallos).toEqual(['judge']);
    expect(r.limites).toEqual([]);
    expect(r.contadores).toMatchObject({ 'juez.continuacion_fallida': 1, 'juez.continuacion_por_tiempo': 0, 'juez.continuacion_cortada': 0 });
  });

  it('un error que no es un corte se relanza tal cual: el juez lo trata como siempre', async () => {
    const otro = new Error('HTTP 500');
    await expect(continuarTrasElCorte(otro, { obtener: async () => { throw new Error('no debía llamarse'); }, prompt: 'p' })).rejects.toBe(otro);
  });

  it('LOS DOS NÚMEROS: la hora límite deja 28 s tras el juez; con 20 s justos se lanza y con uno menos no', async () => {
    expect(MARGEN_TRAS_EL_JUEZ_MS).toBe(28_000);
    expect(horaLimiteDelJuez(1_000_000, 120)).toBe(1_092_000);
    const corte = new RespuestaCortada('juez', '', { etiqueta: { etapa: 'juez', pareja: 'c' } }, { inputTokens: 0, outputTokens: 0, cacheCreationTokens: 0, cacheReadTokens: 0, parametros: { maxTokens: 1, temperatura: 'sin_enviar', esfuerzo: 'sin_enviar' } });
    const lanzadas: Array<Record<string, unknown>> = [];
    const obtener: ObtenerRespuestaDelJuez = async (_p, o) => { lanzadas.push(o as unknown as Record<string, unknown>); return entradasCompletas(""); };
    await stageFailureContext.run([], () => continuarTrasElCorte(corte, { obtener, prompt: 'p', horaLimite: 100_000, ahora: () => 100_000 - MINIMO_PARA_CONTINUAR_MS }));
    await stageFailureContext.run([], () => continuarTrasElCorte(corte, { obtener, prompt: 'p', horaLimite: 100_000, ahora: () => 100_001 - MINIMO_PARA_CONTINUAR_MS }));
    expect(lanzadas).toHaveLength(1);
    expect(lanzadas[0].etiqueta).toEqual({ etapa: 'juez', pareja: 'c' });   // las mismas opciones de la petición cortada
    expect(lanzadas[0].signal).toBeInstanceOf(AbortSignal);                // con la hora límite como tope
    expect(MINIMO_PARA_CONTINUAR_MS).toBe(20_000);
  });
});
