import type { Definicion } from '../herramientas/mutar';

// 29/12/2026: la retirada de la versión que ya no existe en Drive. node claude/herramientas/mutar-cli.mts claude/mutantes/retirar-version-en-espera.ts
export const definicion: Definicion = {
  fichero: 'lib/drive/retirar-version-en-espera.ts',
  arnes: 'lib/drive/retirar-version-en-espera',
  proyecto: 'suite',
  tests: 8,
  mutantes: [
    { nombre: "se borra la que haya", ancla: "    .eq('content_hash', huella)\n", cambio: "" },
    { nombre: "se borra en cualquier organización", ancla: "    .eq('org_id', orgId)\n    .eq('content_hash', huella)", cambio: "    .eq('content_hash', huella)" },
    { nombre: "el fallo cuenta como retirada", ancla: "    return 'fallo';", cambio: "    return 'retirada';" },
    { nombre: "la que ya no estaba cuenta como retirada", ancla: "    return 'ya_no_estaba';", cambio: "    return 'retirada';" },
    { nombre: "la que se estaba activando pierde sus vectores", ancla: ">= generation) {", cambio: "> generation) {" },
    { nombre: "sin leer la activa, borra", ancla: "if (docError || !doc) {", cambio: "if (false) {" },
    { nombre: "sin generación apuntada, no borra", ancla: "?? 1) >= generation", cambio: "?? 99) >= generation" },
    { nombre: "los trozos se quedan", ancla: "      await deleteDocumentChunksForGeneration(supabase, { orgId, documentId, generation });\n", cambio: "" },
    { nombre: "un vector de menos", ancla: "{ length: trozos }", cambio: "{ length: trozos - 1 }" },
    { nombre: "los vectores fallan en silencio", ancla: "      restos('vectores');\n", cambio: "" },
  ],
};
