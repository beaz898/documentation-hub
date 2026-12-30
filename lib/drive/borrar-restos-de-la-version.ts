import type { SupabaseClient } from '@supabase/supabase-js';
import { buildVectorId, deleteVectorsByIds } from '@/lib/pinecone/vectors';
import { deleteDocumentChunksForGeneration } from '@/lib/persist-chunks';

/**
 * BORRA LOS VECTORES Y LOS TROZOS GUARDADOS DE UNA VERSIÓN EN ESPERA cuya fila ya se ha borrado (arquitecto, 30/12/2026,
 * 00:26, punto 2). La usan el descarte (`discard-staged`) y la retirada (`retirar-version-en-espera.ts`): un solo criterio.
 *
 * NO BORRA NADA si esa generación ya es la activa —alguien la estaba activando y es la que sirve el chat— ni si no puede
 * leerlo. Ante la duda, restos: los vectores quedan en 'pendiente' y los pisa la versión siguiente, que usa la misma
 * generación.
 *
 * LOS TROZOS SE BORRAN AUNQUE FALLEN LOS VECTORES (arquitecto, 30/12/2026, 10:21): son los que chocan al reindexar.
 *
 * EL HUECO QUE QUEDA: entre el borrado de la fila y éste, una sincronización puede volver a versionar con el mismo número de
 * generación, y aquí se borraría lo suyo. Está en la deuda, con el hueco de segundos.
 *
 * No escribe en el registro de quien llama: devuelve el motivo, y cada uno lo apunta con su código.
 */
export type RestosDeLaVersion =
  | 'borrados' | 'sin_leer_la_activa' | 'se_estaba_activando' | 'vectores' | 'trozos' | 'vectores_y_trozos';

export async function borrarRestosDeLaVersion(
  supabase: SupabaseClient,
  { orgId, documentId, generation, trozos }: { orgId: string; documentId: string; generation: number; trozos: number },
): Promise<RestosDeLaVersion> {
  const { data: doc, error } = await supabase
    .from('documents')
    .select('active_generation')
    .eq('id', documentId)
    .eq('org_id', orgId)
    .maybeSingle();
  if (error || !doc) return 'sin_leer_la_activa';
  if (((doc.active_generation as number | null) ?? 1) >= generation) return 'se_estaba_activando';
  let vectoresBorrados = true;
  try {
    await deleteVectorsByIds(orgId, Array.from({ length: trozos }, (_, i) => buildVectorId(documentId, generation, i)));
  } catch {
    vectoresBorrados = false;
  }
  const trozosBorrados = await deleteDocumentChunksForGeneration(supabase, { orgId, documentId, generation });
  if (vectoresBorrados) return trozosBorrados ? 'borrados' : 'trozos';
  return trozosBorrados ? 'vectores' : 'vectores_y_trozos';
}
