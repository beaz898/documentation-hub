import type { Definicion } from '../../herramientas/mutar';

// Los mutantes de SQL_CHG_15 (el fichero de NOR-11; el de NOR-10 es su gemelo, y eso lo vigila sql-chg-15-gemelos.test.ts).
// Se lanzan con: node claude/herramientas/mutar-cli.mts claude/arneses/chg/mutantes-sql-chg-15.ts
export const definicion: Definicion = {
  fichero: 'SQL_CHG_15_las_tarjetas_NOR-11.sql',
  arnes: 'claude/arneses/chg/sql-chg-15-las-tarjetas.test.ts',
  proyecto: 'arneses',
  tests: 6,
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
    // lo que se enseña
    { nombre: 'sin marca de memoria cuenta como recordada', ancla: "coalesce(c.d->'memoria'->'encontradaPorElJuez' = 'false'::jsonb, false) AS recordada", cambio: "coalesce(c.d->'memoria'->'encontradaPorElJuez' = 'false'::jsonb, true) AS recordada" },
    { nombre: 'description no se cuenta', ancla: "c.d ? 'description' AS con_description", cambio: "false AS con_description" },
    { nombre: 'las claves sin orden fijo', ancla: "string_agg(k, ', ' ORDER BY k)", cambio: "string_agg(k, ', ' ORDER BY k DESC)" },
    { nombre: 'los problemas, por el id y no por la primera tarjeta', ancla: "'P' || row_number() OVER (ORDER BY min(t)) AS rotulo", cambio: "'P' || row_number() OVER (ORDER BY grupo DESC) AS rotulo" },
    { nombre: 'el total sin el título', ancla: '         char_length(t.titulo) + char_length(t.cita_n) + char_length(t.cita_e) AS total', cambio: '         char_length(t.cita_n) + char_length(t.cita_e) AS total' },
    { nombre: 'el ámbito de los problemas de más de una coge todas', ancla: '  LEFT JOIN con_problema c ON NOT a.solo_grupos OR c.n_del_problema > 1', cambio: '  LEFT JOIN con_problema c ON true' },
    { nombre: 'una tarjeta sin grupo no hace fallar', ancla: '            NOT EXISTS (SELECT 1 FROM tarjetas WHERE grupo IS NULL)', cambio: '            true' },
    { nombre: 'el titular no avisa de un control que falla', ancla: "         CASE WHEN f.alguna THEN '⚠️⚠️ UN CONTROL FALLA (bloque 3): LO QUE SIGUE NO ES UN RESULTADO · ' ELSE '' END\n         || (SELECT linea",
      cambio: "         ''\n         || (SELECT linea" },
  ],
};
