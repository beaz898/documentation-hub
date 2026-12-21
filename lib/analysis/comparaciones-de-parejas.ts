import type { SupabaseClient } from '@supabase/supabase-js';
import type { PipelineCounters } from './counters';
import type { DocumentJudgment, LecturaDeLaPareja, RegimenDeLectura } from './types';
import { generateContentHash } from './hash-check';
import { stripSegmentationMarkers } from '@/lib/chunking';
import { errorParaElRegistro } from '@/lib/observability/error-para-el-registro';

/**
 * LAS PAREJAS COMPARADAS (arquitecto, 17/12/2026, fase 1, commit 2b; atadas al análisis guardado el 18/12, 10:15,
 * punto 4, camino A). Con la criba en sombra encendida, y sólo en el rápido, cada pareja que el juez comparó deja una
 * fila en `comparaciones_de_parejas` (supabase-comparaciones-de-parejas.sql). La lee la cola (`cola-de-parejas.ts`, 21/12
 * commit 3b), sólo con su interruptor, y una pareja sólo cuenta como comparada si su resultado quedó en un análisis GUARDADO.
 *
 * Por eso son dos pasos, y la fila nace atada o no nace:
 *   1. `prepararLasParejas`, en el pipeline justo después del juez: las filas SIN el id del análisis (que aún no existe)
 *      y sus contadores, que van en `pipeline_counters` (claude/Contrato_Contadores.md):
 *        · `parejas.preparadas`: filas preparadas. Es el número contra el que se comprueba con SQL lo escrito;
 *        · `parejas.sin_huella_del_prompt`: lecturas sin modelo o sin huella del prompt; no se preparan. ESPERADO CERO;
 *        · `parejas.candidatos_sin_huella`: filas con `candidato_hash` null;
 *        · `parejas.fallo_al_preparar`: 1 si la preparación lanzó (ninguna fila).
 *   2. `escribirLasParejas`, en la ruta DESPUÉS de `saveAnalysisResult`, con el id de la fila guardada. Si el análisis
 *      no se guardó, no escribe. Un fallo de escritura no puede ir en `pipeline_counters` (ya está guardado): deja un
 *      CÓDIGO en el registro (`PAREJAS_SIN_ANALISIS_GUARDADO`, `PAREJAS_FALLO_AL_ESCRIBIR`) y se ve con SQL: un análisis
 *      con `parejas.preparadas` mayor que sus filas en la tabla.
 * Ninguna de las dos lanza. La versión de cada lado es la huella de su texto, calculada como en todos los caminos que
 * escriben `content_hash`. Ningún texto del cliente sale de aquí: huellas, ids y números.
 */
export const TABLA_DE_LAS_PAREJAS = 'comparaciones_de_parejas';

export type EstadoDeLaPareja = 'leida' | 'cortada' | 'fallida';

/** Una fila preparada: todo menos el id del análisis, que no existe hasta que se guarda. */
export interface ParejaPreparada {
  org_id: string;
  analizado_hash: string;
  analizado_document_id: string | null;
  candidato_document_id: string;
  candidato_hash: string | null;
  lectura: RegimenDeLectura;
  estado: EstadoDeLaPareja;
  modelo_del_juez: string;
  huella_del_prompt: string;
  hallazgos: number;
  /** 21/12/2026 (commit 3a): la huella de la plantilla del juez (`huellaDeLaPlantilla`); null si la lectura no la trae. */
  huella_de_la_plantilla: string | null;
  /** 21/12/2026 (commit 3a): la generación activa del candidato al comparar; con `candidato_hash` null, su identidad. */
  candidato_generacion: number | null;
}

/** Lo que identifica el texto de un candidato: su `content_hash` y su generación activa. */
export interface VersionDelCandidato {
  hash: string | null;
  generacion: number | null;
}

/** La fila que se escribe: la preparada, atada al análisis guardado. */
export type FilaDeLaPareja = ParejaPreparada & { analysis_result_id: string };

/** La huella del texto, la misma expresión que escribe `documents.content_hash` en todos sus caminos. */
export function huellaDelTexto(texto: string): string {
  return generateContentHash(stripSegmentationMarkers(texto));
}

/**
 * 'fallida' si el juez no respondió; 'cortada' si algo de un lado se quedó fuera de lo que leyó, o no consta
 * (`candidato.dejoFuera` null: el candidato sin trozos no se sabe qué tenía); 'leida' si leyó los dos lados enteros.
 */
export function estadoDeLaPareja(l: LecturaDeLaPareja, fallida: boolean): EstadoDeLaPareja {
  if (fallida) return 'fallida';
  return l.analizado.dejoFuera || l.candidato.dejoFuera !== false ? 'cortada' : 'leida';
}

/** PURA: las filas de una pasada, una por lectura de pareja, en su orden. */
export function filasDeLasParejas(a: {
  orgId: string;
  analizadoHash: string;
  analizadoDocumentId: string | null;
  lecturas: ReadonlyArray<LecturaDeLaPareja>;
  juicios: ReadonlyArray<DocumentJudgment>;
  fallidas: ReadonlySet<string>;
  versionesDeLosCandidatos: ReadonlyMap<string, VersionDelCandidato>;
}): { filas: ParejaPreparada[]; sinHuellaDelPrompt: number } {
  const juicioDe = new Map(a.juicios.map(j => [j.documentId, j]));
  const filas: ParejaPreparada[] = [];
  let sinHuellaDelPrompt = 0;
  for (const l of a.lecturas) {
    if (!l.modelo || !l.huellaDelPrompt) { sinHuellaDelPrompt += 1; continue; }
    const fallida = a.fallidas.has(l.documentId);
    const j = juicioDe.get(l.documentId);
    const version = a.versionesDeLosCandidatos.get(l.documentId);
    filas.push({
      org_id: a.orgId,
      analizado_hash: a.analizadoHash,
      analizado_document_id: a.analizadoDocumentId,
      candidato_document_id: l.documentId,
      candidato_hash: version?.hash ?? null,
      lectura: l.regimen,
      estado: estadoDeLaPareja(l, fallida),
      modelo_del_juez: l.modelo,
      huella_del_prompt: l.huellaDelPrompt,
      hallazgos: fallida || !j ? 0 : j.contradictions.length + j.overlappingContent.length,
      huella_de_la_plantilla: l.huellaDeLaPlantilla ?? null,
      candidato_generacion: version?.generacion ?? null,
    });
  }
  return { filas, sinHuellaDelPrompt };
}

