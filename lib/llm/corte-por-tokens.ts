import { AsyncLocalStorage } from 'async_hooks';
import type { EtapaDeLlamada, ParametrosEnviados } from '@/lib/observability/registro-de-llamadas';
import type { CallOptions } from './anthropic-client';

/**
 * EL CORTE POR `max_tokens` DEJA DE SER SILENCIOSO (director, 16/12/2026, 10:25; arquitecto, 19:45 y 19:55).
 *
 * Hasta hoy, una respuesta que se quedaba sin espacio tenía dos caminos: cortada en el razonamiento, sin texto, lanzaba
 * «Empty text» y el análisis salía incompleto; cortada a mitad del JSON, `tryParseJson` la recortaba hasta el último
 * `}` o `]` y se perdía en silencio lo que faltaba (con una lista de cadenas abierta, la lista entera). Lo comprueba el
 * control de `continuacion-del-juez.test.ts`.
 *
 * Con el interruptor ENCENDIDO, el cliente común lanza `RespuestaCortada` en cuanto la API dice `max_tokens`, antes de
 * leer el JSON: el texto cortado nunca llega a la reparación. Cada etapa usa su salida de reserva de siempre, pero el
 * corte NO se apunta como fallo de etapa (que devuelve los créditos): se apunta como límite (`registrarLimite`, vía
 * `recordStageFailure`) y se cobra. El juez intenta antes una continuación (`lib/analysis/continuacion-del-juez.ts`).
 * Con el interruptor APAGADO nada cambia: el rápido es el de la etiqueta `rapido-estable-2026-12-16`.
 */

/** La variable de entorno. Sólo «1» lo enciende: cualquier otro valor, o su ausencia, lo deja apagado (falla cerrado). */
export const INTERRUPTOR_DEL_CORTE = 'ANALYSIS_CORTE_CON_CONTINUACION';

export function interruptorDelCorte(): boolean {
  return process.env[INTERRUPTOR_DEL_CORTE] === '1';
}

/** Lo que gastó la llamada cortada: se apunta igual que el de una respuesta entera. */
export interface UsoDeLaCortada {
  inputTokens: number;
  outputTokens: number;
  cacheCreationTokens: number;
  cacheReadTokens: number;
  parametros: ParametrosEnviados;
}

/**
 * Una respuesta que la API terminó por `max_tokens`. Lleva el texto que llegó (puede ser vacío: cortada en el
 * razonamiento) y las opciones con que se pidió, para que quien continúe pida con las MISMAS opciones sin copiarlas.
 * ⚠️ EL MENSAJE NO LLEVA TEXTO DEL CLIENTE: acaba en `stageFailures` y en el registro.
 */
export class RespuestaCortada extends Error {
  constructor(
    readonly etapa: EtapaDeLlamada,
    readonly textoParcial: string,
    readonly opciones: CallOptions,
    readonly uso: UsoDeLaCortada,
  ) {
    super(`respuesta cortada por max_tokens (${etapa})`);
    this.name = 'RespuestaCortada';
  }
}

// ── La cuenta ─────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Lo que pasó con la continuación del juez. Los nombres de los contadores los pone `lib/analysis/contadores-del-corte.ts`.
 * `cortada` y `por_tiempo` son LÍMITES (se cobra); `fallida`, un fallo de verdad (se devuelve, como hoy).
 */
export type SucesoDeLaContinuacion = 'lanzada' | 'completa' | 'sin_tiempo' | 'cortada' | 'por_tiempo' | 'fallida' | 'repetida_quitada';

/** Una etapa que llegó a su límite de longitud: el nombre de etapa de `stageFailures` y un detalle sin texto del cliente. */
export interface LimiteDeLongitud {
  stage: string;
  detail: string;
}

export interface CuentasDelCorte {
  cortadas: Partial<Record<EtapaDeLlamada, number>>;
  continuacion: Record<SucesoDeLaContinuacion, number>;
  /**
   * LA MARCA «LÍMITE DE LONGITUD» (director, 16/12/2026, 22:29: «un corte es un límite alcanzado, no un fallo nuestro;
   * se cobra»). Va aquí y NO en `stageFailures`, porque `stageFailures` no vacío es lo que dispara el reembolso
   * (`app/api/analyze-v2/route.ts`, `worker/src/index.ts`) y el aviso que promete «no costó créditos».
   */
  limites: LimiteDeLongitud[];
}

function cuentasVacias(): CuentasDelCorte {
  return {
    cortadas: {},
    continuacion: { lanzada: 0, completa: 0, sin_tiempo: 0, cortada: 0, por_tiempo: 0, fallida: 0, repetida_quitada: 0 },
    limites: [],
  };
}

const contexto = new AsyncLocalStorage<CuentasDelCorte>();

/** Abre la cuenta para un análisis. Fuera de ella (el árbitro, el chat) contar no hace nada. */
export async function conCuentasDelCorte<T>(fn: () => Promise<T>): Promise<{ resultado: T; cuentas: CuentasDelCorte }> {
  const cuentas = cuentasVacias();
  const resultado = await contexto.run(cuentas, fn);
  return { resultado, cuentas };
}

export function contarCortada(etapa: EtapaDeLlamada): void {
  const c = contexto.getStore();
  if (c) c.cortadas[etapa] = (c.cortadas[etapa] ?? 0) + 1;
}

export function contarContinuacion(suceso: SucesoDeLaContinuacion, n = 1): void {
  const c = contexto.getStore();
  if (c) c.continuacion[suceso] += n;
}

/** Apunta que una etapa llegó a su límite de longitud. Fuera de la cuenta, nada (como `recordStageFailure`). */
export function registrarLimite(stage: string, detail: string): void {
  const c = contexto.getStore();
  if (c) c.limites.push({ stage, detail });
}
