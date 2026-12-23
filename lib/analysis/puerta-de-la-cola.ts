import type { CampoDeLaCola } from './cola-de-parejas';
import { fraseDeLaCola, type CifrasDeLaCola } from './frase-de-la-cola';
import type { PipelineCounters } from './counters';
import type { FinalAnalysis } from './tipos-del-analisis-publicado';

/**
 * LA PUERTA DE LA COLA (arquitecto, 21/12/2026, 13:55, punto 4, y 18:30; commit 4a). Con documentos con indicios sin
 * comparar, NADA SE AÑADE AL CORPUS NI SE ACTIVA SOLO. «Limpio» exige N = M.
 *
 * EL CRITERIO SE CALCULA AQUÍ Y SÓLO AQUÍ (`colaPendiente`): quien decide «limpio» o «activar» lo pregunta.
 * Todo va detrás de la cola: sin `analysis.cola` (cola apagada, sin requisitos, exhaustivo), nada cambia.
 *
 * Los dos sitios que añaden o activan SOLOS tras un análisis, contados por capacidad (22/12/2026):
 *   grep -rn "hasIssues\|swapDocumentVectors" app components hooks lib worker --include=*.ts --include=*.tsx
 * · el portero de la versión en espera (`app/api/analyze-v2/route.ts`, el `swapDocumentVectors` del rápido): lo
 *   decide `portero`, abajo;
 * · el chat tras la subida (`hooks/chat/useDocuments.ts`, «Añadiendo al corpus»): lee `limpio` (commit aparte, 4a hook).
 * Los demás `swapDocumentVectors` son gestos del usuario (`mark-analyzed`) o la reparación del índice (`reparar.ts`),
 * que no pasan por un análisis. Añadir a mano con pendientes SIGUE disponible (director, 21/12, 18:25).
 */

/**
 * Los dos criterios de «hay problemas» del rápido, MOVIDOS TAL CUAL de `app/api/analyze-v2/route.ts` (22/12/2026, para
 * probar la cadena entera; arquitecto, 22/12, 09:15). `hasIssues`: cualquier problema, también de estilo (el chat).
 * `hasCorpusIssues`: sólo los de corpus (el portero, F-4-rev / F-11): duplicados, solapamientos, contradicciones y una
 * recomendación que no sea INDEXAR; una falta de ortografía no hace la versión incoherente con el corpus.
 *
 * ⚠️ SE LLAMA CON EL ANÁLISIS YA JUNTADO (el `analysis` de la ruta, salida de `agruparSinTumbar`): lleva lo de esta
 * tanda, lo que trae la memoria y lo traído de las parejas ya comparadas (`recordarSinTumbar` con `traidas`,
 * `juntarLoTraido`). Con la tanda vacía o limpia, una contradicción de una tanda anterior sigue siendo un problema. Y es
 * ANTES del marcado de descartes: una contradicción descartada también cuenta (más estricto que la recomendación de la
 * pantalla, `resumen-con-lo-recordado.ts`, que cuenta sólo las no descartadas). Falla hacia no activar.
 */
export function problemasDelAnalisis(a: Pick<FinalAnalysis, 'isDuplicate' | 'overlaps' | 'discrepancies' | 'recommendation' | 'styleProblems'>): {
  hasIssues: boolean;
  hasCorpusIssues: boolean;
} {
  const hasCorpusIssues =
    a.isDuplicate ||
    a.overlaps.length > 0 ||
    a.discrepancies.length > 0 ||
    a.recommendation !== 'INDEXAR';
  const hasIssues = hasCorpusIssues || (a.styleProblems?.length ?? 0) > 0;
  return { hasIssues, hasCorpusIssues };
}

/** ¿Quedan documentos con indicios sin comparar? Con la cola, N < M; sin ella, no. */
export function colaPendiente(a: { cola?: CampoDeLaCola | CifrasDeLaCola | null }): boolean {
  return !!a.cola && a.cola.comparadas < a.cola.conIndicios;
}

/**
 * Por dónde entró el análisis, que es lo que dice qué frena la puerta:
 * · `version_en_espera`: la bandeja con una versión nueva en `document_staged` (el portero la activa o no);
 * · `sin_documento`: la subida del chat, que todavía no es documento (el chat la añade o no);
 * · `otro`: un documento que ya existe sin versión en espera; la puerta no frena nada.
 */
