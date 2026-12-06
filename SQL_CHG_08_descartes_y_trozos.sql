-- ============================================================================
-- SQL_CHG_08 · PASO 0 DEL PLAN DE DESCARTES POR TRAMO: LOS DESCARTES QUE HAY Y SI LOS TROZOS ESTÁN EN EL TEXTO — SÓLO LECTURA
-- (05/12/2026)
-- ✅ EJECUTADA por el director; la salida llegó a Code el 06/12/2026 a las 12:00 (la consulta no imprime el reloj de la
-- base). Literal, en claude/Predicciones_34_Conflicto_Normativo.md, «SALIDA DE SQL_CHG_08»: 0 descartes en la organización;
-- trozos de prosa, 141 de 288 literales en full_text y 196 con los espacios colapsados, y 5 documentos con alguno que no
-- está. Lo explica el título que `subdivideSection` (lib/chunking.ts:464-474) pega delante de cada pedazo; reproducido en local.
-- ⏳ CAMBIADA DESPUÉS DE ESA EJECUCIÓN (director, 06/12): las listas por documento se agrupan POR ID y no por nombre, y
-- cada nombre lleva los 8 primeros caracteres de su id. CLI-01 está subido dos veces (SQL_CHG_01, 02/12: c4aef699 y
-- afade06c, 8 trozos cada uno), y su «2 de 16» era «1 de 8» dos veces. Esta versión, PENDIENTE DE EJECUTAR: se vuelve
-- a ejecutar justo antes del paso 6 (director, 06/12), y si los descartes siguen en cero, el paso 4 y la lectura por
-- fecha salen del plan.
-- Sólo SELECT: no escribe, no borra, no cambia nada. Cero créditos, ningún modelo.
--
-- PARA QUÉ: el paso 0 del plan de los descartes por tramo, aprobado por el director el 05/12 («no cambian nada de lo que
-- ve el usuario»). La primera de sus tres medidas, SQL_CHG_07 con el 40 %, ya está ejecutada. Ésta trae las otras dos:
--   1 · LOS DESCARTES. `finding_dismissals` guarda sólo el sha256 de la huella (supabase-f86-finding-dismissals.sql:23),
--       y del sha256 no se saca el texto. Cuántos hay, de qué especie, y cuántos de prosa se pueden RECUPERAR: se
--       recalcula la huella de cada hallazgo publicado en `analysis_results` (contradicciones e inconsistencias menores,
--       que son los únicos que el modal deja descartar con las dos citas: components/improvement/problems.ts:165-212) y
--       se busca entre las guardadas. Es el informe previo del paso 4, sin escribir nada.
--   2 · LOS TROZOS DENTRO DE `full_text`. El plan mide la posición de una cita sobre el texto entero del documento y no
--       sobre el trozo. Para eso cada trozo tiene que estar, literal, dentro de `full_text`. Cuántos lo están, por tipo
--       de trozo, y qué documentos no tienen `full_text`.
--
-- LA HUELLA, reproducida aquí; tiene que dar el mismo sha256 que `huellaDeProsa` (lib/analysis/huella-hallazgo.ts:248)
-- llamada desde `huellaDeDescarte` (lib/analysis/descartes.ts:67-80):
--   · los dos lados son (documento en revisión, su cita) y (documento del corpus, su cita). El documento en revisión de
--     un análisis guardado es `analysis_results.document_id` (en la bandeja, el propietario; en el chat, el id con el que
--     nace en la indexación);
--   · orden canónico por id (`a.id < b.id`); cada componente se escribe `<longitud>:<valor>` sin separador, y la
--     longitud es la de JavaScript, en unidades UTF-16: los caracteres fuera del plano básico (emojis) cuentan dos;
--   · sha256 sobre UTF-8, en hexadecimal.
-- ⚠️ LÍMITE DECLARADO: con los dos ids iguales, el código desempata por la cita con el orden de JavaScript y aquí con el
-- de los bytes («C»); difieren sólo entre un carácter fuera del plano básico y uno alto de dentro. Los dos ids iguales
-- son un fallo de quien arma el par (huella-hallazgo.ts:186-197), y no hace falta acertarlo.
-- ⚠️ Lo que NO se puede recuperar así: un descarte cuyo análisis ya no está (la purga a 90 días borró filas el 25/10;
-- ver claude/Estado_Y_Pendientes_14-10-2026.md), o cuyo hallazgo se publicó con una cita distinta de la que se descartó.
--
-- LOS TROZOS: los de la generación activa de cada documento de la organización. «Literal» = `strpos(full_text, texto) > 0`.
-- «Con los espacios colapsados» = lo mismo tras cambiar cada racha de espacios en blanco por uno, en los dos lados. Los
-- trozos de tabla (`table_summary`, `table_row`) los arma el extractor y no tienen por qué estar en el texto: salen
-- aparte, para que no ensucien la cifra de los de prosa.
--
-- ✅ PROBADA EN PGLITE (claude/arneses/chg/sql-chg-08-descartes.test.ts), con las huellas calculadas por la función
-- del producto, no a mano: un descarte con el documento en revisión de id menor y otro de id mayor (el orden canónico),
-- uno con un emoji en la cita (la longitud UTF-16), uno tabular, uno huérfano, el mismo descartado dos veces, y otra
-- organización que no entra. Sólo el arnés, sin mutantes ni suite: consulta de medida de sólo lectura (propuesta del
-- arquitecto, aprobada por el director el 04/12).
-- ============================================================================
-- ── LA RESOLUCIÓN DE LA ORGANIZACIÓN (26/10/2026), IDÉNTICA EN TODAS LAS CONSULTAS QUE MIRAN HACIA DELANTE ──
-- ⚠️ a9625e93-af2a-4416-a465-5c2fa2a25bdf ES A LA VEZ EL ID DEL USUARIO DEL DIRECTOR Y EL DE LA ORGANIZACIÓN DEL
-- PILOTO (purgada el 25/10/2026). AQUÍ ES EL USUARIO. NO SE UNIFICA con ORG_DEL_PILOTO de SQL_SEG_02.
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
              THEN 'organización leída: ' || r.org || ' · «' || coalesce(o.name, '¿sin nombre?') || '» · '
                   || (SELECT count(*) FROM public.documents d WHERE d.org_id::text = r.org) || ' documentos'
              ELSE '⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario ' || r.usuario || ' tiene ' || r.pertenencias
                   || ' pertenencias y tiene que tener UNA. TODO LO QUE SIGUE ESTÁ LEYENDO NADA: NO ES UN RESULTADO.' END AS linea
  FROM resolucion r LEFT JOIN public.organizations o ON o.id::text = r.org
),
org AS (SELECT org FROM resolucion),

