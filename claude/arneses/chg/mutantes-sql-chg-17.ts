import type { Definicion } from '../../herramientas/mutar';

// Los mutantes de SQL_CHG_17 (el fichero de NOR-11; el de NOR-10 es su gemelo, y eso lo vigila sql-chg-17-gemelos.test.ts).
// Se lanzan con: node claude/herramientas/mutar-cli.mts claude/arneses/chg/mutantes-sql-chg-17.ts
export const definicion: Definicion = {
  fichero: 'SQL_CHG_17_el_arbitro_NOR-11.sql',
  arnes: 'claude/arneses/chg/sql-chg-17-el-arbitro.test.ts',
  proyecto: 'arneses',
  tests: 9,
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
    { nombre: 'quién lo decidió, fijo', ancla: "coalesce(c.d->'hallazgo'->>'por', '—') AS por", cambio: "'reglas' AS por" },
    { nombre: 'los juntados, contados de más', ancla: "THEN jsonb_array_length(c.d->'hallazgo'->'juntados') ELSE 0 END AS n_juntados", cambio: "THEN jsonb_array_length(c.d->'hallazgo'->'juntados') + 1 ELSE 0 END AS n_juntados" },
    { nombre: 'los distintos, de los juntados', ancla: "THEN jsonb_array_length(c.d->'hallazgo'->'distintos') ELSE 0 END AS n_distintos", cambio: "THEN jsonb_array_length(c.d->'hallazgo'->'juntados') ELSE 0 END AS n_distintos" },
    { nombre: 'el árbitro apagado se lee encendido', ancla: "CASE (SELECT encendido FROM arbitro) WHEN '1' THEN 'encendido' WHEN '0' THEN 'apagado'", cambio: "CASE (SELECT encendido FROM arbitro) WHEN '1' THEN 'encendido' WHEN '0' THEN 'encendido'" },
    { nombre: 'sin consta se lee apagado', ancla: "WHEN '0' THEN 'apagado' ELSE 'no consta' END", cambio: "WHEN '0' THEN 'apagado' ELSE 'apagado' END" },
    { nombre: 'un contador que falta sale a cero', ancla: "c.k || ' = ' || coalesce(c.v, '— (no va)')", cambio: "c.k || ' = ' || coalesce(c.v, '0')" },
    { nombre: 'falta un contador del árbitro', ancla: "'arbitro.llamadas_ilegibles', 'arbitro.ms',", cambio: "'arbitro.llamadas_ilegibles'," },
    // los controles
    { nombre: 'una del árbitro sin la huella no hace fallar', ancla: "            NOT EXISTS (SELECT 1 FROM tarjetas WHERE por = 'arbitro' AND enunciado IS DISTINCT FROM p.huella_de_la_pregunta) FROM parametros p", cambio: '            true FROM parametros p' },
    { nombre: 'otra huella de la pregunta', ancla: "'fc534aeb699ed4ea'::text AS huella_de_la_pregunta", cambio: "'e6c024a7196af12d'::text AS huella_de_la_pregunta" },
    { nombre: 'un juntado visible no hace fallar', ancla: '            NOT EXISTS (SELECT 1 FROM juntados j WHERE EXISTS (SELECT 1 FROM tarjetas t WHERE t.hid = j.jid))\n', cambio: '            true\n' },
    { nombre: 'una del árbitro con el árbitro apagado no hace fallar', ancla: "            NOT EXISTS (SELECT 1 FROM tarjetas WHERE por = 'arbitro' AND (SELECT encendido FROM arbitro) IS DISTINCT FROM '1')\n", cambio: '            true\n' },
    // 19:50: la variante y la marca
    { nombre: 'los de la variante cuentan todos los juntados', ancla: "WHERE j->>'regla' = 'variante') ELSE 0 END AS n_variante", cambio: ") ELSE 0 END AS n_variante" },
    { nombre: 'falta un contador de los votos', ancla: "'arbitro.votos_2', 'arbitro.votos_3',", cambio: "'arbitro.votos_2'," },
    // 15/12/2026: las absorbidas
    { nombre: 'falta el contador de la variante ambigua', ancla: "'arbitro.absorbidas_mas_anchas', 'arbitro.variante_ambigua'])", cambio: "'arbitro.absorbidas_mas_anchas'])" },
    { nombre: 'falta un contador de las absorbidas', ancla: "'arbitro.absorbidas_recortadas', 'arbitro.absorbidas_mas_anchas',", cambio: "'arbitro.absorbidas_recortadas'," },
    { nombre: 'la marca no hace fallar', ancla: "            NOT EXISTS (SELECT 1 FROM tarjetas WHERE por = 'reglas' AND n_juntados > n_variante AND (SELECT encendido FROM arbitro) = '1')\n", cambio: '            true\n' },
    { nombre: 'la marca falla también con la variante', ancla: "WHERE por = 'reglas' AND n_juntados > n_variante AND (SELECT encendido FROM arbitro) = '1')\n", cambio: "WHERE por = 'reglas' AND n_juntados > 0 AND (SELECT encendido FROM arbitro) = '1')\n" },
    { nombre: 'la marca falla también apagado', ancla: "WHERE por = 'reglas' AND n_juntados > n_variante AND (SELECT encendido FROM arbitro) = '1')\n", cambio: "WHERE por = 'reglas' AND n_juntados > n_variante)\n" },
    { nombre: 'el titular no avisa de un control que falla', ancla: "         CASE WHEN f.alguna THEN '⚠️⚠️ UN CONTROL FALLA (bloque 3): LO QUE SIGUE NO ES UN RESULTADO · ' ELSE '' END\n         || (SELECT linea",
      cambio: "         ''\n         || (SELECT linea" },
  ],
};
