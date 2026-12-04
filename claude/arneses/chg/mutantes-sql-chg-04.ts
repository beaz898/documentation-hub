import type { Definicion } from '../../herramientas/mutar';

// Los mutantes de SQL_CHG_04. Se lanzan con: node claude/herramientas/mutar-cli.mts claude/arneses/chg/mutantes-sql-chg-04.ts
export const definicion: Definicion = {
  fichero: 'SQL_CHG_04_coste_del_juez.sql',
  arnes: 'claude/arneses/chg/sql-chg-04-coste.test.ts',
  proyecto: 'arneses',
  tests: 6,
  mutantes: [
    { nombre: 'la resolución no exige UNA pertenencia', ancla: '         CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org', cambio: '         min(m.org_id::text) AS org' },
    { nombre: 'pasadas de otra organización', ancla: "  WHERE ar.org_id::text = p.org AND ar.analysis_type = 'quick'", cambio: "  WHERE ar.analysis_type = 'quick'" },
    { nombre: 'cualquier huella del prompt', ancla: "jsonb_build_object('documentId', c.id, 'huellaDelPrompt', p.huella)", cambio: "jsonb_build_object('documentId', c.id)" },
    { nombre: 'el candidato sin la guarda del dígito', ancla: "d.name ~ ('^' || p.candidato || '([^0-9]|$)')", cambio: "d.name ~ ('^' || p.candidato)" },
    { nombre: 'el tramo de Haiku 5.5 por la entrada sola, sin la caché', ancla: "                      AND pe.entrada + pe.escritura + pe.lectura >= pr.desde", cambio: "                      AND pe.entrada >= pr.desde" },
    { nombre: 'el tramo alto nunca se aplica', ancla: "('claude-haiku-5-5',          100001, NULL,   0.50, 0.625, 0.05, 2.50)", cambio: "('claude-haiku-5-5',          100001, NULL,   0.10, 0.125, 0.01, 0.50)" },
    { nombre: 'la salida al precio de la entrada', ancla: '+ pe.salida * pr.p_salida) / 1000000.0 AS usd', cambio: '+ pe.salida * pr.p_entrada) / 1000000.0 AS usd' },
    { nombre: 'la caché leída no cuenta', ancla: '+ pe.lectura * pr.p_lectura +', cambio: '+' },
    { nombre: 'el juez de cualquier pareja como si fuera la del candidato', ancla: "cp.etapa = 'juez' AND cp.pareja = (SELECT id FROM cand)", cambio: "cp.etapa = 'juez'" },
    { nombre: 'la repetición por JSON no se cuenta', ancla: "FILTER (WHERE cp.vuelta > 1) AS repeticiones", cambio: "FILTER (WHERE cp.vuelta > 2) AS repeticiones" },
    { nombre: 'un modelo sin precio no se ve', ancla: "count(*) FROM con_precio WHERE NOT con_tarifa) = 0 THEN ' · OK'", cambio: "count(*) FROM con_precio WHERE NOT con_tarifa) >= 0 THEN ' · OK'" },
    { nombre: 'lo que queda fuera del detalle no se ve', ancla: "jsonb_typeof(pa.a->'llamadasAlModelo'->'fueraDelDetalle') = 'object' AS con_fuera", cambio: 'false AS con_fuera' },
    { nombre: 'el control cruzado de la salida mira otra pareja', ancla: "WHERE l->>'documentId' = (SELECT id FROM cand) LIMIT 1) AS salida_lectura", cambio: "LIMIT 1) AS salida_lectura" },
    { nombre: 'la media del análisis sin el juez', ancla: '         coalesce(sum(cp.usd), 0) AS usd_analisis,', cambio: "         coalesce(sum(cp.usd) FILTER (WHERE cp.etapa <> 'juez'), 0) AS usd_analisis," },
    { nombre: 'la media por etapa divide por las peticiones y no por las pasadas', ancla: 'sum(cp.usd) / nullif((SELECT n FROM total), 0) AS usd_medio', cambio: 'avg(cp.usd) AS usd_medio' },
    // 04/12, el esfuerzo
    { nombre: 'el esfuerzo no filtra', ancla: '  WHERE h.esfuerzo = p.esfuerzo', cambio: '  WHERE true' },
    { nombre: 'el esfuerzo de cualquier etapa', ancla: "          WHERE x.r->>'etapa' = 'juez') AS esfuerzo", cambio: '          ) AS esfuerzo' },
    { nombre: 'las fechas y la cuenta de todas las de la huella', ancla: 'FROM parametros p LEFT JOIN pasadas pa ON true', cambio: 'FROM parametros p LEFT JOIN con_huella pa ON true' },
    { nombre: 'la sin registro cuenta como de otro esfuerzo', ancla: "WHERE h.esfuerzo <> p.esfuerzo) || ' de otro esfuerzo'", cambio: "WHERE h.esfuerzo IS DISTINCT FROM p.esfuerzo) || ' de otro esfuerzo'" },
    { nombre: 'el titular no dice lo que lee', ancla: "(SELECT linea FROM organizacion_leida) || ' · ' || (SELECT linea FROM lo_que_se_lee) AS texto", cambio: '(SELECT linea FROM organizacion_leida) AS texto' },
    // 04/12, la parada
    { nombre: 'la parada de la petición fallida cuenta', ancla: " FILTER (WHERE cp.resultado = 'ok') AS paradas", cambio: ' AS paradas' },
    { nombre: 'el corte no se grita', ancla: "CASE WHEN jp.cortada THEN ' · ⚠️⚠️ CORTADA: la salida llegó a max_tokens' ELSE '' END", cambio: "''" },
    { nombre: 'la parada de otro campo', ancla: "x.r->>'motivoDeParada' AS parada", cambio: "x.r->>'stopReason' AS parada" },
  ],
};