-- ── 1 · LOS DESCARTES ──
descartes AS (
  SELECT f.fingerprint, f.kind, f.created_at
  FROM public.finding_dismissals f, org
  WHERE f.org_id::text = org.org
),
publicados AS (   -- cada contradicción o inconsistencia menor publicada con sus dos citas y los dos ids
  SELECT ar.id AS analisis, ar.document_id::text AS rev, h->>'newDocSays' AS cita_rev,
         h->>'existingDocumentId' AS corpus, h->>'existingDocSays' AS cita_corpus
  FROM public.analysis_results ar, org,
       LATERAL jsonb_array_elements(
         (CASE WHEN jsonb_typeof(ar.analysis->'discrepancies') = 'array' THEN ar.analysis->'discrepancies' ELSE '[]'::jsonb END)
         || (CASE WHEN jsonb_typeof(ar.analysis->'minorInconsistencies') = 'array' THEN ar.analysis->'minorInconsistencies' ELSE '[]'::jsonb END)
       ) h
  WHERE ar.org_id::text = org.org AND ar.document_id IS NOT NULL
    AND coalesce(h->>'origen', '') <> 'diff_tabular'
    AND coalesce(h->>'newDocSays', '') <> '' AND coalesce(h->>'existingDocSays', '') <> '' AND coalesce(h->>'existingDocumentId', '') <> ''
),
lados AS (   -- el orden canónico de huellaDeProsa: el id menor primero
  SELECT p.*,
         CASE WHEN p.rev COLLATE "C" < p.corpus COLLATE "C"
                OR (p.rev = p.corpus AND p.cita_rev COLLATE "C" <= p.cita_corpus COLLATE "C")
              THEN ARRAY[p.rev, p.cita_rev, p.corpus, p.cita_corpus]
              ELSE ARRAY[p.corpus, p.cita_corpus, p.rev, p.cita_rev] END AS tupla
  FROM publicados p
),
huellas AS (
  SELECT l.analisis, l.rev, l.corpus,
         encode(sha256(convert_to(
           (SELECT string_agg(
                     (char_length(c) + char_length(regexp_replace(c, '[^\U00010000-\U0010FFFF]', '', 'g')))::text || ':' || c,
                     '' ORDER BY i)
            FROM unnest(l.tupla) WITH ORDINALITY u(c, i)),
           'UTF8')), 'hex') AS fingerprint
  FROM lados l
),
recuperados AS (   -- cada huella guardada que algún hallazgo publicado reproduce, con su pareja de documentos
  SELECT d.fingerprint, min(h.rev) AS rev, min(h.corpus) AS corpus, count(DISTINCT h.analisis) AS analisis
  FROM descartes d JOIN huellas h ON h.fingerprint = d.fingerprint
  WHERE d.kind = 'prosa'
  GROUP BY d.fingerprint
),
nombre AS (SELECT d.id::text AS id, d.name FROM public.documents d, org WHERE d.org_id::text = org.org),
cuenta_descartes AS (
  SELECT count(*) AS total,
         count(*) FILTER (WHERE kind = 'prosa') AS prosa,
         count(*) FILTER (WHERE kind = 'tabular') AS tabular,
         (SELECT count(*) FROM recuperados) AS recuperables,
         to_char(min(created_at) AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY') AS desde,
         to_char(max(created_at) AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY') AS hasta
  FROM descartes
),
no_recuperados_por_dia AS (
  SELECT to_char(d.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY') AS dia, min(d.created_at) AS orden, count(*) AS n
  FROM descartes d
  WHERE d.kind = 'prosa' AND NOT EXISTS (SELECT 1 FROM recuperados r WHERE r.fingerprint = d.fingerprint)
  GROUP BY 1
),
recuperados_por_documento AS (   -- POR ID, no por nombre: dos documentos pueden llamarse igual (CLI-01 está dos veces)
  SELECT coalesce(nr.name, '(documento borrado)') || ' · ' || left(r.rev, 8) AS revisado,
         coalesce(nc.name, '(documento borrado)') || ' · ' || left(r.corpus, 8) AS del_corpus, count(*) AS n
  FROM recuperados r LEFT JOIN nombre nr ON nr.id = r.rev LEFT JOIN nombre nc ON nc.id = r.corpus
  GROUP BY r.rev, r.corpus, nr.name, nc.name
),

-- ── 2 · LOS TROZOS DENTRO DE full_text ──
docs AS (
  SELECT d.id, d.name, d.full_text, d.active_generation
  FROM public.documents d, org WHERE d.org_id::text = org.org
),
trozos AS (
  SELECT d.id, d.name, c.chunk_type,
         d.full_text IS NOT NULL AND d.full_text <> '' AS hay_texto,
         coalesce(strpos(d.full_text, c.text) > 0, false) AS literal,
         coalesce(strpos(regexp_replace(d.full_text, '\s+', ' ', 'g'), regexp_replace(c.text, '\s+', ' ', 'g')) > 0, false) AS colapsado
  FROM docs d JOIN public.document_chunks c ON c.document_id = d.id AND c.generation = d.active_generation
),
por_tipo AS (
  SELECT t.chunk_type,
         count(*) FILTER (WHERE t.hay_texto) AS con_texto,
         count(*) FILTER (WHERE t.hay_texto AND t.literal) AS literal,
         count(*) FILTER (WHERE t.hay_texto AND t.colapsado) AS colapsado,
         count(*) FILTER (WHERE NOT t.hay_texto) AS sin_texto
  FROM trozos t GROUP BY t.chunk_type
),
docs_que_fallan AS (   -- documentos con algún trozo de prosa que no está en su texto ni con los espacios colapsados; POR ID
  SELECT t.name || ' · ' || left(t.id::text, 8) AS name, count(*) AS trozos, count(*) FILTER (WHERE NOT t.literal) AS no_literal, count(*) FILTER (WHERE NOT t.colapsado) AS no_colapsado
  FROM trozos t WHERE t.hay_texto AND t.chunk_type = 'text'
  GROUP BY t.id, t.name HAVING count(*) FILTER (WHERE NOT t.colapsado) > 0
),
docs_sin_texto AS (
  SELECT d.name || ' · ' || left(d.id::text, 8) AS name, (SELECT count(*) FROM public.document_chunks c WHERE c.document_id = d.id AND c.generation = d.active_generation) AS trozos
  FROM docs d WHERE d.full_text IS NULL OR d.full_text = ''
)

-- ── LA SALIDA ──
SELECT '0 · titular' AS bloque, 0 AS o1, 0 AS o2, linea AS texto FROM organizacion_leida
UNION ALL
SELECT '0 · titular', 1, 0,
       '1 · LOS DESCARTES · ' || c.total || ' guardados (' || c.prosa || ' de prosa, ' || c.tabular || ' tabulares'
       || coalesce(', del ' || c.desde || ' al ' || c.hasta, '') || ') · de los de prosa, RECUPERABLES (su huella la '
       || 'reproduce algún hallazgo publicado, y con él salen las dos citas y los dos ids): ' || c.recuperables
       || ' · sin recuperar: ' || (c.prosa - c.recuperables)
       || coalesce(' (por el día en que se descartaron: ' || (SELECT string_agg(n.dia || ': ' || n.n, ', ' ORDER BY n.orden) FROM no_recuperados_por_dia n) || ')', '')
FROM cuenta_descartes c
UNION ALL
SELECT '0 · titular', 2, 0,
       '2 · LOS TROZOS DE LA GENERACIÓN ACTIVA DENTRO DE full_text · '
       || coalesce((SELECT string_agg(p.chunk_type || ': ' || p.literal || ' de ' || p.con_texto || ' literales, '
                                      || p.colapsado || ' con los espacios colapsados'
                                      || CASE WHEN p.sin_texto > 0 THEN ' (y ' || p.sin_texto || ' de documentos sin full_text)' ELSE '' END,
                                      ' · ' ORDER BY p.chunk_type) FROM por_tipo p), 'ningún trozo')
       || ' · documentos sin full_text: ' || (SELECT count(*) FROM docs_sin_texto)
       || ' · documentos con algún trozo de prosa que no está ni con los espacios colapsados: ' || (SELECT count(*) FROM docs_que_fallan)
UNION ALL
SELECT '1 · recuperables por pareja', row_number() OVER (ORDER BY r.revisado, r.del_corpus)::int, 0,
       'revisado «' || r.revisado || '» ↔ del corpus «' || r.del_corpus || '»: ' || r.n
FROM recuperados_por_documento r
UNION ALL
SELECT '2 · documentos con trozos que no están', row_number() OVER (ORDER BY f.name)::int, 0,
       '«' || f.name || '»: ' || f.no_colapsado || ' de ' || f.trozos || ' trozos de prosa no están ni con los espacios colapsados ('
       || f.no_literal || ' no están literales)'
FROM docs_que_fallan f
UNION ALL
SELECT '2 · documentos sin full_text', row_number() OVER (ORDER BY s.name)::int, 0,
       '«' || s.name || '»: ' || s.trozos || ' trozos en la generación activa'
FROM docs_sin_texto s
ORDER BY 1, 2, 3;
