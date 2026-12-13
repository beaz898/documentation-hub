import type { Definicion } from '../../herramientas/mutar';

// Los mutantes de SQL_CHG_16 (el fichero de NOR-11; el de NOR-10 es su gemelo, y eso lo vigila sql-chg-16-gemelos.test.ts).
// Se lanzan con: node claude/herramientas/mutar-cli.mts claude/arneses/chg/mutantes-sql-chg-16.ts
export const definicion: Definicion = {
  fichero: 'SQL_CHG_16_los_ids_NOR-11.sql',
  arnes: 'claude/arneses/chg/sql-chg-16-los-ids.test.ts',
  proyecto: 'arneses',
  tests: 7,
  mutantes: [
    // lo que se lee
    { nombre: 'la resolución no exige UNA pertenencia', ancla: '         CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org', cambio: '         min(m.org_id::text) AS org' },
    { nombre: 'sin la guarda del dígito (NOR-11 coge NOR-110)', ancla: "p.analizado || '([^0-9]|$)')", cambio: "p.analizado)" },
    { nombre: 'el exhaustivo entra', ancla: "  WHERE ar.org_id::text = p.org AND ar.analysis_type = 'quick' AND ar.document_id::text = (SELECT id FROM ana)\n  ORDER BY",
      cambio: "  WHERE ar.org_id::text = p.org AND ar.document_id::text = (SELECT id FROM ana)\n  ORDER BY" },
    { nombre: 'cualquier organización', ancla: "  WHERE ar.org_id::text = p.org AND ar.analysis_type = 'quick' AND ar.document_id::text = (SELECT id FROM ana)\n  ORDER BY",
      cambio: "  WHERE ar.analysis_type = 'quick' AND ar.document_id::text = (SELECT id FROM ana)\n  ORDER BY" },
    { nombre: 'la pasada más antigua', ancla: '  ORDER BY ar.created_at DESC, ar.id DESC LIMIT 1', cambio: '  ORDER BY ar.created_at, ar.id LIMIT 1' },
    { nombre: 'las filas de tabla entran', ancla: "  FROM todas c WHERE c.d->>'origen' IS DISTINCT FROM 'diff_tabular'", cambio: '  FROM todas c' },
    { nombre: 'los contadores sólo de la columna', ancla: "coalesce(ar.pipeline_counters, ar.analysis->'pipelineCounters') AS pc", cambio: 'ar.pipeline_counters AS pc' },
    // lo que se enseña
    { nombre: 'sin marca de memoria cuenta como recordada', ancla: "coalesce(c.d->'memoria'->'encontradaPorElJuez' = 'false'::jsonb, false) AS recordada", cambio: "coalesce(c.d->'memoria'->'encontradaPorElJuez' = 'false'::jsonb, true) AS recordada" },
    { nombre: 'los ids, por el id y no por la primera tarjeta', ancla: "'H' || row_number() OVER (ORDER BY min(t)) AS rotulo", cambio: "'H' || row_number() OVER (ORDER BY hid DESC) AS rotulo" },
    { nombre: 'los alias, contados de más', ancla: "THEN jsonb_array_length(c.d->'hallazgo'->'alias') END AS n_alias", cambio: "THEN jsonb_array_length(c.d->'hallazgo'->'alias') + 1 END AS n_alias" },
    { nombre: 'quién lo decidió, fijo', ancla: "coalesce(c.d->'hallazgo'->>'por', '—') AS por", cambio: "'reglas' AS por" },
    { nombre: 'un contador que falta sale a cero', ancla: "c.k || ' = ' || coalesce(c.v, '— (no va)')", cambio: "c.k || ' = ' || coalesce(c.v, '0')" },
    { nombre: 'una tarjeta sin id no hace fallar', ancla: 'NOT EXISTS (SELECT 1 FROM tarjetas WHERE hid IS NULL)', cambio: 'true' },
    { nombre: 'un id repetido no hace fallar', ancla: '            NOT EXISTS (SELECT 1 FROM ids WHERE n > 1)', cambio: '            true' },
    { nombre: 'un id sin alias no hace fallar', ancla: 'NOT EXISTS (SELECT 1 FROM tarjetas WHERE hid IS NOT NULL AND coalesce(n_alias, 0) = 0)\n', cambio: 'true\n' },
    { nombre: 'el titular no avisa de un control que falla', ancla: "         CASE WHEN f.alguna THEN '⚠️⚠️ UN CONTROL FALLA (bloque 3): LO QUE SIGUE NO ES UN RESULTADO · ' ELSE '' END\n         || (SELECT linea",
      cambio: "         ''\n         || (SELECT linea" },
  ],
};
