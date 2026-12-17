-- ============================================================================
-- SQL_CRB_02 · EL GASTO REAL DE LOS RÁPIDOS DE LOS ÚLTIMOS 14 DÍAS, POR ETAPA — SÓLO LECTURA
-- ESTADO: ✅ EJECUTADA por el director el 17/12/2026, después del push de la fase 0 de la criba (ventana desde el
-- 03/12/2026 15:07 Madrid). Su lectura, en claude/Predicciones_34_Conflicto_Normativo.md. ⚠️ La tabla de precios
-- no aplica el tramo de Haiku 5.5 por encima de 100.000 tokens de entrada (0,50 / 2,50 USD por millón): una
-- petición que lo pasara saldría más barata de lo que es. Sólo SELECT: ni un UPDATE ni un DELETE. No saca texto de
-- ningún documento: etapas, modelos, números e ids (el registro por llamada no lleva contenido,
-- lib/observability/registro-de-llamadas.ts).
--
-- QUÉ CONTESTA (arquitecto, 17/12/2026, 10:45, el plan de la criba, punto 4 b; y la pregunta del director: en qué
-- parte se gasta más y dónde falla), sobre `analysis.llamadasAlModelo` de cada rápido guardado de la organización en
-- los últimos 14 días:
--   1 · titular: cuántos rápidos, cuántos con registro, el coste y la duración por análisis (mediana y máximo);
--   2 · por etapa: peticiones, en cuántos análisis aparece, tokens de entrada y de salida (con caché), coste y su
--       porcentaje del total, latencia por petición (mediana y máximo), peticiones que fallaron (`resultado` distinto
--       de 'ok'), repeticiones por JSON mal formado (`vuelta` 2) y respuestas cortadas (`motivoDeParada` 'max_tokens');
--   3 · las etapas que cayeron (`stageFailures`) y las que tocaron un límite de longitud (`limitesDeLongitud`).
-- `llm_usage` NO sirve para esto: no guarda la etapa, ni la latencia, ni los fallos (supabase-llm-usage.sql).
--
-- ⚠️ LOS LÍMITES, antes de leer:
--   · SÓLO LAS LLAMADAS AL MODELO. Las de Pinecone (búsqueda y embeddings) no se registran: su latencia no está en
--     ningún sitio. La «duración» es la del primer comienzo al último final de las peticiones al modelo, no la del
--     análisis entero.
--   · LA TABLA DE PRECIOS ESTÁ COPIADA de lib/observability/llm-pricing.ts (como en SQL_311_02); el arnés comprueba
--     que coincide con la del código.
--   · MÁS DE 200 PETICIONES en un análisis: lo que pasa del tope va agregado en `fueraDelDetalle`, sin etapa. El
--     control 3 lo cuenta; si no es 0, las cifras por etapa se quedan cortas.
--   · CATORCE DÍAS NO SON UNA MUESTRA del sistema: son los rápidos que se lanzaron, casi todos sobre NOR-10 y NOR-11.
--
-- Probada en PGlite (claude/arneses/crb/sql-crb-02-el-gasto.test.ts).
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
parametros AS (
  SELECT (SELECT org FROM resolucion) AS org, now() - interval '14 days' AS desde   -- ← la ventana
),
precios AS (
  SELECT * FROM (VALUES
    ('claude-haiku-4-5-20251001', 1.00, 5.00, 1.25, 0.10),
    ('claude-haiku-5-5',          0.10, 0.50, 0.125, 0.01),
    ('claude-sonnet-4-6',         3.00, 15.00, 3.75, 0.30)
  ) AS x(modelo, entrada, salida, escritura, lectura)
),
rapidos AS (
  SELECT ar.id, ar.created_at, ar.analysis AS a,
         coalesce(jsonb_typeof(ar.analysis->'llamadasAlModelo') = 'object', false) AS con_registro
  FROM public.analysis_results ar, parametros p
  WHERE ar.org_id::text = p.org AND ar.created_at >= p.desde AND ar.analysis_type = 'quick'
),
peticiones AS (
  SELECT r.id, coalesce(x.p->>'etapa', '—') AS etapa, x.p->>'modelo' AS modelo,
         coalesce((x.p->>'vuelta')::int, 1) AS vuelta, coalesce(x.p->>'resultado', '—') AS resultado, x.p->>'motivoDeParada' AS parada,
         coalesce((x.p->'tokens'->>'entrada')::bigint, 0) AS te, coalesce((x.p->'tokens'->>'salida')::bigint, 0) AS ts,
         coalesce((x.p->'tokens'->>'escrituraCache')::bigint, 0) AS tw, coalesce((x.p->'tokens'->>'lecturaCache')::bigint, 0) AS tr,
         coalesce((x.p->>'latenciaMs')::bigint, 0) AS lat, coalesce((x.p->>'esperaMs')::bigint, 0) AS esp,
         coalesce((x.p->>'comienzoMs')::bigint, 0) AS com
  FROM rapidos r
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(r.a->'llamadasAlModelo'->'peticiones') = 'array'
                                               THEN r.a->'llamadasAlModelo'->'peticiones' ELSE '[]'::jsonb END) x(p)
  WHERE r.con_registro
),
con_coste AS (
  SELECT q.*, pr.modelo IS NOT NULL AS con_precio,
         (q.te * pr.entrada + q.ts * pr.salida + q.tw * pr.escritura + q.tr * pr.lectura) / 1e6 AS coste
  FROM peticiones q LEFT JOIN precios pr ON pr.modelo = q.modelo
),
por_analisis AS (
  SELECT id, sum(coste) AS coste, max(com + esp + lat) - min(com) AS duracion FROM con_coste GROUP BY id
),
total AS (SELECT sum(coste) AS coste FROM con_coste),
caidas AS (
  SELECT 'cayó' AS clase, coalesce(f->>'stage', '—') AS etapa, count(*) AS n, count(DISTINCT r.id) AS analisis
  FROM rapidos r CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(r.a->'stageFailures') = 'array' THEN r.a->'stageFailures' ELSE '[]'::jsonb END) f
  GROUP BY 2
  UNION ALL
  SELECT 'límite de longitud', coalesce(f->>'stage', '—'), count(*), count(DISTINCT r.id)
  FROM rapidos r CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(r.a->'limitesDeLongitud') = 'array' THEN r.a->'limitesDeLongitud' ELSE '[]'::jsonb END) f
  GROUP BY 2
)
SELECT bloque, o1, texto FROM (
  SELECT '0 · organización' AS bloque, 0 AS o1,
         CASE WHEN r.org IS NULL
              THEN '⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario tiene ' || r.pertenencias || ' pertenencias y tiene que tener UNA. TODO LO QUE SIGUE ESTÁ LEYENDO NADA.'
              ELSE 'organización leída: ' || r.org || ' · «' || coalesce(o.name, '¿sin nombre?') || '» · ventana: desde '
                   || to_char((SELECT desde FROM parametros) AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' Madrid' END AS texto
  FROM resolucion r LEFT JOIN public.organizations o ON o.id::text = r.org
  UNION ALL
  SELECT '0 · control', 1, 'peticiones con un modelo sin precio: ' || (SELECT count(*) FROM con_coste WHERE NOT con_precio)
         || coalesce(' (' || (SELECT string_agg(DISTINCT coalesce(modelo, '—'), ', ') FROM con_coste WHERE NOT con_precio) || ')', '')
         || CASE WHEN (SELECT count(*) FROM con_coste WHERE NOT con_precio) = 0 THEN ' · OK' ELSE ' · FALLA: su coste no está en las cifras' END
  UNION ALL
  SELECT '0 · control', 2, 'rápidos sin registro por llamada: ' || (SELECT count(*) FROM rapidos WHERE NOT con_registro)
         || ' de ' || (SELECT count(*) FROM rapidos) || ' (no entran en los bloques 1 y 2)'
  UNION ALL
  SELECT '0 · control', 3, 'rápidos con peticiones fuera del detalle (más de 200): '
         || (SELECT count(*) FROM rapidos WHERE jsonb_typeof(a->'llamadasAlModelo'->'fueraDelDetalle') = 'object')
         || CASE WHEN (SELECT count(*) FROM rapidos WHERE jsonb_typeof(a->'llamadasAlModelo'->'fueraDelDetalle') = 'object') = 0
                 THEN ' · OK' ELSE ' · FALLA: las cifras por etapa se quedan cortas' END
  UNION ALL
  SELECT '1 · titular', 0,
         format('rápidos en la ventana: %s · con registro: %s · peticiones: %s · coste total %s $ · por análisis: mediana %s $, máximo %s $ · duración de las llamadas por análisis: mediana %s s, máximo %s s',
           (SELECT count(*) FROM rapidos), (SELECT count(*) FROM rapidos WHERE con_registro), (SELECT count(*) FROM con_coste),
           coalesce(round((SELECT coste FROM total)::numeric, 4)::text, '—'),
           coalesce(round((SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY coste) FROM por_analisis)::numeric, 4)::text, '—'),
           coalesce(round((SELECT max(coste) FROM por_analisis)::numeric, 4)::text, '—'),
           coalesce(round((SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY duracion) FROM por_analisis)::numeric / 1000, 1)::text, '—'),
           coalesce(round((SELECT max(duracion) FROM por_analisis)::numeric / 1000, 1)::text, '—'))
  UNION ALL
  SELECT '2 · por etapa', (row_number() OVER (ORDER BY sum(c.coste) DESC NULLS LAST))::int,
         format('%s · %s peticiones en %s análisis · entrada %s (caché escrita %s, leída %s) · salida %s · coste %s $ (%s %%) · latencia por petición: mediana %s ms, máximo %s ms · fallidas %s · repetidas por JSON %s · cortadas por max_tokens %s · modelos: %s',
           c.etapa, count(*), count(DISTINCT c.id), sum(c.te), sum(c.tw), sum(c.tr), sum(c.ts),
           coalesce(round(sum(c.coste)::numeric, 4)::text, 'SIN PRECIO'),
           coalesce(round(100 * sum(c.coste)::numeric / nullif((SELECT coste FROM total), 0)::numeric, 1)::text, '—'),
           percentile_disc(0.5) WITHIN GROUP (ORDER BY c.lat), max(c.lat),
           count(*) FILTER (WHERE c.resultado <> 'ok'), count(*) FILTER (WHERE c.vuelta > 1),
           count(*) FILTER (WHERE c.parada = 'max_tokens'), string_agg(DISTINCT coalesce(c.modelo, '—'), ', '))
  FROM con_coste c GROUP BY c.etapa
  UNION ALL
  SELECT '3 · caídas y límites', (row_number() OVER (ORDER BY k.clase, k.n DESC))::int,
         format('%s · %s · %s veces en %s análisis', k.clase, k.etapa, k.n, k.analisis)
  FROM caidas k
  UNION ALL
  SELECT '3 · caídas y límites', 0, 'ninguna' WHERE NOT EXISTS (SELECT 1 FROM caidas)
) x
ORDER BY bloque, o1;
