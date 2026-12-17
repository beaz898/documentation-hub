-- ============================================================================
-- SQL_CHG_17 · EL ÁRBITRO EN LA ÚLTIMA PASADA — SÓLO LECTURA (14/12/2026)
-- ✅ Ejecutada otra vez por el director el 17/12/2026 (reloj de la base 15:16) sobre el rápido de NOR-11 de las 15:16, con la criba en sombra encendida.
-- ✅ ESTA VERSIÓN (las absorbidas y la regla por todas las tarjetas, 15/12/2026): EJECUTADA por el director el 15/12/2026 (reloj de la base 19:56 en NOR-11 y 19:59 en NOR-10). Sólo añade tres
--    contadores al bloque 2, `arbitro.absorbidas_recortadas`, `arbitro.absorbidas_mas_anchas` y `arbitro.variante_ambigua`.
--    La anterior (la variante por regla, 14/12, 19:50) la
--    ejecutó el director el 15/12/2026 (reloj de la base 08:26 Madrid en NOR-11 y 08:27 en NOR-10); la primera, el 14/12
--    (18:30).
-- Sólo SELECT: no escribe, no borra, no cambia nada. Se subió con el código de la fase 2 antes de
-- ejecutarse (director, 14/12, 16:45).
-- ESTE FICHERO LEE NOR-11. Su gemelo, SQL_CHG_17_el_arbitro_NOR-10.sql, sólo cambia el documento y esta cabecera.
-- PARA QUÉ (fase 2 del identificador): ver, de la última pasada, cada tarjeta de prosa con su id, quién lo decidió
-- (`reglas` o `arbitro`), cuántos ids lleva juntados y cuántos distintos tiene apuntados; y los contadores `arbitro.*`
-- de esa pasada. Gemela de SQL_CHG_16: el mismo documento, la misma pasada, el mismo orden y los mismos rótulos P1, P2…
-- y H1, H2…
-- ANTES DEL PUSH DE LA FASE 2 la pasada no lleva `arbitro.encendido` y el titular dice «árbitro: no consta».
-- Los alias, los juntados y los distintos son ids y huellas, no texto: aquí sólo se cuentan.
-- EL CONTROL 9 (la marca): en una pasada ENCENDIDA, una tarjeta con un juntado del ÁRBITRO (no de la variante) sale
-- `por reglas`. Es el defecto de la comprobación e) de las 19:17: lo ya juntado se volvía a juntar y salía por reglas. La
-- pasada de las 19:17 de NOR-11 lo tiene, así que sobre ella el 9 FALLA, y es lo esperado; con el arreglo, la siguiente no.
-- Lo juntado por la variante sale `por reglas` con razón, y no cuenta.
-- Probada en PGlite (claude/arneses/chg/sql-chg-17-el-arbitro.test.ts); mutantes en mutantes-sql-chg-17.ts.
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
         'NOR-11'::text AS analizado,                                                      -- ← EL DOCUMENTO (lo único que cambia)
         'fc534aeb699ed4ea'::text AS huella_de_la_pregunta                                 -- HUELLA_DE_LA_PREGUNTA (enunciado-del-arbitro.ts)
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
         c.d->'hallazgo'->>'id' AS hid, coalesce(c.d->'hallazgo'->>'por', '—') AS por, c.d->'hallazgo'->>'enunciado' AS enunciado,
         CASE WHEN jsonb_typeof(c.d->'hallazgo'->'alias') = 'array' THEN jsonb_array_length(c.d->'hallazgo'->'alias') END AS n_alias,
         CASE WHEN jsonb_typeof(c.d->'hallazgo'->'juntados') = 'array' THEN jsonb_array_length(c.d->'hallazgo'->'juntados') ELSE 0 END AS n_juntados,
         CASE WHEN jsonb_typeof(c.d->'hallazgo'->'distintos') = 'array' THEN jsonb_array_length(c.d->'hallazgo'->'distintos') ELSE 0 END AS n_distintos,
         CASE WHEN jsonb_typeof(c.d->'hallazgo'->'juntados') = 'array' THEN c.d->'hallazgo'->'juntados' ELSE '[]'::jsonb END AS juntados,
         CASE WHEN jsonb_typeof(c.d->'hallazgo'->'juntados') = 'array'
              THEN (SELECT count(*) FROM jsonb_array_elements(c.d->'hallazgo'->'juntados') j WHERE j->>'regla' = 'variante') ELSE 0 END AS n_variante
  FROM todas c WHERE c.d->>'origen' IS DISTINCT FROM 'diff_tabular'
),
juntados AS (   -- los ids que alguna tarjeta lleva juntados
  SELECT t.t, j->>'id' AS jid FROM tarjetas t CROSS JOIN LATERAL jsonb_array_elements(t.juntados) j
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
         coalesce(i.rotulo, '¿sin id?') AS h
  FROM tarjetas t LEFT JOIN problemas p ON p.grupo = t.grupo LEFT JOIN ids i ON i.hid = t.hid
),
arbitro AS (SELECT (SELECT pc->>'arbitro.encendido' FROM ultima) AS encendido),
contadores AS (   -- los de la fase 2, tal como los guardó la pasada (NULL si no van)
  SELECT k, (SELECT pc->>k FROM ultima) AS v, o
  FROM unnest(ARRAY['memoria.fallo', 'arbitro.encendido', 'arbitro.fallo',
                    'arbitro.tarjetas_miradas', 'arbitro.grupos_de_la_puerta', 'arbitro.grupos_preguntados', 'arbitro.grupos_sin_respuesta',
                    'arbitro.grupos_sin_lanzar_por_tope', 'arbitro.no_junta_por_descarte', 'arbitro.sin_descartes',
                    'arbitro.llamadas', 'arbitro.llamadas_fallidas', 'arbitro.llamadas_por_tiempo', 'arbitro.llamadas_ilegibles', 'arbitro.ms',
                    'arbitro.ids_juntados', 'arbitro.alias_por_arbitro', 'arbitro.ids_nuevos', 'arbitro.pares_iguales', 'arbitro.pares_distintos',
                    'arbitro.contra_lo_recordado', 'arbitro.por_cita_exacta', 'arbitro.alias_en_dos', 'arbitro.cambio_por_edicion',
                    'arbitro.juntados_recortados', 'arbitro.distintos_recortados', 'arbitro.alias_recortados', 'arbitro.en_el_tope',
                    'arbitro.lineas_de_mas', 'arbitro.lineas_de_menos',
                    'arbitro.juntadas_por_variante', 'arbitro.distintos_anulados', 'arbitro.variante_por_cadena',
                    'arbitro.votos_0', 'arbitro.votos_1', 'arbitro.votos_2', 'arbitro.votos_3',
                    'arbitro.absorbidas_recortadas', 'arbitro.absorbidas_mas_anchas', 'arbitro.variante_ambigua']) WITH ORDINALITY x(k, o)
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
  UNION ALL SELECT 4, 'tarjetas de prosa sin id: ' || (SELECT count(*) FROM tarjetas WHERE hid IS NULL) || ' (después de la fase 1, ninguna)',
            NOT EXISTS (SELECT 1 FROM tarjetas WHERE hid IS NULL)
  UNION ALL SELECT 5, 'ids que se enseñan en más de una tarjeta: ' || (SELECT count(*) FROM ids WHERE n > 1) || ' (cada id se enseña una vez)',
            NOT EXISTS (SELECT 1 FROM ids WHERE n > 1)
  UNION ALL SELECT 6, 'tarjetas por el árbitro sin la huella de la pregunta ' || p.huella_de_la_pregunta || ': '
            || (SELECT count(*) FROM tarjetas WHERE por = 'arbitro' AND enunciado IS DISTINCT FROM p.huella_de_la_pregunta) || ' (ninguna)',
            NOT EXISTS (SELECT 1 FROM tarjetas WHERE por = 'arbitro' AND enunciado IS DISTINCT FROM p.huella_de_la_pregunta) FROM parametros p
  UNION ALL SELECT 7, 'ids juntados que se enseñan también como tarjeta: '
            || (SELECT count(*) FROM juntados j WHERE EXISTS (SELECT 1 FROM tarjetas t WHERE t.hid = j.jid)) || ' (ninguno)',
            NOT EXISTS (SELECT 1 FROM juntados j WHERE EXISTS (SELECT 1 FROM tarjetas t WHERE t.hid = j.jid))
  UNION ALL SELECT 8, 'tarjetas por el árbitro en una pasada que no lo tiene encendido: '
            || (SELECT count(*) FROM tarjetas WHERE por = 'arbitro' AND (SELECT encendido FROM arbitro) IS DISTINCT FROM '1') || ' (apagado, la fase 1 las reescribe por reglas)',
            NOT EXISTS (SELECT 1 FROM tarjetas WHERE por = 'arbitro' AND (SELECT encendido FROM arbitro) IS DISTINCT FROM '1')
  UNION ALL SELECT 9, 'con el árbitro encendido, tarjetas con un juntado del árbitro que salen por reglas: '
            || (SELECT count(*) FROM tarjetas WHERE por = 'reglas' AND n_juntados > n_variante AND (SELECT encendido FROM arbitro) = '1') || ' (ninguna)',
            NOT EXISTS (SELECT 1 FROM tarjetas WHERE por = 'reglas' AND n_juntados > n_variante AND (SELECT encendido FROM arbitro) = '1')
),
falla AS (SELECT coalesce(bool_or(NOT ok), false) AS alguna FROM control)

