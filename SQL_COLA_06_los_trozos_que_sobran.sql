-- ============================================================================
-- SQL_COLA_06 · ¿HAY TROZOS GUARDADOS QUE SOBRAN, O QUE NO SON DE SU TEXTO? — SÓLO LECTURA
-- ESTADO: EJECUTADA el 30/12/2026 por el director (escrita el 29/12/2026). Es la LÍNEA BASE; su salida, literal:
--   ensayo: 18 documentos, 198 trozos · SOBRAN 0 trozos en 0 documentos · NO CORRESPONDEN 0 de 18 comparados · sin trozos en la activa: 0 · con trozos y sin texto: 0
--   piloto: 45 documentos, 727 trozos · SOBRAN 0 trozos en 0 documentos · NO CORRESPONDEN 0 de 45 comparados · sin trozos en la activa: 0 · con trozos y sin texto: 0
-- Sólo SELECT: no escribe, no borra, no cambia nada. Saca cuentas e ids; ningún texto ni nombre. Se ejecuta TAL CUAL.
--
-- POR QUÉ. Descartar una versión no borra sus trozos (`document_chunks`), y reindexar usa la misma generación sin limpiarla:
-- la inserción choca y el documento podría quedarse con los trozos de lo descartado (arquitecto, 29/12/2026, 23:36, punto 3c).
--
-- QUÉ CUENTA, en las dos organizaciones del director:
--   · SOBRAN: trozos de una generación que no es la activa ni la de la versión en espera.
--   · NO CORRESPONDEN: documentos con trozos en la generación activa en los que algún trozo no está dentro de su texto activo
--     (sin contar espacios ni saltos), o en los que no hay tantos trozos como dice `documents.chunk_count`. El primer párrafo del
--     trozo y el resto se buscan por separado: al partir una sección larga, el troceador repite su título en cada trozo
--     (`subdivideSection`, lib/chunking.ts), y entero no estaría en el texto.
-- Aparte, porque no dicen nada malo por sí solos: documentos sin ningún trozo en la activa (los antiguos) y documentos con
-- trozos y sin texto guardado (no se pueden comparar).
-- LÍMITE: si a un texto se le quitó un trozo entero y las cuentas coinciden, no se ve.
--
-- Probada en PGlite con documentos del corpus (claude/arneses/cola/sql-cola-06-los-trozos-que-sobran.test.ts), con mutantes.
-- ============================================================================
WITH orgs(org, nombre) AS (
  VALUES ('68bf28c3-8352-4052-8eb4-3a7e31b74b53', 'piloto'),
         ('1e29fc25-21fb-42d7-82a4-605374fa4003', 'ensayo')
),
docs AS (
  SELECT o.nombre, d.org_id::text AS org, d.id::text AS doc, coalesce(d.active_generation, 1) AS activa, s.generation AS espera,
         d.chunk_count AS dichos, regexp_replace(coalesce(d.full_text, ''), '\s+', '', 'g') AS texto
  FROM orgs o
  JOIN public.documents d ON d.org_id::text = o.org
  LEFT JOIN public.document_staged s ON s.document_id = d.id AND s.org_id::text = o.org
),
trozos AS (
  SELECT d.doc, c.generation AS gen,
         c.generation = d.activa AS es_activa,
         c.generation <> d.activa AND c.generation IS DISTINCT FROM d.espera AS sobra,
         strpos(d.texto, regexp_replace(split_part(c.text, E'\n\n', 1), '\s+', '', 'g')) = 0
           OR strpos(d.texto, regexp_replace(substr(c.text, length(split_part(c.text, E'\n\n', 1)) + 1), '\s+', '', 'g')) = 0 AS fuera
  FROM docs d
  JOIN public.document_chunks c ON c.document_id::text = d.doc AND c.org_id::text = d.org
),
por_doc AS (
  SELECT d.nombre, d.doc, d.activa, d.espera, d.dichos, d.texto = '' AS sin_texto,
         count(t.gen) AS todos,
         count(*) FILTER (WHERE t.es_activa) AS de_la_activa,
         count(*) FILTER (WHERE t.es_activa AND t.fuera) AS fuera,
         count(*) FILTER (WHERE t.sobra) AS sobran,
         string_agg(DISTINCT t.gen::text, ', ') FILTER (WHERE t.sobra) AS gens
  FROM docs d LEFT JOIN trozos t ON t.doc = d.doc
  GROUP BY d.nombre, d.doc, d.activa, d.espera, d.dichos, d.texto
),
juicio AS (
  SELECT p.*, de_la_activa > 0 AND NOT sin_texto AND (fuera > 0 OR de_la_activa IS DISTINCT FROM dichos) AS mal FROM por_doc p
)
SELECT linea FROM (
  SELECT 1 AS n, o.nombre AS k, format(
      '%s: %s documentos, %s trozos · SOBRAN %s trozos en %s documentos · NO CORRESPONDEN %s de %s comparados · sin trozos en la activa: %s · con trozos y sin texto: %s',
      o.nombre, count(j.doc), coalesce(sum(todos), 0), coalesce(sum(sobran), 0), count(*) FILTER (WHERE sobran > 0),
      count(*) FILTER (WHERE mal), count(*) FILTER (WHERE de_la_activa > 0 AND NOT sin_texto),
      count(*) FILTER (WHERE de_la_activa = 0), count(*) FILTER (WHERE de_la_activa > 0 AND sin_texto)) AS linea
  FROM orgs o LEFT JOIN juicio j ON j.nombre = o.nombre GROUP BY o.nombre
  UNION ALL
  SELECT 2, nombre || doc, format('SOBRAN · %s · %s · activa %s · en espera %s · %s trozos de la generación %s',
      nombre, doc, activa, coalesce(espera::text, 'ninguna'), sobran, gens)
  FROM juicio WHERE sobran > 0
  UNION ALL
  SELECT 3, nombre || doc, format('NO CORRESPONDE · %s · %s · activa %s · fuera de su texto: %s de %s trozos · el documento dice %s',
      nombre, doc, activa, fuera, de_la_activa, coalesce(dichos::text, 'nada'))
  FROM juicio WHERE mal
) x ORDER BY n, k;
