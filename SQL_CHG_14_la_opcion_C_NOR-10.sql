-- ============================================================================
-- SQL_CHG_14 · LA OPCIÓN C, CONTADA SOBRE LA ÚLTIMA PASADA — SÓLO LECTURA (11/12/2026)
-- ✅ EJECUTADA por el director el 11/12/2026 (reloj de la base 10:32 Madrid). Sólo SELECT: no escribe, no borra, no cambia nada.
-- ESTE FICHERO LEE NOR-10. Su gemelo, SQL_CHG_14_la_opcion_C_NOR-11.sql, sólo cambia el documento y esta cabecera.
-- PARA QUÉ (arquitecto, 10/12, pieza A): antes de que el director decida la opción C, contar las tarjetas como el producto HOY
-- (la identidad con la cita mínima de 40) y como quedarían CON C (en cada lado, además, una cita de 20 a 39 entera dentro de la
-- otra; siguen haciendo falta los dos lados); enseñar cada par que C juntaría y hoy no, con sus cuatro citas; y los grupos, hoy
-- (con B) y con C.
-- PREDICCIONES, ESCRITAS ANTES DE EJECUTAR (11/12/2026):
--   · P-14a (arquitecto): NOR-11 con C, 10 tarjetas (el lugar en 2, el contenedor en 3) y los mismos 6 problemas.
--     CODE: ACIERTA, con un riesgo que depende del orden de la lista. El contenedor pasa a 3 (la del amarillo, 39, está dentro de
--     la de X2 y su candidato es el mismo). El lugar pasa a 2 (una tarjeta con la cita larga de Retiro que acaba en «…referencia
--     logística», otra con la que empieza en «El punto de retirada…»; entre sí no llegan al 40 %) SI la primera de las siete en la
--     lista tiene las dos citas largas. Si la primera es una de las tres con «se encuentra en la clínica de Retiro» (36), esa corta
--     se queda y se traga a las otras seis: 1 tarjeta, con la cita corta. Mi punto: 10 tarjetas y 6 problemas.
--   · P-14b (arquitecto): NOR-10 con C, las mismas 16 tarjetas y 10 problemas; ningún par nuevo. · CODE: ACIERTA seguro. Antes de
--     B, NOR-10 ya tenía 0 sueltas (registro del 10/12), así que ninguna de sus citas baja de 40, y por encima de 40 C es la regla
--     de hoy.
--   · P-14c (arquitecto): de los pares que C junta en NOR-11, ninguno es otra contradicción. · CODE: ACIERTA. Son la misma frase
--     recortada: Chamberí frente a Retiro, y el amarillo frente al negro.
--
-- QUÉ LEE: el rápido MÁS RECIENTE del analizado (por `document_id`, la columna de la que lee la memoria), y sus contradicciones de
-- prosa en el orden guardado. Es el orden en que la memoria las relee en la pasada siguiente (`memoria-de-hallazgos.ts`, `porClave`:
-- primero la pasada más reciente), así que simular sobre ella es simular la pasada siguiente sin juez nuevo.
-- CÓMO COMPARA: CON LAS POSICIONES QUE GUARDÓ EL PRODUCTO (`posicion`, en cada tarjeta), no buscando las citas aquí. Cada aparición
-- mide lo que la cita normalizada con `normalize()` (`ubicar-cita.ts`), así que las longitudes y el solape son los del producto, sin
-- imitar su normalización en SQL. «Iguales» = misma longitud y alguna aparición en el mismo sitio (en el mismo texto, es lo mismo que
-- el texto normalizado igual). Sólo se comparan dos tarjetas cuyos lados se midieron sobre el mismo texto (misma `huellaDelTexto`).
-- LAS DOS REGLAS (un lado; la identidad pide los dos, o las dos citas iguales en los dos lados):
--   · HOY (`llegaElLado`): la más corta mide 40 o más y se comparte el 40 % de ella.
--   · C (`llegaElLadoDelGrupo`, la de B, llevada a la identidad): la de hoy, o la más corta mide 20 o más y está entera dentro.
-- LA MEMORIA, COMO EL PRODUCTO: en orden y SIN CIERRE: cada tarjeta se compara con las que ya se quedaron y se funde con la PRIMERA
-- que casa. Al lado, la cuenta CON CIERRE (sin orden): si no coinciden, con C el resultado depende del orden.
-- LOS GRUPOS (B): un lado basta, con la regla C, y las dos citas de las dos tarjetas de 20 o más. Hoy, sobre todas las tarjetas; con
-- C, sobre las que se quedan. CONTROL POSITIVO: los grupos de hoy rehechos aquí tienen que ser los que guardó el producto.
-- LOS DESCARTES: sólo se cuentan (con citas, por pareja; sin citas no se sabe de qué documento son). Esta consulta no los compara.
-- Probada en PGlite (claude/arneses/chg/sql-chg-14-la-opcion-c.test.ts, con posiciones y grupos calculados por el código del
-- producto, que lee siempre el fichero de NOR-11 y, para NOR-10, sólo cambia el documento); mutantes en mutantes-sql-chg-14.ts.
-- ============================================================================
-- ⚠️ a9625e93-af2a-4416-a465-5c2fa2a25bdf ES A LA VEZ EL ID DEL USUARIO DEL DIRECTOR Y EL DE LA ORGANIZACIÓN DEL
-- PILOTO (purgada el 25/10/2026). AQUÍ ES EL USUARIO. NO SE UNIFICA con ORG_DEL_PILOTO de SQL_SEG_02.
WITH RECURSIVE usuario AS (
  SELECT 'a9625e93-af2a-4416-a465-5c2fa2a25bdf'::uuid AS id                  -- ← USUARIO (el del director; NO es la organización)
),
resolucion AS (
  SELECT u.id AS usuario, count(m.org_id) AS pertenencias,
         CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org
  FROM usuario u LEFT JOIN public.memberships m ON m.user_id = u.id
  GROUP BY u.id
),
organizacion_leida AS (
  SELECT CASE WHEN r.org IS NOT NULL
              THEN 'organización leída: ' || r.org || ' · «' || coalesce(o.name, '¿sin nombre?') || '» · '
                   || (SELECT count(*) FROM public.documents d WHERE d.org_id::text = r.org) || ' documentos'
              ELSE '⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario ' || r.usuario || ' tiene ' || r.pertenencias
                   || ' pertenencias y tiene que tener UNA. TODO LO QUE SIGUE ESTÁ LEYENDO NADA: NO ES UN RESULTADO.' END AS linea
  FROM resolucion r LEFT JOIN public.organizations o ON o.id::text = r.org
),
parametros AS (
  SELECT (SELECT org FROM resolucion) AS org,
         'NOR-10'::text AS analizado,                                                      -- ← EL DOCUMENTO (lo único que cambia)
         40 AS minima,          -- ← CITA_MINIMA_DEL_TRAMO: la identidad de hoy
         20 AS minima_c,        -- ← CITA_MINIMA_DE_LOS_GRUPOS: la de B, que C llevaría a la identidad
         40 AS pct              -- ← UMBRAL_DEL_TRAMO, en %: llega si es ≥
),
ana_docs AS (   -- el analizado por su prefijo, con la guarda del dígito (NOR-1 no coge NOR-10)
  SELECT d.id::text AS id FROM public.documents d, parametros p
  WHERE d.org_id::text = p.org AND d.name ~ ('^' || p.analizado || '([^0-9]|$)')
),
ana AS (SELECT CASE WHEN count(*) = 1 THEN min(id) END AS id FROM ana_docs),
ultima AS (   -- el rápido más reciente del analizado
  SELECT ar.id, ar.created_at, ar.analysis AS a, coalesce(ar.pipeline_counters, ar.analysis->'pipelineCounters') AS pc
  FROM public.analysis_results ar, parametros p
  WHERE ar.org_id::text = p.org AND ar.analysis_type = 'quick' AND ar.document_id::text = (SELECT id FROM ana)
  ORDER BY ar.created_at DESC, ar.id DESC LIMIT 1
),
crudas AS (   -- sus contradicciones de prosa (las filas de tabla no tienen memoria ni grupo)
  SELECT x.i, x.d FROM ultima u
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(u.a->'discrepancies') = 'array' THEN u.a->'discrepancies' ELSE '[]'::jsonb END)
       WITH ORDINALITY x(d, i)
  WHERE x.d->>'origen' IS DISTINCT FROM 'diff_tabular'
),
apariciones AS (   -- cada aparición guardada de cada cita, en coordenadas del texto normalizado
  SELECT c.i, l.lado, l.p->>'huellaDelTexto' AS huella, (a.a->'normalizado'->>'inicio')::int AS ini, (a.a->'normalizado'->>'fin')::int AS fin
  FROM crudas c
  CROSS JOIN LATERAL (VALUES ('n', c.d->'posicion'->'nuevo'), ('e', c.d->'posicion'->'existente')) l(lado, p)
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN l.p->>'estado' = 'ubicada' AND jsonb_typeof(l.p->'apariciones') = 'array'
                                               THEN l.p->'apariciones' ELSE '[]'::jsonb END) a(a)
),
tarjetas AS (
  SELECT row_number() OVER (ORDER BY c.i)::int AS t, c.i,
         c.d->>'existingDocumentId' AS cand, c.d->>'topic' AS titulo, c.d->>'newDocSays' AS cita_n, c.d->>'existingDocSays' AS cita_e,
         c.d->'grupo'->>'id' AS grupo_guardado,
         jsonb_typeof(c.d->'memoria') = 'object' AND c.d->'memoria'->'encontradaPorElJuez' = 'false'::jsonb AS recordada,
         -- `esRecordable` (memoria-de-hallazgos.ts): sólo lo confirmado, nunca lo «posible», con candidato y con las dos citas
         c.d->>'confidence' IS DISTINCT FROM 'posible' AND coalesce(c.d->>'confirmedBy', '') IN ('juicio', 'estructura')
           AND coalesce(c.d->>'existingDocumentId', '') <> '' AND btrim(coalesce(c.d->>'newDocSays', '')) <> ''
           AND btrim(coalesce(c.d->>'existingDocSays', '')) <> '' AS recordable,
         (SELECT max(a.fin - a.ini) FROM apariciones a WHERE a.i = c.i AND a.lado = 'n') AS ln,
         (SELECT max(a.fin - a.ini) FROM apariciones a WHERE a.i = c.i AND a.lado = 'e') AS le,
         (SELECT min(a.huella) FROM apariciones a WHERE a.i = c.i AND a.lado = 'n') AS hn,
         (SELECT min(a.huella) FROM apariciones a WHERE a.i = c.i AND a.lado = 'e') AS he
  FROM crudas c
),
lados AS (   -- por par de tarjetas (a < b, mismo candidato, las dos ubicadas en los dos lados, sobre el mismo texto) y lado
  SELECT x.t AS a, y.t AS b, l.lado, least(l.la, l.lb) AS corta,
         greatest(0, (SELECT max(least(p.fin, q.fin) - greatest(p.ini, q.ini)) FROM apariciones p JOIN apariciones q ON q.lado = p.lado
                      WHERE p.i = x.i AND q.i = y.i AND p.lado = l.lado)) AS k,
         l.la = l.lb AND EXISTS (SELECT 1 FROM apariciones p JOIN apariciones q ON q.lado = p.lado AND q.ini = p.ini
                                 WHERE p.i = x.i AND q.i = y.i AND p.lado = l.lado) AS igual
  FROM tarjetas x JOIN tarjetas y ON y.t > x.t AND y.cand = x.cand
  CROSS JOIN LATERAL (VALUES ('n', x.ln, y.ln), ('e', x.le, y.le)) l(lado, la, lb)
  WHERE x.ln IS NOT NULL AND x.le IS NOT NULL AND y.ln IS NOT NULL AND y.le IS NOT NULL AND x.hn = y.hn AND x.he = y.he
),
reglas AS (   -- cada lado, con las dos reglas
  SELECT l.*, l.corta >= p.minima AND 100 * l.k >= p.pct * l.corta AS hoy,
         (l.corta >= p.minima AND 100 * l.k >= p.pct * l.corta) OR (l.corta >= p.minima_c AND l.k >= l.corta) AS c
  FROM lados l, parametros p
),
pares AS (
  SELECT n.a, n.b, n.corta AS cn, n.k AS kn, e.corta AS ce, e.k AS ke,
         (n.igual AND e.igual) OR (n.hoy AND e.hoy) AS mismo_hoy,
         (n.igual AND e.igual) OR (n.c AND e.c) AS mismo_c,
         -- los grupos: alguno de los dos lados con la regla C, y las cuatro citas de 20 o más (`alcanzaLaCitaDelGrupo`)
         (n.c OR e.c) AND least(ta.ln, ta.le, tb.ln, tb.le) >= p.minima_c AS une
  FROM reglas n JOIN reglas e ON e.a = n.a AND e.b = n.b AND e.lado = 'e'
  JOIN tarjetas ta ON ta.t = n.a JOIN tarjetas tb ON tb.t = n.b CROSS JOIN parametros p
  WHERE n.lado = 'n'
),
sim (regla, paso, quedan) AS (   -- la memoria: en orden, cada una contra las que ya se quedaron; sin cierre
  SELECT r.regla, 0, ARRAY[]::int[] FROM (VALUES ('hoy'), ('C')) r(regla)
  UNION ALL
  SELECT s.regla, s.paso + 1,
         CASE WHEN NOT (SELECT t.recordable AND t.ln IS NOT NULL AND t.le IS NOT NULL FROM tarjetas t WHERE t.t = s.paso + 1)
                OR EXISTS (SELECT 1 FROM pares p WHERE p.b = s.paso + 1 AND p.a = ANY (s.quedan)
                           AND CASE WHEN s.regla = 'hoy' THEN p.mismo_hoy ELSE p.mismo_c END)
              THEN s.quedan ELSE s.quedan || (s.paso + 1) END
  FROM sim s WHERE s.paso < (SELECT count(*) FROM tarjetas)
),
quedan AS (SELECT s.regla, s.quedan FROM sim s WHERE s.paso = (SELECT count(*) FROM tarjetas)),
destino AS (   -- con cada regla, qué le pasa a cada tarjeta en la pasada siguiente
  SELECT q.regla, t.t,
         CASE WHEN t.t = ANY (q.quedan) THEN 'se queda'
              WHEN NOT (t.recordable AND t.ln IS NOT NULL AND t.le IS NOT NULL) THEN 'la memoria no la recordaría'
              ELSE 'se funde con T' || (SELECT min(p.a) FROM pares p WHERE p.b = t.t AND p.a = ANY (q.quedan)
                                        AND CASE WHEN q.regla = 'hoy' THEN p.mismo_hoy ELSE p.mismo_c END) END AS que
  FROM quedan q CROSS JOIN tarjetas t
),
alcance_c (t, otro) AS (   -- C CON CIERRE, sin orden: si da otra cuenta, con C el resultado depende del orden de la lista
  SELECT t, t FROM tarjetas WHERE recordable AND ln IS NOT NULL AND le IS NOT NULL
  UNION
  SELECT al.t, CASE WHEN p.a = al.otro THEN p.b ELSE p.a END FROM alcance_c al JOIN pares p ON (p.a = al.otro OR p.b = al.otro) AND p.mismo_c
),
alcance_g (regla, t, otro) AS (   -- los grupos: hoy sobre todas; con C, sobre las que se quedan. Con cierre, como el producto
  SELECT r.regla, t.t, t.t FROM tarjetas t CROSS JOIN (VALUES ('hoy'), ('C')) r(regla)
  WHERE r.regla = 'hoy' OR t.t = ANY ((SELECT quedan FROM quedan WHERE regla = 'C')::int[])
  UNION
  SELECT al.regla, al.t, CASE WHEN p.a = al.otro THEN p.b ELSE p.a END
  FROM alcance_g al JOIN pares p ON (p.a = al.otro OR p.b = al.otro) AND p.une
  WHERE al.regla = 'hoy' OR (p.a = ANY ((SELECT quedan FROM quedan WHERE regla = 'C')::int[]) AND p.b = ANY ((SELECT quedan FROM quedan WHERE regla = 'C')::int[]))
),
grupo_de AS (SELECT regla, t, min(otro) AS g FROM alcance_g GROUP BY regla, t),
grupos AS (   -- numerados por su primera tarjeta en la lista
  SELECT regla, g, 'P' || dense_rank() OVER (PARTITION BY regla ORDER BY g) AS rotulo, count(*) AS n,
         string_agg('T' || t, ', ' ORDER BY t) AS lista
  FROM grupo_de GROUP BY regla, g
),
cuenta AS (   -- «hoy»: las tarjetas que la memoria dejaría con la regla de hoy, y los grupos de LO GUARDADO (lo que se ve hoy)
  SELECT q.regla, cardinality(q.quedan) AS tarjetas, (SELECT count(*) FROM grupos g WHERE g.regla = q.regla) AS problemas,
         (SELECT max(n) FROM grupos g WHERE g.regla = q.regla) AS mayor
  FROM quedan q
),
desacuerdos AS (   -- pares de tarjetas que el producto guardó en el mismo grupo y aquí no, o al revés
  SELECT count(*) AS n FROM tarjetas x JOIN tarjetas y ON y.t > x.t
  JOIN grupo_de gx ON gx.regla = 'hoy' AND gx.t = x.t JOIN grupo_de gy ON gy.regla = 'hoy' AND gy.t = y.t
  WHERE (x.grupo_guardado IS NOT DISTINCT FROM y.grupo_guardado) <> (gx.g = gy.g)
),
descartes AS (
  SELECT (SELECT count(*) FROM public.finding_dismissals f WHERE f.org_id::text = p.org AND f.kind = 'prosa' AND f.doc_a IS NOT NULL
          AND (f.doc_a::text = (SELECT id FROM ana) OR f.doc_b::text = (SELECT id FROM ana))) AS con_citas,
         (SELECT string_agg(coalesce(d.name, '¿?') || ' ' || k.n, ' · ' ORDER BY d.name) FROM (
            SELECT CASE WHEN f.doc_a::text = (SELECT id FROM ana) THEN f.doc_b ELSE f.doc_a END AS otro, count(*) AS n
            FROM public.finding_dismissals f WHERE f.org_id::text = p.org AND f.kind = 'prosa' AND f.doc_a IS NOT NULL
              AND (f.doc_a::text = (SELECT id FROM ana) OR f.doc_b::text = (SELECT id FROM ana)) GROUP BY 1) k
          LEFT JOIN public.documents d ON d.id::text = k.otro::text) AS por_pareja,
         (SELECT count(*) FROM public.finding_dismissals f WHERE f.org_id::text = p.org AND f.kind = 'prosa' AND f.doc_a IS NULL) AS sin_citas
  FROM parametros p
),
control (orden, medida, ok) AS (
  SELECT 1, 'reloj de la base: ' || to_char(now() AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' Madrid', NULL::boolean
  UNION ALL SELECT 2, 'documento: ' || p.analizado || ' ' || (SELECT count(*) FROM ana_docs) || ' (uno) · rápidos suyos leídos: '
            || (SELECT count(*) FROM public.analysis_results ar WHERE ar.org_id::text = p.org AND ar.analysis_type = 'quick'
                AND ar.document_id::text = (SELECT id FROM ana)) || ' (se usa el más reciente)',
            (SELECT count(*) FROM ana_docs) = 1 AND EXISTS (SELECT 1 FROM ultima) FROM parametros p
  UNION ALL SELECT 3, 'tarjetas con las dos citas ubicadas en lo guardado: ' || count(*) FILTER (WHERE ln IS NOT NULL AND le IS NOT NULL)
            || ' de ' || count(*), count(*) > 0 AND count(*) = count(*) FILTER (WHERE ln IS NOT NULL AND le IS NOT NULL) FROM tarjetas
  UNION ALL SELECT 4, 'textos: huellas distintas del analizado ' || count(DISTINCT hn) || ' (una) · por candidato '
            || coalesce((SELECT string_agg(k.n::text, ', ' ORDER BY k.cand) FROM (SELECT cand, count(DISTINCT he) AS n FROM tarjetas GROUP BY cand) k), '0') || ' (una cada uno)',
            count(DISTINCT hn) = 1 AND NOT EXISTS (SELECT 1 FROM tarjetas GROUP BY cand HAVING count(DISTINCT he) > 1) FROM tarjetas
  UNION ALL SELECT 5, 'tarjetas que la memoria no puede recordar (posibles, sin confirmar, sin candidato o sin cita): '
            || count(*) FILTER (WHERE NOT recordable), count(*) FILTER (WHERE NOT recordable) = 0 FROM tarjetas
  UNION ALL SELECT 6, 'LOS GRUPOS DE HOY, REHECHOS AQUÍ, SON LOS GUARDADOS: grupos guardados ' || (SELECT count(DISTINCT grupo_guardado) FROM tarjetas)
            || ' · rehechos ' || (SELECT problemas FROM cuenta WHERE regla = 'hoy') || ' · pares de tarjetas en desacuerdo ' || (SELECT n FROM desacuerdos)
            || ' · tarjetas sin grupo guardado ' || (SELECT count(*) FROM tarjetas WHERE grupo_guardado IS NULL),
            (SELECT n FROM desacuerdos) = 0 AND NOT EXISTS (SELECT 1 FROM tarjetas WHERE grupo_guardado IS NULL)
  UNION ALL SELECT 7, 'el [grupos] guardado de esa pasada: sueltas_sin_comparar ' || coalesce((SELECT pc->>'grupos.sueltas_sin_comparar' FROM ultima), '¿?')
            || ' · memoria: recordados ' || coalesce((SELECT pc->>'memoria.recordados' FROM ultima), '¿?') || ', reencontrados '
            || coalesce((SELECT pc->>'memoria.reencontrados' FROM ultima), '¿?') || ', nuevos ' || coalesce((SELECT pc->>'memoria.nuevos' FROM ultima), '¿?'), NULL::boolean
  UNION ALL SELECT 8, 'citas por longitud (normalizada) · menos de ' || p.minima_c || ': ' || (SELECT count(*) FROM tarjetas t, LATERAL (VALUES (t.ln), (t.le)) v(l) WHERE v.l < p.minima_c)
            || ' · de ' || p.minima_c || ' a ' || (p.minima - 1) || ': ' || (SELECT count(*) FROM tarjetas t, LATERAL (VALUES (t.ln), (t.le)) v(l) WHERE v.l >= p.minima_c AND v.l < p.minima)
            || ' · ' || p.minima || ' o más: ' || (SELECT count(*) FROM tarjetas t, LATERAL (VALUES (t.ln), (t.le)) v(l) WHERE v.l >= p.minima), NULL::boolean FROM parametros p
  UNION ALL SELECT 9, 'LAS REGLAS SABEN JUNTAR Y SEPARAR · pares comparados ' || count(*) || ' · el mismo hoy ' || count(*) FILTER (WHERE mismo_hoy)
            || ' · el mismo con C ' || count(*) FILTER (WHERE mismo_c) || ' · con C y no hoy ' || count(*) FILTER (WHERE mismo_c AND NOT mismo_hoy)
            || ' · en el mismo grupo y distintos con C ' || count(*) FILTER (WHERE une AND NOT mismo_c), NULL::boolean FROM pares
),
falla AS (SELECT coalesce(bool_or(NOT ok), false) AS alguna FROM control)

SELECT bloque, o1, o2, texto FROM (
  SELECT '0 · titular' AS bloque, 0 AS o1, 0 AS o2,
         (SELECT linea FROM organizacion_leida) || ' · ' || p.analizado || ', LA ÚLTIMA PASADA: '
         || coalesce((SELECT to_char(created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') FROM ultima), 'NINGUNA') || ' · '
         || (SELECT count(*) FROM tarjetas) || ' tarjetas (' || (SELECT count(*) FROM tarjetas WHERE NOT recordada) || ' del juez, '
         || (SELECT count(*) FROM tarjetas WHERE recordada) || ' recordadas) en ' || (SELECT count(DISTINCT grupo_guardado) FROM tarjetas) || ' problemas guardados' AS texto
  FROM parametros p
  UNION ALL
  SELECT '0 · titular', 1, 0,
         CASE WHEN f.alguna THEN '⚠️⚠️ UN CONTROL FALLA (bloque 5): LO QUE SIGUE NO ES UN RESULTADO · ' ELSE '' END
         || 'LO GUARDADO, rehecho: ' || (SELECT count(*) FROM tarjetas) || ' tarjetas en ' || h.problemas || ' problemas (el mayor, ' || coalesce(h.mayor, 0)
         || ') · LA PASADA SIGUIENTE, sin nada nuevo del juez · con la regla de hoy: ' || h.tarjetas || ' tarjetas · CON C: ' || c.tarjetas || ' tarjetas en ' || c.problemas || ' problemas (el mayor, ' || coalesce(c.mayor, 0) || ') · con C sin orden (con cierre): '
         || (SELECT count(DISTINCT m) FROM (SELECT min(otro) AS m FROM alcance_c GROUP BY t) z) || ' tarjetas · pares que C junta y hoy no: '
         || (SELECT count(*) FROM pares WHERE mismo_c AND NOT mismo_hoy)
  FROM falla f, cuenta h, cuenta c WHERE h.regla = 'hoy' AND c.regla = 'C'
  UNION ALL
  SELECT '1 · tarjetas', t.t, 0,
         'T' || t.t || ' · ' || CASE WHEN t.recordada THEN 'recordada' ELSE 'del juez' END || ' · analizado ' || coalesce(t.ln::text, '¿no ubicada?')
         || ' · candidato ' || coalesce(t.le::text, '¿no ubicada?') || ' · problema de hoy ' || gh.rotulo
         || ' · HOY: ' || dh.que || ' · CON C: ' || dc.que
         || coalesce(' · con C casa con ' || (SELECT string_agg('T' || CASE WHEN p.a = t.t THEN p.b ELSE p.a END, ', ' ORDER BY CASE WHEN p.a = t.t THEN p.b ELSE p.a END)
                                             FROM pares p WHERE (p.a = t.t OR p.b = t.t) AND p.mismo_c), '')
         || ' · «' || coalesce(t.titulo, '¿sin título?') || '»'
  FROM tarjetas t JOIN destino dh ON dh.regla = 'hoy' AND dh.t = t.t JOIN destino dc ON dc.regla = 'C' AND dc.t = t.t
  JOIN grupo_de g ON g.regla = 'hoy' AND g.t = t.t JOIN grupos gh ON gh.regla = 'hoy' AND gh.g = g.g
  UNION ALL
  SELECT '2 · pares que C junta y hoy no', p.a, p.b,
         'T' || p.a || ' ↔ T' || p.b || ' · analizado: comparten ' || p.kn || ' de ' || p.cn || ' · candidato: comparten ' || p.ke || ' de ' || p.ce
         || ' · ' || CASE WHEN dc.que = 'se funde con T' || p.a THEN 'con C, T' || p.b || ' se funde con T' || p.a
                          ELSE 'con C, T' || p.b || ': ' || dc.que END
         || ' · T' || p.a || ': analizado «' || coalesce(ta.cita_n, '') || '» ↔ candidato «' || coalesce(ta.cita_e, '') || '»'
         || ' · T' || p.b || ': analizado «' || coalesce(tb.cita_n, '') || '» ↔ candidato «' || coalesce(tb.cita_e, '') || '»'
  FROM pares p JOIN tarjetas ta ON ta.t = p.a JOIN tarjetas tb ON tb.t = p.b JOIN destino dc ON dc.regla = 'C' AND dc.t = p.b
  WHERE p.mismo_c AND NOT p.mismo_hoy
  UNION ALL SELECT '2 · pares que C junta y hoy no', 0, 0, 'ninguno' WHERE NOT EXISTS (SELECT 1 FROM pares WHERE mismo_c AND NOT mismo_hoy)
  UNION ALL
  SELECT '3 · problemas', CASE WHEN g.regla = 'hoy' THEN 1 ELSE 2 END, (substr(g.rotulo, 2))::int,
         CASE WHEN g.regla = 'hoy' THEN 'hoy · ' ELSE 'con C · ' END || g.rotulo || ' · ' || g.n || ' tarjetas: ' || g.lista
  FROM grupos g
  UNION ALL
  SELECT '4 · descartes', 0, 0, 'de prosa con citas, de ' || p.analizado || ': ' || d.con_citas || coalesce(' (' || d.por_pareja || ')', '')
         || ' · de prosa sin citas en la organización (sólo huella; no se sabe de qué documento son): ' || d.sin_citas
  FROM descartes d, parametros p
  UNION ALL
  SELECT '5 · controles', orden, 0, medida || ' · ' || CASE WHEN ok IS NULL THEN 'NO APLICA' WHEN ok THEN 'OK' ELSE '⚠️⚠️ FALLA' END FROM control
) z
ORDER BY bloque, o1, o2;
