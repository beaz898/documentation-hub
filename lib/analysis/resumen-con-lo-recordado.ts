import { contarProblemas, type PuntoQueCuenta } from './cuenta-de-problemas';

/**
 * EL RESUMEN Y LA RECOMENDACIÓN CON LO RECORDADO (director, 10/12/2026, fase 3 de los grupos). La síntesis escribe
 * `summary` y `recommendation` sobre lo que encontró el juez en ESA pasada (`synthesize.ts`); la memoria del rápido añade
 * después lo de pasadas anteriores (`memoria-de-hallazgos.ts`). Si queda algún problema sin descartar que el juez no ha
 * vuelto a ver, la recomendación INDEXAR pasa a REVISAR (REVISAR y NO_INDEXAR no se tocan) y el resumen termina con una
 * frase fija con el número de problemas. Con la cola, la recomendación mira además lo de esta tanda (`llevaLaCola`).
 *
 * SE APLICA AL SERVIR, sobre el análisis YA MARCADO (`dismissed` lo pone el marcado), y no toca lo guardado (arquitecto):
 * el descarte es estado del usuario y no vive en el jsonb. Por eso la página de uso y la herramienta del agente, que leen
 * las columnas, siguen con la recomendación de la síntesis (deuda). El portero de calidad no la lee.
 *
 * N, POR PROBLEMAS Y CON `contarProblemas`: cuenta un problema (grupo, o tarjeta suelta) si NINGÚN punto suyo lo ha visto
 * el juez en esta pasada y le queda alguno sin descartar. «Visto» es `memoria.encontradaPorElJuez` verdadero o SIN
 * marca: lo que no trae `memoria` salió de la pasada misma (el exhaustivo, las filas de tabla nuevas, lo guardado antes
 * del 07/12). Las «posible» no cuentan ni hacen visto nada: el modal no las enseña.
 * Sin importaciones de servidor: la llaman tres rutas, y es pura.
 */
export interface PuntoRecordado extends PuntoQueCuenta {
  memoria?: { encontradaPorElJuez?: boolean };
}

const claveDelProblema = (d: PuntoRecordado, i: number): string => (d.grupo?.id ? `grupo:${d.grupo.id}` : `tarjeta:${i}`);

export function problemasQueElJuezNoHaVueltoAVer(lista: readonly PuntoRecordado[]): number {
  const vistos = new Set<string>();
  lista.forEach((d, i) => {
    if (d.confidence === 'posible') return;
    if (d.memoria?.encontradaPorElJuez !== false) vistos.add(claveDelProblema(d, i));
  });
  return contarProblemas(lista.filter((d, i) => !vistos.has(claveDelProblema(d, i))));
}

export const fraseDeLoRecordado = (n: number): string =>
  n === 1 ? 'Sigue 1 problema encontrado en análisis anteriores.' : `Siguen ${n} problemas encontrados en análisis anteriores.`;

export interface ConLoRecordado<T> {
  analysis: T;
  /** N: los problemas sin descartar que el juez no ha vuelto a ver. */
  sinVer: number;
  /** Si la recomendación pasó de INDEXAR a REVISAR. */
  deIndexarARevisar: boolean;
}

/** La línea del registro, la misma en las tres rutas: sólo números. */
export const lineaDeLoRecordado = (ruta: string, analisis: string, r: ConLoRecordado<unknown>): string =>
  `[${ruta}] resumen | analisis=${analisis} | sin_ver=${r.sinVer} | de_indexar_a_revisar=${r.deIndexarARevisar ? 1 : 0}`;

/**
 * CON LA COLA (arquitecto, 21/12/2026, 12:55, punto 2): la recomendación se decide con TODO lo que se enseña. Si el
 * análisis lleva `cola` y queda algún problema sin descartar (`contarProblemas`: las «posible» no, el modal no las
 * enseña), INDEXAR pasa a REVISAR, venga el problema de esta tanda, de la memoria o de lo traído: la síntesis sólo ve
 * la tanda, y la escribe un modelo. El resumen no cambia por esto (la frase acumulada, en el commit 4). Sin `cola`,
 * como antes. Se mira el campo guardado y no el interruptor: un análisis hecho con la cola se sirve con su regla.
 */
const llevaLaCola = (a: Record<string, unknown>): boolean => !!a.cola && typeof a.cola === 'object';

/** Devuelve una COPIA con el resumen y la recomendación al día; si nada cambia, el mismo objeto. No lanza. */
export function conLoRecordado<T>(analysis: T): ConLoRecordado<T> {
  const igual = { analysis, sinVer: 0, deIndexarARevisar: false };
  if (!analysis || typeof analysis !== 'object') return igual;
  const a = analysis as Record<string, unknown>;
  if (!Array.isArray(a.discrepancies)) return igual;
  const lista = a.discrepancies.filter((x): x is PuntoRecordado => !!x && typeof x === 'object');
  const sinVer = problemasQueElJuezNoHaVueltoAVer(lista);
  const deIndexarARevisar =
    a.recommendation === 'INDEXAR' && (sinVer > 0 || (llevaLaCola(a) && contarProblemas(lista) > 0));
  if (sinVer === 0 && !deIndexarARevisar) return igual;
  const frase = fraseDeLoRecordado(sinVer);
  const resumen = typeof a.summary === 'string' && a.summary.trim() ? `${a.summary.trimEnd()} ${frase}` : frase;
  return {
    analysis: {
      ...a,
      ...(sinVer > 0 ? { summary: resumen } : {}),
      ...(deIndexarARevisar ? { recommendation: 'REVISAR' } : {}),
    } as T,
    sinVer,
    deIndexarARevisar,
  };
}
