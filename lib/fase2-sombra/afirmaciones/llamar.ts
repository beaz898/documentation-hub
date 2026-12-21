import { callLLM } from '@/lib/analysis/llm-client';
import { HAIKU_55_MODEL } from '@/lib/llm/modelos';
import type { RegistroDeLlamadas } from '@/lib/observability/registro-de-llamadas';

/**
 * LA LLAMADA AL MODELO DEL BANCO DE LAS AFIRMACIONES, Y SU GASTO (sacado de `app/api/admin/fase2-sombra/afirmaciones/
 * route.ts` el 21/12/2026, sin cambiar nada, para que la ruta de la segunda ronda no pase de 400 líneas).
 */

export const INTENTOS = 2;
/** El de Haiku 5.5, el mismo que la lectura (`app/api/admin/fase2-sombra/lectura/route.ts`). */
export const PRECIO = { entrada: 0.1, salida: 0.5 };
export const EXTRAER = { esfuerzo: 'medium', maxTokens: 16_000, noLanzarDesdeMs: 90_000, topePorLlamadaMs: 100_000 } as const;
/** El reintento de una parte vacía (segunda ronda, 14:45 punto 5a): una vez, y sólo si aún hay tiempo. */
export const REINTENTO = { ...EXTRAER, noLanzarDesdeMs: 130_000 } as const;
export const LEER = { esfuerzo: 'low', maxTokens: 8_000, noLanzarDesdeMs: 225_000, topePorLlamadaMs: 45_000 } as const;
export const [SIN_LANZAR, TOPE, FALLIDA] = ['sin_lanzar_por_tiempo', 'tope_por_llamada', 'llamada_fallida'] as const;

type Parametros = { esfuerzo: 'medium' | 'low'; maxTokens: number; topePorLlamadaMs: number };

const conTope = <T,>(p: Promise<T>, ms: number) =>
  Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error(TOPE)), ms))]);

export const sumar = (m: Record<string, number>, k: string, n = 1) => { m[k] = (m[k] ?? 0) + n; };

export function gasto(registro: RegistroDeLlamadas) {
  const fuera = registro.fueraDelDetalle;
  const entrada = registro.peticiones.reduce((s, x) => s + x.tokens.entrada + x.tokens.escrituraCache + x.tokens.lecturaCache, 0)
    + (fuera ? fuera.tokens.entrada + fuera.tokens.escrituraCache + fuera.tokens.lecturaCache : 0);
  const salida = registro.peticiones.reduce((s, x) => s + x.tokens.salida, 0) + (fuera ? fuera.tokens.salida : 0);
  const paradas: Record<string, number> = {};
  for (const x of registro.peticiones) if (x.motivoDeParada) sumar(paradas, x.motivoDeParada);
  return {
    tokens: { entrada, salida },
    dolares: Number(((entrada * PRECIO.entrada + salida * PRECIO.salida) / 1e6).toFixed(4)),
    peticiones: registro.peticiones.length + (fuera ? fuera.peticiones : 0),
    reintentos: registro.peticiones.filter(x => x.intento > 1).length,
    noOk: registro.peticiones.filter(x => x.resultado !== 'ok').length,
    motivosDeParada: paradas,
  };
}

export async function llamar(prompt: string, p: Parametros): Promise<{ texto: string } | { fallo: string }> {
  try {
    return {
      texto: await conTope(callLLM(prompt, {
        maxOutputTokens: p.maxTokens, sinTemperatura: true, modeloExacto: HAIKU_55_MODEL, outputConfig: { effort: p.esfuerzo },
        etiqueta: { etapa: 'sin_etapa' }, intentos: INTENTOS,
      }), p.topePorLlamadaMs),
    };
  } catch (err) {
    return { fallo: err instanceof Error && err.message === TOPE ? TOPE : FALLIDA };
  }
}
