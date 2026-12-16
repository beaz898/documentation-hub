import { RespuestaCortada, contarContinuacion, registrarLimite } from '@/lib/llm/corte-por-tokens';
import { hashCitationPair } from './llm-boundary';
import { recordStageFailure } from './stage-failures';
import type { JudgeResponse, ObtenerRespuestaDelJuez } from './judge';

/**
 * LA CONTINUACIÓN DEL JUEZ (director, 16/12/2026, 10:25; arquitecto, 19:45 y 19:55).
 *
 * Si la respuesta del juez se corta por `max_tokens` (`RespuestaCortada`, sólo con el interruptor encendido), se guarda
 * lo que llegó completo y se pide el resto en UNA segunda llamada, que recibe lo ya encontrado. Si esa segunda no se
 * lanza por falta de tiempo, no termina a tiempo o se corta, el análisis conserva lo encontrado y lleva la marca
 * «límite de longitud» (`registrarLimite` → `marcarLimiteDeLongitud`), y SE COBRA (director, 16/12/2026, 22:29). Si
 * falla de verdad (la red, el modelo), sale INCOMPLETO por el camino de siempre (`recordStageFailure` →
 * `markIncompleteAnalysis` → reembolso íntegro).
 *
 * ⚠️ LA PETICIÓN NORMAL DEL JUEZ NO CAMBIA NI UN CARÁCTER: esto sólo corre tras un corte, y la continuación es otra
 * petición: la de siempre más un bloque al final (`promptDeContinuacion`).
 */

/**
 * EL MARGEN QUE SE GUARDA PARA LO QUE VIENE DESPUÉS DEL JUEZ, en el rápido. Medido el 11/12/2026 en Vercel (registro
 * archivado en `Predicciones_34`): verificador 2,4-2,6 s, síntesis 2,0 s, memoria y grupos ~3,4 s, árbitro hasta
 * 12,8 s (`duracion_ms`); el guardado y la respuesta, sin medir. Suman ~21 s; con las esperas del limitador, que no se
 * han medido, y holgura, 28 s. Caso decisivo: `continuacion-del-juez.test.ts`.
 */
export const MARGEN_TRAS_EL_JUEZ_MS = 28_000;

/**
 * LO MÍNIMO QUE TIENE QUE QUEDAR PARA LANZAR LA CONTINUACIÓN. Una continuación de la mediana medida de la salida del
 * juez (5.300 tokens, que con Haiku 5.5 incluyen el pensamiento) tarda 2,0 s + 3,51 ms por token ≈ 20,6 s. Con menos
 * de 20 s, lo más probable es que no termine: se sale incompleto enseguida, sin gastar la llamada.
 */
export const MINIMO_PARA_CONTINUAR_MS = 20_000;

/** La hora límite del juez: el comienzo de la petición más su `maxDuration`, menos el margen de lo que viene después. */
export function horaLimiteDelJuez(comienzoDeLaPeticionMs: number, maxDurationSegundos: number): number {
  return comienzoDeLaPeticionMs + maxDurationSegundos * 1000 - MARGEN_TRAS_EL_JUEZ_MS;
}

/** Marca la lista que estaba ABIERTA en el corte: su última entrada se tira. Las listas cerradas están enteras. */
const MARCA_DEL_CORTE = '\u0000corte';
const MAX_RETROCESOS = 500;

/** Cierra lo que quedó abierto en `texto`; la lista abierta directamente bajo el objeto raíz recibe la marca. */
function cerrarConMarca(texto: string): string {
  let enCadena = false, escape = false;
  const pila: Array<'{' | '['> = [];
  for (const ch of texto) {
    if (escape) { escape = false; continue; }
    if (ch === '\\') { escape = true; continue; }
    if (ch === '"') { enCadena = !enCadena; continue; }
    if (enCadena) continue;
    if (ch === '{' || ch === '[') pila.push(ch);
    else if ((ch === '}' || ch === ']') && pila.length > 0) pila.pop();
  }
  let s = enCadena ? `${texto}"` : texto;
  while (pila.length > 0) {
    const abierto = pila.pop();
    if (abierto === '[' && pila.length === 1) {
      s = s.replace(/[\s,]+$/, '');
      s += `${s.endsWith('[') ? '' : ','}${JSON.stringify(MARCA_DEL_CORTE)}]`;
    } else {
      s += abierto === '{' ? '}' : ']';
    }
  }
  return s;
}