/**
 * Las versiones de los candidatos (`content_hash` y `active_generation`), de la organización. Si la lectura devuelve
 * error, null: «no llegó» no es «no hay nada» (B.138). La escritura lo toma como vacío; la cola, como fallo.
 * La usan las dos, para que la versión de un candidato se lea de una sola manera.
 */
export async function leerVersionesDeLosCandidatos(supabase: SupabaseClient, orgId: string, ids: string[]): Promise<Map<string, VersionDelCandidato> | null> {
  const huellas = new Map<string, VersionDelCandidato>();
  if (ids.length === 0) return huellas;
  const { data, error } = await supabase.from('documents').select('id, content_hash, active_generation').eq('org_id', orgId).in('id', ids);
  if (error) {
    console.warn(`[parejas] no se pudieron leer las huellas de los candidatos | org=${orgId} | ${errorParaElRegistro(error)}`);
    return null;
  }
  for (const f of (data ?? []) as Array<{ id: string; content_hash: string | null; active_generation: number | null }>) {
    huellas.set(f.id, { hash: f.content_hash, generacion: f.active_generation ?? null });
  }
  return huellas;
}

/** Paso 1: las filas de la pasada, sin escribir nada, y sus cuatro contadores. NO LANZA. */
export async function prepararLasParejas(a: {
  supabase: SupabaseClient;
  orgId: string;
  textoDelAnalizado: string;
  documentoDelAnalizado: string | null;
  lecturas: ReadonlyArray<LecturaDeLaPareja>;
  juicios: ReadonlyArray<DocumentJudgment>;
  fallidas: ReadonlySet<string>;
}): Promise<{ filas: ParejaPreparada[]; contadores: PipelineCounters }> {
  try {
    const huellas = (await leerVersionesDeLosCandidatos(a.supabase, a.orgId, a.lecturas.map(l => l.documentId))) ?? new Map<string, VersionDelCandidato>();
    const r = filasDeLasParejas({
      orgId: a.orgId, analizadoHash: huellaDelTexto(a.textoDelAnalizado), analizadoDocumentId: a.documentoDelAnalizado,
      lecturas: a.lecturas, juicios: a.juicios, fallidas: a.fallidas, versionesDeLosCandidatos: huellas,
    });
    return {
      filas: r.filas,
      contadores: {
        'parejas.preparadas': r.filas.length,
        'parejas.sin_huella_del_prompt': r.sinHuellaDelPrompt,
        'parejas.candidatos_sin_huella': r.filas.filter(f => f.candidato_hash === null).length,
        'parejas.fallo_al_preparar': 0,
      },
    };
  } catch (e) {
    console.error(`[parejas] codigo=PAREJAS_FALLO_AL_PREPARAR; el análisis sigue | org=${a.orgId} | ${errorParaElRegistro(e)}`);
    return {
      filas: [],
      contadores: { 'parejas.preparadas': 0, 'parejas.sin_huella_del_prompt': 0, 'parejas.candidatos_sin_huella': 0, 'parejas.fallo_al_preparar': 1 },
    };
  }
}

export type ResultadoDeLaEscritura = 'escritas' | 'sin_filas' | 'sin_analisis_guardado' | 'fallo';

/**
 * Paso 2: escribe las filas preparadas atadas al análisis GUARDADO (`analisisGuardado`, el id que devolvió
 * `saveAnalysisResult`; null si no se guardó, y entonces no escribe). NO LANZA: el análisis ya está guardado y
 * devuelto; un fallo deja su código en el registro.
 */
export async function escribirLasParejas(a: {
  supabase: SupabaseClient;
  orgId: string;
  analisisGuardado: string | null;
  filas: ReadonlyArray<ParejaPreparada>;
}): Promise<ResultadoDeLaEscritura> {
  if (a.filas.length === 0) return 'sin_filas';
  if (!a.analisisGuardado) {
    console.error(`[parejas] codigo=PAREJAS_SIN_ANALISIS_GUARDADO; no se escriben | org=${a.orgId} | n=${a.filas.length}`);
    return 'sin_analisis_guardado';
  }
  const filas: FilaDeLaPareja[] = a.filas.map(f => ({ ...f, analysis_result_id: a.analisisGuardado as string }));
  try {
    const { error } = await a.supabase.from(TABLA_DE_LAS_PAREJAS).insert(filas);
    if (!error) return 'escritas';
    console.error(`[parejas] codigo=PAREJAS_FALLO_AL_ESCRIBIR | org=${a.orgId} | analisis=${a.analisisGuardado} | n=${filas.length} | ${errorParaElRegistro(error)}`);
  } catch (e) {
    console.error(`[parejas] codigo=PAREJAS_FALLO_AL_ESCRIBIR | org=${a.orgId} | analisis=${a.analisisGuardado} | n=${filas.length} | ${errorParaElRegistro(e)}`);
  }
  return 'fallo';
}
