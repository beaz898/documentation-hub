-- ============================================================================
-- SQL_CHG_18 · LAS ABSORBIDAS EN LA ÚLTIMA PASADA — SÓLO LECTURA (15/12/2026)
-- ⏳ PENDIENTE DE EJECUTAR (el gemelo de NOR-11 se ejecutó el 15/12/2026 a las 19:57; éste no hizo falta: en NOR-10 alias_por_arbitro y juntadas_por_variante salieron a 0). Sólo SELECT: no escribe, no borra, no cambia nada. Se sube con el código de las absorbidas
--    antes de ejecutarse, como SQL_CHG_17 con la fase 2.
-- ESTE FICHERO LEE NOR-10. Su gemelo, SQL_CHG_18_las_absorbidas_NOR-11.sql, sólo cambia el documento y esta cabecera.
-- PARA QUÉ (e del encargo del 15/12, tarde): desde este código, cuando una tarjeta SIN ID se junta con un id (por la
-- variante o por el árbitro), su tarjeta entera queda en `hallazgo.absorbidas` de la línea (`lib/analysis/absorbidas.ts`).
-- Esta consulta es su lector de auditoría: por cada absorbida de la última pasada, la tarjeta que se enseña y la
-- absorbida, con sus dos citas, quién la juntó (la variante o el árbitro) y cuándo. Los rótulos T1, T2… y H1, H2… son los
-- de SQL_CHG_17 (el mismo documento, la misma pasada, el mismo orden).
-- ⚠️ ENSEÑA TEXTO DEL CLIENTE (las citas): es para pegársela a Code, no para un registro.
-- ANTES DEL PUSH DE LAS ABSORBIDAS ninguna pasada las lleva, y el titular dice «0 absorbidas».
-- Probada en PGlite (claude/arneses/chg/sql-chg-18-las-absorbidas.test.ts); mutantes en mutantes-sql-chg-18.ts.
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
         'NOR-10'::text AS analizado,                                                      -- ← EL DOCUMENTO (lo único que cambia)
         16 AS tope                                                                        -- TOPE_DE_ABSORBIDAS (absorbidas.ts)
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
tarjetas AS (   -- sólo prosa, en el orden de SQL_CHG_17
  SELECT row_number() OVER (ORDER BY c.i)::int AS t, c.d->'hallazgo'->>'id' AS hid,
         coalesce(c.d->>'topic', '') AS titulo, coalesce(c.d->>'newDocSays', '') AS dice_a, coalesce(c.d->>'existingDocSays', '') AS dice_c,
         CASE WHEN jsonb_typeof(c.d->'hallazgo'->'alias') = 'array' THEN c.d->'hallazgo'->'alias' ELSE '[]'::jsonb END AS alias,
         CASE WHEN jsonb_typeof(c.d->'hallazgo'->'absorbidas') = 'array' THEN c.d->'hallazgo'->'absorbidas' ELSE '[]'::jsonb END AS absorbidas
  FROM todas c WHERE c.d->>'origen' IS DISTINCT FROM 'diff_tabular'
),
ids AS (   -- H1, H2… por la primera tarjeta en que aparece cada id (como SQL_CHG_17)
  SELECT hid, 'H' || row_number() OVER (ORDER BY min(t)) AS rotulo FROM tarjetas WHERE hid IS NOT NULL GROUP BY hid
),
absorbidas AS (
  SELECT t.t, x.k::int AS k, x.a->>'huella' AS huella, coalesce(x.a->>'cuando', '—') AS cuando,
         CASE WHEN x.a->>'regla' = 'variante' THEN 'la variante' ELSE 'el árbitro' END AS quien,
         coalesce(x.a->'tarjeta'->>'topic', '') AS titulo, coalesce(x.a->'tarjeta'->>'newDocSays', '') AS dice_a,
         coalesce(x.a->'tarjeta'->>'existingDocSays', '') AS dice_c,
         t.alias ? (x.a->>'huella') AS en_alias
  FROM tarjetas t CROSS JOIN LATERAL jsonb_array_elements(t.absorbidas) WITH ORDINALITY x(a, k)
),
arbitro AS (SELECT (SELECT pc->>'arbitro.encendido' FROM ultima) AS encendido),
contadores AS (
  SELECT k, (SELECT pc->>k FROM ultima) AS v, o
  FROM unnest(ARRAY['arbitro.encendido', 'arbitro.alias_por_arbitro', 'arbitro.juntadas_por_variante',
                    'arbitro.absorbidas_recortadas', 'arbitro.absorbidas_mas_anchas']) WITH ORDINALITY x(k, o)
),
control (orden, medida, ok) AS (
  SELECT 1, 'reloj de la base: ' || to_char(now() AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' Madrid', NULL::boolean
  UNION ALL SELECT 2, 'documento: ' || p.analizado || ' ' || (SELECT count(*) FROM ana_docs) || ' (tiene que ser uno)',
            (SELECT count(*) FROM ana_docs) = 1 AND EXISTS (SELECT 1 FROM ultima) FROM parametros p
  UNION ALL SELECT 3, 'absorbidas cuya huella no está en los alias de su tarjeta: ' || (SELECT count(*) FROM absorbidas WHERE NOT en_alias)
            || ' (ninguna; si falla, mirar arbitro.alias_recortados en SQL_CHG_17)',
            NOT EXISTS (SELECT 1 FROM absorbidas WHERE NOT en_alias)
  UNION ALL SELECT 4, 'tarjetas con más absorbidas que el tope (' || p.tope || '): '
            || (SELECT count(*) FROM tarjetas WHERE jsonb_array_length(absorbidas) > p.tope) || ' (ninguna)',
            NOT EXISTS (SELECT 1 FROM tarjetas WHERE jsonb_array_length(absorbidas) > p.tope) FROM parametros p
  UNION ALL SELECT 5, 'una misma huella dos veces en las absorbidas de una tarjeta: '
            || (SELECT count(*) FROM (SELECT t, huella FROM absorbidas GROUP BY t, huella HAVING count(*) > 1) z) || ' (ninguna)',
            NOT EXISTS (SELECT 1 FROM absorbidas GROUP BY t, huella HAVING count(*) > 1)
  UNION ALL SELECT 6, 'absorbidas en una pasada que no tiene el árbitro encendido: '
            || (SELECT count(*) FROM absorbidas WHERE (SELECT encendido FROM arbitro) IS DISTINCT FROM '1') || ' (apagado, la fase 1 no las escribe)',
            NOT EXISTS (SELECT 1 FROM absorbidas WHERE (SELECT encendido FROM arbitro) IS DISTINCT FROM '1')
),
falla AS (SELECT coalesce(bool_or(NOT ok), false) AS alguna FROM control)

SELECT bloque, o1, o2, texto FROM (
  SELECT '0 · titular' AS bloque, 0 AS o1, 0 AS o2,
         CASE WHEN f.alguna THEN '⚠️⚠️ UN CONTROL FALLA (bloque 3): LO QUE SIGUE NO ES UN RESULTADO · ' ELSE '' END
         || (SELECT linea FROM organizacion_leida) || ' · ' || p.analizado || ', LA ÚLTIMA PASADA: '
         || coalesce((SELECT to_char(created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') FROM ultima), 'NINGUNA') || ' · árbitro: '
         || CASE (SELECT encendido FROM arbitro) WHEN '1' THEN 'encendido' WHEN '0' THEN 'apagado' ELSE 'no consta' END || ' · '
         || (SELECT count(*) FROM tarjetas) || ' tarjetas · con absorbidas: ' || (SELECT count(*) FROM tarjetas WHERE jsonb_array_length(absorbidas) > 0)
         || ' · ' || (SELECT count(*) FROM absorbidas) || ' absorbidas (de la variante ' || (SELECT count(*) FROM absorbidas WHERE quien = 'la variante')
         || ', del árbitro ' || (SELECT count(*) FROM absorbidas WHERE quien = 'el árbitro') || ')' AS texto
  FROM parametros p, falla f
  UNION ALL
  SELECT '1 · absorbidas', a.t, a.k,
         'T' || a.t || ' · id ' || coalesce(i.rotulo, '¿sin id?') || ' · A' || a.k || ' · la juntó ' || a.quien || ' · ' || a.cuando
         || ' · ENSEÑA «' || t.titulo || '»: analizado «' || t.dice_a || '» · candidato «' || t.dice_c || '»'
         || ' · ABSORBIDA «' || a.titulo || '»: analizado «' || a.dice_a || '» · candidato «' || a.dice_c || '»'
         || ' · largo ' || (length(t.dice_a) + length(t.dice_c)) || ' frente a ' || (length(a.dice_a) + length(a.dice_c))
  FROM absorbidas a JOIN tarjetas t ON t.t = a.t LEFT JOIN ids i ON i.hid = t.hid
  UNION ALL
  SELECT '2 · contadores', c.o::int, 0, c.k || ' = ' || coalesce(c.v, '— (no va)') FROM contadores c
  UNION ALL
  SELECT '3 · controles', orden, 0, medida || ' · ' || CASE WHEN ok IS NULL THEN 'NO APLICA' WHEN ok THEN 'OK' ELSE '⚠️⚠️ FALLA' END FROM control
) z
ORDER BY bloque, o1, o2;