/**
 * Lo que llegó completo de una respuesta cortada. NO usa `tryParseJson`: ése recorta hasta el último `}` o `]`, así que
 * una lista de cadenas cortada se perdía entera y tirar después «la última» se llevaba una entrada buena. Aquí se cierra
 * lo abierto y, de la lista que estaba abierta en el corte, se tira la última entrada (puede estar a medias). Si el
 * corte cae a mitad de una clave o un número, se retrocede hasta la coma o el corchete anterior.
 */
export function entradasCompletas(textoCortado: string): JudgeResponse {
  const inicio = textoCortado.indexOf('{');
  const texto = inicio < 0 ? '' : textoCortado.slice(inicio);
  let crudo: unknown = null;
  let fin = texto.length, intentos = 0;
  while (fin > 0 && intentos++ < MAX_RETROCESOS) {
    try { crudo = JSON.parse(cerrarConMarca(texto.slice(0, fin))); break; } catch { /* retrocede */ }
    // Retrocede a la coma (sin ella) o al corchete abierto (con él) anterior; siempre a un punto antes que `fin`.
    let i = fin - 1, nuevo = 0;
    for (; i >= 0; i--) {
      if (!',{['.includes(texto[i])) continue;
      nuevo = texto[i] === ',' ? i : i + 1;
      if (nuevo < fin) break;
    }
    fin = i < 0 ? 0 : nuevo;
  }
  const r = crudo !== null && typeof crudo === 'object' && !Array.isArray(crudo) ? (crudo as Record<string, unknown>) : {};
  const lista = (v: unknown): unknown[] => {
    if (!Array.isArray(v)) return [];
    const i = v.indexOf(MARCA_DEL_CORTE);
    return i < 0 ? v : v.slice(0, Math.max(0, i - 1));
  };
  return {
    overlapPercent: typeof r.overlapPercent === 'number' ? r.overlapPercent : 0,
    verdict: (typeof r.verdict === 'string' ? r.verdict : 'sin_relacion') as JudgeResponse['verdict'],
    contradictions: lista(r.contradictions) as JudgeResponse['contradictions'],
    overlappingContent: lista(r.overlappingContent),
    uniqueToNewDoc: lista(r.uniqueToNewDoc) as string[],
  };
}

/** La petición de siempre, y detrás lo ya recogido y qué se pide. */
export function promptDeContinuacion(prompt: string, recogido: JudgeResponse): string {
  const ya = JSON.stringify({
    contradictions: recogido.contradictions,
    overlappingContent: recogido.overlappingContent,
    uniqueToNewDoc: recogido.uniqueToNewDoc,
  });
  return `${prompt}

CONTINUACIÓN. Tu respuesta anterior a esta misma petición se cortó por longitud antes de terminar. Estas entradas ya están recogidas:
${ya}

Devuelve el JSON con el mismo formato, pero sólo con lo que FALTA: las contradicciones, los solapamientos y los exclusivos del nuevo que no estén ya en la lista de arriba. No repitas ninguna de las recogidas, ni copiada ni con otras palabras. Si no falta nada, devuelve las tres listas vacías. Los máximos de cada lista valen para el total, contando las ya recogidas. Las reglas de las citas son las mismas.`;
}

