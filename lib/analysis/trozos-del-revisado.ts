import type { SupabaseClient } from '@supabase/supabase-js';
import { chunkSegments, joinSegments, stripSegmentationMarkers } from '@/lib/chunking';
import { lecturaDelDocumento } from '@/lib/documents/lectura-dual';
import { errorParaElRegistro } from '@/lib/observability/error-para-el-registro';
import { toStoredChunks, type StoredChunk } from '@/lib/read-chunks';
import type { PipelineCounters } from './counters';
import { trozosDelTextoDelEditor } from './trozos-del-editor';

/**
 * DE QUÉ VERSIÓN SON LOS TROZOS DEL DOCUMENTO EN REVISIÓN (arquitecto, 23/12/2026, 19:26, punto 3). Hasta hoy, con una
 * versión en espera (`document_staged`), la ruta leía los de la generación ACTIVA: la búsqueda y el juez veían el texto
 * viejo, y el portero activaba el nuevo por lo que decía aquél.
 *
 * LA REGLA: con una versión en espera, lo que se busca, lo que lee el juez y lo que se apunta salen del texto recibido.
 * Nunca de la activa, tampoco si falta algo.
 *
 * CÓMO SE SABE QUE LOS TROZOS SON DE ESE TEXTO: no se leen los guardados en `document_chunks`. La sincronización los
 * borra y los reinserta DESPUÉS de escribir la fila de la versión, con la misma generación, y un fallo al insertarlos
 * sólo deja una línea en el registro: no hay forma de probar de qué texto son. Se rehacen de los SEGMENTOS de la versión,
 * con la misma función que indexa (`chunkSegments`), y sólo si esos segmentos, unidos como los une la sincronización, dan
 * el texto recibido CARÁCTER A CARÁCTER. Así no importa cuándo se lean: o son los de este texto o no valen.
 * Si no lo dan, no los hay o la lectura falla, se trocea el texto recibido: el juez con la partición del editor
 * (`trozosDelTextoDelEditor`) y la búsqueda con `chunkText`, igual que el texto editado del modal. Se pierden las celdas
 * de las tablas, y se cuenta.
 *
 * SIN versión en espera, nada cambia: los guardados de la generación activa, tal cual, y ningún contador.
 */
export interface TrozosDelRevisado {
  trozos: StoredChunk[] | null;
  /** Los textos de los que salen las consultas; null: los de `chunkText` sobre el texto recibido, que ya tiene la ruta. */
  consultas: string[] | null;
  /** Con versión en espera, los dos, uno a 1 y otro a 0. Sin ella, ninguno. */
  contadores: PipelineCounters;
}

export async function trozosDelRevisado(a: {
  conVersionEnEspera: boolean;
  texto: string;
  nombre: string;
  orgId: string;
  /** Los `segments` de la versión en espera; null si no los hay o no se pudieron leer. */
  leerSegmentos: () => Promise<unknown>;
  /** Los guardados de la generación activa. Con una versión en espera NO se llama. */
  leerDeLaActiva: () => Promise<StoredChunk[]>;
}): Promise<TrozosDelRevisado> {
  if (!a.conVersionEnEspera) {
    const guardados = await a.leerDeLaActiva();
    return guardados.length > 0
      ? { trozos: guardados, consultas: guardados.map(c => c.text), contadores: {} }
      : { trozos: null, consultas: null, contadores: {} };
  }
  const recibido = stripSegmentationMarkers(a.texto);
  const deLaVersion = trozosDeLosSegmentos(await a.leerSegmentos(), recibido, a.nombre, a.orgId);
  const contadores: PipelineCounters = {
    'trozos.de_la_version_en_espera': deLaVersion ? 1 : 0,
    'trozos.del_texto_recibido': deLaVersion ? 0 : 1,
  };
  return deLaVersion
    ? { trozos: deLaVersion, consultas: deLaVersion.map(c => c.text), contadores }
    : { trozos: trozosDelTextoDelEditor(recibido), consultas: null, contadores };
}

/** Los trozos de esos segmentos, sólo si dan exactamente el texto recibido; si no, null. */
function trozosDeLosSegmentos(segments: unknown, recibido: string, nombre: string, orgId: string): StoredChunk[] | null {
  const { segmentos, origen } = lecturaDelDocumento({ segments });
  if (origen !== 'segmentos' || stripSegmentationMarkers(joinSegments(segmentos)) !== recibido) return null;
  const trozos = toStoredChunks(chunkSegments(segmentos, 'temp-id', nombre, orgId));
  return trozos.length > 0 ? trozos : null;
}

/** Los segmentos de la versión en espera. NO LANZA: si falla, null, y se trocea el texto recibido. */
export async function leerSegmentosEnEspera(supabase: SupabaseClient, orgId: string, documentId: string): Promise<unknown> {
  const { data, error } = await supabase.from('document_staged').select('segments')
    .eq('document_id', documentId).eq('org_id', orgId).maybeSingle();
  if (error) {
    console.warn(`[analyze-v2] no se pudieron leer los segmentos de la versión en espera | doc=${documentId} | ${errorParaElRegistro(error)}`);
    return null;
  }
  return (data as { segments?: unknown } | null)?.segments ?? null;
}
