import type { Definicion } from '../../herramientas/mutar';

// Los mutantes de SQL_COLA_03_el_ensayo_de_4d.sql (23/12/2026).
// Se lanzan con: node claude/herramientas/mutar-cli.mts claude/arneses/cola/mutantes-sql-cola-03.ts
export const definicion: Definicion = {
  fichero: 'SQL_COLA_03_el_ensayo_de_4d.sql',
  arnes: 'claude/arneses/cola/sql-cola-03',
  proyecto: 'arneses',
  tests: 7,
  mutantes: [
    { nombre: 'el corte del día, en UTC', ancla: '00:00:00 Europe/Madrid', cambio: '00:00:00 UTC' },
    { nombre: 'la versión en espera de otra organización cuenta', ancla: ' AND s.org_id::text = d.org_id::text', cambio: '' },
    { nombre: 'los documentos de otra organización entran', ancla: '  WHERE d.org_id::text = (SELECT org FROM resolucion)\n', cambio: '' },
    { nombre: 'los exhaustivos entran', ancla: " AND ar.analysis_type = 'quick'", cambio: '' },
    { nombre: 'los análisis de otra organización entran', ancla: "ar.org_id::text = (SELECT org FROM resolucion)", cambio: 'true' },
    { nombre: 'los análisis anteriores entran', ancla: '    AND ar.created_at >= (SELECT desde FROM parametros)\n', cambio: '' },
    { nombre: 'analizada y sin analizar, al revés', ancla: "WHEN d.espera_analizada THEN 'analizada' ELSE 'sin analizar'", cambio: "WHEN d.espera_analizada THEN 'sin analizar' ELSE 'analizada'" },
    { nombre: 'chat y bandeja, al revés', ancla: "WHEN r.document_id IS NULL THEN 'chat' ELSE 'bandeja'", cambio: "WHEN r.document_id IS NULL THEN 'bandeja' ELSE 'chat'" },
    { nombre: 'el estado de la pareja no se dice', ancla: "WHEN 'leida' THEN ''", cambio: "WHEN 'cortada' THEN ''" },
    { nombre: 'sin aviso de la cola ausente', ancla: "'⚠️ SIN COLA'", cambio: "'sin nada'" },
    { nombre: 'sin aviso de fallidas', ancla: "'fallidasEnLaTanda')::int, 0) > 0", cambio: "'fallidasEnLaTanda')::int, 0) > 1" },
    { nombre: 'el topK bueno pasa a ser 25', ancla: "'topK' = '100'", cambio: "'topK' = '25'" },
    { nombre: 'incompleto salta con la lista vacía', ancla: "jsonb_array_length(r.a->'stageFailures') > 0", cambio: "jsonb_array_length(r.a->'stageFailures') >= 0" },
    { nombre: 'el texto cambiado cuenta cualquier fallo', ancla: "FROM uso WHERE error_message = 'cola.seguir_texto_cambiado'", cambio: 'FROM uso WHERE error_message IS NOT NULL' },
    { nombre: 'los otros fallos incluyen el texto cambiado', ancla: " AND error_message <> 'cola.seguir_texto_cambiado'", cambio: '' },
    { nombre: 'el uso de otra organización entra', ancla: "ul.org_id::text = (SELECT org FROM resolucion) AND ", cambio: '' },
    { nombre: 'el uso de otra ruta entra', ancla: " AND ul.endpoint = '/api/analyze-v2'", cambio: '' },
    { nombre: 'el uso anterior entra', ancla: '    AND ul.created_at >= (SELECT desde FROM parametros)\n', cambio: '' },
    { nombre: 'la puerta del chat sale también en la bandeja', ancla: 'r.document_id IS NULL AND r.cola IS NOT NULL', cambio: 'r.cola IS NOT NULL' },
    { nombre: 'la hora de los rápidos, en UTC', ancla: "r.created_at AT TIME ZONE 'Europe/Madrid'", cambio: "r.created_at AT TIME ZONE 'UTC'" },
    { nombre: 'con dos pertenencias se lee todo', ancla: 'WHERE n = 0 OR (SELECT pertenencias FROM resolucion) = 1', cambio: 'WHERE true' },
  ],
};
