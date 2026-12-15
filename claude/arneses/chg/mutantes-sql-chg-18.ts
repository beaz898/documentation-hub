import type { Definicion } from '../../herramientas/mutar';

// Los mutantes de SQL_CHG_18 (el fichero de NOR-11; el de NOR-10 es su gemelo, y eso lo vigila sql-chg-18-gemelos.test.ts).
// Se lanzan con: node claude/herramientas/mutar-cli.mts claude/arneses/chg/mutantes-sql-chg-18.ts
export const definicion: Definicion = {
  fichero: 'SQL_CHG_18_las_absorbidas_NOR-11.sql',
  arnes: 'claude/arneses/chg/sql-chg-18-las-absorbidas.test.ts',
  proyecto: 'arneses',
  tests: 8,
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
    { nombre: 'quién la juntó, al revés', ancla: "CASE WHEN x.a->>'regla' = 'variante' THEN 'la variante' ELSE 'el árbitro' END AS quien", cambio: "CASE WHEN x.a->>'regla' = 'variante' THEN 'el árbitro' ELSE 'la variante' END AS quien" },
    { nombre: 'la cita del candidato de la absorbida, la de la tarjeta', ancla: "coalesce(x.a->'tarjeta'->>'existingDocSays', '') AS dice_c", cambio: "t.dice_c AS dice_c" },
    { nombre: 'la absorbida enseña la cita de su línea', ancla: "coalesce(x.a->'tarjeta'->>'newDocSays', '') AS dice_a", cambio: "t.dice_a AS dice_a" },
    { nombre: 'el largo de la absorbida, el de la tarjeta', ancla: "' frente a ' || (length(a.dice_a) + length(a.dice_c))", cambio: "' frente a ' || (length(t.dice_a) + length(t.dice_c))" },
    { nombre: 'el orden de las absorbidas, al revés', ancla: "  SELECT '1 · absorbidas', a.t, a.k,", cambio: "  SELECT '1 · absorbidas', a.t, -a.k," },
    { nombre: 'un contador que falta sale a cero', ancla: "c.k || ' = ' || coalesce(c.v, '— (no va)')", cambio: "c.k || ' = ' || coalesce(c.v, '0')" },
    { nombre: 'falta el contador de las más anchas', ancla: "'arbitro.absorbidas_recortadas', 'arbitro.absorbidas_mas_anchas'])", cambio: "'arbitro.absorbidas_recortadas'])" },
    { nombre: 'el árbitro apagado se lee encendido', ancla: "CASE (SELECT encendido FROM arbitro) WHEN '1' THEN 'encendido' WHEN '0' THEN 'apagado'", cambio: "CASE (SELECT encendido FROM arbitro) WHEN '1' THEN 'encendido' WHEN '0' THEN 'encendido'" },
    // los controles
    { nombre: 'una huella fuera de los alias no hace fallar', ancla: '            NOT EXISTS (SELECT 1 FROM absorbidas WHERE NOT en_alias)\n', cambio: '            true\n' },
    { nombre: 'el tope, uno más', ancla: '         16 AS tope', cambio: '         17 AS tope' },
    { nombre: 'una huella repetida no hace fallar', ancla: '            NOT EXISTS (SELECT 1 FROM absorbidas GROUP BY t, huella HAVING count(*) > 1)\n', cambio: '            true\n' },
    { nombre: 'absorbidas con el árbitro apagado no hacen fallar', ancla: "            NOT EXISTS (SELECT 1 FROM absorbidas WHERE (SELECT encendido FROM arbitro) IS DISTINCT FROM '1')\n", cambio: '            true\n' },
    { nombre: 'el titular no avisa de un control que falla', ancla: "         CASE WHEN f.alguna THEN '⚠️⚠️ UN CONTROL FALLA (bloque 3): LO QUE SIGUE NO ES UN RESULTADO · ' ELSE '' END\n         || (SELECT linea",
      cambio: "         ''\n         || (SELECT linea" },
  ],
};
