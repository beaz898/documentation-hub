-- ============================================================================
-- SQL_CRB_01 · LOS AFINES DE CADA DOCUMENTO EN SU ÚLTIMO RÁPIDO, CONTRA EL TAMAÑO DEL CORPUS — SÓLO LECTURA
-- ESTADO: ⏳ PENDIENTE DE EJECUTAR (después del push). Sólo SELECT: ni un UPDATE ni un DELETE. No saca texto de
-- ningún documento: nombres, números, horas e ids.
--
-- QUÉ CONTESTA (arquitecto, 17/12/2026, 10:45, el plan de la criba, punto 4 a): de cada documento de la organización
-- que tiene un análisis rápido guardado, en el último: cuántos documentos devolvió la búsqueda
-- (`termometro.documentos_candidatos`, ANTES del corte a 25 de la recuperación), cuántos quedaron tras ese corte
-- (`coberturaDeCandidatos.afines`: ⚠️ su comentario en cobertura-de-candidatos.ts:35 dice «antes de cualquier corte» y
-- no es así, es `candidates.length` después de `cortarALosMasAfines`, retrieval.ts:620), con cuántos se comparó de
-- verdad (`comparados`, los que llegaron al juez) y por dónde se fueron los demás (`reparto`: descartados por el
-- criterio del rerank o cortados por su tope). Al lado, cuántas consultas hizo y el score máximo y mínimo de lo que
-- volvió (`termometro`), y el tamaño del corpus HOY (documentos con `analysis_status = 'analizado'`). Sirve para
-- saber si «afín» ya es medio corpus.
--
-- ⚠️ LOS LÍMITES, antes de leer:
--   · EL CORPUS ES EL DE HOY, NO EL DEL DÍA DEL ANÁLISIS: no se guarda cuántos documentos tenía el corpus cuando
--     corrió cada uno. El porcentaje es una aproximación, y lo es más cuanto más viejo el análisis (la columna «hace»).
--   · UN RÁPIDO SIN `coberturaDeCandidatos` sale aparte: o salió antes del juez (sin candidatos o sin texto), o es
--     de antes del 16/09/2026. No se cuenta como 0 afines.
--   · «devueltos» es lo que la búsqueda de hoy dejó ver con su `topK` (25 por consulta), no cuántos documentos «se
--     parecen» de verdad: un documento con muchos trozos parecidos ocupa plazas y puede tapar a otros.
--   · SIN TERMÓMETRO (análisis viejos), «devueltos» sale «—».
--   · `trozos` es `documents.chunk_count` de HOY.
--
-- Probada en PGlite (claude/arneses/crb/sql-crb-01-los-afines.test.ts).
-- ============================================================================
WITH usuario AS (
  SELECT 'a9625e93-af2a-4416-a465-5c2fa2a25bdf'::uuid AS id                  -- ← USUARIO (el del director; NO es la organización)
),
resolucion AS (
  SELECT u.id AS usuario, count(m.org_id) AS pertenencias,
         CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org
  FROM usuario u LEFT JOIN public.memberships m ON m.user_id = u.id
  GROUP BY u.id
),
corpus AS (
  SELECT count(*) FILTER (WHERE d.analysis_status = 'analizado') AS analizados, count(*) AS todos
  FROM public.documents d WHERE d.org_id::text = (SELECT org FROM resolucion)
),
ultimos AS (   -- el último rápido de cada documento propietario
  SELECT DISTINCT ON (ar.document_id) ar.document_id, ar.created_at, ar.analysis->'coberturaDeCandidatos' AS cob,
         ar.analysis->'termometro' AS termo
  FROM public.analysis_results ar
  WHERE ar.org_id::text = (SELECT org FROM resolucion) AND ar.analysis_type = 'quick' AND ar.document_id IS NOT NULL
  ORDER BY ar.document_id, ar.created_at DESC
),
filas AS (
  SELECT u.*, d.name, d.chunk_count AS trozos, d.analysis_status AS estado,
         jsonb_typeof(u.cob) = 'object' AS con_cob,
         (u.cob->>'afines')::int AS afines, (u.cob->>'comparados')::int AS comparados,
         (u.termo->>'documentos_candidatos')::int AS devueltos, (u.termo->>'consultas')::int AS consultas,
         (u.termo->'scores'->>'maximo')::numeric AS smax, (u.termo->'scores'->>'minimo')::numeric AS smin,
         u.cob->'reparto'->>'origen' AS origen,
         (u.cob->'reparto'->>'descartadosPorCriterio')::int AS por_criterio,
         (u.cob->'reparto'->>'cortadosPorTope')::int AS por_tope
  FROM ultimos u LEFT JOIN public.documents d ON d.id = u.document_id
),
con AS (SELECT * FROM filas WHERE con_cob AND afines IS NOT NULL)
SELECT bloque, o1, texto FROM (
  SELECT '0 · organización' AS bloque, 0 AS o1,
         CASE WHEN r.org IS NULL
              THEN '⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario tiene ' || r.pertenencias || ' pertenencias y tiene que tener UNA. TODO LO QUE SIGUE ESTÁ LEYENDO NADA.'
              ELSE 'organización leída: ' || r.org || ' · «' || coalesce(o.name, '¿sin nombre?') || '» · documentos: ' || c.todos
                   || ' · en el corpus (analizado): ' || c.analizados END AS texto
  FROM resolucion r CROSS JOIN corpus c LEFT JOIN public.organizations o ON o.id::text = r.org
  UNION ALL
  SELECT '1 · titular', 0,
         format('documentos con un rápido guardado: %s · con cobertura: %s · sin ella: %s · devueltos por la búsqueda: mediana %s, máximo %s · afines (tras el corte a 25): mediana %s, máximo %s · comparados: mediana %s, máximo %s · con afines >= la mitad del corpus de hoy: %s',
           (SELECT count(*) FROM filas), (SELECT count(*) FROM con), (SELECT count(*) FROM filas) - (SELECT count(*) FROM con),
           coalesce((SELECT percentile_disc(0.5) WITHIN GROUP (ORDER BY devueltos) FROM con WHERE devueltos IS NOT NULL)::text, '—'),
           coalesce((SELECT max(devueltos) FROM con)::text, '—'),
           coalesce((SELECT percentile_disc(0.5) WITHIN GROUP (ORDER BY afines) FROM con)::text, '—'),
           coalesce((SELECT max(afines) FROM con)::text, '—'),
           coalesce((SELECT percentile_disc(0.5) WITHIN GROUP (ORDER BY comparados) FROM con)::text, '—'),
           coalesce((SELECT max(comparados) FROM con)::text, '—'),
           (SELECT count(*) FROM con, corpus k WHERE k.analizados > 0 AND 2 * con.afines >= k.analizados))
  UNION ALL
  SELECT '2 · por documento', (row_number() OVER (ORDER BY f.afines DESC NULLS LAST, f.name))::int,
         format('%s · %s trozos · estado %s · último rápido %s (hace %s días) · %s consultas · devueltos %s · afines %s (%s %% del corpus de hoy) · comparados %s · fuera: %s por criterio, %s por tope · reparto %s · scores de %s a %s',
           coalesce(f.name, '¿documento borrado? ' || f.document_id), coalesce(f.trozos::text, '—'), coalesce(f.estado, '—'),
           to_char(f.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI'), (now()::date - f.created_at::date),
           coalesce(f.consultas::text, '—'), coalesce(f.devueltos::text, '—'), f.afines, CASE WHEN k.analizados > 0 THEN round(100.0 * f.afines / k.analizados)::text ELSE '—' END,
           f.comparados, coalesce(f.por_criterio::text, '—'), coalesce(f.por_tope::text, '—'), coalesce(f.origen, 'sin reparto'),
           coalesce(round(f.smin, 3)::text, '—'), coalesce(round(f.smax, 3)::text, '—'))
  FROM con f CROSS JOIN corpus k
  UNION ALL
  SELECT '3 · sin cobertura', (row_number() OVER (ORDER BY f.name))::int,
         format('%s · último rápido %s · sin coberturaDeCandidatos (salida antes del juez, o anterior al 16/09/2026)',
           coalesce(f.name, '¿documento borrado? ' || f.document_id), to_char(f.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI'))
  FROM filas f WHERE NOT (f.con_cob AND f.afines IS NOT NULL)
) x
ORDER BY bloque, o1;
