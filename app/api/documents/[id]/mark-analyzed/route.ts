import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';
import { getAuthenticatedUserHybrid } from '@/lib/supabase-server';
import { resolverOrg } from '@/lib/org';
import { respuestaDeOrgNoResuelta } from '@/lib/org-respuesta';
import { updateVectorMetadata, buildVectorId } from '@/lib/pinecone/vectors';
import { swapDocumentVectors } from '@/lib/document-swap';
import { huellaDelTexto } from '@/lib/analysis/comparaciones-de-parejas';
import { decisionAMano, mensajeLlegoOtra, MENSAJE_YA_NO_ESPERA, VERSION_NO_REVISADA } from '@/lib/documents/aprobacion-a-mano';

/** 23/12/2026: la versión en espera ya no es la que el usuario ha revisado. No se toca nada. */
function noEsLaRevisada(mensaje: string, documentId: string, orgId: string): NextResponse {
  console.warn(`[mark-analyzed] codigo=APROBACION_DE_OTRA_VERSION | org=${orgId} | doc=${documentId}`);
  return NextResponse.json({ error: mensaje, errorType: VERSION_NO_REVISADA }, { status: 409 });
}

/**
 * POST /api/documents/[id]/mark-analyzed
 * Marca un documento como 'analizado' desde la bandeja de revision
 * ("revisado por un humano"). Escribe en DOS sistemas:
 *   1. Pinecone (proyeccion): analysisStatus='analizado' en cada vector.
 *   2. Supabase (fuente de verdad): analysis_status + reviewed_at + reviewed_by.
 *
 * Orden deliberado: Pinecone PRIMERO. Si algun chunk falla, se ABORTA sin
 * tocar Supabase -> el documento sigue 'pendiente' (estado coherente, se
 * reintenta). Nunca queda Supabase-si / Pinecone-no (eso dejaria el doc
 * invisible para el chat, que filtra por 'analizado' en la metadata).
 * La operacion es idempotente: reintentar re-actualiza los mismos vectores.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getAuthenticatedUserHybrid(req);
  if (!user) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }

  const supabase = createServiceClient();

  const orgR = await resolverOrg(supabase, user.id);
  if (!orgR.resuelta) return respuestaDeOrgNoResuelta(orgR);
  const org = orgR.org;
  const orgId = org.orgId;

  const { id } = await params;

  // 1) Documento de la org + su chunk_count.
  const { data: doc, error: docError } = await supabase
    .from('documents')
    .select('id, chunk_count, active_generation')
    .eq('id', id)
    .eq('org_id', orgId)
    .single();

  if (docError || !doc) {
    return NextResponse.json({ error: 'Documento no encontrado' }, { status: 404 });
  }

  const chunkCount = doc.chunk_count as number | null;
  if (!chunkCount || chunkCount <= 0) {
    return NextResponse.json(
      { error: 'El documento no tiene vectores indexados; no se puede marcar.' },
      { status: 422 },
    );
  }
  const activeGeneration = (doc.active_generation as number | null) ?? 1;

  // d-2b (F-11): flag de aprobacion explicita de una version staged con hallazgos.
  const body = await req.json().catch(() => ({}));

  // C.4d-2: si el documento tiene una versión staged (nueva generación pendiente
  // de validar), validar = PROMOVERLA. El swap hace todo: flip de metadata de la
  // generación nueva a 'analizado', UPDATE de la fila desde staged, borra la vieja,
  // borra el marcador staged (verificado en C.4c). mark-analyzed solo añade encima
  // la procedencia de revisión humana. NO se hace el flip normal (apuntaría a los
  // vectores viejos g1, que el swap va a borrar).
  const { data: stagedRow, error: stagedCheckError } = await supabase
    .from('document_staged')
    .select('document_id, analysis_result_id, full_text')
    .eq('document_id', id)
    .eq('org_id', orgId)
    .maybeSingle();

  if (stagedCheckError) {
    console.error('[mark-analyzed] Error comprobando staged:', stagedCheckError.message);
    return NextResponse.json(
      { error: 'No se pudo comprobar el estado del documento. Reinténtalo.' },
      { status: 500 },
    );
  }

  if (stagedRow) {
    // Sin confirmacion explicita, seguimos negando: activar una version con hallazgos
    // debe ser un acto deliberado del humano, no accidental (F-11).
    if (body?.approveStaged !== true) {
      return NextResponse.json(
        {
          error: 'Este documento tiene una versión nueva pendiente de análisis. Analízala desde la bandeja de revisión; se activará automáticamente al completarse.',
          errorType: 'staged_pending_analysis',
        },
        { status: 409 },
      );
    }
    // 23/12/2026: se activa lo que el usuario ha revisado (`aprobacion-a-mano.ts`). La huella del texto leído aquí cubre lo
    // que llegue entre esta lectura y la de la activación.
    const decision = decisionAMano('activar', stagedRow.analysis_result_id, body?.analysisResultId);
    if (!decision.sigue) return noEsLaRevisada(decision.mensaje, id, orgId);
    // Aprobacion humana (F-11): activar la version nueva (swap) y marcarla revisada.
    const swapResult = await swapDocumentVectors(supabase, orgId, id, 'contenido_validado', huellaDelTexto(stagedRow.full_text));
    if (swapResult.otraVersion) return noEsLaRevisada(mensajeLlegoOtra('activar'), id, orgId);
    // Se ha ido entre la lectura de arriba y la activacion: no se ha activado nada, y no se marca como revisado.
    if (swapResult.noop) return noEsLaRevisada(MENSAJE_YA_NO_ESPERA, id, orgId);
    if (!swapResult.swapped && !swapResult.ok) {
      console.error('[mark-analyzed] swap fallo al aprobar:', swapResult.error);
      return NextResponse.json(
        { error: 'No se pudo activar la nueva versión. Inténtalo de nuevo.' },
        { status: 500 },
      );
    }
    // El swap resetea reviewed_at a NULL en su P2; lo rellenamos DESPUES: el humano SI
    // ha revisado esta version (aprobo con sus hallazgos a la vista). Asi sale de la
    // bandeja (F-7: reviewed_at relleno + activo = no reaparece).
    const { error: reviewError } = await supabase
      .from('documents')
      .update({
        analysis_status: 'analizado',
        reviewed_at: new Date().toISOString(),
        reviewed_by: user.id,
      })
      .eq('id', id)
      .eq('org_id', orgId);
    if (reviewError) {
      console.error('[mark-analyzed] no se pudo marcar revisado tras aprobar:', reviewError.message);
      return NextResponse.json(
        { error: 'La versión se activó, pero no se pudo marcar como revisada. Recarga la bandeja.' },
        { status: 500 },
      );
    }
    return NextResponse.json({ success: true, approved: true, versionPromoted: swapResult.swapped });
  }

  // 29/12/2026: se pide ACTIVAR y no hay nada en espera. Sin esto se marcaba como revisada la version activa y se
  // contestaba que habia ido bien.
  if (body?.approveStaged === true) return noEsLaRevisada(MENSAJE_YA_NO_ESPERA, id, orgId);

  // Sin staged: comportamiento normal (documento sin versión pendiente).

  // 2) Pinecone PRIMERO: actualizar la metadata de cada vector. Abortar si falla.
  try {
    for (let i = 0; i < chunkCount; i++) {
      const vectorId = buildVectorId(id, activeGeneration, i);
      await updateVectorMetadata(orgId, vectorId, { analysisStatus: 'analizado' });
    }
  } catch (err) {
    console.error('[mark-analyzed] Pinecone:', err instanceof Error ? err.message : err);
    return NextResponse.json(
      {
        error:
          'No se pudo actualizar el índice de búsqueda. El documento sigue pendiente; reinténtalo.',
        errorType: 'pinecone_update_failed',
      },
      { status: 502 },
    );
  }

  // 3) Supabase DESPUES: fuente de verdad + procedencia de revision humana.
  const { error: updateError } = await supabase
    .from('documents')
    .update({
      analysis_status: 'analizado',
      reviewed_at: new Date().toISOString(),
      reviewed_by: user.id,
    })
    .eq('id', id)
    .eq('org_id', orgId);

  if (updateError) {
    console.error('[mark-analyzed] Supabase:', updateError.message);
    return NextResponse.json(
      { error: 'El índice se actualizó pero falló al guardar el estado. Reinténtalo.' },
      { status: 500 },
    );
  }

  return NextResponse.json({ success: true, id, reviewedAt: new Date().toISOString() });
}
