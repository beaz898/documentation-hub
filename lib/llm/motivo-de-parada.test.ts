import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * POR QUÉ PARÓ CADA RESPUESTA, EN EL REGISTRO POR LLAMADA (04/12/2026). Antes de medir `effort: high` con `max_tokens` en
 * 16.000 (arquitecto, 04/12): con `medium` la salida del juez llegó a 8.040, así que `high` puede cortarse, y sin el
 * `stop_reason` guardado un corte se leería como «encuentra menos». Lo que se comprueba:
 *   · se guarda tal cual lo da la API, también en la vuelta 2 por JSON mal formado: cada respuesta, el suyo;
 *   · una respuesta 200 sin `stop_reason`, o con uno que no es texto, dice «sin_dato» y no se lo inventa;
 *   · la petición que no tuvo respuesta (un 429) no lo lleva: no hubo parada que contar.
 * El modelo está simulado: nada sale a la red.
 */
vi.mock('./rate-limiter', () => ({
  acquireRateLimit: async () => '0',
  recordUsage: async () => {},
  currentWindowStart: () => '0',
  EST_OUTPUT_TOKENS: { json: 1000, texto: 1000, agente: 1000 },
}));

import { callAnthropicJson } from './anthropic-client';
import { conRegistroDeLlamadas } from '@/lib/observability/registro-de-llamadas';

/** Respuestas en orden: un estado HTTP, o [texto, stop_reason] (`undefined` = el campo no viene). */
function simularApi(respuestas: (number | [string, unknown])[]) {
  const cola = [...respuestas];
  vi.stubGlobal('fetch', async () => {
    const r = cola.shift() ?? ['{"ok":true}', 'end_turn'];
    if (typeof r === 'number') return { ok: false, status: r, text: async () => 'sobrecargado' };
    const [texto, parada] = r;
    return { ok: true, status: 200, json: async () => ({
      content: [{ type: 'text', text: texto }], usage: { input_tokens: 7, output_tokens: 16000 },
      ...(parada === undefined ? {} : { stop_reason: parada }) }) };
  });
}
async function conReloj<T>(fn: () => Promise<T>): Promise<T> {
  vi.useFakeTimers({ toFake: ['setTimeout', 'Date'] });
  const p = fn();
  for (let i = 0; i < 20; i++) await vi.advanceTimersByTimeAsync(25_000);
  return p;
}
async function paradas(respuestas: (number | [string, unknown])[]) {
  simularApi(respuestas);
  const { registro } = await conReloj(() => conRegistroDeLlamadas(async () => {
    await callAnthropicJson('hola', { etiqueta: { etapa: 'juez', pareja: 'c' } }).catch(() => null);
  }));
  return registro.peticiones.map(p => [p.vuelta, p.resultado, p.motivoDeParada ?? 'AUSENTE']);
}

describe('el motivo de parada en el registro por llamada', () => {
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('tal cual lo da la API: un corte por longitud en la vuelta 1 y el fin normal en la 2, cada uno en su petición', async () => {
    expect(await paradas([['esto no es json', 'max_tokens'], ['{"ok":true}', 'end_turn']]))
      .toEqual([[1, 'ok', 'max_tokens'], [2, 'ok', 'end_turn']]);
    expect(await paradas([['{"ok":true}', 'refusal']])).toEqual([[1, 'ok', 'refusal']]);
  });

  it('sin el campo, o con uno que no es texto, «sin_dato»: no se lo inventa', async () => {
    expect(await paradas([['{"ok":true}', undefined]])).toEqual([[1, 'ok', 'sin_dato']]);
    expect(await paradas([['{"ok":true}', null]])).toEqual([[1, 'ok', 'sin_dato']]);
  });

  it('la petición sin respuesta no lo lleva', async () => {
    expect(await paradas([429, ['{"ok":true}', 'end_turn']])).toEqual([[1, 'http', 'AUSENTE'], [1, 'ok', 'end_turn']]);
  });
});