/** Lo repetido literal se quita: contradicciones por `hashCitationPair`; solapamientos y exclusivos, si son idénticos. */
export function unirConLaContinuacion(recogido: JudgeResponse, continuacion: JudgeResponse): { unida: JudgeResponse; repetidas: number } {
  const claveDe = (c: unknown): string | null => {
    const o = c !== null && typeof c === 'object' ? (c as Record<string, unknown>) : null;
    return o && typeof o.newDocSays === 'string' && typeof o.existingDocSays === 'string' ? hashCitationPair(o.newDocSays, o.existingDocSays) : null;
  };
  let repetidas = 0;
  const nuevas = <T>(viejas: T[], llegadas: unknown, clave: (x: unknown) => string | null): T[] => {
    const vistas = new Set(viejas.map(clave).filter((k): k is string => k !== null));
    const lista = Array.isArray(llegadas) ? llegadas : [];
    return lista.filter(x => {
      const k = clave(x);
      if (k !== null && vistas.has(k)) { repetidas++; return false; }
      if (k !== null) vistas.add(k);
      return true;
    }) as T[];
  };
  const literal = (x: unknown): string => JSON.stringify(x);
  const solapesRecogidos = Array.isArray(recogido.overlappingContent) ? recogido.overlappingContent : [];
  const unida: JudgeResponse = {
    overlapPercent: typeof continuacion.overlapPercent === 'number' ? continuacion.overlapPercent : recogido.overlapPercent,
    verdict: typeof continuacion.verdict === 'string' ? continuacion.verdict : recogido.verdict,
    contradictions: [...recogido.contradictions, ...nuevas(recogido.contradictions, continuacion.contradictions, claveDe)],
    overlappingContent: [...solapesRecogidos, ...nuevas(solapesRecogidos, continuacion.overlappingContent, literal)],
    uniqueToNewDoc: [...recogido.uniqueToNewDoc, ...nuevas(recogido.uniqueToNewDoc, continuacion.uniqueToNewDoc, literal)],
  };
  return { unida, repetidas };
}

/**
 * Lo que hace el juez cuando su llamada lanza. Todo lo que no sea un corte se relanza tal cual: el juez lo trata como
 * siempre. `horaLimite` ausente (el exhaustivo, que no tiene `maxDuration`) = sin tope de tiempo.
 */
export async function continuarTrasElCorte(
  err: unknown,
  a: {
    obtener: ObtenerRespuestaDelJuez; prompt: string; horaLimite?: number; ahora?: () => number;
    /** El tope de tiempo; sin él, `AbortSignal.timeout`. Las pruebas lo cambian para no esperar 20 s de verdad. */
    crearSenal?: (ms: number) => AbortSignal;
  },
): Promise<JudgeResponse> {
  if (!(err instanceof RespuestaCortada)) throw err;
  const recogido = entradasCompletas(err.textoParcial);
  const queda = a.horaLimite === undefined ? Infinity : a.horaLimite - (a.ahora ?? Date.now)();
  if (queda < MINIMO_PARA_CONTINUAR_MS) {
    contarContinuacion('sin_tiempo');
    registrarLimite('judge', `continuación no lanzada: quedaban ${Math.max(0, Math.round(queda))} ms`);
    return recogido;
  }
  contarContinuacion('lanzada');
  const signal = Number.isFinite(queda) ? (a.crearSenal ? a.crearSenal(queda) : AbortSignal.timeout(queda)) : undefined;
  try {
    const respuesta = await a.obtener(promptDeContinuacion(a.prompt, recogido), { ...err.opciones, ...(signal ? { signal } : {}) });
    const { unida, repetidas } = unirConLaContinuacion(recogido, respuesta);
    contarContinuacion('completa');
    contarContinuacion('repetida_quitada', repetidas);
    return unida;
  } catch (e) {
    // Cortada otra vez, o sin terminar a la hora límite: LÍMITE, se cobra. Cualquier otro error es un fallo de verdad
    // (la red, el modelo): al fallo de etapa, con su reembolso, como hoy.
    if (e instanceof RespuestaCortada) {
      contarContinuacion('cortada');
      registrarLimite('judge', e.message);
    } else if (signal?.aborted) {
      contarContinuacion('por_tiempo');
      registrarLimite('judge', 'continuación sin terminar a la hora límite');
    } else {
      contarContinuacion('fallida');
      recordStageFailure('judge', e);
    }
    return recogido;
  }
}
