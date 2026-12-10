import type { Definicion } from '../../herramientas/mutar';

// Los mutantes de SQL_CHG_12. Se lanzan con: node claude/herramientas/mutar-cli.mts claude/arneses/chg/mutantes-sql-chg-12.ts
export const definicion: Definicion = {
  fichero: 'SQL_CHG_12_lo_que_encontro_el_juez.sql',
  arnes: 'claude/arneses/chg/sql-chg-12-del-juez.test.ts',
  proyecto: 'arneses',
  tests: 14,
  mutantes: [
    // lo que se lee
    { nombre: 'la resolución no exige UNA pertenencia', ancla: '         CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org', cambio: '         min(m.org_id::text) AS org' },
    { nombre: 'pasadas de otra organización', ancla: "  WHERE ar.org_id::text = p.org AND ar.analysis_type = 'quick' AND", cambio: "  WHERE ar.analysis_type = 'quick' AND" },
    { nombre: 'el exhaustivo entra', ancla: " AND ar.analysis_type = 'quick' AND", cambio: ' AND' },
    { nombre: 'NOR-1 coge NOR-10 y NOR-11', ancla: "AND ar.document_name ~ ('^' || p.analizado || '([^0-9]|$)')", cambio: "AND ar.document_name ~ ('^' || p.analizado)" },
    // lo que cuenta: sólo lo del juez
    { nombre: 'lo recordado cuenta como del juez', ancla: "         jsonb_typeof(x.d->'memoria') IS DISTINCT FROM 'object' OR x.d->'memoria'->'encontradaPorElJuez' = 'true'::jsonb AS del_juez,",
      cambio: '         true AS del_juez,' },
    { nombre: 'sin marca de memoria no es del juez', ancla: "jsonb_typeof(x.d->'memoria') IS DISTINCT FROM 'object' OR x.d->'memoria'->'encontradaPorElJuez' = 'true'::jsonb AS del_juez",
      cambio: "x.d->'memoria'->'encontradaPorElJuez' = 'true'::jsonb IS TRUE AS del_juez" },
    { nombre: 'la marca rara no se cuenta', ancla: "jsonb_typeof(x.d->'memoria'->'encontradaPorElJuez') IS DISTINCT FROM 'boolean' AS rara", cambio: 'false AS rara' },
    { nombre: 'el corte es la ÚLTIMA pasada con marcas', ancla: 'corte AS (SELECT min(created_at) AS t', cambio: 'corte AS (SELECT max(created_at) AS t' },
    // las clases
    { nombre: 'las anteriores al 02/12 forman identidades', ancla: "    SELECT r.*, CASE WHEN r.created_at < p.desde THEN 'anterior al 02/12'\n                     WHEN r.parejas = 0",
      cambio: "    SELECT r.*, CASE WHEN r.parejas = 0" },
    { nombre: 'el esfuerzo alto entra como sin editar', ancla: "                     WHEN r.altos > 0 THEN 'esfuerzo alto'\n", cambio: '' },
    { nombre: 'la tijera vieja entra', ancla: "                     WHEN r.enteras < r.parejas THEN 'fuera: régimen ' || r.regimenes\n", cambio: '' },
    { nombre: 'las editadas forman identidades', ancla: "         cr.clase = 'sin editar' AND cr.del_juez AS es_nodo,", cambio: '         cr.del_juez AS es_nodo,' },
    // la identidad
    { nombre: 'basta el 40 % en un lado', ancla: '    AND 100 * ce.k >= u.pct * least(length(ca.qe), length(cb.qe))', cambio: '    AND true' },
    { nombre: 'el 40 % estricto', ancla: '    AND 100 * cn.k >= u.pct * least(length(ca.qn), length(cb.qn))', cambio: '    AND 100 * cn.k > u.pct * least(length(ca.qn), length(cb.qn))' },
    { nombre: 'la cita exacta no une', ancla: '  FROM citas ca JOIN citas cb ON cb.cand = ca.cand AND cb.clave = ca.clave AND cb.id > ca.id', cambio: '  FROM citas ca JOIN citas cb ON false' },
    { nombre: 'sin cierre transitivo', ancla: '  SELECT al.id, e.b FROM alcance al JOIN enlaces_nodos e ON e.a = al.otro', cambio: '  SELECT e.a, e.b FROM enlaces_nodos e' },
    { nombre: 'las otras no enlazan', ancla: 'JOIN nodos x ON x.id = e.a WHERE NOT c.es_nodo', cambio: 'JOIN nodos x ON x.id = e.a AND false WHERE NOT c.es_nodo' },
    // los casos y la guarda
    { nombre: 'la dudosa cuenta', ancla: "CASE WHEN count(*) > 1 THEN 'dudosa' ELSE min(caso) END AS caso", cambio: 'min(caso) AS caso' },
    { nombre: 'la guarda cuenta lo recordado', ancla: "count(*) FILTER (WHERE pa.con_memoria AND EXISTS (SELECT 1 FROM nodos x JOIN caso_de", cambio: "count(*) FILTER (WHERE pa.con_memoria AND EXISTS (SELECT 1 FROM citas x JOIN caso_de" },
    { nombre: 'la guarda mira sólo un periodo', ancla: '         WHEN (SELECT bool_and(antes_si = antes AND despues_si = despues)', cambio: '         WHEN (SELECT bool_and(despues_si = despues)' },
    // las predicciones
    { nombre: 'P-12b sin las X', ancla: "  UNION ALL SELECT 'X' || e.x FROM equis e WHERE e.primera >= (SELECT t FROM corte)", cambio: "  UNION ALL SELECT 'X' || e.x FROM equis e WHERE false" },
    { nombre: 'P-12b nada es nuevo', ancla: "  SELECT r.rotulo AS que FROM rotulos r WHERE r.primera >= (SELECT t FROM corte)", cambio: "  SELECT r.rotulo AS que FROM rotulos r WHERE false" },
    { nombre: 'P-12c sin el final de la noche', ancla: 'created_at >= (SELECT t FROM corte) AND created_at < p.fin_noche)\n          AND', cambio: 'created_at >= (SELECT t FROM corte))\n          AND' },
    { nombre: 'P-12c con 4 pasadas vale', ancla: '(SELECT count(DISTINCT pasada) FROM d_del_juez) <= 3', cambio: '(SELECT count(DISTINCT pasada) FROM d_del_juez) <= 4' },
    // la curva y la última pasada
    { nombre: 'la curva cuenta lo recordado', ancla: '(SELECT count(*) FROM crudos cr WHERE cr.pasada = pa.id AND NOT cr.del_juez) AS recordadas', cambio: '0 AS recordadas' },
    { nombre: 'la última es la más antigua', ancla: 'row_number() OVER (ORDER BY ar.created_at DESC, ar.id DESC) AS reciente', cambio: 'row_number() OVER (ORDER BY ar.created_at, ar.id) AS reciente' },
    { nombre: 'las recordadas de la última no se leen', ancla: 'WHERE cr.cand IS NOT NULL AND (cr.del_juez OR cr.reciente = 1)', cambio: 'WHERE cr.cand IS NOT NULL AND cr.del_juez' },
  ],
};
