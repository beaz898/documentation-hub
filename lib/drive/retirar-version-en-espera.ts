import type { SupabaseClient } from '@supabase/supabase-js';
import { buildVectorId, deleteVectorsByIds } from '@/lib/pinecone/vectors';
import { deleteDocumentChunksForGeneration } from '@/lib/persist-chunks';

/**
 * RETIRA LA VERSIÓN EN ESPERA cuando Drive ha vuelto al texto activo o al último descartado (arquitecto, 29/12/2026, 16:14,
 * decisión 3): esa versión ya no existe en Drive. La activa no se toca. La decide `decidirVersion`.
 *
 * El orden es el del descarte (`discard-staged`), y por lo mismo:
 * · la FILA primero, y sólo si sigue siendo la que se comparó (la huella va DENTRO de la consulta);
 * · después sus vectores y sus trozos, por la generación de la fila borrada.
 * Si mientras tanto alguien la estaba activando, su generación ya es la que sirve el chat: entonces no se borra nada más.
 * Ante la duda tampoco: unos restos en 'pendiente' los pisa la versión siguiente, que usa la misma generación.
 */
export type ResultadoDeRetirar = 'retirada' | 'ya_no_estaba' | 'fallo';

export async function retirarVersionEnEspera(
  supabase: SupabaseClient,
  { orgId, documentId, huella }: { orgId: string; documentId: string; huella: string },
): Promise<ResultadoDeRetirar> {
  const { data: fila, error } = await supabase
    .from('document_staged')
    .delete()
    .eq('document_id', documentId)
    .eq('org_id', orgId)
    .eq('content_hash', huella)
    .select('generation, chunk_count')
    .maybeSingle();
  if (error) {
    console.error(`[DRIVE SYNC] codigo=RETIRADA_FALLIDA | org=${orgId} | doc=${documentId} | code=${error.code ?? '?'}`);
    return 'fallo';
  }
  if (!fila) {
    console.warn(`[DRIVE SYNC] codigo=RETIRADA_DE_OTRA_VERSION | org=${orgId} | doc=${documentId}`);
    return 'ya_no_estaba';
  }

  const { generation, chunk_count: trozos } = fila as { generation: number; chunk_count: number };
  const restos = (motivo: string) =>
    console.warn(`[DRIVE SYNC] codigo=RETIRADA_CON_RESTOS | org=${orgId} | doc=${documentId} | generacion=${generation} | motivo=${motivo}`);

  const { data: doc, error: docError } = await supabase
    .from('documents')
    .select('active_generation')
    .eq('id', documentId)
    .eq('org_id', orgId)
    .maybeSingle();
  if (docError || !doc) {
    restos('sin_leer_la_activa');
  } else if (((doc.active_generation as number | null) ?? 1) >= generation) {
    restos('se_estaba_activando');
  } else {
    try {
      await deleteVectorsByIds(orgId, Array.from({ length: trozos }, (_, i) => buildVectorId(documentId, generation, i)));
      await deleteDocumentChunksForGeneration(supabase, { orgId, documentId, generation });
    } catch {
      restos('vectores');
    }
  }
  console.log(`[DRIVE SYNC] codigo=VERSION_RETIRADA | org=${orgId} | doc=${documentId} | generacion=${generation}`);
  return 'retirada';
}
