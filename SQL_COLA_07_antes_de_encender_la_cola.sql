-- ============================================================================
-- SQL_COLA_07 · ANTES DE DEJAR LA COLA ENCENDIDA — SÓLO LECTURA
-- ESTADO: PENDIENTE DE EJECUTAR. Escrita el 31/12/2026 (arquitecto, 00:13, punto 3a).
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
--
-- PREDICCIÓN (Code, 31/12/2026, antes de ejecutarla):
--   · ensayo: malos 0, dudosos 0, posteriores al arreglo 11 o más; 1 versión en espera, o 0 si ya se activó «diez litros»;
--   · piloto: malos 0. Dudosos, no lo sé;
--   · DE UN TEXTO EN USO: 0 en las dos. La cola sólo cuenta filas con la huella de la plantilla, que se escribe desde el 21/12,
--     y no consta ningún rápido de la bandeja de la casa entre ese día y el arreglo;
--   · la M del piloto con topK 100, si hay alguno: entre 25 y 44 de 45. En el ensayo, hasta 16 de 17.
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
) x ORDER BY n, k, k2;
