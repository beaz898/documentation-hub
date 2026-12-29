-- ============================================================================
-- SQL_COLA_03 · EL ENSAYO DE 4d: LA COLA EN EL CHAT Y EN LA BANDEJA — SÓLO LECTURA
-- ESTADO: EJECUTADA por el director el 24/12/2026 (antes de encender) y el 29/12/2026 (al acabar). Escrita el 23/12/2026.
-- Sólo SELECT: no escribe, no borra, no cambia nada. Saca nombres de documento, números y horas; ningún texto.
-- Se ejecuta DOS veces: ANTES de encender nada y AL ACABAR. El plan y la predicción: claude/ensayo-4d/PLAN_4d.md.
--
-- QUÉ CONTESTA, en la ORGANIZACIÓN DEL ENSAYO (la da el director con el UID de su usuario del ensayo):
--   1 · LOS DOCUMENTOS: estado, origen, generación activa (sube en uno con cada versión activada) y si hay una versión en
--       espera, con su análisis o sin él.
--   2 · CADA RÁPIDO desde `desde`, en orden: por dónde entró (chat, sin documento; bandeja, con él), N de M, los de antes
--       y los de esta tanda con sus nombres (`comparaciones_de_parejas`), lo encontrado y contra qué documento, y lo que
--       decidió la puerta (`portero.version_cambiada`, `cola.no_activa_por_pendientes`, `cola.no_anade_por_pendientes`).
--       En los de la bandeja, DE DÓNDE SALIERON LOS TROZOS que leyeron la búsqueda y el juez (arquitecto, 23/12, 19:26, 3c;
--       `trozos-del-revisado.ts`): de la versión en espera, o del texto recibido. «No consta» es de antes del arreglo.
--   3 · LOS «SEGUIR» RECHAZADOS POR TEXTO CAMBIADO y los créditos que se anotaron (tienen que ser 0).
--   4 · LOS CRÉDITOS anotados en la ruta de análisis desde `desde`.
--   5 · NOR-10, LO YA COMPARADO (arquitecto, 23/12, 16:45, punto 2f): qué documentos del corpus le constan comparados a la cola
--       con el texto, el juez y la plantilla de hoy, cuándo, y si aquel rápido llevaba cola o no; y cuáles faltan. Es el
--       criterio de `cola-de-parejas.ts` (`leerLasFilas` y `comparadasDeHoy`). Si falta alguno con indicios, ése se lee.
-- Se ejecuta TAL CUAL las dos veces: no hay que editar nada.
--
-- ⚠️ LO QUE NO DICE:
--   · los 409 de «Activar» y «Descartar» no dejan fila: se ven en la pantalla y en que el bloque 1 no cambia;
--   · los créditos son los ANOTADOS; una devolución por análisis incompleto no se resta (la línea del análisis lo avisa);
--   · un rápido que entra por la ventana de mejora de una subida sale como «chat»: tampoco tiene documento.
--
-- Probada en PGlite (claude/arneses/cola/sql-cola-03-el-ensayo-de-4d.test.ts), con mutantes.
-- ============================================================================
WITH parametros AS (
  SELECT 'b109fa08-c443-46e0-b5a1-eb8f784a6b26'::uuid AS usuario,             -- ← USUARIO DEL ENSAYO (UID; NO es la organización)
         '2026-12-23 00:00:00 Europe/Madrid'::timestamptz AS desde,           -- ← el ensayo empieza después
         '19e651294d5e8f47'::text AS plantilla, 'claude-haiku-5-5'::text AS juez  -- ← el juez de hoy (lo comprueba el arnés)
),
resolucion AS (
  SELECT count(m.org_id) AS pertenencias, CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org
  FROM parametros p LEFT JOIN public.memberships m ON m.user_id = p.usuario
),
docs AS (
  SELECT d.id, d.name, d.analysis_status, d.active_generation, d.content_hash, coalesce(length(d.provider_file_id), 0) > 0 AS en_la_nube,
         s.document_id IS NOT NULL AS espera, s.generation AS gen_espera, s.analysis_result_id IS NOT NULL AS espera_analizada
  FROM public.documents d
  LEFT JOIN public.document_staged s ON s.document_id = d.id AND s.org_id::text = d.org_id::text
  WHERE d.org_id::text = (SELECT org FROM resolucion)
),
rapidos AS (
  SELECT ar.id, ar.created_at, ar.document_name, ar.document_id, ar.recommendation,
         ar.contradictions_found, ar.overlaps_found, ar.style_problems_found, ar.analysis AS a,
         coalesce((ar.analysis->>'isDuplicate')::boolean, false) AS duplicado,
         CASE WHEN jsonb_typeof(ar.analysis->'cola') = 'object' THEN ar.analysis->'cola' END AS cola,
         coalesce(ar.pipeline_counters, '{}'::jsonb) AS c
  FROM public.analysis_results ar
  WHERE ar.org_id::text = (SELECT org FROM resolucion) AND ar.analysis_type = 'quick'
    AND ar.created_at >= (SELECT desde FROM parametros)
),
tandas AS (   -- los comparados EN cada análisis, por nombre
  SELECT r.id, string_agg(coalesce(d.name, '¿borrado?') || CASE cp.estado WHEN 'leida' THEN '' ELSE ' (' || cp.estado || ')' END, ', '
                          ORDER BY coalesce(d.name, '¿borrado?')) AS nombres
  FROM rapidos r JOIN public.comparaciones_de_parejas cp ON cp.analysis_result_id = r.id
  LEFT JOIN docs d ON d.id = cp.candidato_document_id
  GROUP BY r.id
),
contra AS (   -- contra qué documento es cada contradicción a la vista (las de esta tanda y las de antes)
  SELECT q.id, string_agg(q.doc || ' ' || q.n, ', ' ORDER BY q.doc) AS nombres
  FROM (
    SELECT r.id, coalesce(x.d->>'existingDocument', '¿?') AS doc, count(*) AS n
    FROM rapidos r
    CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(r.a->'discrepancies') = 'array' THEN r.a->'discrepancies' ELSE '[]'::jsonb END) x(d)
    GROUP BY r.id, coalesce(x.d->>'existingDocument', '¿?')
  ) q GROUP BY q.id
),
uso AS (
  SELECT ul.created_at, ul.credits_consumed, ul.error_message
  FROM public.usage_logs ul
  WHERE ul.org_id::text = (SELECT org FROM resolucion) AND ul.endpoint = '/api/analyze-v2'
    AND ul.created_at >= (SELECT desde FROM parametros)
),
nor10 AS (
  SELECT count(*) AS cuantos, min(content_hash) AS hash, min(id::text) AS id
  FROM docs WHERE name LIKE 'NOR-10%' AND analysis_status = 'analizado'
),
filas10 AS (   -- todas las filas del texto de NOR-10, y si cuentan hoy
  SELECT cp.candidato_document_id AS candidato, cp.estado, cp.created_at, cp.hallazgos, cp.analysis_result_id,
         cp.huella_de_la_plantilla = p.plantilla AND cp.modelo_del_juez = p.juez AND cp.estado IN ('leida', 'cortada')
           AND cp.lectura IN ('pareja_entera', 'corte_honesto')
           AND (cp.candidato_hash = d.content_hash
                OR (d.content_hash IS NULL AND cp.candidato_hash IS NULL AND cp.candidato_generacion = d.active_generation)) AS cuenta
  FROM public.comparaciones_de_parejas cp CROSS JOIN parametros p
  LEFT JOIN docs d ON d.id = cp.candidato_document_id
  WHERE cp.org_id::text = (SELECT org FROM resolucion) AND cp.analizado_hash = (SELECT hash FROM nor10)
),
ya10 AS (   -- por documento, la que vale: leída gana a cortada, y a igualdad, la más reciente
  SELECT DISTINCT ON (f.candidato) f.*, jsonb_typeof(ar.analysis->'cola') = 'object' AS con_cola
  FROM filas10 f LEFT JOIN public.analysis_results ar ON ar.id = f.analysis_result_id
  WHERE f.cuenta
  ORDER BY f.candidato, (f.estado = 'leida') DESC, f.created_at DESC
),
otros10 AS (
  SELECT d.name, y.candidato IS NOT NULL AS comparado, y.estado, y.created_at, y.hallazgos, y.con_cola
  FROM docs d LEFT JOIN ya10 y ON y.candidato = d.id
  WHERE d.analysis_status = 'analizado' AND d.id::text <> (SELECT id FROM nor10)
),
lineas AS (
  SELECT 0 AS n, 0 AS orden, NULL::timestamptz AS cuando, ''::text AS clave,
    CASE WHEN (SELECT pertenencias FROM resolucion) <> 1
      THEN format('⚠️ el usuario tiene %s pertenencias (tiene que ser una): no se lee nada', (SELECT pertenencias FROM resolucion))
      ELSE 'el ensayo de 4d: la cola en el chat y en la bandeja' END AS linea
  UNION ALL
  SELECT 1, 0, NULL, '',
    format('1 · documentos: %s · en el corpus: %s · con una versión en espera: %s', count(*),
           count(*) FILTER (WHERE analysis_status = 'analizado'), count(*) FILTER (WHERE espera))
  FROM docs
  UNION ALL
  SELECT 1, 1, NULL, d.name,
    format('   %s · %s · %s · generación activa %s', d.name, coalesce(d.analysis_status, 'sin estado'),
           CASE WHEN d.en_la_nube THEN 'de la nube' ELSE 'subido' END, coalesce(d.active_generation::text, '—'))
    || CASE WHEN d.espera THEN format(' · VERSIÓN EN ESPERA (generación %s, %s)', d.gen_espera,
                                      CASE WHEN d.espera_analizada THEN 'analizada' ELSE 'sin analizar' END) ELSE '' END
  FROM docs d
  UNION ALL
  SELECT 2, 0, NULL, '', format('2 · rápidos desde el 23/12: %s', count(*)) FROM rapidos
  UNION ALL
  SELECT 2, 1, r.created_at, r.id::text,
    format('   %s · %s · %s · ', to_char(r.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI:SS'), r.document_name,
           CASE WHEN r.document_id IS NULL THEN 'chat' ELSE 'bandeja' END)
    || CASE
         WHEN r.duplicado THEN 'duplicado exacto: no busca'
         WHEN r.cola IS NULL THEN '⚠️ SIN COLA'
         ELSE format('N %s de M %s (antes %s, en esta tanda %s, sin candidato %s)', r.cola->>'comparadas', r.cola->>'conIndicios',
                     r.cola->>'comparadasAntes', r.cola->>'enLaTanda', r.cola->>'sinCandidato')
              || CASE WHEN coalesce((r.cola->>'fallidasEnLaTanda')::int, 0) > 0 THEN format(' · ⚠️ %s fallidas', r.cola->>'fallidasEnLaTanda') ELSE '' END
              || CASE WHEN r.a->'termometro'->>'topK' = '100' THEN '' ELSE format(' · ⚠️ topK %s, no 100', coalesce(r.a->'termometro'->>'topK', '—')) END
              || format(' · comparados ahora: %s', coalesce(t.nombres, 'ninguno'))
       END
    || format(' · contradicciones %s%s · solapamientos %s · estilo %s · %s', r.contradictions_found,
              coalesce(' (' || k.nombres || ')', ''), r.overlaps_found, r.style_problems_found, coalesce(r.recommendation, 'sin recomendación'))
    || CASE WHEN r.c ? 'portero.version_cambiada' THEN format(' · portero: versión cambiada %s, retenida sólo por pendientes %s',
              r.c->>'portero.version_cambiada', coalesce(r.c->>'cola.no_activa_por_pendientes', '—')) ELSE '' END
    || CASE
         WHEN r.document_id IS NULL THEN ''
         WHEN r.c->>'trozos.de_la_version_en_espera' = '1' THEN ' · trozos: de la versión en espera'
         WHEN r.c->>'trozos.del_texto_recibido' = '1' THEN ' · ⚠️ trozos: del texto recibido'
         WHEN r.c ? 'portero.version_cambiada' THEN ' · ⚠️ trozos: no consta (anterior al arreglo)'
         ELSE ' · trozos: los suyos (sin versión en espera)' END
    || CASE WHEN r.document_id IS NULL AND r.cola IS NOT NULL THEN format(' · no añadida sólo por pendientes %s', coalesce(r.c->>'cola.no_anade_por_pendientes', '—')) ELSE '' END
    || CASE WHEN jsonb_typeof(r.a->'stageFailures') = 'array' AND jsonb_array_length(r.a->'stageFailures') > 0
            THEN format(' · ⚠️ INCOMPLETO (%s etapas): créditos devueltos', jsonb_array_length(r.a->'stageFailures')) ELSE '' END
  FROM rapidos r LEFT JOIN tandas t ON t.id = r.id LEFT JOIN contra k ON k.id = r.id
  UNION ALL
  SELECT 3, 0, NULL, '',
    format('3 · «seguir» rechazados por texto cambiado: %s · créditos anotados en ellos: %s (tienen que ser 0)', count(*), coalesce(sum(credits_consumed), 0))
  FROM uso WHERE error_message = 'cola.seguir_texto_cambiado'
  UNION ALL
  SELECT 4, 0, NULL, '',
    format('4 · créditos anotados en análisis desde el 23/12: %s, en %s llamadas · fallos que no son de texto cambiado: %s',
           coalesce(sum(credits_consumed), 0), count(*),
           count(*) FILTER (WHERE error_message IS NOT NULL AND error_message <> 'cola.seguir_texto_cambiado'))
  FROM uso
  UNION ALL
  SELECT 5, 0, NULL, '',
    CASE WHEN (SELECT cuantos FROM nor10) <> 1 OR (SELECT hash FROM nor10) IS NULL
      THEN format('5 · ⚠️ NOR-10: %s documentos en el corpus con ese código, o sin huella: no se puede decir', (SELECT cuantos FROM nor10))
      ELSE format('5 · NOR-10, ya comparado con el juez y la plantilla de hoy: %s de los otros %s del corpus · sin comparar: %s · filas de este texto: %s, de ellas no cuentan %s',
             count(*) FILTER (WHERE comparado), count(*), coalesce(string_agg(name, ', ' ORDER BY name) FILTER (WHERE NOT comparado), 'ninguno'),
             (SELECT count(*) FROM filas10), (SELECT count(*) FROM filas10 WHERE cuenta IS NOT TRUE)) END
  FROM otros10
  UNION ALL
  SELECT 5, 1, NULL, o.name,
    format('   %s · %s · %s · en un rápido %s · hallazgos %s', o.name, o.estado,
           to_char(o.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI'), CASE WHEN o.con_cola THEN 'con cola' ELSE 'sin cola' END, o.hallazgos)
  FROM otros10 o WHERE o.comparado AND (SELECT cuantos FROM nor10) = 1
)
SELECT linea FROM lineas
WHERE n = 0 OR (SELECT pertenencias FROM resolucion) = 1
ORDER BY n, orden, cuando NULLS FIRST, clave;
