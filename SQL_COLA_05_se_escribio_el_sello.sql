-- ============================================================================
-- SQL_COLA_05 · ¿SE ESCRIBIÓ EL SELLO AL DESCARTAR «SEIS LITROS»? — SÓLO LECTURA
-- ESTADO: EJECUTADA por el director el 29/12/2026, entre las 14:47 y las 14:50 (escrita el mismo día). Dio B: el sello SE
-- ESCRIBIÓ al descartar (12:04:07), con una fecha de Google atrasada (11:54:13).
-- Sólo SELECT: no escribe, no borra, no cambia nada. Saca fechas; ningún texto ni nombre. Se ejecuta TAL CUAL.
-- ⚠️ ANTES de volver a tocar los geranios del ensayo (sincronizar, analizar, activar o descartar): cualquier cambio en la fila
-- del documento mueve la hora que se lee aquí.
--
-- POR QUÉ. `SQL_COLA_04` dio CASO 3: la fecha sellada (11:54:13) es anterior a la activación, «el descarte NO la selló». Esa
-- conclusión daba por hecho que la fecha de Google de una versión nunca es anterior a su edición. Si la lista de Google llega
-- con la fecha atrasada y el texto ya nuevo, el descarte sella una fecha vieja, y la siguiente sincronización ve la buena.
-- Las dos cosas dejan la misma fecha en el documento. Las separa `documents.updated_at`: el disparador `documents_updated_at`
-- le pone la hora de CADA cambio de la fila. El descarte fue entre las 12:04:03 (última apertura del análisis) y las 12:04:17
-- (empieza la sincronización, que con una versión nueva no toca esa fila), según el registro de Vercel:
--   · último cambio en ese rato: el sello SE ESCRIBIÓ, con una fecha atrasada;
--   · último cambio a la hora de la activación (hasta 5 s después): el sello NO se escribió;
--   · otra hora, o sin el disparador: no se decide.
--
-- Probada en PGlite (claude/arneses/cola/sql-cola-05-se-escribio-el-sello.test.ts), con mutantes.
-- ============================================================================
WITH parametros AS (
  SELECT '1e29fc25-21fb-42d7-82a4-605374fa4003'::text AS org,           -- la organización del ensayo
         '15c5cb16-1385-4649-8691-52b6efccb8de'::text AS documento,     -- los geranios
         '2026-12-29 12:04:03 Europe/Madrid'::timestamptz AS desde,
         '2026-12-29 12:04:17 Europe/Madrid'::timestamptz AS hasta
),
doc AS (
  SELECT d.source_modified_at AS sello, d.reviewed_at AS activada, d.updated_at AS cambio
  FROM public.documents d, parametros p
  WHERE d.id::text = p.documento AND d.org_id::text = p.org
),
disparador AS (
  SELECT count(*) AS n FROM pg_trigger t
  WHERE t.tgrelid = 'public.documents'::regclass AND t.tgname = 'documents_updated_at' AND t.tgenabled <> 'D'
),
h AS (
  SELECT d.*, p.desde, p.hasta, (SELECT n FROM disparador) AS disparadores, (SELECT count(*) FROM doc) AS docs
  FROM parametros p LEFT JOIN doc d ON true
)
SELECT linea FROM (
  SELECT 1 AS n, 'VEREDICTO: ' || CASE
      WHEN docs = 0 THEN 'NO SE DECIDE · el documento no está'
      WHEN disparadores = 0 THEN 'NO SE DECIDE · falta el disparador que anota la hora del último cambio'
      WHEN cambio >= desde AND cambio < hasta THEN 'el sello SE ESCRIBIÓ al descartar, con una fecha de Google atrasada'
      WHEN cambio >= activada AND cambio <= activada + interval '5 seconds' THEN 'el sello NO se escribió: la fila no ha cambiado desde la activación'
      ELSE 'NO SE DECIDE · la fila cambió a otra hora' END AS linea
  FROM h
  UNION ALL
  SELECT 2, format('último cambio de la fila: %s · activada a mano: %s · fecha de Google sellada: %s · disparador: %s',
           coalesce(to_char(cambio AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI:SS.MS'), '—'),
           coalesce(to_char(activada AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI:SS.MS'), '—'),
           coalesce(to_char(sello AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI:SS.MS'), '—'),
           CASE WHEN disparadores = 0 THEN 'no' ELSE 'sí' END)
  FROM h
) x ORDER BY n;