SELECT bloque, o1, o2, texto FROM (
  SELECT '0 · titular' AS bloque, 0 AS o1, 0 AS o2,
         CASE WHEN f.alguna THEN '⚠️⚠️ UN CONTROL FALLA (bloque 3): LO QUE SIGUE NO ES UN RESULTADO · ' ELSE '' END
         || (SELECT linea FROM organizacion_leida) || ' · ' || p.analizado || ', LA ÚLTIMA PASADA: '
         || coalesce((SELECT to_char(created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') FROM ultima), 'NINGUNA') || ' · árbitro: '
         || CASE (SELECT encendido FROM arbitro) WHEN '1' THEN 'encendido' WHEN '0' THEN 'apagado' ELSE 'no consta' END || ' · '
         || (SELECT count(*) FROM tarjetas) || ' tarjetas en ' || (SELECT count(*) FROM problemas) || ' problemas · '
         || (SELECT count(*) FROM ids) || ' ids · por el árbitro: ' || (SELECT count(*) FROM tarjetas WHERE por = 'arbitro')
         || ' · ids juntados: ' || coalesce((SELECT sum(n_juntados) FROM tarjetas), 0)
         || ' · distintos apuntados: ' || coalesce((SELECT sum(n_distintos) FROM tarjetas), 0) AS texto
  FROM parametros p, falla f
  UNION ALL
  SELECT '1 · tarjetas', c.t, 0,
         'T' || c.t || ' · ' || CASE WHEN c.recordada THEN 'recordada' ELSE 'del juez' END
         || ' · problema ' || c.problema || ' (de ' || c.n_del_problema || ') · id ' || c.h || ' · por ' || c.por
         || ' · alias ' || coalesce(c.n_alias::text, '—') || ' · juntados ' || c.n_juntados || ' (de la variante ' || c.n_variante || ') · distintos ' || c.n_distintos
         || ' · candidato ' || c.candidato || ' · TÍTULO «' || c.titulo || '»' || ' · id entero ' || coalesce(c.hid, '—')
  FROM con_rotulos c
  UNION ALL
  SELECT '2 · contadores', c.o::int, 0, c.k || ' = ' || coalesce(c.v, '— (no va)') FROM contadores c
  UNION ALL
  SELECT '3 · controles', orden, 0, medida || ' · ' || CASE WHEN ok IS NULL THEN 'NO APLICA' WHEN ok THEN 'OK' ELSE '⚠️⚠️ FALLA' END FROM control
) z
ORDER BY bloque, o1, o2;
