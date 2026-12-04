-- ============================================================================
-- SQL_CHG_04 · LO QUE CUESTA HOY UNA PASADA DEL JUEZ, CON LOS TOKENS GUARDADOS — SÓLO LECTURA (02/12/2026)
-- ✅ EJECUTADA por el director el 02/12/2026 (reloj de la base: 14:53 Madrid). La salida, literal, en
-- claude/Predicciones_34_Conflicto_Normativo.md, «SALIDA DE SQL_CHG_04»: 0,0085 USD por pasada del juez de la pareja.
-- ⚠️ 04/12/2026: EL ESFUERZO, PARÁMETRO NUEVO (arquitecto). La huella del prompt no cambia con el esfuerzo, así que las pasadas
-- se separan por el esfuerzo de su juez en el registro por llamada (`parametros.esfuerzo`); el titular dice siempre qué
-- esfuerzo y qué fechas lee, y cuántas deja fuera con la misma huella. Con 'medium' lee lo mismo que la versión ejecutada
-- arriba: las nueve llevaban 'medium' (SQL_CHG_04, ejecutada). Y desde ese día, cada pasada dice por qué paró el juez de la pareja (`motivoDeParada`):
-- «sin registrar» antes del 04/12, y ⚠️⚠️ CORTADA si llegó a max_tokens.
-- Sólo SELECT: no escribe, no borra, no cambia nada. Cero créditos, ningún modelo.
--
-- PARA QUÉ (arquitecto, 02/12): el cuadro de costes de la consulta a Fable pone cada opción como MÚLTIPLO de lo que se
-- paga hoy, y hoy es el juez en Haiku 5.5 con `effort: medium`. Esta consulta da la casilla ×1 con lo que la API
-- facturó de verdad en las nueve pasadas de NOR-10 → CLI-12 del 02/12 (las de SQL_CHG_03), no una estimación.
--
-- DE DÓNDE SALEN LOS TOKENS: el registro por llamada del 3.1.1 (`analysis->'llamadasAlModelo'->'peticiones'`,
-- lib/observability/registro-de-llamadas.ts), una fila por petición a la API con su etapa, la pareja (el id del
-- candidato), el modelo PEDIDO, la vuelta (2 = repetición por JSON mal formado), el resultado y las cuatro cifras que
-- devolvió la API: `entrada` (input_tokens, SIN la caché), `salida` (output_tokens: incluye el razonamiento, que con
-- Haiku 5.5 cuenta dentro de `max_tokens`), `escrituraCache` y `lecturaCache`. Una petición que no salió bien guarda
-- ceros. Control cruzado: la salida del juez de la pareja tiene que coincidir con `lecturaDeLasParejas[].tokensDeSalida`,
-- que la escribe otro camino (`alTerminar`, lib/analysis/judge.ts).
--
-- LOS PRECIOS, en USD por millón de tokens, de https://platform.claude.com/docs/en/about-claude/pricing (leída el
-- 02/12/2026). La escritura de caché, al precio de 5 minutos (`cache_control: ephemeral` sin `ttl`):
--   · claude-haiku-5-5, prompt de hasta 100.000 tokens: entrada 0,10 · escritura 0,125 · lectura 0,01 · salida 0,50
--   · claude-haiku-5-5, prompt de más de 100.000:       entrada 0,50 · escritura 0,625 · lectura 0,05 · salida 2,50
--     («A request's prompt length counts all of its input tokens, including cache reads and cache writes. Each request
--     is priced on its own.»)
--   · claude-haiku-4-5-20251001: entrada 1 · escritura 1,25 · lectura 0,10 · salida 5
--   · claude-sonnet-4-6:         entrada 3 · escritura 3,75 · lectura 0,30 · salida 15
-- Un modelo que no esté en la tabla sale «SIN PRECIO» y la suma lo dice: no se le pone cero.
--
-- EL RAZONAMIENTO YA ESTÁ DENTRO DE `salida`: «the tokens Claude spends reasoning are billed as output tokens, even when
-- the thinking text isn't returned to you» (https://platform.claude.com/docs/en/build-with-claude/thinking, 02/12/2026).
-- `salida` es el `output_tokens` que devuelve la API, así que es lo facturado, razonamiento incluido.
-- ✅ PROBADA EN PGLITE (claude/arneses/chg/sql-chg-04-coste.test.ts, 6 tests —el sexto, el esfuerzo y la parada, del 04/12—, las cuentas a mano en sus comentarios:
-- el tramo de más de 100.000 por el prompt entero, la repetición, la fallida, la caché, un modelo sin precio y lo que
-- queda fuera del detalle) y con sus mutantes (claude/arneses/chg/mutantes-sql-chg-04.ts, 23 de 23 rojos).
-- CON DATOS REALES NO SE HA EJECUTADO.
--
-- QUÉ SACA: 0 · los controles; 1 · el juez de la pareja, pasada a pasada; 2 · el resumen (el juez de la pareja, el juez
-- entero y el análisis entero, cada uno con su parte del total). Con el 2, el cuadro puede dar el múltiplo sobre el juez
-- y sobre el análisis entero, que no son lo mismo: cambiar el modelo del juez no cambia el resto de las etapas.
-- ============================================================================
-- ── LA RESOLUCIÓN DE LA ORGANIZACIÓN (26/10/2026), IDÉNTICA EN TODAS LAS CONSULTAS QUE MIRAN HACIA DELANTE ──
-- La organización NO se escribe: es la ÚNICA a la que pertenece el USUARIO del director. Si tiene cero o más de una,
-- la primera fila de la salida lo dice a gritos y todo lo demás está leyendo NADA.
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
         'NOR-10'::text AS analizado,               -- ← el documento ANALIZADO (prefijo)
         'CLI-12'::text AS candidato,               -- ← el CANDIDATO (prefijo)
         '5734d0b9869a11a4'::text AS huella,        -- ← la HUELLA DEL PROMPT de las pasadas (las de SQL_CHG_03)
         'medium'::text AS esfuerzo,                -- ← el ESFUERZO del juez de las pasadas: 'medium' o 'high' (04/12)
         9 AS esperado                              -- ← cuántas pasadas tienen que salir
),
precios (modelo, desde, hasta, p_entrada, p_escritura, p_lectura, p_salida) AS (   -- USD por millón, ver la cabecera
  VALUES ('claude-haiku-5-5',          0,      100000, 0.10, 0.125, 0.01, 0.50),
         ('claude-haiku-5-5',          100001, NULL,   0.50, 0.625, 0.05, 2.50),
         ('claude-haiku-4-5-20251001', 0,      NULL,   1.00, 1.25,  0.10, 5.00),
         ('claude-sonnet-4-6',         0,      NULL,   3.00, 3.75,  0.30, 15.00)
),
cand_docs AS (   -- el candidato por su prefijo, con la guarda del dígito (CLI-1 no coge CLI-12)
  SELECT d.id::text AS id FROM public.documents d, parametros p
  WHERE d.org_id::text = p.org AND d.name ~ ('^' || p.candidato || '([^0-9]|$)')
),
cand AS (SELECT CASE WHEN count(*) = 1 THEN min(id) END AS id FROM cand_docs),
con_huella AS (   -- los rápidos del analizado con ESA huella en su pareja con el candidato, y el esfuerzo de su juez
  SELECT ar.id, ar.created_at, ar.document_id::text AS doc, ar.analysis AS a,
         -- 04/12: la huella no cambia con el esfuerzo (sólo cambia output_config), así que el esfuerzo se lee aparte: el de
         -- las peticiones del juez en el registro por llamada. Dos esfuerzos distintos en una pasada no casan con ninguno;
         -- sin registro, NULL, que no casa con ninguno y se cuenta en «LO QUE SE LEE».
         (SELECT string_agg(DISTINCT x.r->'parametros'->>'esfuerzo', ', ')
          FROM jsonb_array_elements(CASE WHEN jsonb_typeof(ar.analysis->'llamadasAlModelo'->'peticiones') = 'array'
                                         THEN ar.analysis->'llamadasAlModelo'->'peticiones' ELSE '[]'::jsonb END) x(r)
          WHERE x.r->>'etapa' = 'juez') AS esfuerzo
  FROM public.analysis_results ar, parametros p, cand c
  WHERE ar.org_id::text = p.org AND ar.analysis_type = 'quick'
    AND ar.document_name ~ ('^' || p.analizado || '([^0-9]|$)')
    AND ar.analysis->'lecturaDeLasParejas' @> jsonb_build_array(jsonb_build_object('documentId', c.id, 'huellaDelPrompt', p.huella))
),
pasadas AS (   -- las de ESE esfuerzo, numeradas por su orden
  SELECT h.id, h.created_at, h.doc, h.a, row_number() OVER (ORDER BY h.created_at, h.id) AS n
  FROM con_huella h, parametros p
  WHERE h.esfuerzo = p.esfuerzo
),
lo_que_se_lee AS (   -- 04/12: el titular dice SIEMPRE qué esfuerzo y qué fechas lee, y qué deja fuera con la misma huella
  SELECT 'LO QUE SE LEE: el juez con esfuerzo «' || p.esfuerzo || '» · ' || count(pa.id) || CASE WHEN count(pa.id) = 1 THEN ' pasada' ELSE ' pasadas' END
         || coalesce(', del ' || to_char(min(pa.created_at) AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' al '
                     || to_char(max(pa.created_at) AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' Madrid', '')
         || ' · con la misma huella quedan fuera ' || (SELECT count(*) FROM con_huella h WHERE h.esfuerzo <> p.esfuerzo) || ' de otro esfuerzo'
         || coalesce(' (' || (SELECT string_agg(DISTINCT h.esfuerzo, ' · ') FROM con_huella h WHERE h.esfuerzo <> p.esfuerzo) || ')', '')
         || ' y ' || (SELECT count(*) FROM con_huella h WHERE h.esfuerzo IS NULL) || ' sin el esfuerzo en el registro' AS linea
  FROM parametros p LEFT JOIN pasadas pa ON true
  GROUP BY p.esfuerzo
),
total AS (SELECT count(*) AS n FROM pasadas),
peticiones AS (   -- cada petición del registro, con su precio
  SELECT pa.n, x.r->>'etapa' AS etapa, x.r->>'pareja' AS pareja, x.r->>'modelo' AS modelo,
         coalesce((x.r->>'vuelta')::int, 1) AS vuelta, x.r->>'resultado' AS resultado,
         coalesce((x.r->'tokens'->>'entrada')::bigint, 0) AS entrada,
         coalesce((x.r->'tokens'->>'salida')::bigint, 0) AS salida,
         coalesce((x.r->'tokens'->>'escrituraCache')::bigint, 0) AS escritura,
         coalesce((x.r->'tokens'->>'lecturaCache')::bigint, 0) AS lectura,
         x.r->'parametros'->>'temperatura' AS temperatura, x.r->'parametros'->>'esfuerzo' AS esfuerzo,
         x.r->>'motivoDeParada' AS parada   -- 04/12: el stop_reason; ausente antes de ese día
  FROM pasadas pa
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(pa.a->'llamadasAlModelo'->'peticiones') = 'array'
                                               THEN pa.a->'llamadasAlModelo'->'peticiones' ELSE '[]'::jsonb END) x(r)
),
con_precio AS (   -- el tramo de Haiku 5.5 va por el prompt ENTERO de cada petición: entrada + escritura + lectura
  SELECT pe.*, pe.entrada + pe.escritura + pe.lectura AS prompt, pr.modelo IS NOT NULL AS con_tarifa,
         (pe.entrada * pr.p_entrada + pe.escritura * pr.p_escritura + pe.lectura * pr.p_lectura + pe.salida * pr.p_salida) / 1000000.0 AS usd
  FROM peticiones pe
  LEFT JOIN precios pr ON pr.modelo = pe.modelo
                      AND pe.entrada + pe.escritura + pe.lectura >= pr.desde
                      AND (pr.hasta IS NULL OR pe.entrada + pe.escritura + pe.lectura <= pr.hasta)
),
juez_pareja AS (   -- el juez de la pareja con el candidato, por pasada
  SELECT pa.n, pa.created_at,
         count(cp.n) AS peticiones, count(cp.n) FILTER (WHERE cp.vuelta > 1) AS repeticiones,
         count(cp.n) FILTER (WHERE cp.resultado IS DISTINCT FROM 'ok') AS fallidas,
         coalesce(sum(cp.entrada), 0) AS entrada, coalesce(sum(cp.salida), 0) AS salida,
         coalesce(sum(cp.escritura), 0) AS escritura, coalesce(sum(cp.lectura), 0) AS lectura,
         max(cp.prompt) AS prompt_max, sum(cp.usd) AS usd, bool_and(cp.con_tarifa) AS con_tarifa,
         string_agg(DISTINCT cp.modelo, ', ') AS modelos,
         string_agg(DISTINCT coalesce(cp.temperatura, '¿?') || ' / ' || coalesce(cp.esfuerzo, '¿?'), ', ') AS condiciones,
         string_agg(DISTINCT coalesce(cp.parada, 'sin registrar'), ', ') FILTER (WHERE cp.resultado = 'ok') AS paradas,
         coalesce(bool_or(cp.parada = 'max_tokens'), false) AS cortada,
         (SELECT (l->>'tokensDeSalida')::bigint FROM jsonb_array_elements(CASE WHEN jsonb_typeof(pa.a->'lecturaDeLasParejas') = 'array'
                   THEN pa.a->'lecturaDeLasParejas' ELSE '[]'::jsonb END) l
           WHERE l->>'documentId' = (SELECT id FROM cand) LIMIT 1) AS salida_lectura
  FROM pasadas pa
  LEFT JOIN con_precio cp ON cp.n = pa.n AND cp.etapa = 'juez' AND cp.pareja = (SELECT id FROM cand)
  GROUP BY pa.n, pa.created_at, pa.a
),
por_pasada AS (   -- el juez entero (todas las parejas) y el análisis entero, por pasada
  SELECT pa.n,
         coalesce(sum(cp.usd) FILTER (WHERE cp.etapa = 'juez'), 0) AS usd_juez,
         coalesce(sum(cp.usd), 0) AS usd_analisis,
         count(cp.n) FILTER (WHERE NOT cp.con_tarifa) AS sin_tarifa,
         count(DISTINCT cp.pareja) FILTER (WHERE cp.etapa = 'juez') AS parejas,
         jsonb_typeof(pa.a->'llamadasAlModelo'->'fueraDelDetalle') = 'object' AS con_fuera
  FROM pasadas pa LEFT JOIN con_precio cp ON cp.n = pa.n
  GROUP BY pa.n, pa.a
),
etapas AS (   -- el análisis entero, por etapa y modelo: la media por pasada
  SELECT cp.etapa, cp.modelo, count(*) AS peticiones, sum(cp.usd) / nullif((SELECT n FROM total), 0) AS usd_medio,
         bool_and(cp.con_tarifa) AS con_tarifa
  FROM con_precio cp GROUP BY cp.etapa, cp.modelo
),
fmt AS (SELECT 'FM999990.000000'::text AS patron)

SELECT bloque, o1, o2, texto FROM (
  SELECT '0 · controles' AS bloque, 0 AS o1, 0 AS o2, (SELECT linea FROM organizacion_leida) || ' · ' || (SELECT linea FROM lo_que_se_lee) AS texto
  UNION ALL
  SELECT '0 · controles', 1, 0, 'reloj de la base: ' || to_char(now() AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' Madrid'
  UNION ALL
  SELECT '0 · controles', 2, 0,
         'pasadas leídas: ' || t.n || ' · esperadas: ' || p.esperado || CASE WHEN t.n = p.esperado THEN ' · OK' ELSE ' · ⚠️⚠️ FALLA' END
         || ' · documentos ' || p.candidato || ': ' || (SELECT count(*) FROM cand_docs)
         || CASE WHEN (SELECT count(*) FROM cand_docs) = 1 THEN ' · OK' ELSE ' · ⚠️⚠️ FALLA (tiene que ser uno)' END
  FROM total t, parametros p
  UNION ALL
  SELECT '0 · controles', 3, 0,
         'pasadas con peticiones FUERA DEL DETALLE (más de 200; sus tokens no se suman aquí): '
         || (SELECT count(*) FROM por_pasada WHERE con_fuera)
         || CASE WHEN (SELECT count(*) FROM por_pasada WHERE con_fuera) = 0 THEN ' · OK' ELSE ' · ⚠️⚠️ FALLA: los totales se quedan cortos' END
  UNION ALL
  SELECT '0 · controles', 4, 0,
         'peticiones de un modelo SIN PRECIO en la tabla: ' || (SELECT count(*) FROM con_precio WHERE NOT con_tarifa)
         || coalesce(' (' || (SELECT string_agg(DISTINCT coalesce(modelo, '¿sin modelo?'), ', ') FROM con_precio WHERE NOT con_tarifa) || ')', '')
         || CASE WHEN (SELECT count(*) FROM con_precio WHERE NOT con_tarifa) = 0 THEN ' · OK' ELSE ' · ⚠️⚠️ FALLA: esas no suman y el coste se queda corto' END
  UNION ALL
  SELECT '0 · controles', 5, 0,
         'la salida del juez de la pareja, por dos caminos (registro por llamada / lecturaDeLasParejas): coincide en '
         || count(*) FILTER (WHERE salida = salida_lectura) || ' de ' || count(*)
         || CASE WHEN count(*) FILTER (WHERE salida = salida_lectura) = count(*) THEN ' · OK' ELSE ' · ⚠️⚠️ FALLA' END
  FROM juez_pareja

  -- ── 1 · EL JUEZ DE LA PAREJA, PASADA A PASADA ──
  UNION ALL
  SELECT '1 · juez de la pareja', jp.n::int, 0,
         'pasada ' || jp.n || ' · ' || to_char(jp.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI:SS')
         || ' · ' || coalesce(jp.modelos, 'sin peticiones') || ' · temperatura / esfuerzo: ' || coalesce(jp.condiciones, '—')
         || ' · peticiones ' || jp.peticiones || CASE WHEN jp.repeticiones > 0 THEN ' (' || jp.repeticiones || ' repetición por JSON)' ELSE '' END
         || CASE WHEN jp.fallidas > 0 THEN ' (' || jp.fallidas || ' fallida)' ELSE '' END
         || ' · entrada ' || jp.entrada || ' · salida ' || jp.salida
         || ' (parada: ' || coalesce(jp.paradas, '—') || CASE WHEN jp.cortada THEN ' · ⚠️⚠️ CORTADA: la salida llegó a max_tokens' ELSE '' END || ')'
         || ' · caché escrita ' || jp.escritura || ' · caché leída ' || jp.lectura
         || ' · prompt mayor ' || coalesce(jp.prompt_max::text, '—')
         || CASE WHEN jp.prompt_max > 100000 THEN ' (⚠️ TRAMO DE MÁS DE 100.000)' ELSE '' END
         || ' · USD ' || coalesce(to_char(jp.usd, (SELECT patron FROM fmt)), 'SIN PRECIO')
  FROM juez_pareja jp

  -- ── 2 · EL RESUMEN ──
  UNION ALL
  SELECT '2 · resumen', 1, 0,
         'JUEZ DE LA PAREJA (la casilla ×1 del cuadro) · USD por pasada: mínimo ' || to_char(min(usd), (SELECT patron FROM fmt)) || ' · mediana '
         || to_char(percentile_cont(0.5) WITHIN GROUP (ORDER BY usd), (SELECT patron FROM fmt)) || ' · media ' || to_char(avg(usd), (SELECT patron FROM fmt))
         || ' · máximo ' || to_char(max(usd), (SELECT patron FROM fmt))
         || ' · tokens medios: entrada ' || round(avg(entrada)) || ' · salida ' || round(avg(salida))
         || ' (de ' || min(salida) || ' a ' || max(salida) || ') · caché leída ' || round(avg(lectura))
         || ' · la salida es el ' || round(100.0 * sum(salida * 0.50) / nullif(sum(entrada * 0.10 + salida * 0.50 + escritura * 0.125 + lectura * 0.01), 0))
         || ' % del coste (con la tarifa de hasta 100.000)'
  FROM juez_pareja
  UNION ALL
  SELECT '2 · resumen', 2, 0,
         'JUEZ ENTERO (todas las parejas, ' || min(parejas) || CASE WHEN min(parejas) <> max(parejas) THEN '–' || max(parejas) ELSE '' END
         || ' por pasada) · USD medio por pasada ' || to_char(avg(usd_juez), (SELECT patron FROM fmt))
         || ' · ANÁLISIS ENTERO · USD medio por pasada ' || to_char(avg(usd_analisis), (SELECT patron FROM fmt))
         || ' · el juez de la pareja es el ' || round(100.0 * (SELECT avg(usd) FROM juez_pareja) / nullif(avg(usd_analisis), 0))
         || ' % del análisis, y el juez entero el ' || round(100.0 * avg(usd_juez) / nullif(avg(usd_analisis), 0)) || ' %'
  FROM por_pasada
  UNION ALL
  SELECT '2 · resumen', 3, (row_number() OVER (ORDER BY e.usd_medio DESC NULLS LAST, e.etapa))::int,
         'etapa ' || coalesce(e.etapa, 'sin_etapa') || ' · ' || coalesce(e.modelo, '¿sin modelo?') || ' · ' || e.peticiones || ' peticiones en '
         || (SELECT n FROM total) || ' pasadas · USD medio por pasada ' || coalesce(to_char(e.usd_medio, (SELECT patron FROM fmt)), 'SIN PRECIO')
  FROM etapas e
) z
ORDER BY bloque, o1, o2;   -- '0 · controles' va primero, y en él la organización leída (o1 = 0)
