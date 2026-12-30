/**
 * QUÉ DICE EL ACCESO A LA BANDEJA EN LA BARRA LATERAL (textos: arquitecto, 30/12/2026, 12:13). `null` cuando no hay nada
 * pendiente: ahí va el nombre de la bandeja. Un documento cuenta una sola vez, y como lo
 * rotula su fila en la bandeja (`ReviewDocumentRow`): con versión nueva, o si no, sin analizar.
 */
interface DocumentoDeLaBarra {
  analysis_status?: string;
  version_en_espera?: boolean;
}

export function textoDelAccesoALaBandeja(documentos: DocumentoDeLaBarra[]): string | null {
  const v = documentos.filter(d => d.version_en_espera === true).length;
  const s = documentos.filter(d => d.version_en_espera !== true && d.analysis_status && d.analysis_status !== 'analizado').length;
  const versiones = v === 1 ? '1 versión nueva' : `${v} versiones nuevas`;
  if (s > 0) return v > 0 ? `${s} sin analizar · ${versiones}` : `${s} sin analizar`;
  return v > 0 ? `${versiones} por revisar` : null;
}
