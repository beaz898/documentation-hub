import type { Definicion } from '../herramientas/mutar';

// 29/12/2026: activar otra versión olvida la descartada; reindexar, no. node claude/herramientas/mutar-cli.mts claude/mutantes/olvidar-lo-descartado.ts
export const definicion: Definicion = {
  fichero: 'lib/documents/promocion.ts',
  arnes: 'lib/documents/promocion',
  proyecto: 'suite',
  tests: 10,
  mutantes: [
    { nombre: "no se olvida", ancla: "    discarded_content_hash: null,\n", cambio: "" },
    { nombre: "reindexar también olvida", ancla: "  if (motivo === 'mismo_contenido_retroceado') return comunes;", cambio: "  if (motivo === 'mismo_contenido_retroceado') return { ...comunes, discarded_content_hash: null };" },
  ],
};
