import type { Definicion } from '../herramientas/mutar';

// 29/12/2026: el cableado en la sincronización. node claude/herramientas/mutar-cli.mts claude/mutantes/version-nueva-en-la-ruta.ts
export const definicion: Definicion = {
  fichero: 'app/api/drive/sync/route.ts',
  arnes: 'lib/drive/version-nueva',
  proyecto: 'suite',
  tests: 39,
  mutantes: [
    { nombre: "no se lee lo descartado", ancla: "content_hash, discarded_content_hash')", cambio: "content_hash')" },
    { nombre: "la huella, sin quitar las marcas", ancla: "const contentHash = generateContentHash(stripSegmentationMarkers(text));", cambio: "const contentHash = generateContentHash(text);" },
    { nombre: "las huellas, cambiadas", ancla: "activa: existing.content_hash, descartada: existing.discarded_content_hash", cambio: "activa: existing.discarded_content_hash, descartada: existing.content_hash" },
    { nombre: "no se cuenta como sin cambios", ancla: "          skippedCount++;\n          console.log(`[DRIVE SYNC] codigo=TEXTO", cambio: "          console.log(`[DRIVE SYNC] codigo=TEXTO" },
    { nombre: "la fecha no se guarda en su organización", ancla: "            .update({ source_modified_at: file.modifiedTime })\n            .eq('id', documentId)\n            .eq('org_id', orgId);\n          if (selloError)", cambio: "            .update({ source_modified_at: file.modifiedTime })\n            .eq('id', documentId);\n          if (selloError)" },
    { nombre: "sigue adelante y versiona", ancla: "igual_a=${version.igualA}`);\n          continue;", cambio: "igual_a=${version.igualA}`);" },
    { nombre: "el nombre, en el registro", ancla: "igual_a=${version.igualA}`", cambio: "igual_a=${version.igualA} | ${file.name}`" },
  ],
};
