-- ============================================================================
-- SQL_PAR_02 · LOS CONTADORES DE LAS PAREJAS QUE NO ENSEÑA NADIE, Y LA HUELLA DEL ANALIZADO — SÓLO LECTURA
-- ESTADO: ✅ EJECUTADO por el director dos veces: el 18/12/2026, antes de subir los controles, y el 20/12/2026, al
-- final de la medida (los «faltan 1» de los seis controles son la cascada al borrar los NOR). Las dos salidas, leídas en
-- claude/Predicciones_34_Conflicto_Normativo.md.
-- Sólo SELECT. Sin parámetros que tocar. No saca texto de ningún documento: nombres de
-- documento, números, horas y los 12 primeros caracteres de una huella cuando no coinciden.
--
-- QUÉ CONTESTA (arquitecto, 18/12/2026, 12:55, punto 4f): de los últimos 10 rápidos con las parejas ATADAS (los que
-- llevan `parejas.preparadas` y no `parejas.escritas`: el código subido el 18/12 a las 12:11), en la organización de
-- la CASA y en la del ENSAYO, una línea por rápido con:
--   · los cuatro contadores de las parejas: preparadas, sin_huella_del_prompt, candidatos_sin_huella y
--     fallo_al_preparar (los tres últimos no los enseña ninguna otra consulta);
--   · preparadas frente a los comparados del pipeline (`coberturaDeCandidatos.comparados`), y las filas en la tabla;
--   · `huellaDelAnalizado` frente al `content_hash` del documento del análisis. Las dos son
--     generateContentHash(stripSegmentationMarkers(texto)): la del análisis, sobre el texto que se analizó
--     (`lib/analysis/comparaciones-de-parejas.ts`, huellaDelTexto); la del documento, sobre el que se indexó
--     (`app/api/ingest/route.ts`, `app/api/index-text/route.ts`). Es la huella que usará la memoria del commit 3.
--
-- ⚠️ Un rápido de antes de que existiera la tabla (se creó el 18/12 hacia las 12:30) sale con «faltan»: se preparó,
-- la escritura falló y quedó PAREJAS_FALLO_AL_ESCRIBIR en el registro. Es lo esperado, no un fallo.
-- ⚠️ «DISTINTA» puede ser legítima: si el documento cambió después del análisis (otra versión indexada), su
-- content_hash ya es el de la versión nueva.
--
-- Probada en PGlite (claude/arneses/par/sql-par-02-los-contadores-y-la-huella.test.ts).
-- ============================================================================
WITH usuarios AS (
  SELECT * FROM (VALUES
    (1, 'la casa', 'a9625e93-af2a-4416-a465-5c2fa2a25bdf'::uuid),     -- el usuario del director (UID; NO es la organización)
    (2, 'el ensayo', 'b109fa08-c443-46e0-b5a1-eb8f784a6b26'::uuid)    -- el usuario del ensayo
  ) v(u, cual, usuario)
),
resolucion AS (
  SELECT x.u, x.cual, count(m.org_id) AS pertenencias, CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org
  FROM usuarios x LEFT JOIN public.memberships m ON m.user_id = x.usuario GROUP BY x.u, x.cual
),
rapidos AS (
  SELECT r.u, r.cual, ar.id, ar.created_at, ar.document_id::text AS doc, ar.document_name, ar.pipeline_counters AS c,
         ar.analysis->>'huellaDelAnalizado' AS huella, ar.analysis->'coberturaDeCandidatos'->>'comparados' AS comparados,
         row_number() OVER (PARTITION BY r.u ORDER BY ar.created_at DESC) AS k
  FROM resolucion r JOIN public.analysis_results ar ON ar.org_id::text = r.org
  WHERE ar.analysis_type = 'quick' AND ar.pipeline_counters ? 'parejas.preparadas' AND NOT ar.pipeline_counters ? 'parejas.escritas'
),
lineas AS (
  SELECT q.*, d.id IS NOT NULL AS doc_existe, d.content_hash,
         (SELECT count(*) FROM public.comparaciones_de_parejas cp WHERE cp.analysis_result_id = q.id)::int AS en_la_tabla
  FROM rapidos q LEFT JOIN public.documents d ON d.id::text = q.doc
  WHERE q.k <= 10
)
SELECT u AS orden, NULL::timestamptz AS cuando,
  cual || ' · ' || CASE
    WHEN pertenencias <> 1 THEN format('⚠️ el usuario tiene %s pertenencias (tiene que ser una): no se lee', pertenencias)
    ELSE format('organización %s · rápidos con las parejas atadas: %s (se enseñan los 10 últimos)', org,
                (SELECT count(*) FROM rapidos q WHERE q.u = r.u))
  END AS linea
FROM resolucion r
UNION ALL
SELECT l.u, l.created_at,
  format('%s · %s · %s · preparadas %s · sin_huella_del_prompt %s · candidatos_sin_huella %s · fallo_al_preparar %s · comparados %s%s · en la tabla %s%s · huella del analizado: %s',
    l.cual, to_char(l.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI'), coalesce(l.document_name, '¿sin nombre?'),
    l.c->>'parejas.preparadas', coalesce(l.c->>'parejas.sin_huella_del_prompt', '—'), coalesce(l.c->>'parejas.candidatos_sin_huella', '—'),
    coalesce(l.c->>'parejas.fallo_al_preparar', '—'), coalesce(l.comparados, '—'),
    CASE WHEN l.comparados IS NULL THEN '' WHEN l.comparados = l.c->>'parejas.preparadas' THEN ' (= preparadas)' ELSE ' ⚠️ (≠ preparadas)' END,
    l.en_la_tabla,
    CASE WHEN l.en_la_tabla = (l.c->>'parejas.preparadas')::int THEN ''
         ELSE format(' ⚠️ (faltan %s)', (l.c->>'parejas.preparadas')::int - l.en_la_tabla) END,
    CASE WHEN l.huella IS NULL THEN '⚠️ NO ESTÁ (con el código de las 12:11 tendría que estar)'
         WHEN l.doc IS NULL THEN 'está, pero el análisis no tiene documento'
         WHEN NOT l.doc_existe THEN 'está, pero el documento ya no existe'
         WHEN l.content_hash IS NULL THEN 'está, pero el documento no tiene content_hash'
         WHEN l.huella = l.content_hash THEN 'IGUAL al content_hash del documento'
         ELSE format('⚠️ DISTINTA del content_hash del documento (%s… frente a %s…)', left(l.huella, 12), left(l.content_hash, 12)) END)
FROM lineas l
ORDER BY 1, 2 DESC NULLS FIRST;
