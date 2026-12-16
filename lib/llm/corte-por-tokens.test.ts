import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * EL CORTE POR `max_tokens` EN EL CLIENTE COMÚN (16/12/2026; `corte-por-tokens.ts`). El modelo está simulado: nada sale
 * a la red. Lo que se comprueba, y cada caso separa el diseño aprobado de uno equivocado:
 *   · APAGADO, todo como hoy: el JSON cortado se repara y se devuelve, sin error; también con «true» o «0» (falla cerrado);
 *   · ENCENDIDO, `RespuestaCortada` con su etapa, su texto y las mismas opciones, sin pedir la vuelta 2 y apuntando lo
 *     gastado; cortada sin texto, también `RespuestaCortada` y no «Empty text»; una respuesta entera, como siempre;
 *   · la cuenta por etapa, dentro de su contexto y en los dos estados; fuera de él, nada.
 */
vi.mock('./rate-limiter', () => ({
  acquireRateLimit: async () => '0',
  recordUsage: async () => {},
  currentWindowStart: () => '0',
  EST_OUTPUT_TOKENS: { json: 1000, texto: 1000, agente: 1000 },
}));

import { callAnthropicJson, callAnthropicText } from './anthropic-client';
import { RespuestaCortada, conCuentasDelCorte, INTERRUPTOR_DEL_CORTE } from './corte-por-tokens';

const CORTADO = '{"a": [1, 2, 3';

/** Respuestas en orden, [texto, stop_reason]. Devuelve cuántas peticiones se hicieron. */
function simularApi(respuestas: [string | null, string][]) {
  const cola = [...respuestas];
  const peticiones: string[] = [];
  vi.stubGlobal('fetch', async (_url: string, init: { body: string }) => {
    peticiones.push(init.body);
    const [texto, parada] = cola.shift() ?? ['{"ok":true}', 'end_turn'];
    return { ok: true, status: 200, json: async () => ({
      content: texto === null ? [{ type: 'thinking', thinking: '…' }] : [{ type: 'text', text: texto }],
      usage: { input_tokens: 7, output_tokens: 16000 }, stop_reason: parada }) };
  });
  return peticiones;
}

describe('el corte por max_tokens en el cliente común', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it('APAGADO: el JSON cortado se repara y se devuelve como hoy, con una sola petición; «true» y «0» también lo dejan apagado', async () => {
    for (const valor of [undefined, 'true', '0']) {
      if (valor !== undefined) vi.stubEnv(INTERRUPTOR_DEL_CORTE, valor);
      const peticiones = simularApi([[CORTADO, 'max_tokens']]);
      await expect(callAnthropicJson('hola', { etiqueta: { etapa: 'rerank' } })).resolves.toEqual({ a: [1, 2, 3] });
      expect(peticiones).toHaveLength(1);
      vi.unstubAllEnvs();
    }
  });

  it('ENCENDIDO: RespuestaCortada con su etapa, su texto y las mismas opciones; sin vuelta 2; lo gastado, apuntado', async () => {
    vi.stubEnv(INTERRUPTOR_DEL_CORTE, '1');
    const peticiones = simularApi([[CORTADO, 'max_tokens']]);
    const gastado: number[] = [];
    const opciones = { etiqueta: { etapa: 'juez' as const, pareja: 'c' }, alTerminar: (u: { outputTokens: number }) => { gastado.push(u.outputTokens); } };
    const err = await callAnthropicJson('hola', opciones).catch((e: unknown) => e) as RespuestaCortada;
    expect(err).toBeInstanceOf(RespuestaCortada);
    expect(err.etapa).toBe('juez');
    expect(err.textoParcial).toBe(CORTADO);
    expect(err.opciones.etiqueta).toEqual({ etapa: 'juez', pareja: 'c' });
    expect(err.message).toBe('respuesta cortada por max_tokens (juez)');
    expect(peticiones).toHaveLength(1);
    expect(gastado).toEqual([16000]);
  });

  it('ENCENDIDO: cortada sin texto (en el razonamiento) también es RespuestaCortada, con el texto vacío', async () => {
    vi.stubEnv(INTERRUPTOR_DEL_CORTE, '1');
    simularApi([[null, 'max_tokens']]);
    const err = await callAnthropicJson('hola', { etiqueta: { etapa: 'juez' } }).catch((e: unknown) => e) as RespuestaCortada;
    expect(err).toBeInstanceOf(RespuestaCortada);
    expect(err.textoParcial).toBe('');
  });

  it('APAGADO, la cortada sin texto sigue siendo «Empty text», como hoy', async () => {
    simularApi([[null, 'max_tokens']]);
    const err = await callAnthropicText('hola', { etiqueta: { etapa: 'arbitro' } }).catch(e => e);
    expect(err).not.toBeInstanceOf(RespuestaCortada);
    expect(String(err.message)).toContain('Empty text');
  });

  it('ENCENDIDO: una respuesta entera sale como siempre; también por la vía de texto, la del árbitro', async () => {
    vi.stubEnv(INTERRUPTOR_DEL_CORTE, '1');
    simularApi([['{"ok":true}', 'end_turn'], ['texto', 'end_turn'], ['tex', 'max_tokens']]);
    await expect(callAnthropicJson('hola', { etiqueta: { etapa: 'rerank' } })).resolves.toEqual({ ok: true });
    await expect(callAnthropicText('hola', { etiqueta: { etapa: 'arbitro' } })).resolves.toBe('texto');
    await expect(callAnthropicText('hola', { etiqueta: { etapa: 'arbitro' } })).rejects.toBeInstanceOf(RespuestaCortada);
  });

  it('la cuenta por etapa, en los dos estados, sólo dentro de su contexto', async () => {
    simularApi([[CORTADO, 'max_tokens'], [CORTADO, 'max_tokens'], ['{"ok":true}', 'end_turn'], [CORTADO, 'max_tokens']]);
    const { cuentas } = await conCuentasDelCorte(async () => {
      await callAnthropicJson('hola', { etiqueta: { etapa: 'rerank' } });
      await callAnthropicJson('hola', { etiqueta: { etapa: 'sintesis' } });
      await callAnthropicJson('hola', { etiqueta: { etapa: 'sintesis' } });
    });
    expect(cuentas.cortadas).toEqual({ rerank: 1, sintesis: 1 });
    await callAnthropicJson('hola', { etiqueta: { etapa: 'rerank' } });   // fuera: no hay a quién contar, y no lanza
    expect(cuentas.cortadas).toEqual({ rerank: 1, sintesis: 1 });
  });
});
