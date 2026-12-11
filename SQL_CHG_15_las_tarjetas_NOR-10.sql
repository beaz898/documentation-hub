-- ============================================================================
-- SQL_CHG_15 · LAS TARJETAS DE LA ÚLTIMA PASADA, CON TODO LO QUE GUARDAN — SÓLO LECTURA (11/12/2026)
-- ✅ EJECUTADA por el director el 11/12/2026 (reloj de la base 13:08 Madrid), los dos gemelos. Sólo SELECT: no escribe, no borra, no cambia nada.
-- ESTE FICHERO LEE NOR-10. Su gemelo, SQL_CHG_15_las_tarjetas_NOR-11.sql, sólo cambia el documento y esta cabecera.
-- PARA QUÉ (arquitecto, 11/12, fase 0 del árbitro): que el arquitecto prepare los pares del examen con lo que de verdad guarda
-- cada tarjeta, y MEDIR cuánto ocupa lo que se le mandaría al árbitro. Mide CARACTERES, no tokens: los dará la API en el examen.
-- ⚠️ EL ENCARGO PEDÍA «la explicación (description)», Y UNA CONTRADICCIÓN NO TIENE: el juez devuelve topic, newDocSays,
-- existingDocSays, severity y, a veces, conflictoNormativo (`llm-boundary.ts`); `description` es de los SOLAPAMIENTOS. La dio
-- por existente el plan del árbitro de Code (11/12) sin abrir el tipo. Por eso esta consulta enseña TODAS LAS CLAVES guardadas
-- en cada tarjeta, cuenta las que tienen `description` y mide lo que sí hay: título y citas.
-- QUÉ LEE: el rápido MÁS RECIENTE del analizado (por `document_id`), y sus contradicciones de prosa en el orden guardado
-- (las filas de tabla no van al árbitro). Por cada una: si es del juez o recordada (`memoria.encontradaPorElJuez`), su
-- problema (`grupo.id`, rotulado P1, P2… por la primera tarjeta en que aparece), su candidato, severity, conflictoNormativo,
-- confirmedBy, el texto TAL CUAL y la lista de claves guardadas.
-- PREDICCIÓN DE CODE, ANTES DE EJECUTAR: si no ha habido otro rápido desde el 10/12, NOR-11 da las 16 tarjetas en 6 problemas
-- de SQL_CHG_14 (10/12, 20:39) y NOR-10 las 16 en 10 (10/12, 20:41); y en las dos, 0 tarjetas con `description`.
-- Probada en PGlite (claude/arneses/chg/sql-chg-15-las-tarjetas.test.ts); mutantes en mutantes-sql-chg-15.ts.
-- ============================================================================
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
         'NOR-10'::text AS analizado                                                       -- ← EL DOCUMENTO (lo único que cambia)
),
ana_docs AS (   -- el analizado por su prefijo, con la guarda del dígito (NOR-1 no coge NOR-10)
  SELECT d.id::text AS id FROM public.documents d, parametros p
  WHERE d.org_id::text = p.org AND d.name ~ ('^' || p.analizado || '([^0-9]|$)')
),
ana AS (SELECT CASE WHEN count(*) = 1 THEN min(id) END AS id FROM ana_docs),
ultima AS (   -- el rápido más reciente del analizado
  SELECT ar.id, ar.created_at, ar.analysis AS a
  FROM public.analysis_results ar, parametros p
  WHERE ar.org_id::text = p.org AND ar.analysis_type = 'quick' AND ar.document_id::text = (SELECT id FROM ana)
  ORDER BY ar.created_at DESC, ar.id DESC LIMIT 1
),
todas AS (
  SELECT x.i, x.d FROM ultima u
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(u.a->'discrepancies') = 'array' THEN u.a->'discrepancies' ELSE '[]'::jsonb END)
       WITH ORDINALITY x(d, i)
),
tarjetas AS (   -- sólo prosa
  SELECT row_number() OVER (ORDER BY c.i)::int AS t, c.d->'grupo'->>'id' AS grupo,
         coalesce(c.d->'memoria'->'encontradaPorElJuez' = 'false'::jsonb, false) AS recordada,
         coalesce(c.d->>'confidence' = 'posible', false) AS posible,
         coalesce(c.d->>'existingDocument', '¿sin candidato?') AS candidato,
         coalesce(c.d->>'topic', '') AS titulo, coalesce(c.d->>'newDocSays', '') AS cita_n, coalesce(c.d->>'existingDocSays', '') AS cita_e,
         coalesce(c.d->>'severity', '—') AS severidad, coalesce(c.d->>'conflictoNormativo', '—') AS conflicto,
         coalesce(c.d->>'confirmedBy', '—') AS confirmada, c.d ? 'description' AS con_description,
         (SELECT string_agg(k, ', ' ORDER BY k) FROM jsonb_object_keys(c.d) k) AS claves
  FROM todas c WHERE c.d->>'origen' IS DISTINCT FROM 'diff_tabular'
),
problemas AS (   -- P1, P2… por la primera tarjeta en que aparece cada grupo
  SELECT grupo, 'P' || row_number() OVER (ORDER BY min(t)) AS rotulo, count(*) AS n
  FROM tarjetas WHERE grupo IS NOT NULL GROUP BY grupo
),
con_problema AS (
  SELECT t.*, coalesce(p.rotulo, '¿sin problema?') AS rotulo, coalesce(p.n, 1) AS n_del_problema,
         char_length(t.titulo) + char_length(t.cita_n) + char_length(t.cita_e) AS total
  FROM tarjetas t LEFT JOIN problemas p ON p.grupo = t.grupo
),
tamanos AS (   -- las cuentas, sobre todas y sobre las que están en un problema de más de una
  SELECT a.ambito, a.o, count(c.t) AS n, coalesce(sum(char_length(c.titulo)), 0) AS titulos,
         coalesce(sum(char_length(c.cita_n) + char_length(c.cita_e)), 0) AS citas, coalesce(sum(c.total), 0) AS total, max(c.total) AS mayor
  FROM (VALUES (1, 'todas las tarjetas', false), (2, 'las que están en un problema de más de una', true)) a(o, ambito, solo_grupos)
  LEFT JOIN con_problema c ON NOT a.solo_grupos OR c.n_del_problema > 1
  GROUP BY a.ambito, a.o
),
control (orden, medida, ok) AS (
  SELECT 1, 'reloj de la base: ' || to_char(now() AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' Madrid', NULL::boolean
  UNION ALL SELECT 2, 'documento: ' || p.analizado || ' ' || (SELECT count(*) FROM ana_docs) || ' (tiene que ser uno) · rápidos suyos: '
            || (SELECT count(*) FROM public.analysis_results ar WHERE ar.org_id::text = p.org AND ar.analysis_type = 'quick'
                AND ar.document_id::text = (SELECT id FROM ana)) || ' (se usa el más reciente)',
            (SELECT count(*) FROM ana_docs) = 1 AND EXISTS (SELECT 1 FROM ultima) FROM parametros p
  UNION ALL SELECT 3, 'contradicciones guardadas en esa pasada: ' || (SELECT count(*) FROM todas) || ' · de tabla: '
            || (SELECT count(*) FROM todas WHERE d->>'origen' = 'diff_tabular') || ' · de prosa, leídas aquí: ' || (SELECT count(*) FROM tarjetas),
            (SELECT count(*) FROM todas) = (SELECT count(*) FROM todas WHERE d->>'origen' = 'diff_tabular') + (SELECT count(*) FROM tarjetas)
  UNION ALL SELECT 4, 'tarjetas sin problema guardado: ' || (SELECT count(*) FROM tarjetas WHERE grupo IS NULL),
            NOT EXISTS (SELECT 1 FROM tarjetas WHERE grupo IS NULL)
  UNION ALL SELECT 5, 'tarjetas con description: ' || (SELECT count(*) FROM tarjetas WHERE con_description)
            || ' · «posibles» (la memoria no las recuerda): ' || (SELECT count(*) FROM tarjetas WHERE posible), NULL::boolean
  UNION ALL SELECT 6, 'LAS CUENTAS CUADRAN: la suma de los totales por tarjeta (' || coalesce((SELECT sum(total) FROM con_problema), 0)
            || ') es títulos más citas de todas (' || (SELECT titulos + citas FROM tamanos WHERE o = 1) || ')',
            coalesce((SELECT sum(total) FROM con_problema), 0) = (SELECT titulos + citas FROM tamanos WHERE o = 1)
),
falla AS (SELECT coalesce(bool_or(NOT ok), false) AS alguna FROM control)

SELECT bloque, o1, o2, texto FROM (
  SELECT '0 · titular' AS bloque, 0 AS o1, 0 AS o2,
         CASE WHEN f.alguna THEN '⚠️⚠️ UN CONTROL FALLA (bloque 3): LO QUE SIGUE NO ES UN RESULTADO · ' ELSE '' END
         || (SELECT linea FROM organizacion_leida) || ' · ' || p.analizado || ', LA ÚLTIMA PASADA: '
         || coalesce((SELECT to_char(created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') FROM ultima), 'NINGUNA') || ' · '
         || (SELECT count(*) FROM tarjetas) || ' tarjetas (' || (SELECT count(*) FROM tarjetas WHERE NOT recordada) || ' del juez, '
         || (SELECT count(*) FROM tarjetas WHERE recordada) || ' recordadas) en ' || (SELECT count(*) FROM problemas)
         || ' problemas · en un problema de más de una: ' || (SELECT count(*) FROM con_problema WHERE n_del_problema > 1) AS texto
  FROM parametros p, falla f
  UNION ALL
  SELECT '1 · tarjetas', c.t, 0,
         'T' || c.t || ' · ' || CASE WHEN c.recordada THEN 'recordada' ELSE 'del juez' END || CASE WHEN c.posible THEN ' · POSIBLE' ELSE '' END
         || ' · problema ' || c.rotulo || ' (de ' || c.n_del_problema || ') · candidato ' || c.candidato
         || ' · caracteres: título ' || char_length(c.titulo) || ', analizado ' || char_length(c.cita_n) || ', candidato ' || char_length(c.cita_e)
         || ' (total ' || c.total || ') · severity ' || c.severidad || ' · conflictoNormativo ' || c.conflicto || ' · confirmedBy ' || c.confirmada
         || ' · TÍTULO «' || c.titulo || '» · ANALIZADO «' || c.cita_n || '» · CANDIDATO «' || c.cita_e || '» · CLAVES: ' || coalesce(c.claves, '—')
  FROM con_problema c
  UNION ALL
  SELECT '2 · tamaños', t.o, 0,
         t.ambito || ': ' || t.n || ' tarjetas · títulos ' || t.titulos || ' caracteres · citas ' || t.citas || ' · en total ' || t.total
         || ' (la tarjeta mayor, ' || coalesce(t.mayor::text, '—') || ')'
  FROM tamanos t
  UNION ALL
  SELECT '3 · controles', orden, 0, medida || ' · ' || CASE WHEN ok IS NULL THEN 'NO APLICA' WHEN ok THEN 'OK' ELSE '⚠️⚠️ FALLA' END FROM control
) z
ORDER BY bloque, o1, o2;
