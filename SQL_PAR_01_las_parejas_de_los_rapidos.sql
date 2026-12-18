-- ============================================================================
-- SQL_PAR_01 · LAS PAREJAS DE LOS ÚLTIMOS RÁPIDOS: ¿SE ESCRIBIERON LAS QUE SE PREPARARON? — SÓLO LECTURA
-- ESTADO: ✅ EJECUTADO por el director el 18/12/2026, sobre el rápido de NOR-11 de las 12:47 en la organización de la
-- casa: «2 rápidos con las parejas»; el de las 12:47, «preparadas 2, en la tabla 2: coinciden»; el de las 09:58, «del
-- 17/12». Se puede volver a ejecutar. Si la tabla no existe, falla con «relation ... does not exist».
-- Sólo SELECT. No saca texto de ningún documento: nombres de documento, números y horas.
--
-- QUÉ CONTESTA (arquitecto, 18/12/2026, 10:15, punto 4): las parejas se escriben DESPUÉS de guardar el análisis, así
-- que un fallo de escritura ya no puede ir en `pipeline_counters`. Lo que sí va es `parejas.preparadas`; esta
-- consulta lo pone al lado de las filas de `comparaciones_de_parejas` con el id de cada análisis. Una fila por cada
-- uno de los últimos 15 rápidos de la organización que llevan los contadores `parejas.*`, el más nuevo primero:
--   · «coinciden»: se escribieron todas;
--   · «⚠️ faltan N»: la escritura falló; en el registro de Vercel, el código PAREJAS_FALLO_AL_ESCRIBIR con el id;
--   · «⚠️ la preparación falló»: `parejas.fallo_al_preparar` = 1 (PAREJAS_FALLO_AL_PREPARAR en el registro);
--   · «del 17/12»: un rápido de antes del cambio (`parejas.escritas`), cuando se escribían sin atar; no se cuentan.
-- Un análisis que no se guardó no sale aquí (no hay fila): su rastro es PAREJAS_SIN_ANALISIS_GUARDADO en el registro.
--
-- EL PARÁMETRO, en la primera línea del WITH: USUARIO, el UID de un usuario de la organización que se quiere leer (la
-- organización sale de su pertenencia, y tiene que ser UNA). Por defecto, el del director. Para la del ensayo:
-- Supabase › Authentication › Users, el usuario del ensayo, «Copy UID».
--
-- Probada en PGlite (claude/arneses/par/sql-par-01-las-parejas-de-los-rapidos.test.ts).
-- ============================================================================
WITH parametros AS (
  SELECT 'a9625e93-af2a-4416-a465-5c2fa2a25bdf'::uuid AS usuario          -- ← USUARIO (UID; NO es la organización)
),
resolucion AS (
  SELECT count(m.org_id) AS pertenencias, CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org
  FROM parametros p LEFT JOIN public.memberships m ON m.user_id = p.usuario
),
rapidos AS (
  SELECT ar.id, ar.created_at, ar.document_name, ar.pipeline_counters AS c
  FROM public.analysis_results ar
  WHERE ar.org_id::text = (SELECT org FROM resolucion) AND ar.analysis_type = 'quick'
    AND (ar.pipeline_counters ? 'parejas.preparadas' OR ar.pipeline_counters ? 'parejas.escritas')
  ORDER BY ar.created_at DESC
  LIMIT 15
),
cuentas AS (
  SELECT r.*, (r.c->>'parejas.preparadas')::int AS preparadas,
         (SELECT count(*) FROM public.comparaciones_de_parejas cp WHERE cp.analysis_result_id = r.id)::int AS en_la_tabla
  FROM rapidos r
)
SELECT 0 AS orden, NULL::timestamptz AS cuando,
  CASE
    WHEN (SELECT pertenencias FROM resolucion) <> 1
      THEN format('⚠️ el usuario tiene %s pertenencias (tiene que ser una): no se lee nada', (SELECT pertenencias FROM resolucion))
    WHEN NOT EXISTS (SELECT 1 FROM rapidos)
      THEN 'ningún rápido con los contadores de las parejas: ¿estaba encendida ANALYSIS_CRIBA_SOMBRA?'
    ELSE format('%s rápidos con las parejas (los últimos 15 como mucho); el más nuevo primero', (SELECT count(*) FROM rapidos))
  END AS linea
UNION ALL
SELECT 1, k.created_at,
  format('%s · %s · ', to_char(k.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI'), k.document_name) ||
  CASE
    WHEN k.c ? 'parejas.escritas'
      THEN 'del 17/12: se escribían antes de guardar, sin atar; no se cuentan'
    WHEN coalesce((k.c->>'parejas.fallo_al_preparar')::int, 0) = 1
      THEN format('⚠️ la preparación falló (PAREJAS_FALLO_AL_PREPARAR); en la tabla: %s', k.en_la_tabla)
    WHEN k.en_la_tabla = k.preparadas
      THEN format('preparadas %s, en la tabla %s: coinciden', k.preparadas, k.en_la_tabla)
    WHEN k.en_la_tabla < k.preparadas
      THEN format('preparadas %s, en la tabla %s: ⚠️ faltan %s (PAREJAS_FALLO_AL_ESCRIBIR, análisis %s)',
                  k.preparadas, k.en_la_tabla, k.preparadas - k.en_la_tabla, k.id)
    ELSE format('preparadas %s, en la tabla %s: ⚠️ sobran %s (no debería poder pasar)',
                k.preparadas, k.en_la_tabla, k.en_la_tabla - k.preparadas)
  END
FROM cuentas k
WHERE (SELECT pertenencias FROM resolucion) = 1
ORDER BY orden, cuando DESC;
