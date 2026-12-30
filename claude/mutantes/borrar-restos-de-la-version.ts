import type { Definicion } from '../herramientas/mutar';

// 30/12/2026: lo que borran el descarte y la retirada. node claude/herramientas/mutar-cli.mts claude/mutantes/borrar-restos-de-la-version.ts
export const definicion: Definicion = {
  fichero: 'lib/drive/borrar-restos-de-la-version.ts',
  arnes: 'lib/drive/borrar-restos-de-la-version',
  proyecto: 'suite',
  tests: 8,
  mutantes: [
    { nombre: "la que se estaba activando pierde lo suyo", ancla: ">= generation)", cambio: "> generation)" },
    { nombre: "sin leer la activa, borra", ancla: "if (error || !doc) return 'sin_leer_la_activa';", cambio: "if (!doc && !error) return 'sin_leer_la_activa';" },
    { nombre: "sin documento, borra", ancla: "if (error || !doc)", cambio: "if (error)" },
    { nombre: "sin generación apuntada, no borra", ancla: "?? 1) >= generation", cambio: "?? 99) >= generation" },
    { nombre: "la activa de cualquier organización", ancla: "    .eq('org_id', orgId)\n", cambio: "" },
    { nombre: "los trozos se quedan", ancla: "await deleteDocumentChunksForGeneration(supabase, { orgId, documentId, generation });", cambio: "true;" },
    { nombre: "si fallan los vectores, los trozos se quedan", ancla: "    vectoresBorrados = false;", cambio: "    return 'vectores';" },
    { nombre: "fallan los trozos y dice que sí", ancla: "'borrados' : 'trozos'", cambio: "'borrados' : 'borrados'" },
    { nombre: "fallan los dos y sólo dice los vectores", ancla: "'vectores' : 'vectores_y_trozos'", cambio: "'vectores' : 'vectores'" },
    { nombre: "un vector de menos", ancla: "{ length: trozos }", cambio: "{ length: trozos - 1 }" },
    { nombre: "los vectores fallan y dice que sí", ancla: "    vectoresBorrados = false;", cambio: "    vectoresBorrados = true;" },
  ],
};
