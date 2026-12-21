-- ============================================================================
-- SQL_F2S_02 · CUÁNTOS DOCUMENTOS NO TIENEN HUELLA (content_hash) — SÓLO LECTURA
-- ESTADO: ✅ EJECUTADO por el director el 21/12/2026, con el arreglo de abajo. Sólo SELECT: no escribe, no borra, no
-- cambia nada. Salida: «TOTAL · 45 documentos; sin huella 0 (en el corpus, «analizado»: 0)»; por estado, analizado 8 y
-- pendiente 37, 0 sin huella; por origen, onedrive 45, 0 sin huella; sin huella y sin full_text: 0.
-- LO QUE DICE: hoy, en la casa, ningún candidato se identifica por su id con la generación (b3 del commit 3): esa rama
-- no la ejerce ningún documento real. Es un LATENTE, con sus pruebas en el código; para ejercerla haría falta un documento sin huella.
-- 21/12/2026: la primera vez falló en Supabase («operator does not exist: text = uuid»): `documents.org_id` es texto y
-- el arnés lo tenía como uuid. Corregidos los dos.
--
-- QUÉ CONTESTA (arquitecto, 21/12/2026, 09:20, punto 4 b3): para el commit 3, un candidato sin `content_hash` se
-- identifica por su id con la generación activa. Aquí, cuántos documentos de la ORGANIZACIÓN DE LA CASA no tienen
-- huella hoy, y de qué clase son: por estado (`analysis_status`; los «analizado» son los del corpus), por origen
-- (`source`), si tienen `full_text`, y la fecha del primero y del último. Sólo cifras y fechas: ningún nombre.
--
-- Quién escribe `content_hash` hoy (grep del 21/12): `app/api/ingest`, `app/api/index-text`, `app/api/drive/sync` y el
-- cambio de versión desde `document_staged`. Un documento sin huella es, en principio, de antes de la columna.
--
-- Probada en PGlite (claude/arneses/f2s/sql-f2s-02-documentos-sin-huella.test.ts).
-- ============================================================================
WITH parametros AS (
  SELECT '68bf28c3-8352-4052-8eb4-3a7e31b74b53'::uuid AS org   -- ← LA ORGANIZACIÓN DE LA CASA (no el usuario)
),
docs AS (
  SELECT d.analysis_status AS estado, coalesce(d.source, '(sin origen)') AS origen,
         d.content_hash IS NULL AS sin_huella, d.full_text IS NULL AS sin_texto, d.created_at
  FROM documents d, parametros p
  WHERE d.org_id::text = p.org::text   -- documents.org_id es TEXT en producción (el 21/12 falló «text = uuid»)
),
filas AS (
  SELECT 0 AS o, 'TOTAL · ' || count(*) || ' documentos; sin huella ' || count(*) FILTER (WHERE sin_huella)
         || ' (en el corpus, «analizado»: ' || count(*) FILTER (WHERE sin_huella AND estado = 'analizado') || ')'
         || coalesce('; el primero sin huella, del ' || to_char(min(created_at) FILTER (WHERE sin_huella) AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY')
                     || '; el último, del ' || to_char(max(created_at) FILTER (WHERE sin_huella) AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY'), '')
         AS texto
  FROM docs
  UNION ALL
  SELECT 1, 'por estado · ' || estado || ': ' || count(*) || ' documentos, ' || count(*) FILTER (WHERE sin_huella) || ' sin huella'
  FROM docs GROUP BY estado
  UNION ALL
  SELECT 2, 'por origen · ' || origen || ': ' || count(*) || ' documentos, ' || count(*) FILTER (WHERE sin_huella) || ' sin huella'
  FROM docs GROUP BY origen
  UNION ALL
  SELECT 3, 'sin huella y sin full_text: ' || count(*) FILTER (WHERE sin_huella AND sin_texto)
  FROM docs
)
SELECT o, texto FROM filas ORDER BY o, texto;
