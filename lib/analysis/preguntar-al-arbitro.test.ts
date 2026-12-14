import { afterEach, describe, expect, it, vi } from 'vitest';

const llamadas: Array<{ prompt: string; opts: Record<string, unknown> }> = [];
vi.mock('./llm-client', () => ({
  callLLM: async (prompt: string, opts: Record<string, unknown>) => { llamadas.push({ prompt, opts }); return '{"G1": [["A"]]}'; },
}));

import {
  interruptorDelArbitro, interseccion, llamarAlModelo, losTresOrdenes, preguntarAlArbitro,
  TOPE_POR_LLAMADA_MS, type LlamarAlArbitro,
} from './preguntar-al-arbitro';
import type { GrupoAPreguntar } from './identidad-con-arbitro';

/** PREGUNTAR AL ÁRBITRO: tres órdenes, la intersección, los topes y el interruptor. Nunca se llama al modelo. */
const tarjeta = (id: string) => ({ id, titulo: `título ${id}`, analizado: `analizado ${id}`, candidato: `candidato ${id}` });
const grupo = (clave: string, ...ids: string[]): GrupoAPreguntar => ({ clave, tarjetas: ids.map(tarjeta) });
/** Contesta juntando por lo que diga `junta` sobre los ids en el orden en que llegan las letras. */
const contesta = (reparto: (ids: string[]) => string[][]): LlamarAlArbitro => async prompt => {
  const letras = [...prompt.matchAll(/^\[([A-Z])\] Título: «título ([^»]*)»/gm)].map(m => [m[1], m[2]] as const);
  const deId = new Map(letras.map(([l, id]) => [id, l]));
  return JSON.stringify({ G1: reparto(letras.map(x => x[1])).map(e => e.map(id => deId.get(id)!)) });
};
afterEach(() => { vi.useRealTimers(); llamadas.length = 0; });

describe('los tres órdenes y la intersección', () => {
  it('el dado, el inverso y el girado a la mitad', () => {
    expect(losTresOrdenes(['a', 'b', 'c', 'd', 'e'])).toEqual([['a', 'b', 'c', 'd', 'e'], ['e', 'd', 'c', 'b', 'a'], ['c', 'd', 'e', 'a', 'b']]);
    expect(losTresOrdenes(['a', 'b'])).toEqual([['a', 'b'], ['b', 'a'], ['b', 'a']]);
  });
  it('junta sólo lo que juntan todas', () => {
    expect(interseccion([[['a', 'b', 'c'], ['d']], [['a', 'b'], ['c', 'd']], [['b', 'a', 'c', 'd']]])).toEqual([['a', 'b'], ['c'], ['d']]);
    expect(interseccion([[['a', 'b']], [['a', 'b']]])).toEqual([['a', 'b']]);
  });
});

