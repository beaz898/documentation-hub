-- ============================================================================
-- SQL_COLA_01 · EL ENSAYO DE LA COLA: NOR-11 Y NOR-10, TANDA A TANDA — SÓLO LECTURA
-- ESTADO: ✅ EJECUTADO por el director el 21/12/2026, las DOS veces: antes del ensayo (filas ya comparadas 0 en los
-- dos) y al acabar (NOR-11: N 5 → 10 → 10 → 10 de M = 10; NOR-10: 5 → 10 → 13 → 13 de M = 13; las contradicciones no
-- bajan). Leída en claude/Predicciones_34_Conflicto_Normativo.md (21/12, 17:56).
-- Se ejecuta DOS veces: antes de subir nada (el bloque «antes») y al acabar las
-- subidas. Sólo SELECT: no escribe, no borra, no cambia nada. Saca nombres de documento, números y horas; ningún texto.
-- Si falla con «column ... huella_de_la_plantilla does not exist», no se ha ejecutado
-- supabase-comparaciones-de-parejas-plantilla.sql: para ahí.
--
-- QUÉ CONTESTA (plan del commit 3, apartado f, aprobado por el arquitecto el 21/12/2026, 09:20; commit 3d): en la
-- ORGANIZACIÓN DEL ENSAYO (la excepción a «sólo la organización de la casa» la da el director con el UID de su usuario
-- del ensayo), los rápidos de la SUBIDA DEL CHAT de NOR-11 y de NOR-10 (sin documento: `document_id` nulo, y con la
-- huella del texto igual a la del documento del corpus, `huellaDelAnalizado` = `content_hash`):
--   · ANTES: el documento del corpus (uno, en el corpus, sin original en la nube, con huella) y lo que ya hay de él.
--     Las filas de la tabla son TODAS las de este texto con la plantilla, vengan del camino que vengan (la bandeja, el
--     exhaustivo): la cola también las cuenta como comparadas. Antes de la primera subida tienen que ser 0;
--   · por cada rápido, en orden: la entrada (el duplicado exacto, sin cola), o la cola: N de M, qué documentos se
--     compararon en esa tanda (de `comparaciones_de_parejas`, en el orden de la cola de la criba) y si son los
--     predichos; las contradicciones a la vista (puntos y problemas), cuántas son de esta tanda y cuántas de antes
--     (traídas o recordadas), contra qué documentos, los solapamientos, lo que dijo la síntesis y los siete
--     contadores de lo traído;
--   · al final, por documento: N tanda a tanda contra lo predicho, las contradicciones (no deben bajar) y desde qué
--     análisis sale la de FIN-01 (en NOR-11, predicho: desde el segundo).
--
-- LA PREDICCIÓN (plan del commit 3, f; las colas guardadas de los rápidos de las 18:42 y 18:44 del 20/12, con el
-- preámbulo): NOR-11, M = 12, en tres análisis de 5, 5 y 2; NOR-10, M = 14, de 5, 5 y 4. Las tandas, abajo
-- (`prediccion`). El orden de hoy puede moverse si algún documento del ensayo cambió desde el 20/12: entonces la línea
-- dice «distinto», con lo predicho al lado.
--
-- ⚠️ LO QUE NO DICE: la recomendación que ENSEÑA la pantalla. La que guarda el análisis es la de la síntesis, que sólo
-- ve la tanda; con la cola, la pantalla la pasa de INDEXAR a REVISAR si queda alguna contradicción a la vista
-- (`conLoRecordado`, lib/analysis/resumen-con-lo-recordado.ts). Esa decisión deja en el registro de Vercel la línea
-- «[analyze-v2] resumen | analisis=<id> | sin_ver=… | de_indexar_a_revisar=…».
-- «Original en la nube» es el criterio de `tieneOriginalEnLaNube` (lib/documents/origen-en-la-nube.ts): con él, el
-- reanálisis del chat no excluye la copia del corpus.
--
-- CÓMO SE «SIGUE» HOY, SIN LA PUERTA DEL COMMIT 4: en el chat del usuario del ensayo, subir el fichero con el MISMO
-- nombre que el del corpus. Esa primera subida sale «Duplicado exacto» (la comprobación de huella no excluye nada) y
-- cobra 5. Luego «Mejorar con IA» y, dentro, «Reanalizar rápido» una vez por tanda: el reanálisis manda el homónimo
-- del corpus como documento a reemplazar (`documentoAReemplazar`), que queda fuera de la huella y de los candidatos,
-- así que corre la cola. El texto no se edita: un carácter cambia la huella y la cola vuelve a empezar.
-- Por eso NO hay que quitar NOR-11 ni NOR-10 del corpus, y no se debe: NOR-11 es el puesto 3 de la cola de NOR-10.
--
-- Probada en PGlite (claude/arneses/cola/sql-cola-01-el-ensayo-de-la-cola.test.ts).
-- ============================================================================
WITH parametros AS (
  SELECT 'b109fa08-c443-46e0-b5a1-eb8f784a6b26'::uuid AS usuario   -- ← USUARIO DEL ENSAYO (UID; NO es la organización)
),
prediccion AS (   -- la tanda predicha de cada análisis con la cola, en el orden de la cola
  SELECT * FROM (VALUES
    (1, 'NOR-11', 1, 1, 'CLI-13'), (1, 'NOR-11', 1, 2, 'CLI-12'), (1, 'NOR-11', 1, 3, 'OPE-17'),
    (1, 'NOR-11', 1, 4, 'CLI-21'), (1, 'NOR-11', 1, 5, 'CLI-01'),
    (1, 'NOR-11', 2, 6, 'OPE-18'), (1, 'NOR-11', 2, 7, 'FIN-01'), (1, 'NOR-11', 2, 8, 'RRHH-10'),
    (1, 'NOR-11', 2, 9, 'RRHH-09'), (1, 'NOR-11', 2, 10, 'OPE-16'),
    (1, 'NOR-11', 3, 11, 'RRHH-05'), (1, 'NOR-11', 3, 12, 'OPE-01'),
    (2, 'NOR-10', 1, 1, 'OPE-18'), (2, 'NOR-10', 1, 2, 'CLI-01'), (2, 'NOR-10', 1, 3, 'NOR-11'),
    (2, 'NOR-10', 1, 4, 'CLI-12'), (2, 'NOR-10', 1, 5, 'CLI-13'),
    (2, 'NOR-10', 2, 6, 'OPE-16'), (2, 'NOR-10', 2, 7, 'CLI-21'), (2, 'NOR-10', 2, 8, 'OPE-01'),
    (2, 'NOR-10', 2, 9, 'OPE-17'), (2, 'NOR-10', 2, 10, 'RRHH-09'),
    (2, 'NOR-10', 3, 11, 'RRHH-10'), (2, 'NOR-10', 3, 12, 'WEB-01'), (2, 'NOR-10', 3, 13, 'RRHH-05'),
    (2, 'NOR-10', 3, 14, 'FIN-01')
  ) v(n, analizado, tanda, puesto, prefijo)
),
fin01 AS (SELECT * FROM (VALUES (1, 2), (2, NULL::int)) v(n, desde)),   -- desde qué análisis se predice la de FIN-01
resolucion AS (
  SELECT count(m.org_id) AS pertenencias, CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org
  FROM parametros p LEFT JOIN public.memberships m ON m.user_id = p.usuario
),
docs AS (
  SELECT d.id::text AS id, d.name, d.analysis_status, d.content_hash,
         coalesce(length(d.provider_file_id), 0) > 0 AS en_la_nube,
         coalesce(substring(d.name from '^[A-Za-z]+-[0-9]+'), d.name) AS corto
  FROM public.documents d WHERE d.org_id::text = (SELECT org FROM resolucion)
),
analizados AS (SELECT DISTINCT n, analizado FROM prediccion),
doc AS (   -- el documento del corpus de cada analizado, por su prefijo con la guarda del dígito; tiene que ser UNO
  SELECT a.n, a.analizado, count(d.id) AS cuantos, min(d.id) AS id, min(d.name) AS name, min(d.analysis_status) AS estado,
         bool_or(d.en_la_nube) AS en_la_nube, min(d.content_hash) AS hash
  FROM analizados a LEFT JOIN docs d ON d.name ~ ('^' || a.analizado || '([^0-9]|$)')
  GROUP BY a.n, a.analizado
),
predichos_que_no_casan AS (
  SELECT p.n, p.prefijo, count(d.id) AS cuantos
  FROM prediccion p LEFT JOIN docs d ON d.name ~ ('^' || p.prefijo || '([^0-9]|$)')
  GROUP BY p.n, p.prefijo HAVING count(d.id) <> 1
),
rapidos AS (   -- los rápidos de la subida del chat con este texto
  SELECT dd.n, ar.id::text AS id, ar.created_at, ar.analysis AS a,
         coalesce(ar.pipeline_counters, ar.analysis->'pipelineCounters') AS c,
         coalesce(jsonb_typeof(ar.analysis->'cola') = 'object', false) AS con_cola
  FROM doc dd JOIN public.analysis_results ar
    ON ar.org_id::text = (SELECT org FROM resolucion) AND ar.document_id IS NULL AND ar.analysis_type = 'quick'
   AND ar.analysis->>'huellaDelAnalizado' = dd.hash
  WHERE dd.cuantos = 1 AND dd.hash IS NOT NULL
),
colas AS (
  SELECT r.*, row_number() OVER (PARTITION BY r.n ORDER BY r.created_at) AS k,
         (r.a->'cola'->>'comparadas')::int AS comparadas, (r.a->'cola'->>'conIndicios')::int AS m,
         (r.a->'cola'->>'comparadasAntes')::int AS antes, (r.a->'cola'->>'enLaTanda')::int AS en_la_tanda,
         (r.a->'cola'->>'fallidasEnLaTanda')::int AS fallidas, (r.a->'cola'->>'leidasEnParte')::int AS en_parte,
         (r.a->'cola'->>'sinCandidato')::int AS sin_candidato, coalesce((r.a->'cola'->>'lecturaFallida')::boolean, false) AS fallo_al_leer
  FROM rapidos r WHERE r.con_cola
),
filas AS (   -- las parejas de cada análisis con la cola, con su puesto en la cola de la criba
  SELECT k.n, k.id AS analisis, cp.candidato_document_id::text AS cand, cp.estado, cp.lectura,
         cp.huella_de_la_plantilla AS plantilla, d.corto,
         (SELECT min((e->>'puesto')::int)
            FROM jsonb_array_elements(CASE WHEN jsonb_typeof(k.a->'criba'->'cola') = 'array' THEN k.a->'criba'->'cola' ELSE '[]'::jsonb END) e
           WHERE e->>'documentId' = cp.candidato_document_id::text) AS puesto
  FROM colas k
  JOIN public.comparaciones_de_parejas cp ON cp.analysis_result_id::text = k.id
  LEFT JOIN docs d ON d.id = cp.candidato_document_id::text
),
tandas AS (
  SELECT k.n, k.id,
         string_agg(coalesce(f.corto, 'un documento que ya no está')
                    || CASE f.estado WHEN 'leida' THEN '' WHEN 'cortada' THEN ' (cortada)' ELSE ' (' || f.estado || ')' END,
                    ', ' ORDER BY f.puesto NULLS LAST, f.corto) FILTER (WHERE f.cand IS NOT NULL) AS lista,
         string_agg(f.corto, ', ' ORDER BY f.puesto NULLS LAST, f.corto) FILTER (WHERE f.cand IS NOT NULL) AS orden,
         string_agg(f.corto, ', ' ORDER BY f.corto) FILTER (WHERE f.cand IS NOT NULL) AS conjunto,
         count(f.cand) AS filas,
         count(f.cand) FILTER (WHERE f.lectura NOT IN ('pareja_entera', 'corte_honesto')) AS fuera_de_regimen,
         count(f.cand) FILTER (WHERE f.plantilla IS NULL) AS sin_plantilla
  FROM colas k LEFT JOIN filas f ON f.analisis = k.id
  GROUP BY k.n, k.id
),
predicho AS (
  SELECT n, tanda AS k, string_agg(prefijo, ', ' ORDER BY puesto) AS orden, string_agg(prefijo, ', ' ORDER BY prefijo) AS conjunto,
         count(*) AS cuantos
  FROM prediccion GROUP BY n, tanda
),
predicho_n AS (SELECT n, k, sum(cuantos) OVER (PARTITION BY n ORDER BY k) AS acumulado FROM predicho),
puntos AS (   -- las contradicciones a la vista: las que no son «posible» (el modal no las enseña)
  SELECT k.n, k.id, x.e, x.i, coalesce(dx.corto, x.e->>'existingDocument', 'sin documento') AS contra
  FROM colas k
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(k.a->'discrepancies') = 'array' THEN k.a->'discrepancies' ELSE '[]'::jsonb END)
    WITH ORDINALITY x(e, i)
  LEFT JOIN docs dx ON dx.id = x.e->>'existingDocumentId'
  WHERE coalesce(x.e->>'confidence', '') <> 'posible'
),
tarjetas AS (
  SELECT k.n, k.id, k.k,
         count(p.e) AS a_la_vista,
         count(p.e) FILTER (WHERE p.e->'memoria'->>'encontradaPorElJuez' = 'false') AS de_antes,
         count(DISTINCT coalesce('g:' || (p.e->'grupo'->>'id'), 't:' || p.i::text)) FILTER (WHERE p.e IS NOT NULL) AS problemas,
         coalesce(bool_or(p.contra = 'FIN-01'), false) AS fin01
  FROM colas k LEFT JOIN puntos p ON p.id = k.id
  GROUP BY k.n, k.id, k.k
),
contra AS (
  SELECT x.id, string_agg(x.contra || ' ×' || x.cuantos, ', ' ORDER BY x.cuantos DESC, x.contra) AS lista
  FROM (SELECT id, contra, count(*) AS cuantos FROM puntos GROUP BY id, contra) x
  GROUP BY x.id
),
con_lo_anterior AS (
  SELECT t.*, lag(t.a_la_vista) OVER (PARTITION BY t.n ORDER BY t.k) AS anterior FROM tarjetas t
),
lineas AS (
  SELECT 0 AS n, 0 AS orden, NULL::timestamptz AS cuando, 0 AS sub,
    CASE WHEN (SELECT pertenencias FROM resolucion) <> 1
      THEN format('⚠️ el usuario tiene %s pertenencias (tiene que ser una): no se lee nada', (SELECT pertenencias FROM resolucion))
      ELSE 'el ensayo de la cola: NOR-11 y NOR-10, la subida del chat; el más antiguo primero' END AS linea
  UNION ALL
  SELECT dd.n, 1, NULL, 0,
    dd.analizado || ' · ANTES: ' ||
    CASE
      WHEN dd.cuantos = 0 THEN format('⚠️ ningún documento empieza por %s', dd.analizado)
      WHEN dd.cuantos > 1 THEN format('⚠️ %s documentos empiezan por %s: tiene que ser uno', dd.cuantos, dd.analizado)
      ELSE format('el del corpus se llama «%s» (sube el fichero con ESE nombre)', dd.name)
        || CASE WHEN dd.estado = 'analizado' THEN ' · en el corpus' ELSE format(' · ⚠️ no está en el corpus (estado %s)', coalesce(dd.estado, 'sin estado')) END
        || CASE WHEN dd.en_la_nube THEN ' · ⚠️ tiene original en la nube: «Reanalizar» no lo excluiría' ELSE ' · sin original en la nube' END
        || CASE WHEN dd.hash IS NULL THEN ' · ⚠️ SIN HUELLA (content_hash): no subas; la subida no saldría como duplicado y se compararía consigo mismo'
                ELSE ' · con huella' END
        || format(' · rápidos de la subida del chat con este texto: %s (con la cola: %s)',
                  (SELECT count(*) FROM rapidos r WHERE r.n = dd.n), (SELECT count(*) FROM colas k WHERE k.n = dd.n))
        || format(' · filas de la tabla con este texto y la plantilla: %s',
                  (SELECT count(*) FROM public.comparaciones_de_parejas cp
                    WHERE cp.org_id::text = (SELECT org FROM resolucion) AND cp.analizado_hash = dd.hash
                      AND cp.huella_de_la_plantilla IS NOT NULL))
    END
  FROM doc dd
  UNION ALL
  SELECT q.n, 2, NULL, 0, format('⚠️ el predicho %s casa con %s documentos (tiene que ser uno): su línea no se puede comparar', q.prefijo, q.cuantos)
  FROM predichos_que_no_casan q
  UNION ALL
  SELECT r.n, 3, r.created_at, 0,
    format('%s · %s · ', (SELECT analizado FROM analizados a WHERE a.n = r.n), to_char(r.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI')) ||
    CASE
      WHEN coalesce((r.a->>'isDuplicate')::boolean, false)
        THEN 'la entrada: duplicado exacto, sin cola (lo esperado en la primera subida; no compara nada)'
      WHEN coalesce((r.c->>'cola.sin_requisitos')::int, 0) = 1
        THEN '⚠️ la cola estaba encendida pero SIN REQUISITOS (la criba, ANALYSIS_CRIBA_SOMBRA, o la pareja entera, ANALYSIS_PAREJA_ENTERA): corrió el rerank'
      ELSE '⚠️ sin cola: ANALYSIS_COLA no estaba a «1» en ese despliegue; corrió el rerank'
    END
  FROM rapidos r WHERE NOT r.con_cola
  UNION ALL
  SELECT k.n, 3, k.created_at, 1,
    format('%s · %s · análisis %s con la cola · comparado a fondo con %s de %s (antes %s, en la tanda %s, fallidas %s, leídas en parte %s, sin candidato %s)',
           (SELECT analizado FROM analizados a WHERE a.n = k.n), to_char(k.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI'),
           k.k, k.comparadas, k.m, k.antes, k.en_la_tanda, k.fallidas, k.en_parte, k.sin_candidato)
    || CASE WHEN k.fallo_al_leer THEN ' · ⚠️ LA LECTURA DE LO COMPARADO FALLÓ (COLA_FALLO_AL_LEER): nada contó como comparado' ELSE '' END
    || format(' · tanda: %s', coalesce(t.lista, 'ninguna pareja en la tabla'))
    || CASE
         WHEN p.k IS NULL THEN ' · sin tanda predicha'
         WHEN t.orden = p.orden THEN ' · como se predijo'
         WHEN t.conjunto = p.conjunto THEN format(' · los predichos, en otro orden (predicho: %s)', p.orden)
         ELSE format(' · ⚠️ distinto (predicho: %s)', p.orden)
       END
    || CASE WHEN t.filas <> k.en_la_tanda THEN format(' · ⚠️ en la tabla hay %s parejas y la cola dice %s', t.filas, k.en_la_tanda) ELSE '' END
    || CASE WHEN t.fuera_de_regimen > 0 THEN format(' · ⚠️ parejas fuera de la pareja entera: %s', t.fuera_de_regimen) ELSE '' END
    || CASE WHEN t.sin_plantilla > 0 THEN format(' · ⚠️ parejas sin la huella de la plantilla: %s', t.sin_plantilla) ELSE '' END
  FROM colas k JOIN tandas t ON t.id = k.id LEFT JOIN predicho p ON p.n = k.n AND p.k = k.k
  UNION ALL
  SELECT k.n, 3, k.created_at, 2,
    format('   · contradicciones a la vista: puntos %s, problemas %s (puntos de esta tanda %s, de antes %s) · contra: %s · solapamientos: %s · la síntesis dijo %s',
           ta.a_la_vista, ta.problemas, ta.a_la_vista - ta.de_antes, ta.de_antes, coalesce(ct.lista, 'ninguno'),
           CASE WHEN jsonb_typeof(k.a->'overlaps') = 'array' THEN jsonb_array_length(k.a->'overlaps') ELSE 0 END,
           coalesce(k.a->>'recommendation', 'nada'))
  FROM colas k JOIN tarjetas ta ON ta.id = k.id LEFT JOIN contra ct ON ct.id = k.id
  UNION ALL
  SELECT k.n, 3, k.created_at, 3,
    format('   · lo traído: a la memoria %s, a la vista %s, solapamientos %s, menores %s, grupos de tablas %s, sin análisis %s, fallo al traer %s',
           coalesce(k.c->>'cola.traidas_a_la_memoria', '—'), coalesce(k.c->>'cola.traidas_a_la_vista', '—'),
           coalesce(k.c->>'cola.traidos_solapamientos', '—'), coalesce(k.c->>'cola.traidas_menores', '—'),
           coalesce(k.c->>'cola.traidos_grupos_de_tablas', '—'), coalesce(k.c->>'cola.traidas_sin_analisis', '—'),
           coalesce(k.c->>'cola.fallo_al_traer', '—'))
    || CASE WHEN coalesce((k.c->>'cola.fallo_al_traer')::int, 0) > 0 THEN ' · ⚠️ NO SE PUDO TRAER (COLA_FALLO_AL_TRAER)' ELSE '' END
    || CASE WHEN coalesce((k.c->>'cola.traidas_sin_analisis')::int, 0) > 0 THEN ' · ⚠️ parejas cuyo análisis no volvió' ELSE '' END
    || CASE WHEN coalesce((k.c->>'cola.traidas_menores')::int, 0) > 0 THEN ' · ⚠️ menores traídas (el rápido no las produce)' ELSE '' END
  FROM colas k
  UNION ALL
  SELECT dd.n, 4, NULL, 0,
    format('%s · AL FINAL: N %s (predicho %s) · contradicciones a la vista %s',
           dd.analizado,
           coalesce((SELECT string_agg(k.comparadas::text, ' → ' ORDER BY k.k) FROM colas k WHERE k.n = dd.n), 'ningún análisis con la cola'),
           (SELECT string_agg(pn.acumulado::text, ' → ' ORDER BY pn.k) FROM predicho_n pn WHERE pn.n = dd.n),
           coalesce((SELECT string_agg(c.a_la_vista::text, ' → ' ORDER BY c.k) FROM con_lo_anterior c WHERE c.n = dd.n), '—'))
    || coalesce((SELECT format(' · ⚠️ BAJAN en el análisis %s', min(c.k)) FROM con_lo_anterior c WHERE c.n = dd.n AND c.a_la_vista < c.anterior HAVING count(*) > 0), '')
    || format(' · la de FIN-01: %s', coalesce((SELECT 'desde el análisis ' || min(c.k) FROM con_lo_anterior c WHERE c.n = dd.n AND c.fin01), 'ninguna'))
    || coalesce((SELECT format(' (predicho: desde el %s)', f.desde) FROM fin01 f WHERE f.n = dd.n AND f.desde IS NOT NULL), '')
  FROM doc dd WHERE dd.cuantos = 1
)
SELECT linea FROM lineas
WHERE n = 0 OR (SELECT pertenencias FROM resolucion) = 1
ORDER BY n, orden, cuando NULLS FIRST, sub;
