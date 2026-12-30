/**
 * QUÉ DICE EL ACCESO A LA BANDEJA EN LA BARRA LATERAL (textos: arquitecto, 30/12/2026, 12:13). `null` cuando no hay nada
 * pendiente: ahí va el nombre de la bandeja. Un documento cuenta una sola vez: sin analizar, o si no, con versión nueva.
 */
interface DocumentoDeLaBarra {
  analysis_status?: string;
  version_en_espera?: boolean;
}

export function textoDelAccesoALaBandeja(documentos: DocumentoDeLaBarra[]): string | null {
  const sinAnalizar = documentos.filter(d => d.analysis_status && d.analysis_status !== 'analizado');
  const s = sinAnalizar.length;
  const v = documentos.filter(d => d.version_en_espera === true && !sinAnalizar.includes(d)).length;
  const versiones = v === 1 ? '1 versión nueva' : `${v} versiones nuevas`;
  if (s > 0) return v > 0 ? `${s} sin analizar · ${versiones}` : `${s} sin analizar`;
  return v > 0 ? `${versiones} por revisar` : null;
}
