/**
 * ¿SE AÑADE SOLO AL CORPUS? (4a, la parte del chat; arquitecto, 22/12/2026). El criterio lo decide el servidor
 * (`puertaDeLaCola`, `lib/analysis/puerta-de-la-cola.ts`) y viaja en `limpio`: sin problemas Y sin documentos con indicios
 * sin comparar. El chat lo PREGUNTA, no lo recalcula.
 *
 * Sin `limpio` (una respuesta de antes de 4a), lo de siempre: `!hasIssues`.
 */
export function anadirSolo(respuesta: { limpio?: unknown; hasIssues?: unknown }): boolean {
  if (typeof respuesta.limpio === 'boolean') return respuesta.limpio;
  return !respuesta.hasIssues;
}
