-- ============================================================================
-- SQL_CHG_06 · EL CORTE DEL JUEZ: QUÉ PASÓ EN LA PASADA DE `high`, CUÁNTO ESCRIBE EL JUEZ Y LA PAREJA MÁS GRANDE
--   — SÓLO LECTURA (04/12/2026)
-- ✅ EJECUTADA por el director el 04/12/2026 (reloj de la base: 18:57 Madrid). La salida, literal, en
-- claude/Predicciones_34_Conflicto_Normativo.md, «SALIDA DE SQL_CHG_06»: la pasada de high cayó por «Empty text response»;
-- con medium, 0 cortadas en 257 respuestas, máxima 14.003 (dos tarifarios .xlsx con 13.743 de entrada).
-- Sólo SELECT: no escribe, no borra, no cambia nada. Cero créditos, ningún modelo.
--
-- PARA QUÉ (arquitecto, 04/12): la pasada de `effort: high` del 04/12, 17:26, se cortó en max_tokens (16.000) y publicó
-- 0 contradicciones con CLI-12. Code dedujo del código que el juez se quedó sin texto y cayó en su `catch`; el arquitecto
-- pide verlo en el DATO, no deducido. Y pide dos poblaciones para saber si esto puede pasar hoy con `medium`:
--   1 · LA PASADA DEL CORTE: cada análisis con un juez de ese esfuerzo, con su recomendación, el comienzo de su resumen,
--       sus fallos de etapa (`stageFailures`, etapa y mensaje) y, por cada petición del juez, su resultado, su salida
--       frente a su max_tokens, su motivo de parada y si la lectura de la pareja llegó a apuntar los tokens.
--   2 · LOS FALLOS DE ETAPA EN TODA LA HISTORIA de la organización, por etapa y mensaje: cuántos, en cuántos análisis,
--       primera y última fecha. Si «Empty text response» sale antes del 04/12, ya había pasado sin `high`.
--   3 · CUÁNTO ESCRIBE EL JUEZ, de todas sus peticiones en el registro por llamada (desde el 21/10/2026): por modelo,
--       esfuerzo y max_tokens, los percentiles 50, 95 y 99, la máxima, cuántas pasan de 10.000 y cuántas SE CORTARON
--       (motivo de parada `max_tokens`, guardado desde el 04/12; antes, salida ≥ su max_tokens, que es lo mismo porque
--       la API no devuelve más de lo pedido). Las diez salidas mayores, con su pareja. Y el máximo de
--       `lecturaDeLasParejas[].tokensDeSalida`, que viene del 19/10 y cubre lo que el registro no tiene.
--   4 · LA PAREJA MÁS GRANDE QUE SE PUEDE FORMAR HOY: el analizado puede ser cualquier documento (corpus o bandeja);
--       el candidato, sólo del corpus (`analizado`), que es lo que participa sin ser nombrado. Su tamaño, en la suma
--       de los trozos de la generación activa: un proxy, porque el juez lee el texto montado por
--       `buildAnalyzedDocumentText`, con sus cabeceras; el control 3 compara las dos medidas en NOR-10 ↔ CLI-12. El juez
--       lee como mucho la ventana de 150.000 caracteres (`TAMANO_VENTANA`, lib/analysis/reparto-de-la-pareja.ts:45).
--       La entrada en tokens se ESTIMA con una recta ajustada sobre las peticiones reales del juez con Haiku 5.5
--       (tokens del prompt frente a caracteres mostrados de la pareja); el control 4 dice con cuántas y con qué r².
--       ⚠️ Es una cota: que dos documentos puedan formar pareja no quiere decir que el rerank los vaya a juntar.
-- ✅ PROBADA EN PGLITE (claude/arneses/chg/sql-chg-06-corte.test.ts, 7 tests con las cuentas a mano) y con sus
-- mutantes (claude/arneses/chg/mutantes-sql-chg-06.ts, 18 de 18 rojos). Con datos reales, ejecutada el 04/12 (arriba).
-- LATENTES, sin caso decisivo en el arnés: el LIMIT 10 de las salidas mayores (el arnés tiene 7) y el filtro
-- `regimen = 'pareja_entera'` del control 3 (todas las lecturas del arnés lo son).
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
         'high'::text AS esfuerzo_del_corte,        -- ← el esfuerzo de la pasada del 04/12, 17:26
         10000 AS umbral,                           -- ← el «más de 10.000» del arquitecto
         150000 AS ventana,                         -- ← TAMANO_VENTANA (lib/analysis/reparto-de-la-pareja.ts:45)
         'NOR-10'::text AS ref_analizado, 'CLI-12'::text AS ref_candidato   -- ← la pareja de referencia del control 3
),
analisis AS (
  SELECT ar.id, ar.created_at, ar.analysis_type AS modo, ar.document_name, ar.recommendation, ar.analysis AS a
  FROM public.analysis_results ar, parametros p
  WHERE ar.org_id::text = p.org
),
docs AS (   -- cada documento de la organización y su tamaño en trozos de la generación activa
  SELECT d.id::text AS id, d.name, d.analysis_status AS estado,
         (SELECT coalesce(sum(length(ch.text)), 0) FROM public.document_chunks ch
          WHERE ch.document_id = d.id AND ch.generation = d.active_generation) AS largo
  FROM public.documents d, parametros p
  WHERE d.org_id::text = p.org
),
peticiones AS (   -- cada petición del juez en el registro por llamada, con la lectura de su pareja
  SELECT an.id, an.created_at, an.modo, an.document_name, x.r->>'pareja' AS pareja, x.r->>'modelo' AS modelo,
         coalesce((x.r->>'vuelta')::int, 1) AS vuelta, x.r->>'resultado' AS resultado,
         coalesce((x.r->'tokens'->>'entrada')::bigint, 0) + coalesce((x.r->'tokens'->>'escrituraCache')::bigint, 0)
           + coalesce((x.r->'tokens'->>'lecturaCache')::bigint, 0) AS prompt,
         coalesce((x.r->'tokens'->>'salida')::bigint, 0) AS salida,
         (x.r->'parametros'->>'maxTokens')::bigint AS max_tokens,
         coalesce(x.r->'parametros'->>'esfuerzo', 'sin registrar') AS esfuerzo,
         x.r->>'motivoDeParada' AS parada,
         (SELECT l FROM jsonb_array_elements(CASE WHEN jsonb_typeof(an.a->'lecturaDeLasParejas') = 'array'
                                                  THEN an.a->'lecturaDeLasParejas' ELSE '[]'::jsonb END) l
          WHERE l->>'documentId' = x.r->>'pareja' LIMIT 1) AS lectura
  FROM analisis an
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(an.a->'llamadasAlModelo'->'peticiones') = 'array'
                                               THEN an.a->'llamadasAlModelo'->'peticiones' ELSE '[]'::jsonb END) x(r)
  WHERE x.r->>'etapa' = 'juez'
),
ok AS (   -- las que respondieron, con su corte: el motivo si está; si no, la salida que llega a su max_tokens
  SELECT pe.*, coalesce(pe.parada = 'max_tokens', pe.max_tokens IS NOT NULL AND pe.salida >= pe.max_tokens) AS cortada
  FROM peticiones pe WHERE pe.resultado = 'ok'
),
fallos AS (
  SELECT an.id, an.created_at, f->>'stage' AS etapa, coalesce(f->>'detail', '') AS detalle
  FROM analisis an
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(an.a->'stageFailures') = 'array'
                                               THEN an.a->'stageFailures' ELSE '[]'::jsonb END) f
),
del_corte AS (   -- 1: los análisis con alguna petición del juez de ese esfuerzo
  SELECT an.* FROM analisis an, parametros p
  WHERE EXISTS (SELECT 1 FROM peticiones pe WHERE pe.id = an.id AND pe.esfuerzo = p.esfuerzo_del_corte)
),
lecturas AS (   -- 3: los tokens de salida que apuntó la lectura de cada pareja
  SELECT (l->>'tokensDeSalida')::bigint AS t
  FROM analisis an
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(an.a->'lecturaDeLasParejas') = 'array'
                                               THEN an.a->'lecturaDeLasParejas' ELSE '[]'::jsonb END) l
  WHERE l ? 'tokensDeSalida'
),
recta AS (   -- 4: tokens del prompt frente a caracteres mostrados de la pareja, juez con Haiku 5.5, primera vuelta
  SELECT regr_slope(prompt, chars) AS b, regr_intercept(prompt, chars) AS a, regr_r2(prompt, chars) AS r2, count(*) AS n,
         min(chars) AS cmin, max(chars) AS cmax
  FROM (SELECT o.prompt, (o.lectura->'analizado'->>'mostrados')::bigint + (o.lectura->'candidato'->>'mostrados')::bigint AS chars
        FROM ok o WHERE o.modelo = 'claude-haiku-5-5' AND o.vuelta = 1 AND o.lectura IS NOT NULL) z
  WHERE chars IS NOT NULL
),
parejas AS (   -- 4: el analizado, cualquiera; el candidato, del corpus
  SELECT a.name AS analizado, a.estado AS estado_a, a.largo AS largo_a, c.name AS candidato, c.largo AS largo_c, a.largo + c.largo AS suma
  FROM docs a JOIN docs c ON c.id <> a.id AND c.estado = 'analizado'
),
mayor AS (SELECT * FROM parejas ORDER BY suma DESC, analizado, candidato LIMIT 1),
ref AS (   -- control 3: la pareja de referencia, en trozos y como la montó el juez la última vez que la leyó entera
  SELECT (SELECT largo FROM docs, parametros p WHERE name ~ ('^' || p.ref_analizado || '([^0-9]|$)') LIMIT 1) AS trozos_a,
         (SELECT largo FROM docs, parametros p WHERE name ~ ('^' || p.ref_candidato || '([^0-9]|$)') LIMIT 1) AS trozos_c,
         (SELECT (o.lectura->'analizado'->>'caracteres')::bigint + (o.lectura->'candidato'->>'caracteres')::bigint
          FROM ok o, docs d, parametros p
          WHERE d.id = o.pareja AND d.name ~ ('^' || p.ref_candidato || '([^0-9]|$)')
            AND o.document_name ~ ('^' || p.ref_analizado || '([^0-9]|$)') AND o.lectura->>'regimen' = 'pareja_entera'
          ORDER BY o.created_at DESC LIMIT 1) AS montados
)

