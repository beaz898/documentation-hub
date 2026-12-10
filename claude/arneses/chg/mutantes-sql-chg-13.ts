import type { Definicion } from '../../herramientas/mutar';

// Los mutantes de SQL_CHG_13 (el fichero de NOR-10; el de NOR-11 es su gemelo, y eso lo vigila sql-chg-13-gemelos.test.ts).
// Se lanzan con: node claude/herramientas/mutar-cli.mts claude/arneses/chg/mutantes-sql-chg-13.ts
export const definicion: Definicion = {
  fichero: 'SQL_CHG_13_por_problema_NOR-10.sql',
  arnes: 'claude/arneses/chg/sql-chg-13-por-problema.test.ts',
  proyecto: 'arneses',
  tests: 9,
  mutantes: [
    // lo que se lee
    { nombre: 'la resolución no exige UNA pertenencia', ancla: '         CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org', cambio: '         min(m.org_id::text) AS org' },
    { nombre: 'el exhaustivo entra', ancla: " AND ar.analysis_type = 'quick' AND", cambio: ' AND' },
    { nombre: 'los contadores sólo del jsonb', ancla: "coalesce(ar.pipeline_counters, ar.analysis->'pipelineCounters') AS pc", cambio: "ar.analysis->'pipelineCounters' AS pc" },
    // lo que cuenta
    { nombre: 'lo recordado cuenta como del juez', ancla: "         jsonb_typeof(x.d->'memoria') IS DISTINCT FROM 'object' OR x.d->'memoria'->'encontradaPorElJuez' = 'true'::jsonb AS del_juez,", cambio: '         true AS del_juez,' },
    { nombre: 'sin marca de memoria no es del juez', ancla: "jsonb_typeof(x.d->'memoria') IS DISTINCT FROM 'object' OR x.d->'memoria'->'encontradaPorElJuez' = 'true'::jsonb AS del_juez",
      cambio: "x.d->'memoria'->'encontradaPorElJuez' = 'true'::jsonb IS TRUE AS del_juez" },
    { nombre: 'el corte es la ÚLTIMA pasada con marcas', ancla: 'corte AS (SELECT min(created_at) AS t', cambio: 'corte AS (SELECT max(created_at) AS t' },
    { nombre: 'la longitud sin editar, la MENOS repetida', ancla: '  GROUP BY r.cmin ORDER BY count(*) DESC, r.cmin LIMIT 1', cambio: '  GROUP BY r.cmin ORDER BY count(*), r.cmin LIMIT 1' },
    { nombre: 'las editadas forman identidades', ancla: "         cr.clase = 'sin editar' AND cr.del_juez AS es_nodo,", cambio: '         cr.del_juez AS es_nodo,' },
    // las X
    { nombre: 'las X sin cierre', ancla: '  SELECT ax.id, e.b FROM alcance_x ax JOIN enlaces_x e ON e.a = ax.otro', cambio: '  SELECT e.a, e.b FROM enlaces_x e' },
    { nombre: 'las X por cita exacta (como en SQL_CHG_12)', ancla: '  SELECT s.*, g.gx, dense_rank() OVER (ORDER BY (SELECT min(g2.created_at) FROM grupos_x g2 WHERE g2.gx = g.gx), g.gx) AS x',
      cambio: '  SELECT s.*, g.gx, dense_rank() OVER (ORDER BY (SELECT min(s2.created_at) FROM sueltas0 s2 WHERE s2.clave = s.clave), s.clave) AS x' },
    // los casos
    { nombre: 'el analizado también del registro de siembra', ancla: "  WHERE NOT EXISTS (SELECT 1 FROM casos_34_06 k WHERE k.doc = cd.doc_a AND k.caso = replace(cd.caso, 'el quinto', 'quinto'))", cambio: '  WHERE true' },
    { nombre: 'el quinto con guarda', ancla: "f.caso NOT IN ('D', 'quinto') AS con_guarda", cambio: "f.caso NOT IN ('D') AS con_guarda" },
    { nombre: 'el contexto del candidato es su frase sola', ancla: "                                      (SELECT t.t FROM trozos_casos t WHERE t.doc = dc.id AND position(f.f IN t.t) > 0\n                                       ORDER BY t.chunk_index LIMIT 1)) AS p) k",
      cambio: '                                      f.f) AS p) k' },
    { nombre: 'un documento repetido no se avisa', ancla: 'AND NOT EXISTS (SELECT 1 FROM docs_casos WHERE cuantos <> 1)', cambio: 'AND true' },
    { nombre: 'una frase sin contexto no se avisa', ancla: 'EXISTS (SELECT 1 FROM casos) AND NOT EXISTS (SELECT 1 FROM casos WHERE coalesce(ini, 0) = 0)', cambio: 'EXISTS (SELECT 1 FROM casos)' },
    { nombre: 'cualquier candidato vale', ancla: '  FROM citas c JOIN casos k ON c.cand = k.cand_id AND k.ini > 0', cambio: '  FROM citas c JOIN casos k ON k.ini > 0' },
    { nombre: 'el lado del candidato mira la cita del analizado', ancla: "coalesce(CASE k.lado WHEN 'n' THEN c.cita_n ELSE c.cita_e END, '')", cambio: "coalesce(c.cita_n, '')" },
    { nombre: 'tocar es estar dentro, sin pisar la frase', ancla: '    AND position(q.q IN k.p) <= k.fin AND position(q.q IN k.p) + length(q.q) - 1 >= k.ini', cambio: '    AND true' },
    // la guarda
    { nombre: 'por problema sólo mira el analizado', ancla: "por_problema AS (SELECT id, CASE WHEN count(DISTINCT caso) > 1 THEN 'dudosa' ELSE min(caso) END AS caso FROM toques GROUP BY id),",
      cambio: "por_problema AS (SELECT id, CASE WHEN count(DISTINCT caso) > 1 THEN 'dudosa' ELSE min(caso) END AS caso FROM toques WHERE lado = 'n' GROUP BY id)," },
    { nombre: 'la dudosa cuenta por problema', ancla: "por_problema AS (SELECT id, CASE WHEN count(DISTINCT caso) > 1 THEN 'dudosa' ELSE min(caso) END AS caso FROM toques GROUP BY id),",
      cambio: 'por_problema AS (SELECT id, min(caso) AS caso FROM toques GROUP BY id),' },
    { nombre: 'por frase también mira el candidato', ancla: "END AS caso FROM toques WHERE lado = 'n' GROUP BY id),", cambio: 'END AS caso FROM toques GROUP BY id),' },
    { nombre: 'la guarda cuenta lo recordado', ancla: 'EXISTS (SELECT 1 FROM nodos x JOIN por_problema f ON f.id = x.id WHERE x.pasada = pa.id AND f.caso = k.caso) AS por_problema',
      cambio: 'EXISTS (SELECT 1 FROM citas x JOIN por_problema f ON f.id = x.id WHERE x.pasada = pa.id AND f.caso = k.caso) AS por_problema' },
    { nombre: 'las que faltan, por frase', ancla: "string_agg(g.n::text, ', ' ORDER BY g.n) FILTER (WHERE NOT g.por_problema) AS faltan", cambio: "string_agg(g.n::text, ', ' ORDER BY g.n) FILTER (WHERE NOT g.por_frase) AS faltan" },
    // por dentro, la ventana y lo ubicable
    { nombre: 'el registro de todas las etapas', ancla: "          WHERE x.r->>'etapa' = 'juez') AS juez", cambio: '          WHERE true) AS juez' },
    { nombre: 'la ventana es de 49', ancla: "count(DISTINCT s.pasada) FILTER (WHERE s.reciente <= (SELECT memoria FROM parametros)) AS en_ventana",
      cambio: "count(DISTINCT s.pasada) FILTER (WHERE s.reciente < (SELECT memoria FROM parametros)) AS en_ventana" },
    { nombre: 'ubicable con un solo lado', ancla: 'GROUP BY a.id HAVING count(DISTINCT a.lado) = 2', cambio: 'GROUP BY a.id HAVING count(DISTINCT a.lado) >= 1' },
  ],
};
