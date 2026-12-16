import { callLLM } from './llm-client';
import { RespuestaCortada } from '@/lib/llm/corte-por-tokens';
import { HAIKU_55_MODEL } from '@/lib/llm/modelos';
import { leerReparto, prepararReparto, type TarjetaDelArbitro } from './enunciado-del-arbitro';
import type { GrupoAPreguntar } from './identidad-con-arbitro';

/**
 * PREGUNTAR AL ÁRBITRO (fase 2 del identificador, director, 14/12/2026, 16:45). Por cada grupo de la puerta, TRES
 * LLAMADAS EN PARALELO, con tres órdenes distintos de sus tarjetas (el dado, el inverso y el girado a la mitad); se junta
 * sólo lo que juntan las tres. Si una de las tres falla, se corta por tiempo o no se puede leer, el grupo no tiene
 * respuesta (`null`): no se junta nada nuevo y sus pares siguen sin decidir. Una respuesta con texto alrededor del JSON
 * (una de cada 1.600 en el examen) es ilegible: la regla del examen, que no se cambia.
 * EL TOPE: `TOPE_POR_LLAMADA_MS` por llamada, con un solo intento. Al cumplirse se corta la petición (`signal`,
 * `anthropic-client.ts`) y, sin esperar a que el cliente lo note (la espera del limitador de ritmo no se corta), la
 * llamada se da por cortada. Como empiezan todas a la vez, ese tope es también el de la etapa. (Hubo otro de 12 s para
 * la etapa, y ningún caso podía activarlo: lo destapó su mutante, 14/12, y se quitó.) Haiku 5.5, esfuerzo `low`, sin temperatura y
 * con los mismos `max_tokens` que el examen: los parámetros que se midieron.
 * El modelo va inyectado (`llamar`): en las pruebas nunca se llama al de verdad.
 */
export const LLAMADAS_POR_GRUPO = 3;
export const TOPE_POR_LLAMADA_MS = 8_000;

export type LlamarAlArbitro = (prompt: string, signal: AbortSignal) => Promise<string>;

/** La llamada de verdad. Un intento; la señal corta la petición en curso. */
export const llamarAlModelo: LlamarAlArbitro = (prompt, signal) => callLLM(prompt, {
  maxOutputTokens: 16000, sinTemperatura: true, modeloExacto: HAIKU_55_MODEL, outputConfig: { effort: 'low' },
  intentos: 1, signal, etiqueta: { etapa: 'arbitro' },
});

/** Los tres órdenes: el dado, el inverso y el girado a la mitad (con dos tarjetas sólo hay dos, y se repite uno). */
export function losTresOrdenes<T>(xs: readonly T[]): T[][] {
  const mitad = Math.floor(xs.length / 2);
  return [[...xs], [...xs].reverse(), [...xs.slice(mitad), ...xs.slice(0, mitad)]];
}

/** Lo que sale junto en TODAS las particiones: otra partición, en el orden de la primera aparición en la primera. */
export function interseccion(particiones: readonly string[][][]): string[][] {
  const bloqueEn = particiones.map(p => new Map(p.flatMap((e, k) => e.map(x => [x, k] as const))));
  const porFirma = new Map<string, string[]>();
  for (const e of particiones[0] ?? []) for (const x of e) {
    const firma = bloqueEn.map(m => m.get(x)).join(',');
    porFirma.set(firma, [...(porFirma.get(firma) ?? []), x]);
  }
  return [...porFirma.values()];
}

/**
 * LOS VOTOS (arquitecto, 14/12, 19:50): de los pares que se preguntaron en un grupo con las tres respuestas, cuántos
 * salieron juntos en 0, 1, 2 y 3 de ellas. Sólo números. Lo que se junta sigue siendo la intersección (3 de 3).
 */
export function votosDeLosPares(particiones: ReadonlyMap<string, string[][][]>, pares: ReadonlyMap<string, ReadonlyArray<readonly [string, string]>>): [number, number, number, number] {
  const votos: [number, number, number, number] = [0, 0, 0, 0];
  for (const [clave, tres] of particiones) for (const [x, y] of pares.get(clave) ?? []) {
    votos[tres.filter(p => p.some(e => e.includes(x) && e.includes(y))).length] += 1;
  }
  return votos;
}