SELECT bloque, o1, o2, texto FROM (
  -- ── 0 · EL TITULAR: una línea por pregunta ──
  SELECT '0 · titular' AS bloque, 0 AS o1, 0 AS o2, (SELECT linea FROM organizacion_leida) AS texto
  UNION ALL
  SELECT '0 · titular', 1, 0,
         '1 · LA PASADA DEL CORTE (esfuerzo «' || p.esfuerzo_del_corte || '»): ' || (SELECT count(*) FROM del_corte) || ' análisis · con fallo de etapa del juez: '
         || (SELECT count(DISTINCT f.id) FROM fallos f WHERE f.etapa = 'judge' AND f.id IN (SELECT id FROM del_corte))
         || ' · mensajes: ' || coalesce((SELECT string_agg(DISTINCT '«' || left(f.detalle, 80) || '»', ' · ') FROM fallos f
                                         WHERE f.etapa = 'judge' AND f.id IN (SELECT id FROM del_corte)), 'ninguno')
  FROM parametros p
  UNION ALL
  SELECT '0 · titular', 2, 0,
         '3 · CUÁNTO ESCRIBE EL JUEZ: ' || (SELECT count(*) FROM ok) || ' respuestas en el registro · salida máxima '
         || coalesce((SELECT max(salida) FROM ok)::text, '—')
         || ' · de más de ' || p.umbral || ': ' || (SELECT count(*) FROM ok WHERE salida > p.umbral)
         || ' · CORTADAS por max_tokens: ' || (SELECT count(*) FROM ok WHERE cortada)
         || ' (con esfuerzo distinto de «' || p.esfuerzo_del_corte || '»: '
         || (SELECT count(*) FROM ok WHERE cortada AND esfuerzo <> p.esfuerzo_del_corte) || ')'
  FROM parametros p
  UNION ALL
  SELECT '0 · titular', 3, 0,
         '4 · LA PAREJA MÁS GRANDE POSIBLE HOY: '
         || coalesce((SELECT analizado || ' (' || estado_a || ', ' || largo_a || ') ↔ ' || candidato || ' (' || largo_c || ') · ' || suma || ' caracteres en trozos'
                      FROM mayor), 'ninguna')
         || CASE WHEN (SELECT suma FROM mayor) > p.ventana THEN ' · NO CABE en la ventana de ' || p.ventana || ': el juez leería como mucho la ventana'
                 ELSE ' · cabe en la ventana de ' || p.ventana END
         || ' · entrada ESTIMADA: ' || coalesce(round(r.a + r.b * least((SELECT suma FROM mayor), p.ventana))::text || ' tokens', 'sin recta (ver el control 4)')
  FROM parametros p, recta r

  -- ── 1 · LA PASADA DEL CORTE, análisis a análisis ──
  UNION ALL
  SELECT '1 · la pasada del corte', (row_number() OVER (ORDER BY dc.created_at, dc.id))::int * 10, 0,
         to_char(dc.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' Madrid · «' || dc.document_name || '» · ' || dc.modo
         || ' · recomendación ' || coalesce(dc.recommendation, '—') || ' · fallos de etapa: ' || (SELECT count(*) FROM fallos f WHERE f.id = dc.id)
         || ' · resumen: «' || left(coalesce(dc.a->>'summary', ''), 160) || '…»'
  FROM del_corte dc
  UNION ALL
  SELECT '1 · la pasada del corte', (dense_rank() OVER (ORDER BY dc.created_at, dc.id))::int * 10,
         (row_number() OVER (PARTITION BY dc.id ORDER BY f.etapa, f.detalle))::int,
         'fallo de etapa «' || f.etapa || '»: «' || f.detalle || '»'
  FROM del_corte dc JOIN fallos f ON f.id = dc.id
  UNION ALL
  SELECT '1 · la pasada del corte', (dense_rank() OVER (ORDER BY dc.created_at, dc.id))::int * 10,
         100 + (row_number() OVER (PARTITION BY dc.id ORDER BY pe.vuelta, coalesce(d.name, pe.pareja)))::int,
         'juez con «' || coalesce(d.name, pe.pareja, '¿?') || '» · vuelta ' || pe.vuelta || ' · ' || coalesce(pe.resultado, '—')
         || ' · esfuerzo ' || pe.esfuerzo || ' · salida ' || pe.salida || ' de ' || coalesce(pe.max_tokens::text, '¿?')
         || ' · parada ' || coalesce(pe.parada, 'sin registrar')
         || ' · tokens apuntados en la lectura de la pareja: ' || coalesce(pe.lectura->>'tokensDeSalida', 'NO CONSTAN')
  FROM del_corte dc JOIN peticiones pe ON pe.id = dc.id LEFT JOIN docs d ON d.id = pe.pareja

  -- ── 2 · LOS FALLOS DE ETAPA EN TODA LA HISTORIA ──
  UNION ALL
  SELECT '2 · fallos de etapa', 0, 0,
         'análisis leídos: ' || (SELECT count(*) FROM analisis) || ' · con algún fallo de etapa: ' || (SELECT count(DISTINCT id) FROM fallos)
  UNION ALL
  SELECT '2 · fallos de etapa', (row_number() OVER (ORDER BY count(*) DESC, etapa, left(detalle, 90)))::int, 0,
         'etapa «' || etapa || '» · «' || left(detalle, 90) || '» · ' || count(*) || ' veces en ' || count(DISTINCT id) || ' análisis · del '
         || to_char(min(created_at) AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY') || ' al ' || to_char(max(created_at) AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY')
  FROM fallos GROUP BY etapa, left(detalle, 90)

  -- ── 3 · CUÁNTO ESCRIBE EL JUEZ ──
  UNION ALL
  SELECT '3 · salida del juez', (row_number() OVER (ORDER BY o.modelo, o.esfuerzo, o.max_tokens))::int, 0,
         coalesce(o.modelo, '¿?') || ' · esfuerzo ' || o.esfuerzo || ' · max_tokens ' || coalesce(o.max_tokens::text, 'sin registrar')
         || ' · ' || count(*) || ' respuestas, del ' || to_char(min(o.created_at) AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY') || ' al '
         || to_char(max(o.created_at) AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY')
         || ' · salida: p50 ' || round(percentile_cont(0.5) WITHIN GROUP (ORDER BY o.salida)) || ' · p95 ' || round(percentile_cont(0.95) WITHIN GROUP (ORDER BY o.salida))
         || ' · p99 ' || round(percentile_cont(0.99) WITHIN GROUP (ORDER BY o.salida)) || ' · máxima ' || max(o.salida)
         || ' · de más de ' || (SELECT umbral FROM parametros) || ': ' || count(*) FILTER (WHERE o.salida > (SELECT umbral FROM parametros))
         || ' · cortadas: ' || count(*) FILTER (WHERE o.cortada) || ' · con el motivo de parada guardado: ' || count(o.parada)
  FROM ok o GROUP BY o.modelo, o.esfuerzo, o.max_tokens
  UNION ALL
  SELECT '3 · salida del juez', 100, (row_number() OVER (ORDER BY o.salida DESC, o.created_at))::int,
         'salida ' || o.salida || ' de ' || coalesce(o.max_tokens::text, '¿?') || CASE WHEN o.cortada THEN ' (⚠️ CORTADA)' ELSE '' END
         || ' · ' || to_char(o.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' · ' || o.modo || ' · «' || o.document_name || '» ↔ «'
         || coalesce(d.name, o.pareja, '¿?') || '» · ' || coalesce(o.modelo, '¿?') || ' · esfuerzo ' || o.esfuerzo || ' · prompt ' || o.prompt
         || ' · parada ' || coalesce(o.parada, 'sin registrar')
  FROM (SELECT * FROM ok ORDER BY salida DESC, created_at LIMIT 10) o LEFT JOIN docs d ON d.id = o.pareja
  UNION ALL
  SELECT '3 · salida del juez', 200, 0,
         'en lecturaDeLasParejas (desde el 19/10, también lo que no está en el registro): ' || count(*) || ' parejas con tokensDeSalida · máxima '
         || coalesce(max(t)::text, '—') || ' · de más de ' || (SELECT umbral FROM parametros) || ': ' || count(*) FILTER (WHERE t > (SELECT umbral FROM parametros))
  FROM lecturas

  -- ── 4 · LA PAREJA MÁS GRANDE: los documentos mayores ──
  UNION ALL
  SELECT '4 · tamaños', (row_number() OVER (ORDER BY largo DESC, name))::int, 0,
         name || ' · ' || estado || ' · ' || largo || ' caracteres en trozos'
  FROM (SELECT * FROM docs ORDER BY largo DESC, name LIMIT 8) z

  -- ── 5 · CONTROLES ──
  UNION ALL
  SELECT '5 · controles', 1, 0, 'reloj de la base: ' || to_char(now() AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' Madrid'
  UNION ALL
  SELECT '5 · controles', 2, 0,
         'análisis con un juez de esfuerzo «' || p.esfuerzo_del_corte || '»: ' || (SELECT count(*) FROM del_corte)
         || CASE WHEN (SELECT count(*) FROM del_corte) > 0 THEN ' · OK' ELSE ' · ⚠️⚠️ FALLA: no se encuentra la pasada del corte' END
  FROM parametros p
  UNION ALL
  SELECT '5 · controles', 3, 0,
         'la medida de la pareja de referencia (' || p.ref_analizado || ' ↔ ' || p.ref_candidato || '): en trozos ' || coalesce((r.trozos_a + r.trozos_c)::text, '—')
         || ' · montada por el juez la última vez que la leyó entera ' || coalesce(r.montados::text, '—')
         || coalesce(' · los trozos son el ' || round(100.0 * (r.trozos_a + r.trozos_c) / nullif(r.montados, 0)) || ' % de lo montado', '')
  FROM parametros p, ref r
  UNION ALL
  SELECT '5 · controles', 4, 0,
         'la recta de la entrada (Haiku 5.5, primera vuelta): ' || r.n || ' peticiones'
         || coalesce(', de ' || r.cmin || ' a ' || r.cmax || ' caracteres', '')
         || coalesce(' · tokens = ' || round(r.a) || ' + ' || round(r.b::numeric, 4) || ' × caracteres · r² ' || round(r.r2::numeric, 3), '')
         || CASE WHEN r.n >= 3 THEN ' · OK' ELSE ' · ⚠️ SIN RECTA: menos de 3 peticiones' END
  FROM recta r
) z
ORDER BY bloque, o1, o2;
