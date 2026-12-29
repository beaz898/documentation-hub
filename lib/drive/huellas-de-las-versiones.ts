import { createHash } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { normalizarEspacios } from '@/lib/analysis/hash-check';
import { stripSegmentationMarkers } from '@/lib/chunking';
import type { HuellasDelDocumento } from './version-nueva';

/**
 * LA HUELLA CON LA QUE SE DECIDE SI UNA VERSIÓN ES NUEVA (arquitecto, 29/12/2026, 17:24, punto 2). Es la de `content_hash`
 * SIN pasar a minúsculas: de «5 mW» a «5 MW» el texto cambia, y tiene que llegar. Los espacios de más siguen sin contar.
 *
 * `content_hash` no se toca: la usan los duplicados y las parejas ya comparadas, y ahí las mayúsculas dan igual. Por eso esta
 * huella no está guardada: se calcula del texto. Sólo se guarda la de lo descartado (`documents.discarded_content_hash`),
 * porque ese texto se borra. Una guardada antes de este cambio no coincide con ninguna: como mucho, esa versión vuelve a
 * salir una vez.
 */
export function huellaDeLaVersion(texto: string): string {
  return createHash('sha256').update(normalizarEspacios(stripSegmentationMarkers(texto)), 'utf8').digest('hex');
}

const deSuTexto = (texto: unknown): string | null => (typeof texto === 'string' && texto ? huellaDeLaVersion(texto) : null);

/**
 * Las tres huellas de un documento, leídas en el momento de decidir. `null` si no se han podido leer: entonces no se decide
 * nada, y el siguiente sync lo repite. Un documento sin texto guardado no tiene huella, y no se parece a ninguno.
 */
export async function leerHuellas(
  supabase: SupabaseClient,
  { orgId, documentId }: { orgId: string; documentId: string },
): Promise<HuellasDelDocumento | null> {
  const [doc, espera] = await Promise.all([
    supabase.from('documents').select('full_text, discarded_content_hash').eq('id', documentId).eq('org_id', orgId).maybeSingle(),
    supabase.from('document_staged').select('full_text').eq('document_id', documentId).eq('org_id', orgId).maybeSingle(),
  ]);
  if (doc.error || !doc.data || espera.error) {
    console.error(`[DRIVE SYNC] codigo=HUELLAS_SIN_LEER | org=${orgId} | doc=${documentId}`);
    return null;
  }
  return {
    activa: deSuTexto(doc.data.full_text),
    descartada: doc.data.discarded_content_hash as string | null,
    enEspera: deSuTexto(espera.data?.full_text),
  };
}
