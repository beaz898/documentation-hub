-- ============================================================================
-- SQL_CHG_09 · ¿ESTÁN LAS CITAS PUBLICADAS EN EL full_text DE SU DOCUMENTO? — SÓLO LECTURA (06/12/2026)
-- ✅ EJECUTADA (director; salida recibida por Code el 06/12/2026, 22:50). Salida literal y lectura en
-- claude/Predicciones_34_Conflicto_Normativo.md, «SALIDA DE SQL_CHG_09»: A, 142 de 142 en full_text; B, 160 de 2.272
-- fuera, las 160 filas de Excel pintadas sin el nombre de la columna.
-- Sólo SELECT: no escribe, no borra, no cambia nada. Cero créditos, ningún modelo.
--
-- PARA QUÉ: el paso 2 del plan de los descartes por tramo (guardar dónde está cada cita publicada) espera a esta medida
-- (director, 06/12). SQL_CHG_08 enseñó que `subdivideSection` (lib/chunking.ts:464-474) pega el título de la sección
-- delante de cada pedazo de una sección partida, y el juez lee esos trozos: una cita que coja el título y el arranque
-- del cuerpo pasa la puerta de citas y no está en el texto del documento. Si aquí sale cero fuera de `full_text`, el
-- paso 2 busca en el texto del documento sin más; si no, se le enseñan al director las opciones antes de escribir.
--
-- QUÉ CUENTA: cada LADO de cada cita publicada (el del analizado y el del candidato), en una de estas casillas:
--   · en full_text ............ está en el `full_text` del documento de su lado;
--   · sólo en un trozo ........ no está en `full_text` y sí en algún trozo de la generación activa de ese documento.
--     Como el cuerpo de cada trozo está en `full_text` salvo espacios (que la normalización iguala), una cita así tiene
--     que cruzar lo que el troceador añade: el título pegado. Es la lectura; la lista enseña cada una para comprobarlo;
--   · en ninguno .............. ni en `full_text` ni en ningún trozo activo: una frase que el usuario editó en el modal
--     (el texto del editor no se guarda), una versión anterior del documento, o un fallo de la puerta;
--   · documento sin full_text, documento que ya no está (borrado, o de otra organización), cita vacía: aparte.
-- Las casillas se cuentan en ese orden y cada lado cae en UNA.
--
-- LO PUBLICADO: contradicciones (`discrepancies`), inconsistencias menores (`minorInconsistencies`) y puntos de
-- solapamiento (`overlaps[].puntos[]`, `citaNuevo`/`citaExistente`), cada uno con su casilla. Una contradicción con
-- `origen = 'diff_tabular'` va como «contradicción tabular», aparte: sus citas son filas renderizadas, no prosa. Una
-- tarjeta de solapamiento sin `puntos` no tiene citas y no cuenta. El analizado es `analysis_results.document_id`; el
-- candidato, el `existingDocumentId` del hallazgo.
--
-- DOS UNIVERSOS, cada uno con lo suyo:
--   · A · LAS NUEVE PASADAS de SQL_CHG_03/05/07 (huella 5734d0b9869a11a4, esfuerzo 'medium'), elegidas con el criterio de
--     SQL_CHG_07 copiado tal cual, y como allí sólo lo publicado contra el candidato CLI-12. Control: los pares de
--     contradicción y de solapamiento tienen que ser los de SQL_CHG_07 (41 y 30, salida del 05/12).
--   · B · TODO LO PUBLICADO EN LA ORGANIZACIÓN: cada fila de `analysis_results`, de cualquier tipo de análisis.
--
-- LA NORMALIZACIÓN ES LA DE LA PUERTA DE CITAS, `normalize()` (lib/analysis/normalize-core.mjs:81-87), que es la que
-- usará `ubicarCita` en el paso 2, y NO la de SQL_CHG_07, que además quita las tildes. En SQL, en el mismo orden:
-- minúsculas; fuera . , ; : ! ? " ' « » ( ) [ ] { } - — – … * _ # ` ~ ; cada racha de espacio en blanco, uno; sin
-- espacios en los bordes. Diferencias declaradas: (1) `lower()` depende del locale de la base, así que las siete
-- mayúsculas del español (ÁÉÍÓÚÜÑ) se pasan a minúscula a mano antes; otra mayúscula fuera del ASCII podría quedarse
-- sin bajar (latente: el corpus es español); (2) el espacio en blanco de JavaScript se escribe con sus puntos de código
-- (los de `\s` más U+00A0, U+1680, U+2000-200A, U+2028, U+2029, U+202F, U+205F, U+3000 y U+FEFF).
--
-- ✅ PROBADA EN PGLITE (claude/arneses/chg/sql-chg-09-citas.test.ts), con las cuentas a mano: una cita en full_text, otra
-- que cruza el título pegado, una editada, una con mayúsculas acentuadas y signos que sí está, una sin la tilde que no
-- está, una vacía, un documento sin full_text, uno borrado, un trozo de la generación vieja que no cuenta, la cita de un
-- documento que está en el trozo de OTRO y no cuenta, una tarjeta sin puntos, una contradicción tabular, una pasada de
-- otro esfuerzo y otra organización. Sólo con el arnés, sin mutantes ni suite: consulta de medida de sólo lectura
-- (director, 04/12). Aun así se comprobó fuera del repositorio que cada caso decide, quitando su pieza: 8 de 9 dan rojo.
-- LATENTE: bajar a mano ÁÉÍÓÚÜÑ. En PGlite `lower()` ya las baja y el arnés no lo distingue; decide sólo si la base de
-- producción tiene un locale cuyo `lower()` no las baje.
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
parametros AS (
  SELECT (SELECT org FROM resolucion) AS org,
         'NOR-10'::text AS analizado,               -- ← el documento ANALIZADO de las pasadas (prefijo)
         'CLI-12'::text AS candidato,               -- ← el CANDIDATO (prefijo)
         '5734d0b9869a11a4'::text AS huella,        -- ← la HUELLA DEL PROMPT de las pasadas (las de SQL_CHG_03)
         'medium'::text AS esfuerzo,                -- ← el ESFUERZO del juez de las pasadas
         9 AS esperado,                             -- ← cuántas pasadas tienen que salir
         41 AS ref_contradicciones,                 -- ← pares de contradicción publicados en ellas (SQL_CHG_07, 05/12)…
         30 AS ref_solapamientos                    -- ← …y puntos de solapamiento
),
-- ── A · LAS NUEVE PASADAS: el criterio de SQL_CHG_07, copiado sin cambios ──
cand_docs AS (   -- el candidato por su prefijo, con la guarda del dígito (CLI-1 no coge CLI-12)
  SELECT d.id::text AS id FROM public.documents d, parametros p
  WHERE d.org_id::text = p.org AND d.name ~ ('^' || p.candidato || '([^0-9]|$)')
),
cand AS (SELECT CASE WHEN count(*) = 1 THEN min(id) END AS id FROM cand_docs),
con_huella AS (   -- los rápidos del analizado con ESA huella en su pareja con el candidato, y el esfuerzo de su juez
  SELECT ar.id, ar.created_at, ar.document_id::text AS doc, ar.analysis AS a,
         (SELECT string_agg(DISTINCT x.r->'parametros'->>'esfuerzo', ', ')
          FROM jsonb_array_elements(CASE WHEN jsonb_typeof(ar.analysis->'llamadasAlModelo'->'peticiones') = 'array'
                                         THEN ar.analysis->'llamadasAlModelo'->'peticiones' ELSE '[]'::jsonb END) x(r)
          WHERE x.r->>'etapa' = 'juez') AS esfuerzo
  FROM public.analysis_results ar, parametros p, cand c
  WHERE ar.org_id::text = p.org AND ar.analysis_type = 'quick'
    AND ar.document_name ~ ('^' || p.analizado || '([^0-9]|$)')
    AND ar.analysis->'lecturaDeLasParejas' @> jsonb_build_array(jsonb_build_object('documentId', c.id, 'huellaDelPrompt', p.huella))
),
pasadas AS (
  SELECT h.id, h.created_at, h.doc, h.a
  FROM con_huella h, parametros p
  WHERE h.esfuerzo = p.esfuerzo
),
-- ── LOS DOS UNIVERSOS ──
universo AS (
  SELECT 'A'::text AS u, pa.id::text AS analisis, pa.created_at, pa.doc, pa.a, (SELECT id FROM cand) AS solo_candidato
  FROM pasadas pa
  UNION ALL
  SELECT 'B', ar.id::text, ar.created_at, ar.document_id::text, ar.analysis, NULL
  FROM public.analysis_results ar, parametros p
  WHERE ar.org_id::text = p.org
),
-- ── LO PUBLICADO, una fila por hallazgo con sus dos citas ──
hallazgos AS (
  SELECT un.u, un.analisis, un.created_at, un.doc,
         CASE WHEN x.d->>'origen' = 'diff_tabular' THEN 'contradicción tabular' ELSE 'contradicción' END AS tipo,
         x.d->>'existingDocumentId' AS cand, x.d->>'newDocSays' AS cita_n, x.d->>'existingDocSays' AS cita_e
  FROM universo un
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(un.a->'discrepancies') = 'array' THEN un.a->'discrepancies' ELSE '[]'::jsonb END) x(d)
  WHERE un.solo_candidato IS NULL OR x.d->>'existingDocumentId' = un.solo_candidato
  UNION ALL
  SELECT un.u, un.analisis, un.created_at, un.doc,
         CASE WHEN x.d->>'origen' = 'diff_tabular' THEN 'contradicción tabular' ELSE 'inconsistencia menor' END,
         x.d->>'existingDocumentId', x.d->>'newDocSays', x.d->>'existingDocSays'
  FROM universo un
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(un.a->'minorInconsistencies') = 'array' THEN un.a->'minorInconsistencies' ELSE '[]'::jsonb END) x(d)
  WHERE un.solo_candidato IS NULL OR x.d->>'existingDocumentId' = un.solo_candidato
  UNION ALL
  SELECT un.u, un.analisis, un.created_at, un.doc, 'solapamiento', o.t->>'existingDocumentId', pu.p->>'citaNuevo', pu.p->>'citaExistente'
  FROM universo un
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(un.a->'overlaps') = 'array' THEN un.a->'overlaps' ELSE '[]'::jsonb END) o(t)
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(o.t->'puntos') = 'array' THEN o.t->'puntos' ELSE '[]'::jsonb END) pu(p)
  WHERE un.solo_candidato IS NULL OR o.t->>'existingDocumentId' = un.solo_candidato
),
lados AS (   -- cada lado de cada cita, con la cita normalizada como `normalize()` (ver la cabecera)
  SELECT h.u, h.analisis, h.created_at, h.tipo, l.lado, l.doc, l.cita,
         btrim(regexp_replace(translate(lower(translate(coalesce(l.cita, ''), 'ÁÉÍÓÚÜÑ', 'áéíóúüñ')), '.,;:!?"''«»()[]{}-—–…*_#`~', ''),
                              '[\s\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]+', ' ', 'g'), ' ') AS q
  FROM hallazgos h
  CROSS JOIN LATERAL (VALUES ('analizado', h.doc, h.cita_n), ('candidato', h.cand, h.cita_e)) l(lado, doc, cita)
),
docs AS (   -- los documentos de la organización, con su full_text normalizado igual
  SELECT d.id::text AS id, d.name, d.active_generation,
         CASE WHEN d.full_text IS NOT NULL AND d.full_text <> '' THEN
           btrim(regexp_replace(translate(lower(translate(d.full_text, 'ÁÉÍÓÚÜÑ', 'áéíóúüñ')), '.,;:!?"''«»()[]{}-—–…*_#`~', ''),
                                '[\s\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]+', ' ', 'g'), ' ') END AS ft
  FROM public.documents d, parametros p
  WHERE d.org_id::text = p.org
),
trozos AS (   -- los trozos de la GENERACIÓN ACTIVA, de cualquier tipo, normalizados igual
  SELECT d.id AS doc, ch.chunk_index,
         btrim(regexp_replace(translate(lower(translate(coalesce(ch.text, ''), 'ÁÉÍÓÚÜÑ', 'áéíóúüñ')), '.,;:!?"''«»()[]{}-—–…*_#`~', ''),
                              '[\s\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]+', ' ', 'g'), ' ') AS t
  FROM docs d JOIN public.document_chunks ch ON ch.document_id::text = d.id AND ch.generation = d.active_generation
),
clasificados AS (
  SELECT l.*, d.name,
         CASE WHEN l.q = '' THEN '6 · cita vacía'
              WHEN d.id IS NULL THEN '5 · documento que ya no está'
              WHEN d.ft IS NULL THEN '4 · documento sin full_text'
              WHEN strpos(d.ft, l.q) > 0 THEN '1 · en full_text'
              WHEN EXISTS (SELECT 1 FROM trozos t WHERE t.doc = d.id AND strpos(t.t, l.q) > 0) THEN '2 · sólo en un trozo'
              ELSE '3 · en ninguno' END AS casilla,
         (SELECT string_agg(t.chunk_index::text, ', ' ORDER BY t.chunk_index) FROM trozos t
          WHERE d.id IS NOT NULL AND l.q <> '' AND t.doc = d.id AND strpos(t.t, l.q) > 0) AS en_trozos
  FROM lados l LEFT JOIN docs d ON d.id = l.doc
),
casillas AS (SELECT * FROM (VALUES ('1 · en full_text'), ('2 · sólo en un trozo'), ('3 · en ninguno'), ('4 · documento sin full_text'),
                                   ('5 · documento que ya no está'), ('6 · cita vacía')) v(casilla)),
