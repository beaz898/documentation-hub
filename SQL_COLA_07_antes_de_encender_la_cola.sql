-- ============================================================================
-- SQL_COLA_07 · ANTES DE DEJAR LA COLA ENCENDIDA — SÓLO LECTURA
-- ESTADO: ✅ EJECUTADA por el director el 31/12/2026, de madrugada. El resultado, debajo de la predicción. Escrita el 31/12/2026 (arquitecto, 00:13, punto 3a).
-- Sólo SELECT: no escribe, no borra, no cambia nada. Saca cuentas, ids y horas; ningún texto ni nombre. Se ejecuta TAL CUAL.
--
-- POR QUÉ. Hasta el arreglo del 23/12/2026 (`lib/analysis/trozos-del-revisado.ts`), el rápido de una versión en espera leía el
-- texto de la versión ACTIVA y lo apuntaba con la huella de la nueva. La cola daría esas parejas por comparadas.
--
-- QUÉ CUENTA, en las dos organizaciones del director:
--   1 · LOS RÁPIDOS CON DOCUMENTO (los de la bandeja) desde el 21/08/2026, cuando nació el fallo, en cuatro montones:
--       · MALOS: eran de una versión en espera y anteriores al arreglo. Llevan `portero.version_cambiada` y no `trozos.*`;
--       · DUDOSOS: sin ninguna de las dos marcas (antes del 23/12 no existían) y no se puede descartar que lo fueran. Es un TECHO;
--       · NO LO SON: sin marcas, y seguro que no: de después del 23/12, o de un documento subido a mano (sólo la
--         sincronización deja versiones en espera), o el texto analizado es el activo y el documento sigue en su generación 1;
--       · POSTERIORES AL ARREGLO: con `trozos.*`. Es el control: en el ensayo tienen que salir más de 0.
--   2 · SUS PAREJAS (`comparaciones_de_parejas`), las de los malos y los dudosos: cuántas daría hoy la cola por comparadas (el
--       criterio de `leerLasFilas` y `esLaMismaVersion`, `cola-de-parejas.ts`) y, de ésas, cuántas son de un texto que
--       sigue en uso (activo o en espera). ESTE ÚLTIMO NÚMERO ES EL QUE DECIDE.
--   3 · LAS VERSIONES EN ESPERA de ahora, y cuántas están atadas a un análisis malo o dudoso.
--   4 · CADA ANÁLISIS con parejas que la cola daría por comparadas: ids, hora y cuántas.
--   5 · CUÁNTOS DOCUMENTOS CON INDICIOS (la M de la cola) salieron en los rápidos ya hechos, por `topK` (25, 50 o 100). Lo añade
--       Code: es lo que dirá cuántas tandas cuesta un documento en la organización de la casa.
--   6 · LAS TANDAS DEL ENSAYO del 28 y el 29/12 (arquitecto, 31/12, 00:33, punto 3d), una por línea: cuántos documentos comparó, lo que
--       costó el modelo y lo que tardó la ruta, y de eso, lo que tardó el juez (del comienzo de su primera petición al final de
--       la última).
--   7 · EL MÍNIMO, LA MEDIANA Y EL MÁXIMO de las tandas de 5 enteras; las demás no entran, y se dice cuántas son.
--   8 · CON TANDAS DE 10, UNA ESTIMACIÓN, no una medida. El juez compara de 5 en 5 (`JUDGE_CONCURRENCY`): 10 son dos rondas. Se
--       suma a cada tanda de 5 otra ronda igual, en tiempo y en coste. «Peor caso»: la más lenta más la ronda más lenta.
--
-- EL COSTE va en céntimos de DÓLAR, con la tabla de precios de lib/observability/llm-pricing.ts (lo comprueba el arnés). Es sólo el
-- modelo: ni Pinecone, ni Vercel, ni el ÁRBITRO, que se llama fuera del registro; por eso cada línea dice cuántas veces se llamó.
-- LOS SEGUNDOS son los de `usage_logs`, escritos antes de guardar el análisis: faltan el guardado y la respuesta.
--
-- PREDICCIÓN (Code, 31/12/2026, antes de ejecutarla):
--   · ensayo: malos 0, dudosos 0, posteriores al arreglo 11 o más; 1 versión en espera, o 0 si ya se activó «diez litros»;
--   · piloto: malos 0. Dudosos, no lo sé;
--   · DE UN TEXTO EN USO: 0 en las dos. La cola sólo cuenta filas con la huella de la plantilla, que se escribe desde el 21/12,
--     y no consta ningún rápido de la bandeja de la casa entre ese día y el arreglo;
--   · la M del piloto con topK 100, si hay alguno: entre 25 y 44 de 45. En el ensayo, hasta 16 de 17.
--   · las tandas de 5 del ensayo: mediana de 2 a 4 céntimos y de 15 a 25 segundos; máximo de 5 a 9 céntimos y de 50 a 80 segundos,
--     en NOR-10 (el 22/12, con rerank y no con la cola, costó 7,6 y tardó 74);
--   · con 10: cabe de sobra en los textos cortos, y en NOR-10 se queda entre 90 y 120 segundos, sin margen.
--
-- RESULTADO (31/12/2026):
--   · ensayo: malos 0, dudosos 0, posteriores 12, 1 versión en espera. Piloto: malos 0, dudosos 201 de 202, SIN NINGUNA pareja;
--   · DE UN TEXTO EN USO: 0 en las dos. Como la predicción: por aquí no hay nada que impida encender la cola;
--   · FALLA la M del piloto: no hay rápidos con topK 100, y los 3 con la cifra son con 25: 8 de los 8 documentos que tenía el corpus
--     (los que están analizados; la organización tiene 45 en total). En el ensayo, con 100, de 13 a 16;
--   · FALLA el coste de las tandas de 5: 0,81 / 1,21 / 1,34 céntimos y no de 2 a 9. En esos días no hay ninguna de NOR-10: son todas de
--     textos cortos. Los segundos: mediana 15,6, como la predicción; máximo 17,3 y no de 50 a 80, por lo mismo;
--   · POR ESO LA LÍNEA 8 SÓLO VALE PARA TEXTOS CORTOS. Las tandas de 5 de los largos son las del 21/12 (SQL_COLA_02): NOR-10, 7,05
--     céntimos y 73,1 s la primera, y 3,50 y 32,3 s la segunda; NOR-11, 3,79 y 38,5 s, y 2,67 y 26,3 s.
--
-- LÍMITE: no dice qué versiones se activaron con un análisis malo; eso no quedó guardado.
-- Probada en PGlite (claude/arneses/cola/sql-cola-07-antes-de-encender.test.ts), con mutantes.
-- ============================================================================
WITH orgs(org, nombre) AS (
  VALUES ('68bf28c3-8352-4052-8eb4-3a7e31b74b53', 'piloto'),
         ('1e29fc25-21fb-42d7-82a4-605374fa4003', 'ensayo')
),
parametros AS (
  SELECT '2026-08-21 00:00:00 Europe/Madrid'::timestamptz AS nace, '2026-12-24 00:00:00 Europe/Madrid'::timestamptz AS arreglado,
         '19e651294d5e8f47'::text AS plantilla, 'claude-haiku-5-5'::text AS juez  -- ← el juez de hoy (lo comprueba el arnés)
),
docs AS (
  SELECT d.id::text AS doc, d.org_id::text AS org, d.content_hash AS hash, coalesce(d.active_generation, 1) AS gen,
         d.active_generation AS gen_leida, coalesce(length(d.provider_file_id), 0) > 0 AS de_la_nube
  FROM public.documents d JOIN orgs o ON o.org = d.org_id::text
),
esperan AS (
  SELECT s.document_id::text AS doc, s.org_id::text AS org, s.content_hash AS hash, s.analysis_result_id::text AS analisis
  FROM public.document_staged s JOIN orgs o ON o.org = s.org_id::text
),
parejas AS (
  SELECT cp.analysis_result_id::text AS analisis, cp.org_id::text AS org, cp.analizado_hash,
         coalesce(cp.huella_de_la_plantilla = p.plantilla AND cp.modelo_del_juez = p.juez AND cp.estado IN ('leida', 'cortada')
           AND cp.lectura IN ('pareja_entera', 'corte_honesto')
           AND (cp.candidato_hash = d.hash
                OR (d.hash IS NULL AND cp.candidato_hash IS NULL AND cp.candidato_generacion = d.gen_leida)), false) AS cuenta,
         EXISTS (SELECT 1 FROM docs x WHERE x.org = cp.org_id::text AND x.hash = cp.analizado_hash)
           OR EXISTS (SELECT 1 FROM esperan e WHERE e.org = cp.org_id::text AND e.hash = cp.analizado_hash) AS en_uso
  FROM public.comparaciones_de_parejas cp CROSS JOIN parametros p
  JOIN orgs o ON o.org = cp.org_id::text
  LEFT JOIN docs d ON d.doc = cp.candidato_document_id::text AND d.org = cp.org_id::text
),
textos AS (SELECT analisis, min(analizado_hash) AS hash FROM parejas GROUP BY analisis),
rapidos AS (
  SELECT o.nombre, ar.id::text AS analisis, ar.document_id::text AS doc, ar.created_at,
    CASE
      WHEN c ? 'trozos.de_la_version_en_espera' OR c ? 'trozos.del_texto_recibido' THEN 'posterior'
      WHEN c ? 'portero.version_cambiada' THEN 'malo'
      WHEN ar.created_at >= p.arreglado THEN 'no'
      WHEN d.doc IS NOT NULL AND NOT d.de_la_nube THEN 'no'
      WHEN d.gen = 1 AND d.hash = t.hash THEN 'no'
      ELSE 'dudoso'
    END AS clase
  FROM orgs o CROSS JOIN parametros p
  JOIN public.analysis_results ar ON ar.org_id::text = o.org
  CROSS JOIN LATERAL (SELECT coalesce(ar.pipeline_counters, '{}'::jsonb) AS c) k
  LEFT JOIN docs d ON d.doc = ar.document_id::text AND d.org = o.org
  LEFT JOIN textos t ON t.analisis = ar.id::text
  WHERE ar.analysis_type = 'quick' AND ar.document_id IS NOT NULL AND ar.created_at >= p.nace
),
sospechosos AS (
  SELECT r.nombre, r.analisis, r.doc, r.created_at, r.clase, count(pa.analisis) AS parejas,
         count(*) FILTER (WHERE pa.cuenta) AS cuentan, count(*) FILTER (WHERE pa.cuenta AND pa.en_uso) AS deciden
  FROM rapidos r LEFT JOIN parejas pa ON pa.analisis = r.analisis
  WHERE r.clase IN ('malo', 'dudoso')
  GROUP BY r.nombre, r.analisis, r.doc, r.created_at, r.clase
),
indicios AS (
  SELECT o.nombre, (ar.analysis->'criba'->>'topK')::int AS k, (ar.analysis->'criba'->>'documentosConIndicios')::int AS m,
         (ar.analysis->'criba'->>'documentosEnElCorpus')::int AS corpus
  FROM orgs o JOIN public.analysis_results ar ON ar.org_id::text = o.org
  WHERE ar.analysis_type = 'quick' AND jsonb_typeof(ar.analysis->'criba') = 'object'
),
-- LA TABLA DE PRECIOS, USD por millón de tokens
precios(modelo, entrada, salida, escritura, lectura) AS (
  VALUES ('claude-haiku-4-5-20251001', 1.00, 5.00, 1.25, 0.10),
         ('claude-haiku-5-5',          0.10, 0.50, 0.125, 0.01),
         ('claude-sonnet-4-6',         3.00, 15.00, 3.75, 0.30)
),
tandas AS (
  SELECT ar.id::text AS analisis, ar.created_at, (ar.analysis->'cola'->>'enLaTanda')::int AS en_la_tanda,
         (ar.analysis->'cola'->>'comparadas')::int AS n, (ar.analysis->'cola'->>'conIndicios')::int AS m,
         ar.analysis->'llamadasAlModelo' AS llamadas, coalesce((ar.pipeline_counters->>'arbitro.llamadas')::int, 0) AS arbitro,
         (SELECT ul.latency_ms FROM public.usage_logs ul
          WHERE ul.org_id::text = o.org AND ul.endpoint = '/api/analyze-v2' AND ul.user_query = ar.document_name || ' (rápido)'
            AND ul.created_at <= ar.created_at AND ul.created_at > ar.created_at - interval '60 seconds'
          ORDER BY ul.created_at DESC LIMIT 1) / 1000.0 AS segundos
  FROM orgs o JOIN public.analysis_results ar ON ar.org_id::text = o.org
  WHERE o.nombre = 'ensayo' AND ar.analysis_type = 'quick' AND jsonb_typeof(ar.analysis->'cola') = 'object'
    AND ar.created_at >= '2026-12-28 00:00:00 Europe/Madrid'::timestamptz AND ar.created_at < '2026-12-30 00:00:00 Europe/Madrid'::timestamptz
),
peticiones AS (
  SELECT t.analisis, x.p->>'etapa' AS etapa, pr.modelo IS NULL AS sin_precio,
         (coalesce((x.p->'tokens'->>'entrada')::numeric, 0) * pr.entrada + coalesce((x.p->'tokens'->>'salida')::numeric, 0) * pr.salida
          + coalesce((x.p->'tokens'->>'escrituraCache')::numeric, 0) * pr.escritura
          + coalesce((x.p->'tokens'->>'lecturaCache')::numeric, 0) * pr.lectura) / 1e4 AS centimos,
         (x.p->>'comienzoMs')::numeric AS empieza,
         (x.p->>'comienzoMs')::numeric + (x.p->>'esperaMs')::numeric + (x.p->>'latenciaMs')::numeric AS acaba
  FROM tandas t
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(t.llamadas->'peticiones') = 'array' THEN t.llamadas->'peticiones' ELSE '[]'::jsonb END) x(p)
  LEFT JOIN precios pr ON pr.modelo = x.p->>'modelo'
),
medidas AS (
  SELECT t.analisis, t.created_at, t.en_la_tanda, t.n, t.m, t.arbitro, t.segundos, sum(q.centimos) AS centimos,
         sum(q.centimos) FILTER (WHERE q.etapa = 'juez') AS centimos_juez,
         (max(q.acaba) FILTER (WHERE q.etapa = 'juez') - min(q.empieza) FILTER (WHERE q.etapa = 'juez')) / 1000.0 AS juez,
         count(*) FILTER (WHERE q.sin_precio) + coalesce((t.llamadas->'fueraDelDetalle'->>'peticiones')::int, 0) AS sin_contar
  FROM tandas t LEFT JOIN peticiones q ON q.analisis = t.analisis
  GROUP BY t.analisis, t.created_at, t.en_la_tanda, t.n, t.m, t.arbitro, t.segundos, t.llamadas
),
resumen AS (
  SELECT count(*) AS todas, count(*) FILTER (WHERE en_la_tanda = 5) AS de_5, count(*) FILTER (WHERE en_la_tanda = 0) AS vacias,
         count(segundos) FILTER (WHERE en_la_tanda = 5) AS con_segundos,
         min(centimos) FILTER (WHERE en_la_tanda = 5) AS c_min, max(centimos) FILTER (WHERE en_la_tanda = 5) AS c_max,
         percentile_cont(0.5) WITHIN GROUP (ORDER BY centimos) FILTER (WHERE en_la_tanda = 5) AS c_med,
         min(segundos) FILTER (WHERE en_la_tanda = 5) AS s_min, max(segundos) FILTER (WHERE en_la_tanda = 5) AS s_max,
         percentile_cont(0.5) WITHIN GROUP (ORDER BY segundos) FILTER (WHERE en_la_tanda = 5) AS s_med,
         percentile_cont(0.5) WITHIN GROUP (ORDER BY centimos + centimos_juez) FILTER (WHERE en_la_tanda = 5) AS c10_med,
         max(centimos + centimos_juez) FILTER (WHERE en_la_tanda = 5) AS c10_max,
         percentile_cont(0.5) WITHIN GROUP (ORDER BY segundos + juez) FILTER (WHERE en_la_tanda = 5) AS s10_med,
         max(segundos + juez) FILTER (WHERE en_la_tanda = 5) AS s10_max,
         max(segundos) FILTER (WHERE en_la_tanda = 5) + max(juez) FILTER (WHERE en_la_tanda = 5) AS s10_peor,
         count(*) FILTER (WHERE en_la_tanda = 5 AND segundos + juez > 120) AS no_caben
  FROM medidas
)
SELECT linea FROM (
  SELECT 1 AS n, o.nombre AS k, '' AS k2, format(
      '1 · %s · rápidos de la bandeja desde el 21/08: %s · MALOS: %s · DUDOSOS (techo): %s · no lo son: %s · posteriores al arreglo (control): %s',
      o.nombre, count(r.analisis), count(*) FILTER (WHERE clase = 'malo'), count(*) FILTER (WHERE clase = 'dudoso'),
      count(*) FILTER (WHERE clase = 'no'), count(*) FILTER (WHERE clase = 'posterior')) AS linea
  FROM orgs o LEFT JOIN rapidos r ON r.nombre = o.nombre GROUP BY o.nombre
  UNION ALL
  SELECT 2, o.nombre, '', format(
      '2 · %s · parejas de los malos: %s, de los dudosos: %s · la cola las daría por comparadas: %s · DE UN TEXTO EN USO: %s (malos %s, dudosos %s)',
      o.nombre, coalesce(sum(parejas) FILTER (WHERE clase = 'malo'), 0), coalesce(sum(parejas) FILTER (WHERE clase = 'dudoso'), 0),
      coalesce(sum(cuentan), 0), coalesce(sum(deciden), 0), coalesce(sum(deciden) FILTER (WHERE clase = 'malo'), 0),
      coalesce(sum(deciden) FILTER (WHERE clase = 'dudoso'), 0))
  FROM orgs o LEFT JOIN sospechosos s ON s.nombre = o.nombre GROUP BY o.nombre
  UNION ALL
  SELECT 3, o.nombre, '', format('3 · %s · versiones en espera ahora: %s · atadas a un análisis malo o dudoso: %s',
      o.nombre, count(e.doc), count(s.analisis))
  FROM orgs o LEFT JOIN esperan e ON e.org = o.org LEFT JOIN sospechosos s ON s.analisis = e.analisis GROUP BY o.nombre
  UNION ALL
  SELECT 4, nombre, to_char(created_at AT TIME ZONE 'UTC', 'YYYYMMDDHH24MISS') || analisis, format(
      '4 · %s · %s · análisis %s · documento %s · %s · parejas %s, daría por comparadas %s, de un texto en uso %s',
      nombre, to_char(created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI'), analisis, doc, clase, parejas, cuentan, deciden)
  FROM sospechosos WHERE cuentan > 0
  UNION ALL
  SELECT 5, nombre, lpad(k::text, 4, '0'), format(
      '5 · %s · topK %s: %s rápidos · documentos con indicios, de %s a %s, media %s · corpus, de %s a %s',
      nombre, k, count(*), min(m), max(m), round(avg(m), 1), coalesce(min(corpus)::text, '—'), coalesce(max(corpus)::text, '—'))
  FROM indicios GROUP BY nombre, k
  UNION ALL
  SELECT 6, 'ensayo', to_char(created_at AT TIME ZONE 'UTC', 'YYYYMMDDHH24MISS') || analisis, format(
      '6 · tanda del %s · %s documentos · va por %s de %s · %s céntimos de dólar (juez %s) · %s s (juez %s s) · árbitro, %s llamadas%s',
      to_char(created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI'), en_la_tanda, n, m, coalesce(round(centimos, 2)::text, '—'),
      coalesce(round(centimos_juez, 2)::text, '—'), coalesce(round(segundos, 1)::text, '—'), coalesce(round(juez, 1)::text, '—'), arbitro,
      CASE WHEN sin_contar > 0 THEN format(' · ⚠️ %s peticiones sin precio: el coste se queda corto', sin_contar) ELSE '' END)
  FROM medidas
  UNION ALL
  SELECT 7, 'ensayo', '', format(
      '7 · tandas del 28 y el 29/12: %s · de 5: %s (con segundos: %s) · vacías: %s · LAS DE 5, mínimo / mediana / máximo: %s / %s / %s céntimos de dólar · %s / %s / %s s',
      todas, de_5, con_segundos, vacias, coalesce(round(c_min, 2)::text, '—'), coalesce(round(c_med::numeric, 2)::text, '—'),
      coalesce(round(c_max, 2)::text, '—'), coalesce(round(s_min, 1)::text, '—'), coalesce(round(s_med::numeric, 1)::text, '—'),
      coalesce(round(s_max, 1)::text, '—'))
  FROM resumen
  UNION ALL
  SELECT 8, 'ensayo', '', format(
      '8 · con tandas de 10 (ESTIMADO) · mediana %s céntimos de dólar y %s s · máximo %s céntimos y %s s · peor caso %s s · pasarían de 120 s: %s de %s',
      coalesce(round(c10_med::numeric, 2)::text, '—'), coalesce(round(s10_med::numeric, 1)::text, '—'), coalesce(round(c10_max, 2)::text, '—'),
      coalesce(round(s10_max, 1)::text, '—'), coalesce(round(s10_peor, 1)::text, '—'), no_caben, con_segundos)
  FROM resumen
) x ORDER BY n, k, k2;
