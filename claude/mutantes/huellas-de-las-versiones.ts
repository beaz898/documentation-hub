import type { Definicion } from '../herramientas/mutar';

// 29/12/2026: la huella que distingue las mayúsculas. node claude/herramientas/mutar-cli.mts claude/mutantes/huellas-de-las-versiones.ts
export const definicion: Definicion = {
  fichero: 'lib/drive/huellas-de-las-versiones.ts',
  arnes: 'lib/drive/huellas-de-las-versiones',
  proyecto: 'suite',
  tests: 10,
  mutantes: [
    { nombre: 'las mayúsculas no cuentan', ancla: "normalizarEspacios(stripSegmentationMarkers(texto)), 'utf8'", cambio: "normalizarEspacios(stripSegmentationMarkers(texto)).toLowerCase(), 'utf8'" },
    { nombre: 'los espacios de más cuentan', ancla: 'normalizarEspacios(stripSegmentationMarkers(texto))', cambio: 'stripSegmentationMarkers(texto)' },
    { nombre: 'sin texto, la huella del vacío', ancla: "typeof texto === 'string' && texto ?", cambio: "typeof texto === 'string' || !texto ?" },
    { nombre: 'el fallo del documento no se mira', ancla: 'if (doc.error || !doc.data || espera.error)', cambio: 'if (!doc.data && !doc.error || espera.error)' },
    { nombre: 'el fallo de la que espera no se mira', ancla: ' || espera.error) {', cambio: ') {' },
    { nombre: 'el documento, de cualquier organización', ancla: ".eq('id', documentId).eq('org_id', orgId)", cambio: ".eq('id', documentId)" },
    { nombre: 'la que espera, de cualquier organización', ancla: ".eq('document_id', documentId).eq('org_id', orgId)", cambio: ".eq('document_id', documentId)" },
    { nombre: 'la activa y la que espera, cambiadas', ancla: 'activa: deSuTexto(doc.data.full_text)', cambio: 'activa: deSuTexto(espera.data?.full_text)' },
    { nombre: 'lo descartado no se lee', ancla: 'descartada: doc.data.discarded_content_hash as string | null', cambio: 'descartada: null' },
  ],
};
