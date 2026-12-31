import { contarProblemas, type PuntoQueCuenta } from './cuenta-de-problemas';
import { esDuplicadoExacto } from './duplicado-exacto';
import { cifrasDeLaCola, quedanPorComparar } from './frase-de-la-cola';
import { AVISO_DEL_LIMITE } from './limite-de-longitud';
import { colaPendiente } from './puerta-de-la-cola';

/**
 * EL RESUMEN Y LA RECOMENDACIÓN, SEGÚN LO QUE SE ENSEÑA (arquitecto, 29/12/2026, 13:27). Sustituye a
 * `resumen-con-lo-recordado.ts`. La síntesis (`synthesize.ts`) escribe los dos mirando sólo una tanda, a veces sin llamar
 * al modelo, y puede decir INDEXAR con contradicciones a la vista. Aquí, con hallazgos sin descartar:
 *   · el resumen es una frase fija con las cuentas (`fraseDeLosHallazgos`);
 *   · INDEXAR pasa a REVISAR;
 *   · «Información nueva» no se enseña: la escribe el modelo, y podría negarlos.
 * Y sin hallazgos, pero con documentos con indicios por comparar (`colaPendiente`; arquitecto, 31/12/2026, 00:33, punto 3b): el
 * resumen es otra frase fija (`fraseSinTerminar`) y «Información nueva» tampoco sale; la recomendación no se toca.
 *
 * LA REGLA: lo que la pantalla recomienda no puede ser más optimista que lo que hace la puerta (`problemasDelAnalisis`,
 * `puerta-de-la-cola.ts`). FUERA DE ELLA, apuntado y sin arreglar (`claude/Estado_Y_Pendientes_14-10-2026.md`): el estilo y las
 * contradicciones descartadas.
 *
 * LO QUE NO CAMBIA: sin hallazgos y sin pendientes, nada. El duplicado exacto, nada. El aviso de análisis incompleto se queda como resumen, y
 * el del límite de longitud va delante de la frase.
 *
 * LAS CUENTAS SON LAS DE LA VENTANA: contradicciones por problema y sin lo descartado (`contarProblemas`); solapamientos, los
 * de la lista. SE APLICA AL SERVIR, sobre el análisis ya marcado, y no toca lo guardado: la página de uso y el agente siguen
 * leyendo la recomendación de la síntesis (deuda).
 */
const contradicciones = (n: number): string => `${n} ${n === 1 ? 'contradicción' : 'contradicciones'}`;
const solapamientos = (n: number): string => `${n} ${n === 1 ? 'solapamiento' : 'solapamientos'}`;

/** `null` sin hallazgos. «Antes de decidir»: sale al subir, con un pendiente y con una versión nueva. */
export function fraseDeLosHallazgos(c: number, s: number): string | null {
  if (c > 0 && s > 0) return `Hay ${contradicciones(c)} y ${solapamientos(s)} con tus documentos. Revísalos antes de decidir.`;
  if (c > 0) return `Hay ${contradicciones(c)} con tus documentos. ${c === 1 ? 'Revísala' : 'Revísalas'} antes de decidir.`;
  if (s > 0) return `Hay ${solapamientos(s)} con tus documentos. ${s === 1 ? 'Revísalo' : 'Revísalos'} antes de decidir.`;
  return null;
}

/**
 * Sin hallazgos y con documentos por comparar; `null` sin pendientes o sin cola. Dice lo mismo que la ventana
 * (`recommendationPending`, `pendingDocs` y `uncomparableDocs`, `messages/es.json`), y si no queda ninguno por comparar, los
 * que no se han podido. Con otra recomendación que INDEXAR no dice «sin problemas»: la síntesis ha visto alguno.
 */
export function fraseSinTerminar(cola: unknown, recomendacion: unknown): string | null {
  const c = cifrasDeLaCola({ cola });
  if (!c || !colaPendiente({ cola: c })) return null;
  const y = quedanPorComparar(c), x = c.sinCandidato;
  const falta = y > 0
    ? (y === 1 ? 'Queda 1 documento sin comparar.' : `Quedan ${y} documentos sin comparar.`)
    : (x === 1 ? '1 documento no se ha podido comparar.' : `${x} documentos no se han podido comparar.`);
  return `${recomendacion === 'INDEXAR' ? 'Sin problemas en lo comparado hasta ahora.' : 'La comparación no ha terminado.'} ${falta}`;
}

