import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * LOS INTENTOS Y EL CORTE DEL CLIENTE (fase 2 del identificador, 14/12/2026). El árbitro tiene un tope de 8 s por
 * llamada; sin esto, una llamada cortada por fuera seguiría reintentando y cobrando. Lo que se comprueba:
 *   · por defecto, todo como hoy: 5 intentos ante un 529, y el `fetch` sin el campo `signal`;
 *   · `intentos: 1`, uno solo; un valor raro (0, NaN, 99) se lleva al margen y nunca pasa de los de hoy;
 *   · con `signal`, el `fetch` la recibe; cortada antes, no se pide nada; cortada durante, no se reintenta.
 * El modelo está simulado: nada sale a la red.
 */
vi.mock('./rate-limiter', () => ({
  acquireRateLimit: async () => '0',
  recordUsage: async () => {},
  currentWindowStart: () => '0',
  EST_OUTPUT_TOKENS: { json: 1000, texto: 1000, agente: 1000 },
}));

import { callAnthropicText } from './anthropic-client';

type Init = { body: string; signal?: AbortSignal };
const vistos: Init[] = [];
function simular(respuesta: (init: Init) => Promise<unknown>) {
  vistos.length = 0;
  vi.stubGlobal('fetch', async (_u: string, init: Init) => { vistos.push(init); return respuesta(init); });
}
const sobrecargado = async () => ({ ok: false, status: 529, text: async () => 'sobrecargado' });
const bien = async () => ({ ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text: 'hola' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } }) });

async function conReloj<T>(fn: () => Promise<T>): Promise<T> {
  vi.useFakeTimers({ toFake: ['setTimeout', 'Date'] });
  const p = fn();
  for (let i = 0; i < 20; i++) await vi.advanceTimersByTimeAsync(25_000);
  return p;
}
const intentosCon = async (opts: Parameters<typeof callAnthropicText>[1]) => {
  simular(sobrecargado);
  await conReloj(() => callAnthropicText('hola', opts).catch(() => null));
  return vistos.length;
};

describe('los intentos y el corte del cliente', () => {
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('por defecto, como hoy: 5 intentos ante un 529, y el fetch sin el campo signal', async () => {
    expect(await intentosCon({})).toBe(5);
    expect(vistos.every(v => !('signal' in v))).toBe(true);
  });

  it('intentos: 1, uno solo; los valores raros, al margen, nunca más de los de hoy', async () => {
    expect(await intentosCon({ intentos: 1 })).toBe(1);
    expect(await intentosCon({ intentos: 2 })).toBe(2);
    expect(await intentosCon({ intentos: 0 })).toBe(1);
    expect(await intentosCon({ intentos: 1.7 })).toBe(1);
    expect(await intentosCon({ intentos: Number.NaN })).toBe(5);
    expect(await intentosCon({ intentos: 99 })).toBe(5);
  });

  it('con signal, el fetch la recibe, y el cuerpo es el mismo que sin ella', async () => {
    const c = new AbortController();
    simular(bien);
    expect(await callAnthropicText('hola', { signal: c.signal })).toBe('hola');
    const [con] = vistos.splice(0);
    await callAnthropicText('hola', {});
    expect(con.signal).toBe(c.signal);
    expect(con.body).toBe(vistos[0].body);
  });

  it('cortada antes de empezar, no se pide nada y lanza', async () => {
    const c = new AbortController();
    c.abort();
    simular(bien);
    await expect(callAnthropicText('hola', { signal: c.signal })).rejects.toThrow();
    expect(vistos).toHaveLength(0);
  });

  it('cortada durante la petición, no se reintenta aunque queden intentos', async () => {
    const c = new AbortController();
    simular(async () => { c.abort(); throw new DOMException('cortada', 'AbortError'); });
    await expect(conReloj(() => callAnthropicText('hola', { signal: c.signal }).catch(e => e))).resolves.toBeInstanceOf(Error);
    expect(vistos).toHaveLength(1);
  });

  it('control: sin la señal, el mismo fallo de red sí se reintenta los 5', async () => {
    simular(async () => { throw new Error('red'); });
    await conReloj(() => callAnthropicText('hola', {}).catch(() => null));
    expect(vistos).toHaveLength(5);
  });
});
