import type { Definicion } from '../herramientas/mutar';

// 23/12/2026: el cableado en la ruta. node claude/herramientas/mutar-cli.mts claude/mutantes/version-en-la-ruta.ts
export const definicion: Definicion = {
  fichero: 'app/api/analyze-v2/route.ts',
  arnes: 'lib/documents/version-analizada',
  proyecto: 'suite',
  tests: 18,
  mutantes: [
    { nombre: 'no se vuelve a leer al cerrar', ancla: 'const stagedAlCerrar = staged && documentoEnRevision ? await getStagedForDocument(supabase, documentoEnRevision, orgId) : null;', cambio: 'const stagedAlCerrar = staged;' },
    { nombre: 'la puerta no se entera', ancla: 'otraVersion: haLlegadoOtraVersion([staged, stagedAlCerrar], huellaDeLoAnalizado),', cambio: 'otraVersion: false,' },
    { nombre: 'la activación no recibe la huella', ancla: "'contenido_validado', huellaDeLoAnalizado)", cambio: "'contenido_validado')" },
    { nombre: 'el análisis se ata a la versión nueva', ancla: 'if (saveResult.ok && !puerta.portero.otraVersion) {', cambio: 'if (saveResult.ok) {' },
    { nombre: 'se ata sin mirar qué versión es', ancla: "\n            .eq('content_hash', staged.contentHash);", cambio: ';' },
    { nombre: 'la activación rechazada no lo dice', ancla: '            versionPromotedMessage = MENSAJE_DE_OTRA_VERSION;\n', cambio: '' },
  ],
};