describe('preguntar', () => {
  it('tres llamadas por grupo, cada una con un orden distinto, y la intersección', async () => {
    const vistos: string[][] = [];
    const llamar: LlamarAlArbitro = async (p, s) => { vistos.push([...p.matchAll(/^\[[A-Z]\] Título: «título ([^»]*)»/gm)].map(m => m[1])); return contesta(ids => (vistos.length === 2 ? [ids] : [ids.filter(i => i !== 'z'), ['z']]))(p, s); };
    const r = await preguntarAlArbitro([grupo('g1', 'x', 'y', 'z')], llamar);
    expect(vistos).toEqual([['x', 'y', 'z'], ['z', 'y', 'x'], ['y', 'z', 'x']]);
    expect(r.respuestas.get('g1')!.map(e => [...e].sort())).toEqual([['x', 'y'], ['z']]);
    expect(r.cuentas).toMatchObject({ llamadas: 3, fallidas: 0, porTiempo: 0, ilegibles: 0 });
  });

  it('una que falla, o una ilegible, deja el grupo sin respuesta; los otros grupos no se enteran', async () => {
    let deG1 = 0;
    const llamar: LlamarAlArbitro = async (p, s) => {
      if (p.includes('«título m»') && ++deG1 === 3) throw new Error('red');
      return contesta(ids => [ids])(p, s);
    };
    const r = await preguntarAlArbitro([grupo('g1', 'm', 'n'), grupo('g2', 'p', 'q')], llamar);
    expect(r.respuestas.get('g1')).toBeNull();
    expect(r.respuestas.get('g2')).toEqual([['p', 'q']]);
    expect(r.cuentas).toMatchObject({ llamadas: 6, fallidas: 1 });
    const ilegible: LlamarAlArbitro = async (p, s) => `Mi respuesta: ${await contesta(ids => [ids])(p, s)}`;
    const r2 = await preguntarAlArbitro([grupo('g1', 'm', 'n')], ilegible);
    expect(r2.respuestas.get('g1')).toBeNull();
    expect(r2.cuentas.ilegibles).toBe(3);
  });

  it('el tope es de 8 s por llamada: a los 7.999 ms no se corta; a los 8.000, sí, y la señal llega al cliente', async () => {
    expect(TOPE_POR_LLAMADA_MS).toBe(8_000);
    vi.useFakeTimers();
    const señales: AbortSignal[] = [];
    const llamar: LlamarAlArbitro = (p, s) => {
      señales.push(s);
      if (señales.length === 1) return new Promise((_, no) => s.addEventListener('abort', () => no(new Error('abortada'))));
      return contesta(ids => [ids])(p, s);
    };
    const va = preguntarAlArbitro([grupo('g1', 'a', 'b')], llamar);
    await vi.advanceTimersByTimeAsync(7_999);
    expect(señales[0].aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    const r = await va;
    expect(señales[0].aborted).toBe(true);
    expect(r.respuestas.get('g1')).toBeNull();
    expect(r.cuentas.porTiempo).toBe(1);
  });

  it('una llamada que NO hace caso de la señal y no contesta nunca se da por cortada a los 8 s: la etapa no espera', async () => {
    vi.useFakeTimers();
    const sorda: LlamarAlArbitro = (p, s) => (p.includes('«título a»') ? new Promise<string>(() => {}) : contesta(ids => [ids])(p, s));
    const va = preguntarAlArbitro([grupo('g1', 'a', 'b'), grupo('g2', 'r', 's')], sorda);
    let acabada = false;
    void va.then(() => { acabada = true; });
    await vi.advanceTimersByTimeAsync(7_999);
    expect(acabada).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    const r = await va;
    expect(r.respuestas.get('g1')).toBeNull();
    expect(r.respuestas.get('g2')).toEqual([['r', 's']]);
    expect(r.cuentas.porTiempo).toBe(3);
  });

  it('sin grupos, ninguna llamada', async () => {
    const llamar = vi.fn<LlamarAlArbitro>();
    const r = await preguntarAlArbitro([], llamar);
    expect(llamar).not.toHaveBeenCalled();
    expect(r.cuentas.llamadas).toBe(0);
  });
});

describe('la llamada de verdad (con el cliente simulado)', () => {
  it('Haiku 5.5, esfuerzo low, sin temperatura, 16000, UN intento, con la señal y la etiqueta del árbitro', async () => {
    const s = new AbortController().signal;
    await llamarAlModelo('hola', s);
    expect(llamadas).toEqual([{ prompt: 'hola', opts: { maxOutputTokens: 16000, sinTemperatura: true, modeloExacto: 'claude-haiku-5-5', outputConfig: { effort: 'low' }, intentos: 1, signal: s, etiqueta: { etapa: 'arbitro' } } }]);
  });
});

describe('el interruptor ANALYSIS_ARBITRO', () => {
  it('encendido sólo con «1»; sin la variable o con cualquier otra cosa, apagado', () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(interruptorDelArbitro({ ANALYSIS_ARBITRO: '1' })).toBe(true);
    expect(interruptorDelArbitro({})).toBe(false);
    for (const raro of ['', '0', 'true', ' 1', '1 ', 'si', 'TRUE', '01']) expect(interruptorDelArbitro({ ANALYSIS_ARBITRO: raro }), raro).toBe(false);
    expect(aviso).toHaveBeenCalledTimes(8);
    expect(aviso.mock.calls.every(c => !String(c[0]).includes('true'))).toBe(true); // sin el valor
    aviso.mockRestore();
  });
});
