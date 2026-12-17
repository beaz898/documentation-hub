-- ============================================================================
-- SQL_CRB_04 · LA CRIBA v2 DEL ÚLTIMO RÁPIDO DE UN DOCUMENTO: LAS REGLAS DEL INDICIO Y LOS SUELOS — SÓLO LECTURA
-- ESTADO: ⏳ PENDIENTE DE EJECUTAR (después del push de la criba v2 y de un rápido con ANALYSIS_CRIBA_SOMBRA=1).
-- Sólo SELECT. No saca texto de ningún documento: nombres de documento, números, horas e ids.
--
-- QUÉ CONTESTA (arquitecto, 17/12/2026, 16:35, commit 1 de la fase 1): de la última pasada rápida de UN documento,
-- con la criba v2 (`analysis.criba`, versión 2; `lib/analysis/criba-en-sombra.ts`):
--   · 0 y 1: qué se lee, y el titular, con LOS COMPARADOS DEL PIPELINE (`coberturaDeCandidatos.comparados`) al lado
--     de los que la criba marca «al juez», y la VERSIÓN del campo (las dos casillas que SQL_CRB_03 no enseñaba);
--   · 2: cuántos documentos quedarían con indicios con cada regla del relleno y con suelos de 0,88, 0,90 y 0,92;
--   · 3: para una lista de nombres, su puesto, su mejor pareja y su mejor pareja SIN RELLENO, y de qué es la mejor
--     (preámbulo, consulta genérica, 0→0 o contenido);
--   · 4: las consultas marcadas como relleno.
--
-- LAS REGLAS (el relleno va MARCADO en lo guardado, no quitado; esta consulta lo quita para contar):
--   1 · sin regla;
--   2 · sin el PREÁMBULO: las consultas de antes del primer trozo que empieza por una sección del analizado
--       (`consultasDelPreambulo`; la portada con la cabecera de la plantilla);
--   3 · sin las consultas GENÉRICAS: las que encuentran a más de FRACCION × el corpus (`documentosPorConsulta`,
--       `documentosEnElCorpus`); sin corpus contado, no quita nada y lo dice;
--   4 · sin la pareja 0→0 (consulta 0 contra el trozo 0 del candidato);
--   5 · sin el preámbulo ni las genéricas (2 y 3 a la vez).
-- Un documento queda «con indicios» con una regla y un suelo si le queda al menos un pasaje con score ≥ el suelo.
--
-- LOS CUATRO PARÁMETROS, en las primeras líneas del WITH:
--   · USUARIO: el UID de un usuario de la organización que se quiere leer (la organización sale de su pertenencia,
--     y tiene que ser UNA). Por defecto, el del director. Para la del ensayo: Supabase › Authentication › Users, el
--     usuario del ensayo, «Copy UID».
--   · DOCUMENTO: el principio del nombre, con % al final (p. ej. 'NOR-11%'). Tiene que casar con UN documento.
--   · FRACCION: a partir de qué fracción del corpus una consulta es genérica (0,5 = más de la mitad). Se elige
--     después de ver los controles; se puede probar con varias.
--   · NOMBRES: los principios de nombre del bloque 3, con %.
--
-- ⚠️ LOS LÍMITES, antes de leer:
--   · Las reglas cuentan sólo los documentos que llevan `pasajes` (un principio de la cola, hasta 2.000 pasajes);
--     los demás se dicen aparte (`criba.pasajes_recortados`).
--   · Una criba de la versión 1 no tiene pasajes ni marcas: se leen el 0 y el 1, y los bloques 2 a 4 no salen.
--   · «consulta» es la posición en la muestra del analizado: con 120 trozos o menos, el índice del trozo.
--
-- Probada en PGlite (claude/arneses/crb/sql-crb-04-la-criba-v2.test.ts).
-- ============================================================================
WITH parametros AS (
  SELECT 'a9625e93-af2a-4416-a465-5c2fa2a25bdf'::uuid AS usuario,          -- ← USUARIO (UID; NO es la organización)
         'NOR-11%'::text AS documento,                                     -- ← DOCUMENTO (principio del nombre, con %)
         0.5::numeric AS fraccion,                                         -- ← FRACCION (genérica: más de esto × el corpus)
         ARRAY['CLI-13%', 'CLI-12%']::text[] AS nombres                    -- ← NOMBRES (bloque 3)
),
resolucion AS (
  SELECT count(m.org_id) AS pertenencias, CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org
  FROM parametros p LEFT JOIN public.memberships m ON m.user_id = p.usuario
),
casan AS (
  SELECT d.id, d.name, d.analysis_status, d.chunk_count
  FROM public.documents d, parametros p
  WHERE d.org_id::text = (SELECT org FROM resolucion) AND d.name LIKE p.documento
),
doc AS (SELECT * FROM casan WHERE (SELECT count(*) FROM casan) = 1),
ultimo AS (
  SELECT ar.created_at, ar.analysis->'criba' AS criba, ar.pipeline_counters AS cont,
         ar.analysis->'coberturaDeCandidatos'->>'comparados' AS comparados
  FROM public.analysis_results ar
  WHERE ar.org_id::text = (SELECT org FROM resolucion) AND ar.document_id = (SELECT id FROM doc)
    AND ar.analysis_type = 'quick'
  ORDER BY ar.created_at DESC LIMIT 1
),
criba AS (SELECT u.criba AS c FROM ultimo u WHERE jsonb_typeof(u.criba) = 'object'),
meta AS (
  SELECT coalesce((c->>'version')::int, 1) AS version, coalesce((c->>'consultasDelPreambulo')::int, 0) AS preambulo,
         (c->>'documentosEnElCorpus')::int AS corpus
  FROM criba
),
cola AS (
  SELECT (e->>'puesto')::int AS puesto, e->>'documentId' AS id, (e->>'trozos')::int AS trozos,
         (e->>'mejorScore')::numeric AS mejor, (e->>'alJuez')::boolean AS al_juez, e->'parejas' AS parejas,
         coalesce(jsonb_typeof(e->'pasajes') = 'array', false) AS con_pasajes, e->'pasajes' AS pasajes
  FROM criba, jsonb_array_elements(criba.c->'cola') e
),
porconsulta AS (
  SELECT (x.n - 1)::int AS consulta, x.v::int AS docs
  FROM criba, jsonb_array_elements_text(criba.c->'documentosPorConsulta') WITH ORDINALITY x(v, n)
),
marcas AS (
  SELECT k.id, k.puesto, (pa->>'consulta')::int AS consulta, (pa->>'trozo')::int AS trozo, (pa->>'score')::numeric AS score,
         (pa->>'consulta')::int < m.preambulo AS es_preambulo,
         coalesce(m.corpus IS NOT NULL AND pc.docs > p.fraccion * m.corpus, false) AS es_generica,
         (pa->>'consulta')::int = 0 AND (pa->>'trozo')::int = 0 AS es_00
  FROM cola k CROSS JOIN meta m CROSS JOIN parametros p, jsonb_array_elements(k.pasajes) pa
  LEFT JOIN porconsulta pc ON pc.consulta = (pa->>'consulta')::int
  WHERE k.con_pasajes
),
reglas AS (
  SELECT * FROM (VALUES (1, 'sin regla'), (2, 'sin el preámbulo'), (3, 'sin las consultas genéricas'),
                        (4, 'sin la pareja 0→0'), (5, 'sin el preámbulo ni las genéricas')) r(n, nombre)
),
mejor_por_regla AS (
  SELECT r.n, mk.id, max(mk.score) AS mejor
  FROM reglas r JOIN marcas mk ON CASE r.n WHEN 1 THEN true WHEN 2 THEN NOT mk.es_preambulo WHEN 3 THEN NOT mk.es_generica
                                          WHEN 4 THEN NOT mk.es_00 ELSE NOT mk.es_preambulo AND NOT mk.es_generica END
  GROUP BY r.n, mk.id
),
clase AS (
  SELECT mk.*, CASE WHEN mk.es_preambulo THEN 'preámbulo' WHEN mk.es_generica THEN 'consulta genérica'
                    WHEN mk.es_00 THEN 'la pareja 0→0' ELSE 'contenido' END AS de
  FROM marcas mk
),
mejor_todo AS (SELECT DISTINCT ON (id) * FROM clase ORDER BY id, score DESC, consulta, trozo),
mejor_limpio AS (SELECT DISTINCT ON (id) * FROM clase WHERE NOT es_preambulo AND NOT es_generica ORDER BY id, score DESC, consulta, trozo),
lista AS (
  SELECT x.o AS orden, x.patron, d.id AS doc_id, d.name
  FROM parametros p, unnest(p.nombres) WITH ORDINALITY x(patron, o)
  LEFT JOIN public.documents d ON d.org_id::text = (SELECT org FROM resolucion) AND d.name LIKE x.patron
)
SELECT bloque, o1, texto FROM (
  SELECT '0 · lectura' AS bloque, 0 AS o1,
         CASE
           WHEN r.org IS NULL THEN '⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario tiene ' || r.pertenencias || ' pertenencias y tiene que tener UNA. NO SE LEE NADA.'
           WHEN (SELECT count(*) FROM casan) <> 1 THEN '⚠️⚠️ «' || p.documento || '» casa con ' || (SELECT count(*) FROM casan) || ' documentos de la organización ' || r.org || ' y tiene que casar con UNO: '
                || coalesce((SELECT string_agg(name, ' · ' ORDER BY name) FROM casan), 'ninguno') || '. NO SE LEE NADA.'
           WHEN NOT EXISTS (SELECT 1 FROM ultimo) THEN 'organización ' || r.org || ' · ' || (SELECT name FROM doc) || ': ⚠️ no tiene ningún rápido guardado.'
           WHEN NOT EXISTS (SELECT 1 FROM criba) THEN 'organización ' || r.org || ' · ' || (SELECT name FROM doc) || ' · último rápido '
                || (SELECT to_char(created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') FROM ultimo)
                || ': ⚠️ SIN CRIBA EN SOMBRA'
                || CASE WHEN (SELECT (cont->>'criba.fallo')::int FROM ultimo) = 1 THEN ' (criba.fallo = 1: la criba falló y el análisis salió sin ella).'
                        ELSE ' (interruptor apagado, o el análisis salió antes de la recuperación).' END
           ELSE 'organización ' || r.org || ' · ' || (SELECT name FROM doc) || ' (' || (SELECT analysis_status FROM doc) || ', '
                || coalesce((SELECT chunk_count FROM doc)::text, '—') || ' trozos) · último rápido '
                || (SELECT to_char(created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') FROM ultimo)
                || ' · criba de la versión ' || (SELECT version FROM meta)
                || CASE WHEN (SELECT version FROM meta) < 2 THEN ' ⚠️ (sin pasajes ni marcas: sólo los bloques 0 y 1)' ELSE '' END
         END AS texto
  FROM resolucion r CROSS JOIN parametros p
  UNION ALL
  SELECT '1 · titular', 0,
         format('consultas: %s (topK %s) · búsqueda en Pinecone: %s s · documentos con indicios: %s · guardados: %s · con pasajes: %s · corpus: %s · preámbulo: %s · genéricas (más de %s × el corpus): %s',
           c->>'consultas', c->>'topK', round((c->>'msBusqueda')::numeric / 1000, 1), c->>'documentosConIndicios',
           jsonb_array_length(c->'cola'), coalesce(c->>'documentosConPasajes', '—'),
           coalesce(c->>'documentosEnElCorpus', CASE WHEN m.version >= 2 THEN '⚠️ sin contar' ELSE '—' END),
           CASE WHEN m.version >= 2 THEN m.preambulo || ' consultas' ELSE '—' END, (SELECT fraccion FROM parametros),
           CASE WHEN m.version < 2 THEN '—' WHEN m.corpus IS NULL THEN '⚠️ no se pueden contar'
                ELSE (SELECT count(*) FROM porconsulta pc WHERE pc.docs > (SELECT fraccion FROM parametros) * m.corpus)::text END)
  FROM criba CROSS JOIN meta m
  UNION ALL
  SELECT '1 · titular', 1,
         format('comparados del pipeline: %s · al juez según la criba: %s · %s · con indicios no comparados: %s · al juez fuera de la cola: %s (esperado 0) · pasajes recortados: %s',
           coalesce((SELECT comparados FROM ultimo), '—'), (SELECT count(*) FROM cola WHERE al_juez),
           CASE WHEN (SELECT comparados FROM ultimo) IS NULL THEN 'sin comparados guardados'
                WHEN (SELECT comparados FROM ultimo)::int = (SELECT count(*) FROM cola WHERE al_juez) THEN 'coinciden'
                ELSE '⚠️ NO COINCIDEN (o hay un juzgado más allá de los 100 guardados)' END,
           coalesce((SELECT cont->>'criba.con_indicios_no_comparados' FROM ultimo), '—'),
           coalesce((SELECT cont->>'criba.al_juez_fuera_de_la_cola' FROM ultimo), '—'),
           coalesce((SELECT cont->>'criba.pasajes_recortados' FROM ultimo), '—'))
  FROM criba
  UNION ALL
  SELECT '2 · las reglas', r.n,
         format('%s · %s%s · sin suelo: %s · 0,88: %s · 0,90: %s · 0,92: %s', r.n, r.nombre,
           CASE WHEN r.n IN (3, 5) AND m.corpus IS NULL THEN ' (⚠️ sin corpus contado: las genéricas no se quitan)' ELSE '' END,
           count(mr.id), count(mr.id) FILTER (WHERE mr.mejor >= 0.88), count(mr.id) FILTER (WHERE mr.mejor >= 0.90),
           count(mr.id) FILTER (WHERE mr.mejor >= 0.92))
  FROM reglas r CROSS JOIN meta m LEFT JOIN mejor_por_regla mr ON mr.n = r.n
  WHERE m.version >= 2
  GROUP BY r.n, r.nombre, m.corpus
  UNION ALL
  SELECT '2 · las reglas', 9,
         format('de %s documentos con indicios, las reglas cuentan %s (los que llevan pasajes); %s sin pasajes guardados no entran',
           c->>'documentosConIndicios', (SELECT count(*) FROM cola WHERE con_pasajes),
           (c->>'documentosConIndicios')::int - (SELECT count(*) FROM cola WHERE con_pasajes))
  FROM criba CROSS JOIN meta m WHERE m.version >= 2
  UNION ALL
  SELECT '3 · la lista', (l.orden * 100 + row_number() OVER (PARTITION BY l.orden ORDER BY l.name))::int,
         CASE
           WHEN l.doc_id IS NULL THEN format('«%s»: ningún documento de la organización casa', l.patron)
           WHEN k.id IS NULL THEN format('«%s» → %s: no está en la cola (sin indicios en esta pasada)', l.patron, l.name)
           WHEN NOT k.con_pasajes THEN format('«%s» → %s · puesto %s de %s · mejor %s · sin pasajes guardados: no se puede quitar el relleno',
                l.patron, l.name, k.puesto, (SELECT c->>'documentosConIndicios' FROM criba), round(k.mejor, 4))
           ELSE format('«%s» → %s · puesto %s de %s · %s · mejor %s (%s→%s, %s) · sin relleno: %s',
                l.patron, l.name, k.puesto, (SELECT c->>'documentosConIndicios' FROM criba),
                CASE WHEN k.al_juez THEN 'AL JUEZ' ELSE 'no juzgado' END,
                round(t.score, 4), t.consulta, t.trozo, t.de,
                CASE WHEN s.id IS NULL THEN 'no le queda ningún pasaje'
                     ELSE round(s.score, 4) || ' (' || s.consulta || '→' || s.trozo || ')' END)
         END
  FROM lista l CROSS JOIN meta m LEFT JOIN cola k ON k.id = l.doc_id::text
  LEFT JOIN mejor_todo t ON t.id = k.id LEFT JOIN mejor_limpio s ON s.id = k.id
  WHERE m.version >= 2
  UNION ALL
  SELECT '4 · relleno marcado', pc.consulta,
         format('consulta %s · encuentra %s documentos · %s', pc.consulta, pc.docs,
           concat_ws(' y ', CASE WHEN pc.consulta < m.preambulo THEN 'preámbulo' END,
                            CASE WHEN m.corpus IS NOT NULL AND pc.docs > (SELECT fraccion FROM parametros) * m.corpus THEN 'genérica' END))
  FROM porconsulta pc CROSS JOIN meta m
  WHERE m.version >= 2 AND (pc.consulta < m.preambulo OR (m.corpus IS NOT NULL AND pc.docs > (SELECT fraccion FROM parametros) * m.corpus))
) x
ORDER BY bloque, o1;
