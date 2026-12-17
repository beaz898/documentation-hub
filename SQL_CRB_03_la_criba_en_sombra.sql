-- ============================================================================
-- SQL_CRB_03 · LA CRIBA EN SOMBRA DEL ÚLTIMO RÁPIDO DE UN DOCUMENTO — SÓLO LECTURA
-- ESTADO: ✅ EJECUTADA por el director el 17/12/2026 sobre el rápido de NOR-11 de las 15:16, con la sombra
-- encendida. Su lectura, en claude/Predicciones_34_Conflicto_Normativo.md. Sólo SELECT. No saca texto de ningún documento: nombres de documento, números, horas e ids.
--
-- QUÉ CONTESTA (arquitecto, 17/12/2026, 11:20, fase 0): de la última pasada rápida de UN documento, la cola de la
-- criba en sombra (`analysis.criba`, `lib/analysis/criba-en-sombra.ts`): cada documento con indicios, en el orden de
-- su mejor pasaje, con cuántos trozos del analizado lo encuentran, su mejor score, sus tres mejores parejas
-- (consulta del analizado → trozo del candidato, score), si pasó el corte a 25 de la recuperación (afín) y si llegó
-- al juez. Y el histograma de cuántos documentos encuentra cada trozo del analizado, y el tiempo de la búsqueda.
--
-- LOS DOS PARÁMETROS, en las dos primeras líneas del WITH:
--   · USUARIO: el UID de un usuario de la organización que se quiere leer (la organización sale de su pertenencia,
--     y tiene que ser UNA). Por defecto, el del director. Para la del ensayo: Supabase › Authentication › Users, el
--     usuario del ensayo, «Copy UID».
--   · DOCUMENTO: el principio del nombre, con % al final (p. ej. 'NOR-11%'). Tiene que casar con UN documento.
--
-- ⚠️ LOS LÍMITES, antes de leer:
--   · Sólo los 100 primeros de la cola están guardados; los totales cuentan la cola entera.
--   · «consulta» es la posición en la muestra del analizado: con 120 trozos o menos, el índice del trozo.
--   · Si el último rápido no tiene criba, lo dice y por qué puede ser (interruptor apagado, fallo, salida antes de la
--     recuperación); no se busca un rápido anterior.
--
-- Probada en PGlite (claude/arneses/crb/sql-crb-03-la-criba.test.ts).
-- ============================================================================
WITH parametros AS (
  SELECT 'a9625e93-af2a-4416-a465-5c2fa2a25bdf'::uuid AS usuario,   -- ← USUARIO (UID; NO es la organización)
         'NOR-11%'::text AS documento                              -- ← DOCUMENTO (principio del nombre, con %)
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
  SELECT ar.created_at, ar.analysis->'criba' AS criba, ar.pipeline_counters AS cont
  FROM public.analysis_results ar
  WHERE ar.org_id::text = (SELECT org FROM resolucion) AND ar.document_id = (SELECT id FROM doc)
    AND ar.analysis_type = 'quick'
  ORDER BY ar.created_at DESC LIMIT 1
),
criba AS (SELECT u.criba AS c FROM ultimo u WHERE jsonb_typeof(u.criba) = 'object'),
cola AS (
  SELECT (e->>'puesto')::int AS puesto, e->>'documentId' AS id, (e->>'trozos')::int AS trozos,
         (e->>'mejorScore')::numeric AS mejor, (e->>'afin')::boolean AS afin, (e->>'alJuez')::boolean AS al_juez,
         e->'parejas' AS parejas
  FROM criba, jsonb_array_elements(criba.c->'cola') e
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
                || (SELECT to_char(created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') FROM ultimo) || ' · con criba en sombra'
         END AS texto
  FROM resolucion r CROSS JOIN parametros p
  UNION ALL
  SELECT '1 · titular', 0,
         format('consultas: %s (topK %s) · búsqueda en Pinecone: %s s · documentos con indicios: %s · guardados: %s · al juez: %s · con indicios no comparados: %s · al juez fuera de la cola: %s (esperado 0)',
           c->>'consultas', c->>'topK', round((c->>'msBusqueda')::numeric / 1000, 1), c->>'documentosConIndicios',
           jsonb_array_length(c->'cola'), (SELECT count(*) FROM cola WHERE al_juez),
           coalesce((SELECT cont->>'criba.con_indicios_no_comparados' FROM ultimo), '—'),
           coalesce((SELECT cont->>'criba.al_juez_fuera_de_la_cola' FROM ultimo), '—'))
  FROM criba
  UNION ALL
  SELECT '2 · la cola', k.puesto,
         format('%s · %s · %s · %s de %s trozos · mejor %s · %s · %s · parejas: %s',
           k.puesto, coalesce(d.name, '¿borrado? ' || k.id), coalesce(d.analysis_status, '—'), k.trozos, cr.c->>'consultas',
           round(k.mejor, 4), CASE WHEN k.afin THEN 'afín' ELSE 'NO afín' END, CASE WHEN k.al_juez THEN 'AL JUEZ' ELSE 'no juzgado' END,
           (SELECT string_agg((pa->>'consulta') || '→' || (pa->>'trozo') || ' ' || round((pa->>'score')::numeric, 4), ', ' ORDER BY o)
              FROM jsonb_array_elements(k.parejas) WITH ORDINALITY x(pa, o)))
  FROM cola k CROSS JOIN criba cr LEFT JOIN public.documents d ON d.id::text = k.id
  UNION ALL
  SELECT '3 · documentos por trozo', (h.n - 1)::int,
         format('trozos del analizado que encuentran %s documentos: %s', h.n - 1, h.v)
  FROM criba, jsonb_array_elements_text(criba.c->'documentosPorTrozo') WITH ORDINALITY h(v, n)
  WHERE h.v::int > 0
) x
ORDER BY bloque, o1;
