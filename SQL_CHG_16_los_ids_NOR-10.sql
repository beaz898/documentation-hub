-- ============================================================================
-- SQL_CHG_16 · LOS IDS DE LAS TARJETAS DE LA ÚLTIMA PASADA — SÓLO LECTURA (13/12/2026)
-- ✅ EJECUTADA por el director el 14/12/2026 (reloj de la base 08:29 Madrid NOR-11 y 08:30 NOR-10), los dos gemelos. Sólo SELECT: no escribe, no borra, no cambia nada.
-- ESTE FICHERO LEE NOR-10. Su gemelo, SQL_CHG_16_los_ids_NOR-11.sql, sólo cambia el documento y esta cabecera.
-- PARA QUÉ (arquitecto, 13/12, fase 1 del identificador): ver, de la última pasada, cada tarjeta de prosa con su id,
-- quién lo decidió y cuántos alias lleva. Gemela de SQL_CHG_15: el mismo documento, la misma pasada, el mismo orden y los
-- mismos rótulos P1, P2…; los ids se rotulan H1, H2… por la primera tarjeta en que aparecen (el id entero va al final).
-- SÓLO TIENE SENTIDO DESPUÉS DEL PUSH DE LA FASE 1: antes, la última pasada no lleva `hallazgo` y el control 4 lo dice.
-- Los alias son huellas (16 hexadecimales), no texto: aquí sólo se cuentan.
-- Probada en PGlite (claude/arneses/chg/sql-chg-16-los-ids.test.ts); mutantes en mutantes-sql-chg-16.ts.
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
  SELECT ar.id, ar.created_at, ar.analysis AS a, coalesce(ar.pipeline_counters, ar.analysis->'pipelineCounters') AS pc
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
         coalesce(c.d->>'existingDocument', '¿sin candidato?') AS candidato, coalesce(c.d->>'topic', '') AS titulo,
         c.d->'hallazgo'->>'id' AS hid, coalesce(c.d->'hallazgo'->>'por', '—') AS por,
         CASE WHEN jsonb_typeof(c.d->'hallazgo'->'alias') = 'array' THEN jsonb_array_length(c.d->'hallazgo'->'alias') END AS n_alias
  FROM todas c WHERE c.d->>'origen' IS DISTINCT FROM 'diff_tabular'
),
problemas AS (   -- P1, P2… por la primera tarjeta en que aparece cada grupo (como SQL_CHG_15)
  SELECT grupo, 'P' || row_number() OVER (ORDER BY min(t)) AS rotulo, count(*) AS n
  FROM tarjetas WHERE grupo IS NOT NULL GROUP BY grupo
),
ids AS (   -- H1, H2… por la primera tarjeta en que aparece cada id
  SELECT hid, 'H' || row_number() OVER (ORDER BY min(t)) AS rotulo, count(*) AS n
  FROM tarjetas WHERE hid IS NOT NULL GROUP BY hid
),
con_rotulos AS (
  SELECT t.*, coalesce(p.rotulo, '¿sin problema?') AS problema, coalesce(p.n, 1) AS n_del_problema,
         coalesce(i.rotulo, '¿sin id?') AS h, coalesce(i.n, 0) AS n_del_id
  FROM tarjetas t LEFT JOIN problemas p ON p.grupo = t.grupo LEFT JOIN ids i ON i.hid = t.hid
),
contadores AS (   -- los de la fase 1, tal como los guardó la pasada (NULL si no van)
  SELECT k, (SELECT pc->>k FROM ultima) AS v, o
  FROM unnest(ARRAY['memoria.ids_nuevos', 'memoria.ids_por_cita_exacta', 'memoria.ids_por_regla', 'memoria.ids_cambio_por_edicion',
                    'memoria.ids_alias_recortados', 'memoria.ids_en_el_tope', 'memoria.ids_alias_en_dos',
                    'memoria.ids_lineas_de_mas', 'memoria.ids_lineas_de_menos', 'memoria.ids_fallo']) WITH ORDINALITY x(k, o)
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
  UNION ALL SELECT 4, 'tarjetas de prosa sin id: ' || (SELECT count(*) FROM tarjetas WHERE hid IS NULL)
            || ' (antes del push de la fase 1, todas; después, ninguna)', NOT EXISTS (SELECT 1 FROM tarjetas WHERE hid IS NULL)
  UNION ALL SELECT 5, 'ids que se enseñan en más de una tarjeta: ' || (SELECT count(*) FROM ids WHERE n > 1) || ' (cada id se enseña una vez)',
            NOT EXISTS (SELECT 1 FROM ids WHERE n > 1)
  UNION ALL SELECT 6, 'tarjetas con id y sin alias: ' || (SELECT count(*) FROM tarjetas WHERE hid IS NOT NULL AND coalesce(n_alias, 0) = 0)
            || ' (lleva, al menos, la huella de la que se enseña)', NOT EXISTS (SELECT 1 FROM tarjetas WHERE hid IS NOT NULL AND coalesce(n_alias, 0) = 0)
),
falla AS (SELECT coalesce(bool_or(NOT ok), false) AS alguna FROM control)

SELECT bloque, o1, o2, texto FROM (
  SELECT '0 · titular' AS bloque, 0 AS o1, 0 AS o2,
         CASE WHEN f.alguna THEN '⚠️⚠️ UN CONTROL FALLA (bloque 3): LO QUE SIGUE NO ES UN RESULTADO · ' ELSE '' END
         || (SELECT linea FROM organizacion_leida) || ' · ' || p.analizado || ', LA ÚLTIMA PASADA: '
         || coalesce((SELECT to_char(created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') FROM ultima), 'NINGUNA') || ' · '
         || (SELECT count(*) FROM tarjetas) || ' tarjetas en ' || (SELECT count(*) FROM problemas) || ' problemas · '
         || (SELECT count(*) FROM ids) || ' ids · alias en total: ' || coalesce((SELECT sum(n_alias) FROM tarjetas), 0)
         || ' · el que más: ' || coalesce((SELECT max(n_alias)::text FROM tarjetas), '—') AS texto
  FROM parametros p, falla f
  UNION ALL
  SELECT '1 · tarjetas', c.t, 0,
         'T' || c.t || ' · ' || CASE WHEN c.recordada THEN 'recordada' ELSE 'del juez' END
         || ' · problema ' || c.problema || ' (de ' || c.n_del_problema || ') · id ' || c.h || ' · por ' || c.por
         || ' · alias ' || coalesce(c.n_alias::text, '—') || ' · candidato ' || c.candidato || ' · TÍTULO «' || c.titulo || '»'
         || ' · id entero ' || coalesce(c.hid, '—')
  FROM con_rotulos c
  UNION ALL
  SELECT '2 · contadores', c.o::int, 0, c.k || ' = ' || coalesce(c.v, '— (no va)') FROM contadores c
  UNION ALL
  SELECT '3 · controles', orden, 0, medida || ' · ' || CASE WHEN ok IS NULL THEN 'NO APLICA' WHEN ok THEN 'OK' ELSE '⚠️⚠️ FALLA' END FROM control
) z
ORDER BY bloque, o1, o2;
