-- ============================================================================
-- SQL_F2S_01 · LA COLA POR PARECIDO, CON Y SIN EL PREÁMBULO, EN TANDAS DE 5 — SÓLO LECTURA
-- ESTADO: PENDIENTE DE EJECUTAR. Sólo SELECT: no escribe, no borra, no cambia nada.
--
-- QUÉ CONTESTA (arquitecto, 21/12/2026, 00:05, punto 4a): para el plan del commit 3, en qué tanda de 5 cae cada
-- documento exigido si la cola va por mejor parecido, CON la consulta del preámbulo y SIN ella. Lo lee del último
-- rápido de NOR-11 y de NOR-10 en la ORGANIZACIÓN DEL ENSAYO (la excepción a «sólo la organización de la casa» la dio
-- el director con el UID de su usuario del ensayo), que es el mismo que lee la ruta de la fase 2 en sombra.
--
-- CÓMO SE CUENTA:
--   · «con el preámbulo» = el mejor parecido entre TODOS los pasajes guardados del documento; el orden se rehace con
--     los desempates de la criba (más consultas que lo encuentran, y después el id; `lib/analysis/criba-en-sombra.ts`,
--     `DocumentoDeLaCola.puesto`). La línea 0 dice si ese orden rehecho coincide con el puesto guardado: es el control
--     de que el cálculo de abajo es el de la criba;
--   · «sin el preámbulo» = lo mismo quitando las consultas 0 … n−1, con n = `consultasDelPreambulo` de la criba (las de
--     antes del primer trozo que empieza por sección del analizado: la portada con la cabecera de la plantilla). Un
--     documento que sólo encuentra el preámbulo sale de la cola;
--   · tanda = 1 del puesto 1 al 5, 2 del 6 al 10, y así.
--   · exigidos: los de `lib/fase2-sombra/exigencias.ts` con la corrección del arquitecto de las 00:05 (en NOR-10,
--     WEB-01 sale del cribar y va «aparte», con TIC-01). Falsos amigos: OPE-17, OPE-18 y CLI-21.
--
-- ⚠️ LOS LÍMITES:
--   · Sólo los documentos con pasajes guardados entran en el orden rehecho (los primeros de la cola, mientras caben en
--     2.000 pasajes). Si alguno no los tiene, la línea 0 lo dice y su puesto «sin» no se puede calcular.
--   · Un pasaje es el MEJOR trozo del documento en esa consulta, no los 25 que trae la búsqueda: el mejor parecido
--     por documento no cambia por eso.
--
-- Probada en PGlite (claude/arneses/f2s/sql-f2s-01-la-cola-por-parecido.test.ts).
-- ============================================================================
WITH parametros AS (
  SELECT 'b109fa08-c443-46e0-b5a1-eb8f784a6b26'::uuid AS usuario   -- ← USUARIO DEL ENSAYO (UID; NO es la organización)
),
analizados AS (SELECT * FROM (VALUES (1, 'NOR-11'), (2, 'NOR-10')) v(n, codigo)),
clases AS (   -- qué se le pide a cada documento de la cola de cada analizado
  SELECT * FROM (VALUES
    ('NOR-11', 'CLI-13', 'EXIGIDO'), ('NOR-11', 'CLI-12', 'EXIGIDO'), ('NOR-11', 'FIN-01', 'EXIGIDO'),
    ('NOR-11', 'RRHH-09', 'EXIGIDO'), ('NOR-11', 'RRHH-10', 'EXIGIDO'),
    ('NOR-10', 'CLI-12', 'EXIGIDO'), ('NOR-10', 'CLI-01', 'EXIGIDO'), ('NOR-10', 'OPE-01', 'EXIGIDO'),
    ('NOR-10', 'OPE-16', 'EXIGIDO'), ('NOR-10', 'WEB-01', 'aparte'), ('NOR-10', 'TIC-01', 'aparte'),
    ('NOR-11', 'OPE-17', 'falso amigo'), ('NOR-11', 'OPE-18', 'falso amigo'), ('NOR-11', 'CLI-21', 'falso amigo'),
    ('NOR-10', 'OPE-17', 'falso amigo'), ('NOR-10', 'OPE-18', 'falso amigo'), ('NOR-10', 'CLI-21', 'falso amigo')
  ) v(analizado, codigo, clase)
),
resolucion AS (
  SELECT count(m.org_id) AS pertenencias, CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org
  FROM parametros p LEFT JOIN public.memberships m ON m.user_id = p.usuario
),
docs AS (
  SELECT d.id::text AS id, d.name, substring(d.name FROM '^[A-Z]+-[0-9]+') AS codigo
  FROM public.documents d WHERE d.org_id::text = (SELECT org FROM resolucion)
),
cuantos AS (   -- cada analizado tiene que casar con UN documento, con la guarda del dígito
  SELECT a.n, a.codigo, count(d.id) AS k, min(d.id) AS id, min(d.name) AS name
  FROM analizados a LEFT JOIN docs d ON d.name ~ ('^' || a.codigo || '([^0-9]|$)')
  GROUP BY a.n, a.codigo
),
rapidos AS (
  SELECT q.n, ar.created_at, ar.analysis->'criba' AS c,
         row_number() OVER (PARTITION BY q.n ORDER BY ar.created_at DESC) AS r
  FROM cuantos q JOIN public.analysis_results ar
    ON ar.org_id::text = (SELECT org FROM resolucion) AND ar.document_id::text = q.id AND ar.analysis_type = 'quick'
  WHERE q.k = 1
),
ultimo AS (SELECT n, created_at, c FROM rapidos WHERE r = 1),
meta AS (
  SELECT u.n, u.created_at, coalesce((u.c->>'version')::int, 1) AS version,
         coalesce((u.c->>'consultasDelPreambulo')::int, 0) AS preambulo
  FROM ultimo u WHERE jsonb_typeof(u.c) = 'object'
),
cola AS (
  SELECT m.n, (e->>'puesto')::int AS puesto, e->>'documentId' AS id,
         CASE WHEN jsonb_typeof(e->'pasajes') = 'array' THEN e->'pasajes' END AS pasajes
  FROM meta m JOIN ultimo u ON u.n = m.n CROSS JOIN LATERAL jsonb_array_elements(u.c->'cola') e
),
pasajes AS (
  SELECT k.n, k.id, (p->>'consulta')::int AS consulta, (p->>'score')::numeric AS score,
         (p->>'consulta')::int < m.preambulo AS del_preambulo
  FROM cola k JOIN meta m ON m.n = k.n CROSS JOIN LATERAL jsonb_array_elements(k.pasajes) p
  WHERE k.pasajes IS NOT NULL
),
mejor AS (   -- por documento: el mejor pasaje con todo y sin el preámbulo, y cuántas consultas lo encuentran
  SELECT k.n, k.id, k.puesto, k.pasajes IS NOT NULL AS con_pasajes,
         con.score AS s_con, con.consulta AS q_con, (SELECT count(*) FROM pasajes p WHERE p.n = k.n AND p.id = k.id) AS c_con,
         sin.score AS s_sin, sin.consulta AS q_sin,
         (SELECT count(*) FROM pasajes p WHERE p.n = k.n AND p.id = k.id AND NOT p.del_preambulo) AS c_sin
  FROM cola k
  LEFT JOIN LATERAL (SELECT score, consulta FROM pasajes p WHERE p.n = k.n AND p.id = k.id
                     ORDER BY score DESC, consulta LIMIT 1) con ON true
  LEFT JOIN LATERAL (SELECT score, consulta FROM pasajes p WHERE p.n = k.n AND p.id = k.id AND NOT p.del_preambulo
                     ORDER BY score DESC, consulta LIMIT 1) sin ON true
),
puestos AS (
  SELECT x.*,
         CASE WHEN x.s_con IS NOT NULL THEN rank() OVER (PARTITION BY x.n, x.s_con IS NULL ORDER BY x.s_con DESC, x.c_con DESC, x.id) END AS p_con,
         CASE WHEN x.s_sin IS NOT NULL THEN rank() OVER (PARTITION BY x.n, x.s_sin IS NULL ORDER BY x.s_sin DESC, x.c_sin DESC, x.id) END AS p_sin
  FROM mejor x
),
filas AS (
  SELECT p.*, d.codigo, coalesce(cl.clase, '') AS clase
  FROM puestos p JOIN analizados a ON a.n = p.n
  LEFT JOIN docs d ON d.id = p.id
  LEFT JOIN clases cl ON cl.analizado = a.codigo AND cl.codigo = d.codigo
)
SELECT analizado, o, texto FROM (
  SELECT a.codigo AS analizado, 0 AS o,
         CASE
           WHEN r.org IS NULL THEN '⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario tiene ' || r.pertenencias || ' pertenencias y tiene que tener UNA. NO SE LEE NADA.'
           WHEN q.k <> 1 THEN '⚠️⚠️ «' || a.codigo || '» casa con ' || q.k || ' documentos y tiene que casar con UNO. NO SE LEE NADA.'
           WHEN NOT EXISTS (SELECT 1 FROM ultimo u WHERE u.n = a.n) THEN q.name || ': ⚠️ no tiene ningún rápido guardado.'
           WHEN NOT EXISTS (SELECT 1 FROM meta m WHERE m.n = a.n) THEN q.name || ': ⚠️ su último rápido no tiene criba.'
           ELSE q.name || ' · el último rápido, ' || (SELECT to_char(m.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') FROM meta m WHERE m.n = a.n)
                || ' · criba de la versión ' || (SELECT m.version FROM meta m WHERE m.n = a.n)
                || ' · preámbulo: ' || (SELECT m.preambulo FROM meta m WHERE m.n = a.n) || ' consultas'
                || ' · en la cola ' || (SELECT count(*) FROM filas f WHERE f.n = a.n)
                || ', con pasajes ' || (SELECT count(*) FROM filas f WHERE f.n = a.n AND f.con_pasajes)
                || CASE WHEN (SELECT count(*) FROM filas f WHERE f.n = a.n AND NOT f.con_pasajes) > 0
                        THEN ' (⚠️ ' || (SELECT count(*) FROM filas f WHERE f.n = a.n AND NOT f.con_pasajes) || ' sin pasajes: su puesto sin el preámbulo no se calcula)' ELSE '' END
                || ' · CONTROL: el orden rehecho con el preámbulo coincide con el guardado en '
                || (SELECT count(*) FROM filas f WHERE f.n = a.n AND f.p_con = f.puesto) || ' de '
                || (SELECT count(*) FROM filas f WHERE f.n = a.n AND f.con_pasajes)
                || CASE WHEN (SELECT count(*) FROM filas f WHERE f.n = a.n AND f.con_pasajes AND f.p_con IS DISTINCT FROM f.puesto) = 0 THEN ' (OK)' ELSE ' (⚠️ NO COINCIDE: no leas lo de abajo)' END
         END AS texto
  FROM analizados a CROSS JOIN resolucion r LEFT JOIN cuantos q ON q.n = a.n
  UNION ALL
  SELECT a.codigo, 1 + f.puesto,
         'puesto ' || f.puesto || ' (tanda ' || ((f.puesto - 1) / 5 + 1) || ') · ' || coalesce(f.codigo, '¿sin código?')
         || CASE WHEN f.clase <> '' THEN ' · ' || f.clase ELSE '' END
         || CASE WHEN NOT f.con_pasajes THEN ' · sin pasajes guardados'
                 ELSE ' · con el preámbulo ' || round(f.s_con, 4) || ' (consulta ' || f.q_con || ', ' || f.c_con || ' consultas)'
                      || ' · SIN EL PREÁMBULO '
                      || CASE WHEN f.s_sin IS NULL THEN 'SALE DE LA COLA (sólo lo encuentra el preámbulo)'
                              ELSE round(f.s_sin, 4) || ' (consulta ' || f.q_sin || ', ' || f.c_sin || ' consultas), puesto ' || f.p_sin
                                   || ' (tanda ' || ((f.p_sin - 1) / 5 + 1) || ')' END
            END
  FROM filas f JOIN analizados a ON a.n = f.n
  UNION ALL   -- los exigidos y los «aparte» que no están en la cola
  SELECT a.codigo, 100000, cl.codigo || ' · ' || cl.clase || ' · NO ESTÁ EN LA COLA'
  FROM clases cl JOIN analizados a ON a.codigo = cl.analizado
  WHERE cl.clase <> 'falso amigo' AND EXISTS (SELECT 1 FROM meta m WHERE m.n = a.n)
    AND NOT EXISTS (SELECT 1 FROM filas f WHERE f.n = a.n AND f.codigo = cl.codigo)
) x
ORDER BY (SELECT n FROM analizados WHERE codigo = x.analizado), o, texto;
