import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';
import { getAuthenticatedUserHybrid } from '@/lib/supabase-server';
import { resolverOrg } from '@/lib/org';
import { respuestaDeOrgNoResuelta } from '@/lib/org-respuesta';
import { borrarRestosDeLaVersion } from '@/lib/drive/borrar-restos-de-la-version';
import { huellaDeLaVersion } from '@/lib/drive/huellas-de-las-versiones';
import { decisionAMano, mensajeLlegoOtra, VERSION_NO_REVISADA } from '@/lib/documents/aprobacion-a-mano';

/** 23/12/2026: la versión en espera ya no es la que el usuario ha revisado. No se descarta. */
function noEsLaRevisada(mensaje: string, documentId: string, orgId: string): NextResponse {
  console.warn(`[discard-staged] codigo=DESCARTE_DE_OTRA_VERSION | org=${orgId} | doc=${documentId}`);
  return NextResponse.json({ error: mensaje, errorType: VERSION_NO_REVISADA }, { status: 409 });
}

/**
 * POST /api/documents/[id]/discard-staged
 * Descarta la version nueva en vuelo (document_staged) de un documento: borra su
 * fila, sus vectores y sus trozos guardados (los de su generacion). La version activa (vieja) queda intacta
 * y sigue sirviendo el chat. (C.4d-2b, F-11: salida "descartar" de "requiere decision".)
 *
 * Tras descartar se sella el cerrojo (documents.source_modified_at = el del staged
 * descartado, F-16 Q5), para no volver a descargarla, y se guarda la HUELLA de su texto
 * (discarded_content_hash, 29/12/2026): es la huella la que impide que renazca, porque la
 * fecha de Google puede avanzar sin que cambie el texto (`lib/drive/version-nueva.ts`). Si
 * el usuario cambia el texto en Drive, el sync crea un staged nuevo con normalidad.
 *
 * Orden (cambiado el 23/12/2026; antes, vectores, sello y fila): sello del cerrojo, FILA, huella, vectores y trozos.
 * · La fila se borra con la condicion DENTRO de la consulta: solo si sigue apuntando al analisis que el usuario ha visto.
 *   Si Drive ha traido otra version, no se borra nada.
 * · Los vectores van DESPUES porque la version que llega reutiliza la generacion de la que habia, y por tanto sus ids:
 *   borrarlos antes de saber que fila hay podia dejar sin vectores una version que sigue en espera.
 * · El sello, antes de la fila, como estaba: si falla, no se ha borrado nada y se reintenta. Al reves, el sync la
 *   resucitaria. Si despues la fila no se borra, el sello no estorba: con version en espera, el sync mira la fecha de ella.
 * · La huella, DESPUES de la fila, y es la de la fila borrada: antes, podria marcar como descartada una version que al
 *   final no se descarta. Si no se puede guardar, el descarte vale igual: queda el codigo DESCARTE_SIN_HUELLA y, como
 *   mucho, la version vuelve a salir.
 * · Los vectores y los trozos los borra la misma funcion que la retirada (30/12/2026, `borrar-restos-de-la-version.ts`):
 *   no toca nada si esa generacion ya es la activa o no puede leerlo. Si no se borran, la version YA esta descartada: queda
 *   el codigo DESCARTE_CON_RESTOS con su motivo. Esos vectores son 'pendiente' (el chat y los analisis buscan 'analizado'),
 *   salvo si una activacion anterior se quedo a medias; y la version siguiente, que usa la misma generacion, los pisa.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getAuthenticatedUserHybrid(req);
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const supabase = createServiceClient();
  const orgR = await resolverOrg(supabase, user.id);
  if (!orgR.resuelta) return respuestaDeOrgNoResuelta(orgR);
  const org = orgR.org;
  const orgId = org.orgId;

  const { id } = await params;
  const body = await req.json().catch(() => ({}));

  // Leer la version staged.
  const { data: staged, error: stagedError } = await supabase
    .from('document_staged')
    .select('document_id, source_modified_at, analysis_result_id')
    .eq('document_id', id)
    .eq('org_id', orgId)
    .maybeSingle();

  if (stagedError) {
    console.error('[discard-staged] error leyendo staged:', stagedError.message);
    return NextResponse.json({ error: 'No se pudo leer la versión pendiente.' }, { status: 500 });
  }
  if (!staged) {
    return NextResponse.json({ error: 'Este documento no tiene ninguna versión nueva pendiente.' }, { status: 404 });
  }

  // 23/12/2026: se descarta lo que el usuario ha revisado (`aprobacion-a-mano.ts`).
  const decision = decisionAMano('descartar', staged.analysis_result_id, body?.analysisResultId);
  if (!decision.sigue) return noEsLaRevisada(decision.mensaje, id, orgId);

  // 1) Sellar el cerrojo del sync (F-16 Q5). Descartar ES procesar la version remota:
  // el humano la vio y la rechazo. Si no se sella, documents.source_modified_at sigue
  // congelado en la fecha de la version activa y el proximo sync reconstruye este mismo
  // staged aunque nadie haya tocado Drive (el bucle que arreglo el Fix A, por otra
  // puerta). Que el descriptor quede con la fecha de una version que nunca sirvio NO es
  // la "mentira" que F-16 rechazo en Q1-ii: alli el sello era automatico y con el staged
  // VIGENTE (hacia indistinguible "pendiente de decidir" de "resuelto"); aqui el staged
  // desaparece en esta misma operacion y media una decision humana, asi que el campo
  // significa exactamente "la ultima version remota que se proceso, rechazandola".
  // Va ANTES de borrar la fila a proposito: si el sello falla, el staged sigue vivo y la
  // operacion es reintentable. Al reves quedaria el staged borrado y el cerrojo sin
  // avanzar -> el sync lo resucitaria.
  if (staged.source_modified_at) {
    const { error: lockError } = await supabase
      .from('documents')
      .update({ source_modified_at: staged.source_modified_at })
      .eq('id', id)
      .eq('org_id', orgId);

    if (lockError) {
      console.error('[discard-staged] error sellando el cerrojo:', lockError.message);
      return NextResponse.json(
        { error: 'No se pudo registrar el descarte. Inténtalo de nuevo.' },
        { status: 500 },
      );
    }
  }

  // 2) Borrar la fila document_staged, SOLO si sigue siendo la revisada. La version activa no se toca.
  const { data: descartada, error: delError } = await supabase
    .from('document_staged')
    .delete()
    .eq('document_id', id)
    .eq('org_id', orgId)
    .eq('analysis_result_id', staged.analysis_result_id)
    .select('generation, chunk_count, full_text')
    .maybeSingle();

  if (delError) {
    console.error('[discard-staged] error borrando fila staged:', delError.message);
    return NextResponse.json({ error: 'No se pudo descartar la versión nueva. Inténtalo de nuevo.' }, { status: 500 });
  }
  if (!descartada) return noEsLaRevisada(mensajeLlegoOtra('descartar'), id, orgId);

  // 3) La huella de lo descartado, del texto de la fila que se ha borrado, no de lo leido antes. Es la que compara la
  // sincronizacion, que distingue las mayusculas; no es la de `content_hash`.
  const { error: huellaError } = await supabase
    .from('documents')
    .update({ discarded_content_hash: huellaDeLaVersion(descartada.full_text) })
    .eq('id', id)
    .eq('org_id', orgId);
  if (huellaError) {
    console.error(`[discard-staged] codigo=DESCARTE_SIN_HUELLA | org=${orgId} | doc=${id}`, huellaError.message);
  }

  // 4) Borrar sus vectores y sus trozos: los de la generacion de la fila borrada, nunca los de la version activa.
  const restos = await borrarRestosDeLaVersion(supabase, {
    orgId, documentId: id, generation: descartada.generation, trozos: descartada.chunk_count,
  });
  if (restos !== 'borrados') {
    console.error(`[discard-staged] codigo=DESCARTE_CON_RESTOS | org=${orgId} | doc=${id} | generacion=${descartada.generation} | motivo=${restos}`);
  }

  return NextResponse.json({ success: true, discarded: true });
}
