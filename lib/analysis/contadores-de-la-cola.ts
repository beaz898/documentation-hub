/**
 * LOS CONTADORES DE LA COLA (21/12/2026, commit 3b; `cola-de-parejas.ts`). Su contrato, en claude/Contrato_Contadores.md.
 * En un fichero propio, sin dependencias, como los de las parejas. Con la cola encendida y la criba calculada van todos,
 * también a cero; con la cola encendida y sin la criba calculada o sin la pareja entera, sólo `cola.sin_requisitos` (y el rerank de siempre). Apagada, ninguno.
 * Sólo cuentas: ningún texto, ningún id.
 */
export const CONTADORES_DE_LA_COLA = [
  'cola.en_la_tanda',
  'cola.fallidas_en_la_tanda',
  'cola.comparadas_antes',
  'cola.leidas_en_parte',
  'cola.pendientes',
  'cola.sin_candidato',
  'cola.fallo_al_leer',
  'cola.sin_requisitos',
  // 3c (21/12/2026): lo traído de las parejas saltadas (`lo-ya-comparado.ts`). Con la cola decidida van todos, también a cero.
  'cola.traidas_a_la_memoria',
  'cola.traidas_a_la_vista',
  'cola.traidos_solapamientos',
  'cola.traidas_menores',
  'cola.traidos_grupos_de_tablas',
  'cola.traidas_sin_analisis',
  'cola.fallo_al_traer',
] as const;

/**
 * LA PUERTA (22/12/2026, commit 4a; `puerta-de-la-cola.ts`). Los emite la ruta, no el pipeline: con `analysis.cola` van
 * los dos, también a cero; sin ella, ninguno. Cuentan las veces que la cola, y SÓLO la cola, frenó lo que antes pasaba.
 */
export const CONTADORES_DE_LA_PUERTA = [
  'cola.no_activa_por_pendientes',
  'cola.no_anade_por_pendientes',
] as const;
