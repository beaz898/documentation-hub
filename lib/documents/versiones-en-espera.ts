/**
 * QUÉ DOCUMENTOS TIENEN UNA VERSIÓN NUEVA EN ESPERA (arquitecto, 30/12/2026, 12:13, punto 2), para que la lista de
 * documentos lo diga y la barra lateral pueda avisar. Un documento con versión en espera está 'analizado', así que
 * `analysis_status` no lo enseña.
 *
 * SI LA LECTURA FALLA, la lista de documentos sale igual y SIN el campo: «no lo sé» no se escribe como «no tiene».
 */
type Respuesta = { data: Array<{ document_id: unknown }> | null; error: { message: string } | null };

/** Los ids con versión en espera, o `null` si no se pudo leer. No lanza. */
export async function idsConVersionEnEspera(orgId: string, lectura: PromiseLike<Respuesta>): Promise<Set<string> | null> {
  let motivo = 'sin_datos';
  try {
    const { data, error } = await lectura;
    if (!error && data) return new Set(data.map(f => String(f.document_id)));
    if (error) motivo = error.message;
  } catch (e) {
    motivo = e instanceof Error ? e.message : 'desconocido';
  }
  console.error(`[documents] codigo=VERSIONES_EN_ESPERA_SIN_LEER | org=${orgId}`, motivo);
  return null;
}

/** Cada documento con `version_en_espera`; con `null`, los mismos documentos sin tocar. */
export function conVersionEnEspera<T extends { id: string }>(
  documentos: T[], enEspera: Set<string> | null,
): Array<T & { version_en_espera?: boolean }> {
  if (!enEspera) return documentos;
  return documentos.map(d => ({ ...d, version_en_espera: enEspera.has(d.id) }));
}
