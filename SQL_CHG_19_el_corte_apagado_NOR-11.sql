-- ============================================================================
-- SQL_CHG_19 · EL CORTE POR max_tokens, APAGADO: NINGUNA CLAVE NUEVA — SÓLO LECTURA (16/12/2026)
-- ✅ EJECUTADA por el director el 17/12/2026, después de SQL_CHG_17 (reloj de la base 08:36), sobre el rápido de NOR-11 de las 08:32.
-- ✅ Y otra vez el 17/12/2026, sobre el rápido de las 15:16 con la criba en sombra encendida: 100 claves (97 + las 3 criba.*).
-- Sólo SELECT: no escribe, no borra, no cambia nada.
-- PARA QUÉ (arquitecto, 16/12/2026, 23:50): con ANALYSIS_CORTE_CON_CONTINUACION apagado, el rápido no lleva ninguna
-- clave del corte. Enseña, de la última pasada rápida de NOR-11:
--   · las claves `averia.respuesta_cortada_*` y `juez.continuacion_*` de sus contadores, en la columna
--     `pipeline_counters` y en el jsonb (`analysis.pipelineCounters`), cada una con su sitio;
--   · si el jsonb lleva `limitesDeLongitud`.
-- LO ESPERADO, APAGADO: ninguna clave y ningún `limitesDeLongitud`.
-- EL DENOMINADOR (un cero sólo vale si se ha buscado): el titular dice cuántas claves de contadores tiene la pasada en
-- cada sitio. Si fueran 0, «ninguna clave del corte» no diría nada, y el control 2 lo marca.
-- Probada en PGlite (claude/arneses/chg/sql-chg-19-el-corte-apagado.test.ts).
-- ============================================================================
-- ⚠️ a9625e93-af2a-4416-a465-5c2fa2a25bdf ES A LA VEZ EL ID DEL USUARIO DEL DIRECTOR Y EL DE LA ORGANIZACIÓN DEL
-- PILOTO (purgada el 25/10/2026). AQUÍ ES EL USUARIO, como en SQL_CHG_17.
WITH usuario AS (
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
              THEN 'organización leída: ' || r.org || ' · «' || coalesce(o.name, '¿sin nombre?') || '»'
              ELSE '⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario ' || r.usuario || ' tiene ' || r.pertenencias
                   || ' pertenencias y tiene que tener UNA. TODO LO QUE SIGUE ESTÁ LEYENDO NADA: NO ES UN RESULTADO.' END AS linea
  FROM resolucion r LEFT JOIN public.organizations o ON o.id::text = r.org
),
parametros AS (
  SELECT (SELECT org FROM resolucion) AS org, 'NOR-11'::text AS analizado                      -- ← EL DOCUMENTO
),
ana_docs AS (   -- el analizado por su prefijo, con la guarda del dígito (NOR-1 no coge NOR-10)
  SELECT d.id::text AS id FROM public.documents d, parametros p
  WHERE d.org_id::text = p.org AND d.name ~ ('^' || p.analizado || '([^0-9]|$)')
),
ana AS (SELECT CASE WHEN count(*) = 1 THEN min(id) END AS id, count(*) AS n FROM ana_docs),
ultima AS (   -- el rápido más reciente del analizado (el mismo que lee SQL_CHG_17)
  SELECT ar.id, ar.created_at, ar.analysis AS a, ar.pipeline_counters AS columna,
         CASE WHEN jsonb_typeof(ar.analysis->'pipelineCounters') = 'object' THEN ar.analysis->'pipelineCounters' END AS en_el_jsonb
  FROM public.analysis_results ar, parametros p
  WHERE ar.org_id::text = p.org AND ar.analysis_type = 'quick' AND ar.document_id::text = (SELECT id FROM ana)
  ORDER BY ar.created_at DESC, ar.id DESC LIMIT 1
),
claves AS (   -- todas las claves de contadores de la pasada, con su sitio
  SELECT 'columna' AS sitio, k.key AS clave, k.value #>> '{}' AS valor
  FROM ultima u CROSS JOIN LATERAL jsonb_each(CASE WHEN jsonb_typeof(u.columna) = 'object' THEN u.columna ELSE '{}'::jsonb END) k
  UNION ALL
  SELECT 'jsonb', k.key, k.value #>> '{}'
  FROM ultima u CROSS JOIN LATERAL jsonb_each(coalesce(u.en_el_jsonb, '{}'::jsonb)) k
),
del_corte AS (
  SELECT sitio, clave, valor FROM claves
  WHERE clave LIKE 'averia.respuesta\_cortada\_%' OR clave LIKE 'juez.continuacion\_%'
),
limites AS (
  SELECT CASE WHEN NOT (u.a ? 'limitesDeLongitud') THEN 'no va'
              WHEN jsonb_typeof(u.a->'limitesDeLongitud') = 'array' THEN 'VA, con ' || jsonb_array_length(u.a->'limitesDeLongitud') || ' entradas'
              ELSE 'VA, sin ser una lista' END AS estado
  FROM ultima u
),
control AS (
  SELECT 1 AS orden, 'documentos que casan con ' || (SELECT analizado FROM parametros) || ': ' || (SELECT n FROM ana) || ' (uno)' AS medida,
         (SELECT n FROM ana) = 1 AS ok
  UNION ALL SELECT 2, 'claves de contadores en la pasada: ' || (SELECT count(*) FROM claves) || ' (alguna: si no, el cero no dice nada)',
         EXISTS (SELECT 1 FROM ultima) AND EXISTS (SELECT 1 FROM claves)
),
falla AS (SELECT coalesce(bool_or(NOT ok), false) AS alguna FROM control)

SELECT bloque, o1, texto FROM (
  SELECT '0 · titular' AS bloque, 0 AS o1,
         CASE WHEN f.alguna THEN '⚠️⚠️ UN CONTROL FALLA (bloque 2): LO QUE SIGUE NO ES UN RESULTADO · ' ELSE '' END
         || (SELECT linea FROM organizacion_leida) || ' · ' || p.analizado || ', LA ÚLTIMA PASADA: '
         || coalesce((SELECT to_char(created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') FROM ultima), 'NINGUNA')
         || ' · claves de contadores: ' || (SELECT count(*) FROM claves WHERE sitio = 'columna') || ' en la columna y '
         || (SELECT count(*) FROM claves WHERE sitio = 'jsonb') || ' en el jsonb'
         || ' · CLAVES DEL CORTE: ' || CASE WHEN EXISTS (SELECT 1 FROM del_corte) THEN (SELECT count(*) FROM del_corte)::text ELSE 'ninguna' END
         || ' · limitesDeLongitud: ' || coalesce((SELECT estado FROM limites), '—') AS texto
  FROM parametros p, falla f
  UNION ALL
  SELECT '1 · claves del corte', row_number() OVER (ORDER BY d.clave, d.sitio)::int, d.clave || ' = ' || coalesce(d.valor, '—') || ' (' || d.sitio || ')'
  FROM del_corte d
  UNION ALL
  SELECT '1 · claves del corte', 0, 'ninguna' WHERE NOT EXISTS (SELECT 1 FROM del_corte)
  UNION ALL
  SELECT '2 · controles', orden, medida || ' · ' || CASE WHEN ok THEN 'OK' ELSE '⚠️⚠️ FALLA' END FROM control
) z
ORDER BY bloque, o1;
