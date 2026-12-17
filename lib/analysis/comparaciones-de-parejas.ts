import type { SupabaseClient } from '@supabase/supabase-js';
import type { PipelineCounters } from './counters';
import type { DocumentJudgment, LecturaDeLaPareja, RegimenDeLectura } from './types';
import { generateContentHash } from './hash-check';
import { stripSegmentationMarkers } from '@/lib/chunking';
import { errorParaElRegistro } from '@/lib/observability/error-para-el-registro';

/**
 * LAS PAREJAS COMPARADAS (arquitecto, 17/12/2026, 16:35, fase 1, commit 2b). Con la criba en sombra encendida, y sólo
 * en el rápido, cada pareja que el juez comparó deja una fila en `comparaciones_de_parejas`
 * (supabase-comparaciones-de-parejas.sql). HOY NADIE LA LEE: el commit 3 la leerá como memoria.
 *
 * Se escribe en el pipeline justo después del juez, ANTES de guardar el análisis, para que el contador de fallo entre
 * en `pipeline_counters` con todo lo demás. NO LANZA: si la tabla no existe, o la escritura o la lectura de las huellas
 * de los candidatos falla, el análisis sale igual y lo dicen los contadores (claude/Contrato_Contadores.md):
 *   · `parejas.escritas`: filas escritas (0 si falló la escritura);
 *   · `parejas.fallo_al_escribir`: 1 si la escritura falló (por análisis);
 *   · `parejas.sin_huella_del_prompt`: parejas que no se escriben porque su lectura no trae modelo o huella del
 *     prompt. ESPERADO CERO: el juez las pone antes de llamar al modelo (judge.ts);
 *   · `parejas.candidatos_sin_huella`: filas con `candidato_hash` null (documento anterior a la columna, o la lectura
 *     de las huellas falló).
 * La versión de cada lado es la huella de su texto, calculada como en todos los caminos que escriben `content_hash`.
 * Ningún texto del cliente sale de aquí: huellas, ids y números.
 */
export const TABLA_DE_LAS_PAREJAS = 'comparaciones_de_parejas';

export type EstadoDeLaPareja = 'leida' | 'cortada' | 'fallida';

export interface FilaDeLaPareja {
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
}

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
  huellasDeLosCandidatos: ReadonlyMap<string, string | null>;
}): { filas: FilaDeLaPareja[]; sinHuellaDelPrompt: number } {
  const juicioDe = new Map(a.juicios.map(j => [j.documentId, j]));
  const filas: FilaDeLaPareja[] = [];
  let sinHuellaDelPrompt = 0;
  for (const l of a.lecturas) {
    if (!l.modelo || !l.huellaDelPrompt) { sinHuellaDelPrompt += 1; continue; }
    const fallida = a.fallidas.has(l.documentId);
    const j = juicioDe.get(l.documentId);
    filas.push({
      org_id: a.orgId,
      analizado_hash: a.analizadoHash,
      analizado_document_id: a.analizadoDocumentId,
      candidato_document_id: l.documentId,
      candidato_hash: a.huellasDeLosCandidatos.get(l.documentId) ?? null,
      lectura: l.regimen,
      estado: estadoDeLaPareja(l, fallida),
      modelo_del_juez: l.modelo,
      huella_del_prompt: l.huellaDelPrompt,
      hallazgos: fallida || !j ? 0 : j.contradictions.length + j.overlappingContent.length,
    });
  }
  return { filas, sinHuellaDelPrompt };
}

/** Las huellas de los candidatos (`documents.content_hash`), de la organización. Si la lectura falla, vacío. */
async function huellasDeLosCandidatos(supabase: SupabaseClient, orgId: string, ids: string[]): Promise<Map<string, string | null>> {
  const huellas = new Map<string, string | null>();
  if (ids.length === 0) return huellas;
  const { data, error } = await supabase.from('documents').select('id, content_hash').eq('org_id', orgId).in('id', ids);
  if (error) {
    console.warn(`[parejas] no se pudieron leer las huellas de los candidatos | org=${orgId} | ${errorParaElRegistro(error)}`);
    return huellas;
  }
  for (const f of (data ?? []) as Array<{ id: string; content_hash: string | null }>) huellas.set(f.id, f.content_hash);
  return huellas;
}

/**
 * Escribe las parejas de la pasada y devuelve sus cuatro contadores. NO LANZA.
 */
export async function registrarLasParejas(a: {
  supabase: SupabaseClient;
  orgId: string;
  textoDelAnalizado: string;
  documentoDelAnalizado: string | null;
  lecturas: ReadonlyArray<LecturaDeLaPareja>;
  juicios: ReadonlyArray<DocumentJudgment>;
  fallidas: ReadonlySet<string>;
}): Promise<PipelineCounters> {
  let escritas = 0;
  let fallo = 0;
  let sinHuellaDelPrompt = 0;
  let candidatosSinHuella = 0;
  try {
    const huellas = await huellasDeLosCandidatos(a.supabase, a.orgId, a.lecturas.map(l => l.documentId));
    const r = filasDeLasParejas({
      orgId: a.orgId, analizadoHash: huellaDelTexto(a.textoDelAnalizado), analizadoDocumentId: a.documentoDelAnalizado,
      lecturas: a.lecturas, juicios: a.juicios, fallidas: a.fallidas, huellasDeLosCandidatos: huellas,
    });
    sinHuellaDelPrompt = r.sinHuellaDelPrompt;
    candidatosSinHuella = r.filas.filter(f => f.candidato_hash === null).length;
    if (r.filas.length > 0) {
      const { error } = await a.supabase.from(TABLA_DE_LAS_PAREJAS).insert(r.filas);
      if (error) {
        fallo = 1;
        console.error(`[parejas] no se pudieron escribir las parejas; el análisis sigue | org=${a.orgId} | ${errorParaElRegistro(error)}`);
      } else {
        escritas = r.filas.length;
      }
    }
  } catch (e) {
    fallo = 1;
    escritas = 0;
    console.error(`[parejas] el registro de las parejas falló; el análisis sigue | org=${a.orgId} | ${errorParaElRegistro(e)}`);
  }
  return {
    'parejas.escritas': escritas,
    'parejas.fallo_al_escribir': fallo,
    'parejas.sin_huella_del_prompt': sinHuellaDelPrompt,
    'parejas.candidatos_sin_huella': candidatosSinHuella,
  };
}