universos AS (SELECT * FROM (VALUES ('A'), ('B')) v(u)),
por_casilla AS (   -- cada universo × casilla, también las vacías: un cero se escribe
  SELECT un.u, ca.casilla, count(c.u) AS n
  FROM universos un CROSS JOIN casillas ca LEFT JOIN clasificados c ON c.u = un.u AND c.casilla = ca.casilla
  GROUP BY un.u, ca.casilla
),
resumen AS (
  SELECT un.u,
         (SELECT count(DISTINCT c.analisis) FROM clasificados c WHERE c.u = un.u) AS analisis_con_citas,
         (SELECT count(*) FROM universo x WHERE x.u = un.u) AS analisis,
         (SELECT to_char(min(x.created_at) AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY') || ' al '
                 || to_char(max(x.created_at) AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY') FROM universo x WHERE x.u = un.u) AS fechas,
         (SELECT count(*) FROM clasificados c WHERE c.u = un.u) AS lados,
         (SELECT string_agg(pc.casilla || ': ' || pc.n, ' · ' ORDER BY pc.casilla) FROM por_casilla pc WHERE pc.u = un.u) AS reparto
  FROM universos un
),
por_tipo_y_lado AS (
  SELECT c.u, c.tipo, c.lado, count(*) AS n,
         count(*) FILTER (WHERE c.casilla = '1 · en full_text') AS c1,
         count(*) FILTER (WHERE c.casilla = '2 · sólo en un trozo') AS c2,
         count(*) FILTER (WHERE c.casilla = '3 · en ninguno') AS c3,
         count(*) FILTER (WHERE c.casilla >= '4') AS c4   -- ⚠️ no `> '3'`: «3 · en ninguno» es mayor que «3»
  FROM clasificados c GROUP BY c.u, c.tipo, c.lado
),
fuera AS (   -- las que no están en full_text, enteras: una fila por lado, documento, cita y casilla
  SELECT c.u, c.casilla, c.lado, c.doc, coalesce(c.name, '(no está)') AS name, c.cita, c.en_trozos,
         string_agg(DISTINCT c.tipo, ', ') AS tipos, count(*) AS veces, count(DISTINCT c.analisis) AS en_analisis,
         to_char(min(c.created_at) AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY') AS desde,
         to_char(max(c.created_at) AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY') AS hasta
  FROM clasificados c
  WHERE c.casilla <> '1 · en full_text'
  GROUP BY c.u, c.casilla, c.lado, c.doc, c.name, c.cita, c.en_trozos
),
controles AS (
  SELECT 1 AS orden, 'pasadas de A: ' || (SELECT count(*) FROM pasadas) || ' · esperadas: ' || p.esperado AS medida,
         (SELECT count(*) FROM pasadas) = p.esperado AS ok
  FROM parametros p
  UNION ALL
  SELECT 2, 'pares de contradicción publicados en A: ' || (SELECT count(*) FROM hallazgos WHERE u = 'A' AND tipo = 'contradicción')
            || ' (SQL_CHG_07: ' || p.ref_contradicciones || ') · puntos de solapamiento: '
            || (SELECT count(*) FROM hallazgos WHERE u = 'A' AND tipo = 'solapamiento') || ' (SQL_CHG_07: ' || p.ref_solapamientos || ')',
         (SELECT count(*) FROM hallazgos WHERE u = 'A' AND tipo = 'contradicción') = p.ref_contradicciones
         AND (SELECT count(*) FROM hallazgos WHERE u = 'A' AND tipo = 'solapamiento') = p.ref_solapamientos
  FROM parametros p
  UNION ALL
  SELECT 3, 'candidato ' || p.candidato || ' en la organización: ' || (SELECT count(*) FROM cand_docs) || ' (tiene que ser uno)',
         (SELECT count(*) FROM cand_docs) = 1
  FROM parametros p
)

-- ── LA SALIDA ──
SELECT '0 · titular' AS bloque, 0 AS o1, 0 AS o2, linea AS texto FROM organizacion_leida
UNION ALL
SELECT '0 · titular', CASE r.u WHEN 'A' THEN 1 ELSE 2 END, 0,
       CASE r.u WHEN 'A' THEN 'A · LAS NUEVE PASADAS (' || p.analizado || ' ↔ ' || p.candidato || ', esfuerzo «' || p.esfuerzo || '»)'
                         ELSE 'B · TODO LO PUBLICADO EN LA ORGANIZACIÓN' END
       || ' · ' || r.analisis_con_citas || ' análisis con citas, de ' || r.analisis || coalesce(' (del ' || r.fechas || ')', '')
       || ' · LADOS DE CITA: ' || r.lados || ' · ' || r.reparto
FROM resumen r, parametros p
UNION ALL
SELECT CASE t.u WHEN 'A' THEN '1 · A por tipo y lado' ELSE '2 · B por tipo y lado' END,
       row_number() OVER (PARTITION BY t.u ORDER BY t.tipo, t.lado)::int, 0,
       t.tipo || ' · ' || t.lado || ': ' || t.n || ' lados · en full_text ' || t.c1 || ' · sólo en un trozo ' || t.c2
       || ' · en ninguno ' || t.c3 || CASE WHEN t.c4 > 0 THEN ' · sin full_text, documento que no está o cita vacía ' || t.c4 ELSE '' END
FROM por_tipo_y_lado t
UNION ALL
SELECT CASE f.u WHEN 'A' THEN '3 · A fuera de full_text' ELSE '4 · B fuera de full_text' END,
       dense_rank() OVER (PARTITION BY f.u ORDER BY f.casilla)::int,
       row_number() OVER (PARTITION BY f.u, f.casilla ORDER BY f.name, f.doc, f.lado, f.cita)::int,
       f.casilla || ' · lado ' || f.lado || ' · «' || f.name || '» · ' || coalesce(left(f.doc, 8), 'sin id')
       || coalesce(' · está en el trozo ' || f.en_trozos, '')
       || ' · ' || f.tipos || ' · publicada ' || f.veces || CASE WHEN f.veces = 1 THEN ' vez' ELSE ' veces' END
       || ' en ' || f.en_analisis || ' análisis (del ' || f.desde || ' al ' || f.hasta || ') · «' || coalesce(f.cita, '') || '»'
FROM fuera f
UNION ALL
SELECT '5 · controles', c.orden, 0, c.medida || ' · ' || CASE WHEN c.ok THEN 'OK' ELSE '⚠️⚠️ FALLA' END
FROM controles c
ORDER BY 1, 2, 3;