export interface CuentasDeLaLlamada { llamadas: number; fallidas: number; porTiempo: number; ilegibles: number; ms: number }

type Resultado = { ok: true; reparto: string[][] } | { ok: false; motivo: 'fallida' | 'por_tiempo' | 'ilegible' };

/** Pregunta todos los grupos a la vez. Devuelve, por grupo, la intersección de las tres respuestas o `null`. NO LANZA. */
export async function preguntarAlArbitro(
  grupos: readonly GrupoAPreguntar[],
  llamar: LlamarAlArbitro,
  reloj: { ahora: () => number } = { ahora: () => Date.now() },
): Promise<{ respuestas: Map<string, string[][] | null>; cuentas: CuentasDeLaLlamada; particiones: Map<string, string[][][]> }> {
  const cuentas: CuentasDeLaLlamada = { llamadas: 0, fallidas: 0, porTiempo: 0, ilegibles: 0, ms: 0 };
  const respuestas = new Map<string, string[][] | null>();
  // Las tres respuestas de cada grupo que las tuvo todas: sólo claves, para contar cuántas juntaron cada par (los votos).
  const particiones = new Map<string, string[][][]>();
  if (grupos.length === 0) return { respuestas, cuentas, particiones };
  const inicio = reloj.ahora();
  const una = async (clave: string, tarjetas: TarjetaDelArbitro[]): Promise<Resultado> => {
    cuentas.llamadas += 1;
    const propia = new AbortController();
    let fin: ReturnType<typeof setTimeout> | undefined;
    const cortada = new Promise<never>((_, no) => {
      fin = setTimeout(() => { propia.abort(); no(new Error('por_tiempo')); }, TOPE_POR_LLAMADA_MS);
    });
    const pregunta = prepararReparto(clave, tarjetas);
    try {
      const texto = await Promise.race([llamar(pregunta.prompt, propia.signal), cortada]);
      if (propia.signal.aborted) return { ok: false, motivo: 'por_tiempo' };
      const l = leerReparto(texto, pregunta);
      return l.ok ? { ok: true, reparto: l.valor.get(clave) ?? [] } : { ok: false, motivo: 'ilegible' };
    } catch (err) {
      // 16/12/2026: una respuesta cortada por max_tokens (interruptor encendido) cuenta como una ilegible, como hoy.
      return { ok: false, motivo: propia.signal.aborted ? 'por_tiempo' : err instanceof RespuestaCortada ? 'ilegible' : 'fallida' };
    } finally {
      clearTimeout(fin);
    }
  };
  try {
    const todas = await Promise.all(grupos.map(g => Promise.all(losTresOrdenes(g.tarjetas).slice(0, LLAMADAS_POR_GRUPO).map(o => una(g.clave, o)))));
    grupos.forEach((g, i) => {
      const tres = todas[i];
      for (const r of tres) if (!r.ok) cuentas[r.motivo === 'fallida' ? 'fallidas' : r.motivo === 'por_tiempo' ? 'porTiempo' : 'ilegibles'] += 1;
      const repartos = tres.every(r => r.ok) ? tres.map(r => (r as { reparto: string[][] }).reparto) : null;
      respuestas.set(g.clave, repartos ? interseccion(repartos) : null);
      if (repartos) particiones.set(g.clave, repartos);
    });
  } finally {
    cuentas.ms = reloj.ahora() - inicio;
  }
  return { respuestas, cuentas, particiones };
}

/**
 * EL INTERRUPTOR (director, 14/12): `ANALYSIS_ARBITRO`, una variable de entorno de Vercel. ENCENDIDO SÓLO CON «1»
 * EXACTAMENTE; sin la variable o con cualquier otro valor, APAGADO (falla cerrado, como `interruptorParejaEntera`). El
 * registro no repite el valor: sólo dice que no se reconoció.
 */
export const INTERRUPTOR_DEL_ARBITRO = 'ANALYSIS_ARBITRO';
export function interruptorDelArbitro(env: Readonly<Record<string, string | undefined>> = process.env): boolean {
  const valor = env[INTERRUPTOR_DEL_ARBITRO];
  if (valor === '1') return true;
  if (valor !== undefined) console.warn(`[arbitro] ${INTERRUPTOR_DEL_ARBITRO} no es "1": el árbitro se queda APAGADO`);
  return false;
}