export type CaminoDelAnalisis = 'version_en_espera' | 'sin_documento' | 'otro';

/** PURA: el camino, de los sujetos de la ruta (`sujetos.ts`). Una versión en espera sólo cuenta con documento en revisión. */
export function caminoDelAnalisis(s: {
  conVersionEnEspera: boolean;
  documentoEnRevision: string | null;
  documentoPropietario: string | null;
}): CaminoDelAnalisis {
  if (s.documentoEnRevision !== null) return s.conVersionEnEspera ? 'version_en_espera' : 'otro';
  return s.documentoPropietario === null ? 'sin_documento' : 'otro';
}

/** `otraVersion`: la que espera no es la analizada; el análisis no se ata a ella. */
export type DecisionDelPortero = { activa: true } | { activa: false; mensaje: string; otraVersion?: true };

export interface PuertaDeLaCola {
  /** Sin problemas y sin pendientes. Sin cola, `!hasIssues`, como antes. */
  limpio: boolean;
  /** Sólo tiene sentido en `version_en_espera`. */
  portero: DecisionDelPortero;
  /** Con `analysis.cola`, los dos de la puerta (también a cero); con versión en espera, `portero.version_cambiada`. */
  contadores: PipelineCounters;
}

/** El mensaje de siempre del portero con hallazgos; no cambia. */
export const MENSAJE_POR_HALLAZGOS =
  'La nueva versión tiene hallazgos en el corpus y no se ha activado todavía. Revísala en la bandeja para decidir si activarla.';

/** Drive trajo otra versión durante el análisis (arquitecto, 23/12/2026, 09:20, punto 3c; `version-analizada.ts`). */
export const MENSAJE_DE_OTRA_VERSION = 'Ha llegado una versión nueva mientras se analizaba. No se ha activado: analízala.';

/** El mensaje del portero con la frase de la cola detrás (`fraseDeLaCola`, 4b), si la hay. */
const conLaFrase = (antes: string, c: CampoDeLaCola, despues = ''): string =>
  [antes, fraseDeLaCola(c), despues].filter(t => t).join(' ');

/**
 * PURA. `hasIssues`: cualquier problema, también de estilo (lo que hoy decide el chat). `hasCorpusIssues`: sólo los de
 * corpus (lo que hoy decide el portero; el estilo no frena una versión). `otraVersion` (`haLlegadoOtraVersion`) manda
 * sobre los dos: lo encontrado es de una versión que ya no está. Con cola o sin ella.
 */
export function puertaDeLaCola(e: {
  cola?: CampoDeLaCola;
  hasIssues: boolean;
  hasCorpusIssues: boolean;
  camino: CaminoDelAnalisis;
  otraVersion: boolean;
}): PuertaDeLaCola {
  const pendiente = colaPendiente(e);
  const enEspera = e.camino === 'version_en_espera';
  const cambiada = enEspera && e.otraVersion;
  let portero: DecisionDelPortero;
  if (cambiada) {
    portero = { activa: false, mensaje: MENSAJE_DE_OTRA_VERSION, otraVersion: true };
  } else if (e.hasCorpusIssues) {
    portero = { activa: false, mensaje: pendiente && e.cola ? conLaFrase(MENSAJE_POR_HALLAZGOS, e.cola) : MENSAJE_POR_HALLAZGOS };
  } else if (pendiente && e.cola) {
    portero = { activa: false, mensaje: conLaFrase('La nueva versión no se ha activado todavía.', e.cola, 'Revísala en la bandeja.') };
  } else {
    portero = { activa: true };
  }
  const deLaVersion: PipelineCounters = enEspera ? { 'portero.version_cambiada': cambiada ? 1 : 0 } : {};
  const contadores: PipelineCounters = e.cola === undefined ? deLaVersion : {
    ...deLaVersion,
    // SÓLO la cola: sin pendientes, el portero la habría activado.
    'cola.no_activa_por_pendientes': enEspera && !cambiada && pendiente && !e.hasCorpusIssues ? 1 : 0,
    // SÓLO la cola: sin pendientes, el análisis habría salido limpio. Cuenta lo que decide el servidor, no lo que hace la
    // pantalla: también una nueva pasada de la ventana de mejora, que no añade sola.
    'cola.no_anade_por_pendientes': e.camino === 'sin_documento' && pendiente && !e.hasIssues ? 1 : 0,
  };
  return { limpio: !e.hasIssues && !pendiente, portero, contadores };
}