export interface ConLosHallazgos<T> {
  analysis: T;
  contradicciones: number;
  solapamientos: number;
  /** Si la recomendación pasó de INDEXAR a REVISAR. */
  deIndexarARevisar: boolean;
}

/** La línea del registro, la misma en todas las rutas: sólo números. */
export const lineaDelResumen = (ruta: string, analisis: string, r: ConLosHallazgos<unknown>): string =>
  `[${ruta}] resumen | analisis=${analisis} | contradicciones=${r.contradicciones} | solapamientos=${r.solapamientos} | ` +
  `de_indexar_a_revisar=${r.deIndexarARevisar ? 1 : 0}`;

const lista = (x: unknown): unknown[] => (Array.isArray(x) ? x.filter(y => !!y && typeof y === 'object') : []);

/** El resumen de siempre si es el aviso de incompleto; con el del límite, el aviso y la frase; si no, la frase. */
function resumenCon(frase: string, a: Record<string, unknown>): unknown {
  if (lista(a.stageFailures).length > 0) return a.summary;
  return lista(a.limitesDeLongitud).length > 0 ? `${AVISO_DEL_LIMITE} ${frase}` : frase;
}

/** Devuelve una COPIA con lo que cambia; si nada cambia, el mismo objeto. No lanza. */
export function conLosHallazgos<T>(analysis: T): ConLosHallazgos<T> {
  const nada = { analysis, contradicciones: 0, solapamientos: 0, deIndexarARevisar: false };
  if (!analysis || typeof analysis !== 'object') return nada;
  const a = analysis as Record<string, unknown>;
  const c = contarProblemas(lista(a.discrepancies) as PuntoQueCuenta[]);
  const s = lista(a.overlaps).length;
  const cuentas = { contradicciones: c, solapamientos: s };
  if (esDuplicadoExacto(a)) return { ...nada, ...cuentas };

  const deLosHallazgos = fraseDeLosHallazgos(c, s);
  // Un duplicado que no es exacto frena la puerta aunque no traiga solapamientos.
  const deIndexarARevisar = a.recommendation === 'INDEXAR' && (deLosHallazgos !== null || a.isDuplicate === true);
  const frase = deLosHallazgos ?? fraseSinTerminar(a.cola, deIndexarARevisar ? 'REVISAR' : a.recommendation);
  if (frase === null && !deIndexarARevisar) return { ...nada, ...cuentas };
  return {
    analysis: {
      ...a,
      ...(frase !== null ? { summary: resumenCon(frase, a), newInformation: '' } : {}),
      ...(deIndexarARevisar ? { recommendation: 'REVISAR' } : {}),
    } as T,
    ...cuentas,
    deIndexarARevisar,
  };
}

/**
 * El resultado de un exhaustivo recién terminado (`analysis-jobs/[id]`). NO TUMBA LA RESPUESTA: el análisis está pagado, así
 * que si no tiene forma de análisis o algo lanza, se sirve como está, y queda en el registro sólo con el id.
 */
export function resultadoDelJob(job: string, resultado: unknown): unknown {
  const sinTocar = (motivo: string): unknown => {
    console.warn(`[analysis-jobs] codigo=RESUMEN_SIN_APLICAR | job=${job} | motivo=${motivo}`);
    return resultado;
  };
  try {
    const a = resultado as { discrepancies?: unknown; overlaps?: unknown } | null | undefined;
    if (!Array.isArray(a?.discrepancies) || !Array.isArray(a?.overlaps)) return sinTocar('sin_forma');
    const r = conLosHallazgos(resultado);
    console.log(lineaDelResumen('analysis-jobs', job, r));
    return r.analysis;
  } catch {
    return sinTocar('fallo');
  }
}
