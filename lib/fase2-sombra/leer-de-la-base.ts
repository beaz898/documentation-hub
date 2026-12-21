import type { createServiceClient } from '@/lib/supabase';
import { getDocumentChunks } from '@/lib/read-chunks';
import { leerTodasLasPaginas } from '@/lib/leer-todas-las-paginas';
import { armarLaLectura, elAnalizado, type DocumentoDelCorpus, type LecturaArmada } from './armar';
import type { CodigoDelAnalizado } from './exigencias';

/**
 * LO QUE LA LECTURA EN SOMBRA LEE DE LA BASE, DE LA ORGANIZACIÓN DE LA LISTA (`./organizaciones.ts`): los documentos, el
 * último rápido de cada NOR y los trozos de la generación activa. Sólo lee. Una lectura vacía o fallida es un error, no
 * «no hay nada»: `getDocumentChunks` devuelve [] también cuando la consulta falla.
 */

type Supabase = ReturnType<typeof createServiceClient>;
interface FilaDeDocumento { id: string; name: string; created_at: string; content_hash: string | null; active_generation: number | null }

export async function leerLosDocumentos(supabase: Supabase, orgId: string):
  Promise<{ ok: true; docs: (DocumentoDelCorpus & { generacion: number })[] } | { ok: false; error: string }> {
  const r = await leerTodasLasPaginas<FilaDeDocumento>((desde, hasta) =>
    supabase.from('documents').select('id, name, created_at, content_hash, active_generation').eq('org_id', orgId).order('id').range(desde, hasta));
  if (r.error) return { ok: false, error: `documentos: ${r.error.message}` };
  if (r.data.length === 0) return { ok: false, error: 'la organización no tiene documentos' };
  return {
    ok: true,
    docs: r.data.map(d => ({ id: d.id, name: d.name, createdAt: d.created_at, contentHash: d.content_hash, generacion: d.active_generation ?? 1 })),
  };
}

/** El último rápido guardado de un documento: su fecha, su criba y la huella del texto que analizó. */
export async function leerElUltimoRapido(supabase: Supabase, orgId: string, documentId: string, etiqueta: string):
  Promise<{ ok: true; fila: { created_at: string; criba: unknown; huella: string | null } } | { ok: false; error: string }> {
  const { data, error } = await supabase.from('analysis_results')
    .select('created_at, criba:analysis->criba, huella:analysis->>huellaDelAnalizado')
    .eq('org_id', orgId).eq('document_id', documentId).eq('analysis_type', 'quick')
    .order('created_at', { ascending: false }).limit(1);
  if (error) return { ok: false, error: `${etiqueta}: el rápido no se pudo leer: ${error.message}` };
  const fila = (data ?? [])[0] as { created_at: string; criba: unknown; huella: string | null } | undefined;
  if (!fila) return { ok: false, error: `${etiqueta}: no tiene ningún rápido guardado` };
  return { ok: true, fila };
}

/**
 * El último rápido de la SUBIDA DEL CHAT con este texto: sin documento y con esa huella del analizado, como los encuentra
 * `SQL_COLA_01` (el ensayo de la cola, 21/12/2026: los rápidos de la subida no llevan `document_id`). null si no hay.
 */
export async function leerElUltimoRapidoDeLaSubida(supabase: Supabase, orgId: string, huella: string, etiqueta: string):
  Promise<{ ok: true; fila: { created_at: string; criba: unknown; huella: string | null } | null } | { ok: false; error: string }> {
  const { data, error } = await supabase.from('analysis_results')
    .select('created_at, criba:analysis->criba, huella:analysis->>huellaDelAnalizado')
    .eq('org_id', orgId).is('document_id', null).eq('analysis_type', 'quick').eq('analysis->>huellaDelAnalizado', huella)
    .order('created_at', { ascending: false }).limit(1);
  if (error) return { ok: false, error: `${etiqueta}: el rápido de la subida no se pudo leer: ${error.message}` };
  return { ok: true, fila: ((data ?? [])[0] as { created_at: string; criba: unknown; huella: string | null } | undefined) ?? null };
}

export async function leerUnRapido(
  supabase: Supabase, orgId: string, analizado: CodigoDelAnalizado, docs: readonly (DocumentoDelCorpus & { generacion: number })[],
): Promise<LecturaArmada> {
  const a = elAnalizado(docs, analizado);
  if (!a.ok) return a;
  const r = await leerElUltimoRapido(supabase, orgId, a.doc.id, analizado);
  if (!r.ok) return r;
  const fila = r.fila;

  const generacionDe = new Map(docs.map(d => [d.id, d.generacion]));
  const trozos = async (documentId: string) =>
    getDocumentChunks(supabase, { orgId, documentId, generation: generacionDe.get(documentId) ?? 1 });
  const trozosDelAnalizado = await trozos(a.doc.id);
  if (trozosDelAnalizado.length === 0) return { ok: false, error: `${analizado}: sin trozos guardados (o la lectura falló)` };

  const cola = (fila.criba as { cola?: unknown } | null)?.cola;
  const ids = Array.isArray(cola)
    ? [...new Set((cola as { documentId?: unknown; pasajes?: unknown }[])
      .filter(e => typeof e.documentId === 'string' && Array.isArray(e.pasajes) && generacionDe.has(e.documentId))
      .map(e => e.documentId as string))]
    : [];
  const trozosDe = new Map<string, { chunkIndex: number; text: string }[]>();
  for (const id of ids) {
    const t = await trozos(id);
    if (t.length === 0) return { ok: false, error: `${analizado}: un candidato de la cola sin trozos guardados (o la lectura falló)` };
    trozosDe.set(id, t);
  }
  return armarLaLectura({
    analizado, doc: a.doc, docs, trozosDelAnalizado, trozosDe,
    rapido: { createdAt: fila.created_at, huella: fila.huella, criba: fila.criba },
  });
}
