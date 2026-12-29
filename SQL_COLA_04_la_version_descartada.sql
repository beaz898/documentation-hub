-- ============================================================================
-- SQL_COLA_04 · POR QUÉ RENACIÓ LA VERSIÓN DESCARTADA DE LOS GERANIOS — SÓLO LECTURA
-- ESTADO: EJECUTADA por el director el 29/12/2026, entre las 13:38 y las 13:42 (escrita el mismo día). Dio CASO 3.
-- ⚠️ EL CASO 3 NO DEMUESTRA LO QUE DICE: da por hecho que la fecha de Google de una versión nunca es anterior a su edición. Si
-- la lista de Google llega atrasada, el descarte sella una fecha vieja y sale lo mismo. Lo separa `SQL_COLA_05`.
-- Sólo SELECT: no escribe, no borra, no cambia nada. Saca fechas, cifras, huellas cortadas y nombres de documento; ningún
-- texto de documento. Se ejecuta TAL CUAL: no hay que editar nada.
-- ⚠️ ANTES de volver a sincronizar o analizar nada en el ensayo: la versión en espera es la prueba.
--
-- QUÉ CONTESTA, en la organización del ensayo (arquitecto, 29/12, 12:27, punto 2):
--   1 · EL VEREDICTO, en una línea. El 29/12 se descartó «seis litros» (análisis 7e6c7933) y a las 12:04 la sincronización la
--       volvió a traer. Se compara la huella del texto descartado con la de la versión en espera, y la fecha de Google de la
--       versión en espera con la que quedó sellada en el documento:
--         CASO 1 · mismo texto, y la fecha sellada es posterior a la última activación: el sello se escribió y Google movió la
--                  fecha después. Es el hueco de `app/api/drive/sync/route.ts` (sin versión en espera no se compara el texto).
--         CASO 2 · el texto no es el mismo: el documento cambió, y traerla era lo correcto.
--         CASO 3 · mismo texto, y la fecha sellada es de cuando el texto activo aún no se había analizado: es la de la versión
--                  activa, o sea que el descarte no la selló. Sería otro fallo.
--       Lo que no encaja en ninguno sale como NO SE DECIDE, con el motivo.
--   2 · LOS DATOS de los que sale el veredicto, con las fechas en hora de Madrid.
--   3 · LAS LLAMADAS COBRADAS SIN ANÁLISIS GUARDADO. `SQL_COLA_03` dio 105 créditos en 22 llamadas y 17 análisis: una es el
--       «seguir» rechazado, que no cobra, y faltan 4. La fila del uso se escribe justo antes que la del análisis
--       (`app/api/analyze-v2/route.ts`), así que se busca un análisis rápido guardado en los 30 segundos siguientes.
--
-- ⚠️ LO QUE NO DICE: por qué falta cada análisis del bloque 3 (al borrar un documento se borran los suyos; o no se pudo
-- guardar). Y si alguien ha sincronizado después de las 12:04, la fecha de la versión en espera ya no es la de entonces.
--
-- Probada en PGlite (claude/arneses/cola/sql-cola-04-la-version-descartada.test.ts), con mutantes.
-- ============================================================================
WITH parametros AS (
  SELECT 'b109fa08-c443-46e0-b5a1-eb8f784a6b26'::uuid AS usuario,       -- el usuario del ensayo (UID; NO es la organización)
         '15c5cb16-1385-4649-8691-52b6efccb8de'::text AS documento,     -- los geranios
         '7e6c7933-43de-4efb-aa46-00648296f4dd'::text AS analisis,      -- el de la versión que se descartó
         '2026-12-23 00:00:00 Europe/Madrid'::timestamptz AS desde
),
resolucion AS (
  SELECT count(m.org_id) AS pertenencias, CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org
  FROM parametros p LEFT JOIN public.memberships m ON m.user_id = p.usuario
),
doc AS (
  SELECT d.active_generation AS gen, d.source_modified_at AS sello, d.content_hash AS hash, d.reviewed_at AS activada
  FROM public.documents d
  WHERE d.id::text = (SELECT documento FROM parametros) AND d.org_id::text = (SELECT org FROM resolucion)
),
espera AS (
  SELECT s.generation AS gen, s.source_modified_at AS fecha, s.content_hash AS hash, s.created_at AS llegada,
         s.analysis_result_id IS NOT NULL AS analizada
  FROM public.document_staged s
  WHERE s.document_id::text = (SELECT documento FROM parametros) AND s.org_id::text = (SELECT org FROM resolucion)
),
descartada AS (   -- la huella del texto que se analizó y se descartó
  SELECT count(DISTINCT cp.analizado_hash) AS huellas, min(cp.analizado_hash) AS hash, min(cp.created_at) AS analizada
  FROM public.comparaciones_de_parejas cp
  WHERE cp.analysis_result_id::text = (SELECT analisis FROM parametros) AND cp.org_id::text = (SELECT org FROM resolucion)
),
activa AS (       -- cuándo se analizó por primera vez el texto que hoy está activo: su fecha de Google es anterior
  SELECT min(cp.created_at) AS primer_analisis
  FROM public.comparaciones_de_parejas cp
  WHERE cp.org_id::text = (SELECT org FROM resolucion) AND cp.analizado_hash = (SELECT hash FROM doc)
),
h AS (
  SELECT d.gen AS doc_gen, d.sello, d.hash AS doc_hash, d.activada, e.gen AS esp_gen, e.fecha, e.hash AS esp_hash, e.llegada, e.analizada AS esp_analizada,
         x.huellas, x.hash AS des_hash, x.analizada AS des_analizada, a.primer_analisis,
         (SELECT count(*) FROM doc) AS docs, (SELECT count(*) FROM espera) AS esperas
  FROM (SELECT 1) uno LEFT JOIN doc d ON true LEFT JOIN espera e ON true CROSS JOIN descartada x CROSS JOIN activa a
),
cobradas AS (
  SELECT ul.created_at, ul.credits_consumed, ul.user_query,
         EXISTS (SELECT 1 FROM public.analysis_results ar
                 WHERE ar.org_id::text = (SELECT org FROM resolucion) AND ar.analysis_type = 'quick'
                   AND ar.created_at BETWEEN ul.created_at AND ul.created_at + interval '30 seconds') AS guardada
  FROM public.usage_logs ul
  WHERE ul.org_id::text = (SELECT org FROM resolucion) AND ul.endpoint = '/api/analyze-v2'
    AND ul.created_at >= (SELECT desde FROM parametros) AND ul.credits_consumed > 0
),
lineas AS (
  SELECT 0 AS n, 0 AS orden, NULL::timestamptz AS cuando,
    CASE WHEN (SELECT pertenencias FROM resolucion) <> 1
      THEN format('⚠️ el usuario tiene %s pertenencias (tiene que ser una): no se lee nada', (SELECT pertenencias FROM resolucion))
      ELSE 'la versión descartada de los geranios, y las llamadas cobradas sin análisis' END AS linea
  UNION ALL
  SELECT 1, 0, NULL, '1 · VEREDICTO: ' || CASE
      WHEN docs = 0 THEN 'NO SE DECIDE · el documento no está'
      WHEN esperas = 0 THEN 'NO SE DECIDE · ya no hay versión en espera: la prueba se ha perdido'
      WHEN huellas <> 1 THEN format('NO SE DECIDE · el análisis de la versión descartada da %s huellas, y tiene que ser una', huellas)
      WHEN esp_hash <> des_hash THEN 'CASO 2 · el texto NO es el que se descartó'
           || CASE WHEN esp_hash = doc_hash THEN ': es el mismo que está activo' ELSE ': el documento cambió' END
      WHEN sello IS NULL OR fecha IS NULL THEN 'NO SE DECIDE · mismo texto, pero falta una de las dos fechas de Google'
      WHEN fecha <= sello THEN 'NO SE DECIDE · mismo texto, y la fecha en espera no pasa de la sellada: no debió traerse, y no lo explica ningún caso'
      WHEN sello > activada THEN 'CASO 1 · mismo texto; el descarte selló la fecha y Google la movió después'
      WHEN sello <= primer_analisis THEN 'CASO 3 · mismo texto; la fecha sellada es la de la versión activa: el descarte NO la selló'
      ELSE 'NO SE DECIDE · mismo texto, pero no consta de qué versión es la fecha sellada' END
  FROM h
  UNION ALL
  SELECT 2, 0, NULL, format('2 · generación activa %s · en espera %s%s', coalesce(doc_gen::text, '—'), coalesce(esp_gen::text, 'ninguna'),
           CASE WHEN esperas = 0 THEN '' WHEN esp_analizada THEN ' (analizada)' ELSE ' (sin analizar)' END) FROM h
  UNION ALL
  SELECT 2, 1, NULL, format('   huellas · descartada %s · en espera %s · activa %s', coalesce(left(des_hash, 12), '—'),
           coalesce(left(esp_hash, 12), '—'), coalesce(left(doc_hash, 12), '—')) FROM h
  UNION ALL
  SELECT 2, 2, NULL, format('   fecha de Google sellada en el documento: %s · de la versión en espera: %s · diferencia: %s s',
           coalesce(to_char(sello AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI:SS.MS'), '—'),
           coalesce(to_char(fecha AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI:SS.MS'), '—'),
           coalesce(round(extract(epoch FROM fecha - sello)::numeric, 3)::text, '—')) FROM h
  UNION ALL
  SELECT 2, 3, NULL, format('   primer análisis del texto activo: %s · activada a mano: %s · descartada, analizada: %s · en espera, llegó: %s',
           coalesce(to_char(primer_analisis AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI:SS'), '—'),
           coalesce(to_char(activada AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI:SS'), '—'),
           coalesce(to_char(des_analizada AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI:SS'), '—'),
           coalesce(to_char(llegada AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI:SS'), '—')) FROM h
  UNION ALL
  SELECT 3, 0, NULL, format('3 · llamadas cobradas desde el 23/12: %s · con su análisis guardado: %s · SIN análisis guardado: %s, %s créditos',
           count(*), count(*) FILTER (WHERE guardada), count(*) FILTER (WHERE NOT guardada),
           coalesce(sum(credits_consumed) FILTER (WHERE NOT guardada), 0))
  FROM cobradas
  UNION ALL
  SELECT 3, 1, c.created_at, format('   %s · %s créditos · %s', to_char(c.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI:SS'),
           c.credits_consumed, coalesce(c.user_query, 'sin nombre'))
  FROM cobradas c WHERE NOT c.guardada
)
SELECT linea FROM lineas
WHERE n = 0 OR (SELECT pertenencias FROM resolucion) = 1
ORDER BY n, orden, cuando NULLS FIRST;
