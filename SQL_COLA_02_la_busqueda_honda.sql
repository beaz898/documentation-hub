-- ============================================================================
-- SQL_COLA_02 · LA BÚSQUEDA HONDA, MEDIDA: NOR-11 Y NOR-10 POR LA SUBIDA DEL CHAT — SÓLO LECTURA
-- ESTADO: ✅ EJECUTADO por el director el 22/12/2026, tras borrar la variable (salida pegada a las 14:36, archivada en
-- claude/Salidas_Busqueda_Honda_2026-12-22.md; leída en claude/Predicciones_34_Conflicto_Normativo.md, 22/12, 14:40).
-- Sólo SELECT: no escribe, no borra, no cambia nada. Saca nombres de documento,
-- huellas, números y horas; ningún texto.
--
-- QUÉ CONTESTA (arquitecto, 22/12/2026, 13:40, punto 4), en la ORGANIZACIÓN DEL ENSAYO (la excepción a «sólo la
-- organización de la casa» la da el director con el UID de su usuario del ensayo):
--   · LOS DOCUMENTOS de la organización, con su `content_hash` entero: con qué corpus se midió (el ensayo del banco tenía
--     16). Si uno cambia, su huella cambia, y la medida deja de ser comparable con la de «Profundidad».
--   · POR CADA RÁPIDO de la subida del chat de NOR-11 y de NOR-10 (sin documento: `document_id` nulo, y con la huella del
--     texto igual a la del documento del corpus, `huellaDelAnalizado` = `content_hash`), en orden: el topK con que buscó
--     (`termometro.topK`: 25 es el interruptor apagado; 50 o 100, su valor), lo que tardó la búsqueda
--     (`termometro.ms_busqueda`, desde el 22/12), los propios excluidos (`termometro.denominadores.propios_excluidos`),
--     M (`criba.documentosConIndicios`, la cola de la criba: existe con la cola apagada), los segundos de la ruta
--     (`usage_logs.latency_ms`) y el coste del modelo (`analysis.llamadasAlModelo`, con la tabla de precios de abajo).
--   · y LA LÍNEA DE 4c: los rápidos de la organización con la cola cuya tanda siguiente no tendría candidato
--     (`cola.sinCandidato` > 0, «X de M»), con su denominador.
--
-- LA PREDICCIÓN DE M (la de «Profundidad», 22/12, archivada en claude/Predicciones_34_Conflicto_Normativo.md: con 25,
-- «hoy», con la copia del analizado en el índice; con 50 y 100, «sin su copia», que es lo que hace el filtro):
--   NOR-11: 25 → 10, 50 → 13, 100 → 13.   NOR-10: 25 → 13, 50 → 14, 100 → 15.
-- Con 50 o 100 los propios excluidos son ESPERADO CERO (claude/Contrato_Contadores.md, «La búsqueda honda»): el filtro
-- `documentId $ne` deja la copia fuera en la consulta y la criba ya no tiene nada que quitar. Con 25 se predicen más de 0:
-- la copia ocupa sitios y la criba la quita. Los rápidos del 21/12 (topK 25) son el control de que el contador sabe subir.
--
-- POR QUÉ ESTE CAMINO (respuesta al punto 3): la subida del chat con el MISMO nombre que el del corpus sale «Duplicado
-- exacto» y no busca. «Mejorar con IA» → «Reanalizar rápido» manda el homónimo del corpus como documento a reemplazar
-- (`documentoAReemplazar`, components/improvement/useCrossDocAnalysis.ts:121), y la ruta lo hace el excluido
-- (`sujetosDelAnalisis`, lib/analysis/sujetos.ts:165; `unicoExcluido`, :211; app/api/analyze-v2/route.ts:213). Es el
-- camino de SQL_COLA_01, y la copia del corpus es justo lo que el filtro tiene que quitar.
--
-- ⚠️ LO QUE NO DICE:
--   · los SEGUNDOS son los de `usage_logs`, que la ruta escribe ANTES de guardar el análisis: se toma la fila de la
--     ruta («<nombre> (rápido)») de los 60 s anteriores a la del análisis. Si no hay, lo dice. No cuenta el guardado.
--   · el COSTE es el de las peticiones con detalle del registro. Si hay `fueraDelDetalle` (más de 200 peticiones), esas
--     no traen modelo y no se pueden poner precio: la línea lo avisa y el coste se queda corto.
--   · la tabla de precios es COPIA de lib/observability/llm-pricing.ts; el arnés comprueba que coinciden.
--
-- Probada en PGlite (claude/arneses/cola/sql-cola-02-la-busqueda-honda.test.ts), con mutantes.
-- ============================================================================
WITH parametros AS (
  SELECT 'b109fa08-c443-46e0-b5a1-eb8f784a6b26'::uuid AS usuario   -- ← USUARIO DEL ENSAYO (UID; NO es la organización)
),
prediccion AS (   -- M predicha por topK (Profundidad, 22/12)
  SELECT * FROM (VALUES
    (1, 25, 10), (1, 50, 13), (1, 100, 13),
    (2, 25, 13), (2, 50, 14), (2, 100, 15)
  ) v(n, topk, m)
),
-- LA TABLA DE PRECIOS, USD por millón de tokens: copia de lib/observability/llm-pricing.ts (ver la cabecera)
precios AS (
  SELECT * FROM (VALUES
    ('claude-haiku-4-5-20251001', 1.00, 5.00, 1.25, 0.10),
    ('claude-haiku-5-5',          0.10, 0.50, 0.125, 0.01),
    ('claude-sonnet-4-6',         3.00, 15.00, 3.75, 0.30)
  ) AS x(modelo, entrada, salida, escritura, lectura)
),
resolucion AS (
  SELECT count(m.org_id) AS pertenencias, CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org
  FROM parametros p LEFT JOIN public.memberships m ON m.user_id = p.usuario
),
docs AS (
  SELECT d.id::text AS id, d.name, d.analysis_status, d.content_hash,
         coalesce(length(d.provider_file_id), 0) > 0 AS en_la_nube
  FROM public.documents d WHERE d.org_id::text = (SELECT org FROM resolucion)
),
analizados AS (SELECT * FROM (VALUES (1, 'NOR-11'), (2, 'NOR-10')) v(n, analizado)),
doc AS (   -- el documento del corpus de cada analizado, por su prefijo con la guarda del dígito; tiene que ser UNO
  SELECT a.n, a.analizado, count(d.id) AS cuantos, min(d.name) AS name, min(d.analysis_status) AS estado,
         bool_or(d.en_la_nube) AS en_la_nube, min(d.content_hash) AS hash
  FROM analizados a LEFT JOIN docs d ON d.name ~ ('^' || a.analizado || '([^0-9]|$)')
  GROUP BY a.n, a.analizado
),
rapidos AS (   -- los rápidos de la subida del chat con este texto
  SELECT dd.n, dd.analizado, ar.id::text AS id, ar.created_at, ar.document_name, ar.analysis AS a,
         coalesce((ar.analysis->>'isDuplicate')::boolean, false) AS duplicado,
         CASE WHEN jsonb_typeof(ar.analysis->'termometro') = 'object' THEN ar.analysis->'termometro' END AS t,
         CASE WHEN jsonb_typeof(ar.analysis->'criba') = 'object' THEN (ar.analysis->'criba'->>'documentosConIndicios')::int END AS m,
         CASE WHEN jsonb_typeof(ar.analysis->'cola') = 'object' THEN ar.analysis->'cola' END AS cola
  FROM doc dd JOIN public.analysis_results ar
    ON ar.org_id::text = (SELECT org FROM resolucion) AND ar.document_id IS NULL AND ar.analysis_type = 'quick'
   AND ar.analysis->>'huellaDelAnalizado' = dd.hash
  WHERE dd.cuantos = 1 AND dd.hash IS NOT NULL
),
medidas AS (
  SELECT r.*, (r.t->>'topK')::int AS topk, (r.t->>'ms_busqueda')::int AS ms_busqueda,
         (r.t->'denominadores'->>'propios_excluidos')::int AS propios
  FROM rapidos r
),
uso AS (   -- la fila de la ruta en usage_logs: la última de los 60 s anteriores, con el nombre del análisis
  SELECT m.id, u.latency_ms
  FROM medidas m
  LEFT JOIN LATERAL (
    SELECT ul.latency_ms FROM public.usage_logs ul
    WHERE ul.org_id::text = (SELECT org FROM resolucion) AND ul.endpoint = '/api/analyze-v2'
      AND ul.user_query = m.document_name || ' (rápido)'
      AND ul.created_at <= m.created_at AND ul.created_at > m.created_at - interval '60 seconds'
    ORDER BY ul.created_at DESC LIMIT 1
  ) u ON true
),
peticiones AS (
  SELECT m.id, x.p->>'modelo' AS modelo,
         coalesce((x.p->'tokens'->>'entrada')::bigint, 0) AS te, coalesce((x.p->'tokens'->>'salida')::bigint, 0) AS ts,
         coalesce((x.p->'tokens'->>'escrituraCache')::bigint, 0) AS tw, coalesce((x.p->'tokens'->>'lecturaCache')::bigint, 0) AS tr
  FROM medidas m
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(m.a->'llamadasAlModelo'->'peticiones') = 'array'
                                               THEN m.a->'llamadasAlModelo'->'peticiones' ELSE '[]'::jsonb END) x(p)
),
coste AS (
  SELECT m.id,
         coalesce(sum((q.te * pr.entrada + q.ts * pr.salida + q.tw * pr.escritura + q.tr * pr.lectura) / 1e6), 0) AS usd,
         count(q.id) AS peticiones,
         count(q.id) FILTER (WHERE pr.modelo IS NULL) AS sin_precio,
         coalesce((m.a->'llamadasAlModelo'->'fueraDelDetalle'->>'peticiones')::int, 0) AS fuera
  FROM medidas m LEFT JOIN peticiones q ON q.id = m.id LEFT JOIN precios pr ON pr.modelo = q.modelo
  GROUP BY m.id, m.a
),
con_cola AS (   -- 4c: todos los rápidos de la organización con la cola
  SELECT ar.created_at, (ar.analysis->'cola'->>'sinCandidato')::int AS x, (ar.analysis->'cola'->>'conIndicios')::int AS m
  FROM public.analysis_results ar
  WHERE ar.org_id::text = (SELECT org FROM resolucion) AND ar.analysis_type = 'quick'
    AND jsonb_typeof(ar.analysis->'cola') = 'object'
),
lineas AS (
  SELECT 0 AS n, 0 AS orden, NULL::timestamptz AS cuando, ''::text AS clave,
    CASE WHEN (SELECT pertenencias FROM resolucion) <> 1
      THEN format('⚠️ el usuario tiene %s pertenencias (tiene que ser una): no se lee nada', (SELECT pertenencias FROM resolucion))
      ELSE 'la búsqueda honda: NOR-11 y NOR-10, la subida del chat; el más antiguo primero' END AS linea
  UNION ALL
  SELECT 0, 1, NULL, '',
    format('LOS DOCUMENTOS DE LA ORGANIZACIÓN: %s', (SELECT count(*) FROM docs))
    || CASE WHEN (SELECT count(*) FROM docs) = 16 THEN ' (los 16 del ensayo del banco)'
            ELSE ' · ⚠️ el ensayo del banco tenía 16: el corpus no es el de «Profundidad»' END
  UNION ALL
  SELECT 0, 2, NULL, d.name,
    format('   %s · %s%s · %s', d.name, coalesce(d.analysis_status, 'sin estado'),
           CASE WHEN d.en_la_nube THEN ' · con original en la nube' ELSE '' END,
           coalesce(d.content_hash, '⚠️ SIN HUELLA'))
  FROM docs d
  UNION ALL
  SELECT dd.n, 1, NULL, '',
    dd.analizado || ' · ' ||
    CASE
      WHEN dd.cuantos = 0 THEN format('⚠️ ningún documento empieza por %s', dd.analizado)
      WHEN dd.cuantos > 1 THEN format('⚠️ %s documentos empiezan por %s: tiene que ser uno', dd.cuantos, dd.analizado)
      ELSE format('el del corpus se llama «%s» (sube el fichero con ESE nombre)', dd.name)
        || CASE WHEN dd.estado = 'analizado' THEN ' · en el corpus' ELSE format(' · ⚠️ no está en el corpus (estado %s)', coalesce(dd.estado, 'sin estado')) END
        || CASE WHEN dd.en_la_nube THEN ' · ⚠️ tiene original en la nube: «Reanalizar» no lo excluiría' ELSE ' · sin original en la nube' END
        || CASE WHEN dd.hash IS NULL THEN ' · ⚠️ SIN HUELLA: no se puede leer nada de él' ELSE '' END
        || format(' · rápidos de la subida del chat con este texto: %s', (SELECT count(*) FROM rapidos r WHERE r.n = dd.n))
    END
  FROM doc dd
  UNION ALL
  SELECT m.n, 2, m.created_at, '',
    format('%s · %s · ', m.analizado, to_char(m.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI:SS')) ||
    CASE
      WHEN m.duplicado THEN 'duplicado exacto: no busca (la entrada)'
      WHEN m.t IS NULL OR m.topk IS NULL THEN '⚠️ sin termómetro con topK' || coalesce(' (' || (m.t->>'motivo') || ')', '')
      ELSE format('topK %s', m.topk)
        || CASE m.topk WHEN 25 THEN ' (apagado)' WHEN 50 THEN ' (a 50)' WHEN 100 THEN ' (a 100)' ELSE ' ⚠️ (ni 25, ni 50, ni 100)' END
        || format(' · búsqueda %s', coalesce(m.ms_busqueda || ' ms', '— (anterior al 22/12)'))
        || format(' · propios excluidos %s', coalesce(m.propios::text, '—'))
        || CASE WHEN m.topk IN (50, 100) AND coalesce(m.propios, 0) > 0 THEN ' ⚠️ ESPERADO CERO: el filtro no dejó fuera la copia'
                WHEN m.topk IN (50, 100) THEN ' (esperado 0)' ELSE '' END
        || format(' · M %s', coalesce(m.m::text, '— (sin criba)'))
        || CASE WHEN p.m IS NULL OR m.m IS NULL THEN ''
                WHEN m.m = p.m THEN format(' (predicha %s: como se predijo)', p.m)
                ELSE format(' ⚠️ (predicha %s: distinta)', p.m) END
    END
    || CASE WHEN m.cola IS NULL THEN ' · sin cola'
            ELSE format(' · la cola: N %s de M %s, sin candidato %s', m.cola->>'comparadas', m.cola->>'conIndicios', m.cola->>'sinCandidato') END
    || CASE WHEN u.latency_ms IS NULL THEN ' · segundos: ⚠️ sin fila de la ruta en usage_logs en los 60 s anteriores'
            ELSE ' · segundos ' || replace(to_char(u.latency_ms / 1000.0, 'FM9990.0'), '.', ',') END
    || format(' · coste %s $ en %s peticiones', replace(to_char(c.usd, 'FM990.0000'), '.', ','), c.peticiones)
    || CASE WHEN c.sin_precio > 0 THEN format(' · ⚠️ %s con un modelo sin precio (no cuentan)', c.sin_precio) ELSE '' END
    || CASE WHEN c.fuera > 0 THEN format(' · ⚠️ %s fuera del detalle, sin modelo: el coste se queda corto', c.fuera) ELSE '' END
  FROM medidas m JOIN uso u ON u.id = m.id JOIN coste c ON c.id = m.id
  LEFT JOIN prediccion p ON p.n = m.n AND p.topk = m.topk
  UNION ALL
  SELECT 9, 1, NULL, '',
    format('4c · rápidos de la organización con la cola: %s · con la tanda siguiente sin candidato (sinCandidato > 0): %s',
           (SELECT count(*) FROM con_cola), (SELECT count(*) FROM con_cola WHERE x > 0))
  UNION ALL
  SELECT 9, 2, k.created_at, '',
    format('   ⚠️ COLA_SIN_CANDIDATO · %s · %s de %s', to_char(k.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI:SS'), k.x, k.m)
  FROM con_cola k WHERE k.x > 0
)
SELECT linea FROM lineas
WHERE (n = 0 AND orden = 0) OR (SELECT pertenencias FROM resolucion) = 1
ORDER BY n, orden, cuando NULLS FIRST, clave;
