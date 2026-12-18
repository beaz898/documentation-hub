-- ============================================================================
-- SQL_ENS_01 · EL ENSAYO: LA CRIBA, LOS CONTROLES Y LAS TARJETAS DEL ÚLTIMO RÁPIDO — SÓLO LECTURA
-- ESTADO: PENDIENTE DE EJECUTAR. Sólo SELECT: no escribe, no borra, no cambia nada.
-- ESTE FICHERO LEE NOR-11. Su gemelo, SQL_ENS_01_el_ensayo_NOR-10.sql, sólo cambia el documento, la frase del
-- analizado con la que choca cada control (`choque`) y esta cabecera.
-- 18/12/2026, 10:15: el bloque 5 (el choque, con los pasajes de la criba v2) y la marca del lado del analizado.
--
-- QUÉ CONTESTA (arquitecto, 18/12/2026, 08:50, punto 1): del último rápido del documento en la ORGANIZACIÓN DEL
-- ENSAYO (la excepción a «sólo la organización de la casa» la da el director con el UID de su usuario del ensayo):
--   · 0 y 1: qué se lee; la versión de la criba; los comparados del pipeline (`coberturaDeCandidatos`) al lado de los
--     «al juez» de la criba;
--   · 2: la cola entera guardada, con cada pareja y QUÉ TROZO del candidato es;
--   · 3: los tres controles (RRHH-09, RRHH-10, OPE-16): puesto, mejor score, mejor pareja, y si esa pareja es EL
--     PÁRRAFO SEMBRADO, el principio del documento u otro apartado; y en qué trozo está de verdad el párrafo sembrado;
--   · 4: las tarjetas publicadas en esa pasada: el título y el documento contra el que choca. Sin citas;
--   · 5: EL CHOQUE (arquitecto, 18/12, 10:15): por cada control que choca con este analizado y cada trozo del analizado
--     que lleva la frase que choca (su consulta), si esa consulta encontró el control, con qué trozo suyo (¿el párrafo
--     sembrado?), con qué score y en qué puesto entre los documentos que encuentra ESA consulta. Sólo con la criba v2,
--     que guarda todos los pasajes (uno por documento y consulta: el mejor trozo de ese documento en esa consulta). El
--     puesto es entre DOCUMENTOS, no entre los 25 trozos de la consulta, que no se guardan.
--
-- CÓMO SE SABE QUÉ TROZO ES: el trozo de la pareja es el `chunk_index` del candidato (el mismo que usa el contexto del
-- verificador, `lib/analysis/fragment-context.ts`), en la generación activa del documento (`active_generation`).
-- «EL PÁRRAFO SEMBRADO» = el trozo contiene la frase que choca, buscada en minúsculas y con los espacios juntados
-- (no se imprime). «empieza en el apartado N» = el número del primer encabezado del trozo: un trozo puede juntar
-- varios apartados (en RRHH-09, el trozo del párrafo sembrado empieza en el 6 y la siembra está en el 7), así que dice
-- dónde empieza, no dónde está la frase. El trozo 0 es el principio del documento
-- (en los .docx de la plantilla, la cabecera). Del lado del analizado, la consulta i es su trozo i sólo si la criba
-- tiene tantas consultas como trozos tiene el documento guardado; si no, se dice «consulta i» y nada más.
--
-- ⚠️ LOS LÍMITES, antes de leer:
--   · La criba de la fase 0 (versión 1) guarda las TRES mejores parejas por documento, no todas: «ninguna pareja
--     guardada toca el párrafo sembrado» no quiere decir que ninguna consulta lo encontrase.
--   · Sólo los 100 primeros de la cola están guardados; un control más abajo sale «fuera de los guardados».
--   · Si el documento tiene varios rápidos, se lee el último; la línea 0 dice cuántos hay.
--   · Bloque 5: si el mejor trozo del control en la consulta del choque NO es el sembrado, el sembrado puntuó eso o
--     menos (o no entró en los 25 de la consulta). Si la consulta encuentra documentos sin pasajes guardados (tope de la
--     pasada), el puesto puede ser peor, y se dice.
--
-- Probada en PGlite (claude/arneses/ens/sql-ens-01-el-ensayo.test.ts).
-- ============================================================================
WITH parametros AS (
  SELECT 'b109fa08-c443-46e0-b5a1-eb8f784a6b26'::uuid AS usuario,   -- ← USUARIO DEL ENSAYO (UID; NO es la organización)
         'NOR-11'::text AS analizado                               -- ← EL DOCUMENTO (lo único que cambia con el gemelo)
),
controles AS (   -- prefijo, la frase sembrada (sólo para buscarla; no se imprime) y si choca con ESTE analizado
  SELECT * FROM (VALUES
    (1, 'RRHH-09', 'diez días naturales', '72 horas'),
    (2, 'RRHH-10', 'no tiene un punto de retirada centralizado', 'punto de retirada centralizado'),
    (3, 'OPE-16', 'periodicidad trimestral', NULL::text)
  ) v(n, prefijo, marca, choque)   -- choque: la frase del ANALIZADO con la que choca; NULL = no choca con él
),
resolucion AS (
  SELECT count(m.org_id) AS pertenencias, CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org
  FROM parametros p LEFT JOIN public.memberships m ON m.user_id = p.usuario
),
docs AS (
  SELECT d.id::text AS id, d.name, d.analysis_status, d.chunk_count, d.active_generation
  FROM public.documents d WHERE d.org_id::text = (SELECT org FROM resolucion)
),
casan AS (SELECT d.* FROM docs d, parametros p WHERE d.name ~ ('^' || p.analizado || '([^0-9]|$)')),
doc AS (SELECT * FROM casan WHERE (SELECT count(*) FROM casan) = 1),
rapidos AS (
  SELECT ar.created_at, ar.analysis AS a, coalesce(ar.pipeline_counters, ar.analysis->'pipelineCounters') AS cont
  FROM public.analysis_results ar
  WHERE ar.org_id::text = (SELECT org FROM resolucion) AND ar.document_id::text = (SELECT id FROM doc)
    AND ar.analysis_type = 'quick'
),
ultimo AS (SELECT * FROM rapidos ORDER BY created_at DESC LIMIT 1),
criba AS (SELECT u.a->'criba' AS c FROM ultimo u WHERE jsonb_typeof(u.a->'criba') = 'object'),
cola AS (
  SELECT (e->>'puesto')::int AS puesto, e->>'documentId' AS id, (e->>'trozos')::int AS trozos,
         (e->>'mejorScore')::numeric AS mejor, coalesce((e->>'afin')::boolean, false) AS afin,
         coalesce((e->>'alJuez')::boolean, false) AS al_juez,
         CASE WHEN jsonb_typeof(e->'parejas') = 'array' THEN e->'parejas' ELSE '[]'::jsonb END AS parejas,
         CASE WHEN jsonb_typeof(e->'pasajes') = 'array' THEN e->'pasajes' END AS pasajes
  FROM criba, jsonb_array_elements(criba.c->'cola') e
),
ctrl_docs AS (   -- cada control, por su prefijo con la guarda del dígito; tiene que casar con UNO
  SELECT k.n, k.prefijo, k.marca, k.choque, count(d.id) AS cuantos, min(d.id) AS id, min(d.name) AS name
  FROM controles k LEFT JOIN docs d ON d.name ~ ('^' || k.prefijo || '([^0-9]|$)')
  GROUP BY k.n, k.prefijo, k.marca, k.choque
),
trozos AS (   -- los trozos guardados de la generación activa, sólo de los documentos que hacen falta
  SELECT dc.document_id::text AS id, dc.chunk_index AS i,
         regexp_replace(lower(dc.text), '\s+', ' ', 'g') AS t,
         substring(dc.text from '(?n)^[ \t]*#{1,6}[ \t]*([0-9]+(?:\.[0-9]+)*)') AS apartado
  FROM public.document_chunks dc JOIN docs d ON d.id = dc.document_id::text AND dc.generation = d.active_generation
  WHERE (dc.document_id::text IN (SELECT id FROM cola) OR dc.document_id::text = (SELECT id FROM doc)
         OR dc.document_id::text IN (SELECT id FROM ctrl_docs WHERE cuantos = 1))
),
del_analizado AS (   -- ¿consulta i = trozo i? sólo si hay tantas consultas como trozos guardados
  SELECT (SELECT count(*) FROM trozos WHERE id = (SELECT id FROM doc)) = (SELECT (c->>'consultas')::bigint FROM criba) AS si
),
sembrado AS (   -- en qué trozos del control está de verdad la frase
  SELECT k.n, string_agg(t.i::text, ', ' ORDER BY t.i) AS en
  FROM ctrl_docs k JOIN trozos t ON t.id = k.id AND position(k.marca IN t.t) > 0
  WHERE k.cuantos = 1 GROUP BY k.n
),
parejas AS (   -- cada pareja guardada, con lo que es cada lado
  SELECT k.puesto, k.id, o, (pa->>'consulta')::int AS consulta, (pa->>'trozo')::int AS trozo, (pa->>'score')::numeric AS score,
         CASE WHEN tc.i IS NULL THEN 'trozo sin fila guardada'
              WHEN cd.marca IS NOT NULL AND position(cd.marca IN tc.t) > 0
                THEN 'EL PÁRRAFO SEMBRADO' || coalesce(' (el trozo empieza en el apartado ' || tc.apartado || ')', '')
              WHEN tc.i = 0 THEN 'el principio del documento'
              ELSE coalesce('empieza en el apartado ' || tc.apartado, 'sin encabezado propio') END AS que_candidato,
         cd.marca IS NOT NULL AND position(cd.marca IN coalesce(tc.t, '')) > 0 AS toca_la_siembra,
         CASE WHEN NOT (SELECT si FROM del_analizado) OR ta.i IS NULL THEN 'consulta ' || (pa->>'consulta')
              WHEN ta.i = 0 THEN 'trozo 0 del analizado (el principio)'
              ELSE 'trozo ' || ta.i || ' del analizado' || coalesce(' (empieza en el apartado ' || ta.apartado || ')', '') END
         || CASE WHEN (SELECT si FROM del_analizado) AND position(cd.choque IN coalesce(ta.t, '')) > 0 THEN ', CON LA FRASE QUE CHOCA' ELSE '' END AS que_analizado,
         coalesce((SELECT si FROM del_analizado) AND position(cd.choque IN coalesce(ta.t, '')) > 0, false) AS desde_el_choque
  FROM cola k
  CROSS JOIN LATERAL jsonb_array_elements(k.parejas) WITH ORDINALITY x(pa, o)
  LEFT JOIN trozos tc ON tc.id = k.id AND tc.i = (pa->>'trozo')::int
  LEFT JOIN trozos ta ON ta.id = (SELECT id FROM doc) AND ta.i = (pa->>'consulta')::int
  LEFT JOIN ctrl_docs cd ON cd.id = k.id AND cd.cuantos = 1
),
choque AS (   -- cada control que choca, por cada trozo del analizado con la frase que choca (= su consulta, si si)
  SELECT k.n, k.prefijo, k.id, t.i AS consulta
  FROM ctrl_docs k JOIN trozos t ON t.id = (SELECT id FROM doc) AND position(k.choque IN t.t) > 0
  WHERE k.cuantos = 1
),
pasajes AS (   -- v2: todos los pasajes guardados, con su puesto entre los documentos de su consulta
  SELECT k.id, (p->>'consulta')::int AS consulta, (p->>'trozo')::int AS trozo, (p->>'score')::numeric AS score,
         rank() OVER (PARTITION BY (p->>'consulta')::int ORDER BY (p->>'score')::numeric DESC) AS puesto,
         count(*) OVER (PARTITION BY (p->>'consulta')::int) AS guardados
  FROM cola k CROSS JOIN LATERAL jsonb_array_elements(k.pasajes) p
),
tarjetas AS (
  SELECT row_number() OVER (ORDER BY x.i)::int AS t, x.d->>'topic' AS titulo, x.d->>'existingDocument' AS contra,
         x.d->>'existingDocumentId' AS contra_id,
         CASE WHEN x.d->>'origen' = 'diff_tabular' THEN 'fila de tabla'
              WHEN x.d->>'severity' = 'minor_inconsistency' THEN 'inconsistencia menor' ELSE 'contradicción' END AS clase
  FROM ultimo u
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(u.a->'discrepancies') = 'array' THEN u.a->'discrepancies' ELSE '[]'::jsonb END)
       WITH ORDINALITY x(d, i)
),
tarjeta_control AS (   -- contra qué control choca cada tarjeta: por el id si lo trae, si no por el nombre
  SELECT t.t, min(k.prefijo) AS control
  FROM tarjetas t JOIN ctrl_docs k ON k.cuantos = 1 AND (t.contra_id = k.id OR (t.contra_id IS NULL AND t.contra = k.name))
  GROUP BY t.t
)
SELECT bloque, o1, texto FROM (
  SELECT '0 · lectura' AS bloque, 0 AS o1,
         CASE
           WHEN r.org IS NULL THEN '⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario tiene ' || r.pertenencias || ' pertenencias y tiene que tener UNA. NO SE LEE NADA.'
           WHEN (SELECT count(*) FROM casan) <> 1 THEN '⚠️⚠️ «' || p.analizado || '» casa con ' || (SELECT count(*) FROM casan) || ' documentos de la organización ' || r.org || ' y tiene que casar con UNO: '
                || coalesce((SELECT string_agg(name, ' · ' ORDER BY name) FROM casan), 'ninguno') || '. NO SE LEE NADA.'
           WHEN NOT EXISTS (SELECT 1 FROM ultimo) THEN 'organización ' || r.org || ' · ' || (SELECT name FROM doc) || ': ⚠️ no tiene ningún rápido guardado.'
           ELSE 'organización ' || r.org || ' («' || coalesce((SELECT o.name FROM public.organizations o WHERE o.id::text = r.org), '¿sin nombre?') || '», '
                || (SELECT count(*) FROM docs) || ' documentos) · ' || (SELECT name FROM doc) || ' (' || (SELECT analysis_status FROM doc) || ', '
                || coalesce((SELECT chunk_count FROM doc)::text, '—') || ' trozos) · rápidos guardados: ' || (SELECT count(*) FROM rapidos)
                || ' · el último, ' || (SELECT to_char(created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') FROM ultimo)
                || CASE WHEN EXISTS (SELECT 1 FROM criba) THEN ' · criba de la versión ' || coalesce((SELECT c->>'version' FROM criba), '¿?')
                        WHEN (SELECT (cont->>'criba.fallo')::int FROM ultimo) = 1 THEN ' · ⚠️ SIN CRIBA (criba.fallo = 1: la criba falló y el análisis salió sin ella)'
                        ELSE ' · ⚠️ SIN CRIBA (interruptor apagado, o el análisis salió antes de la recuperación)' END
         END AS texto
  FROM resolucion r CROSS JOIN parametros p
  UNION ALL
  SELECT '1 · titular', 0,
         format('consultas: %s (topK %s) · documentos con indicios: %s · guardados: %s · al juez según la criba: %s · comparados del pipeline: %s (afines %s) · %s · con indicios no comparados: %s · consulta i = trozo i del analizado: %s',
           c->>'consultas', c->>'topK', c->>'documentosConIndicios', jsonb_array_length(c->'cola'),
           (SELECT count(*) FROM cola WHERE al_juez),
           coalesce((SELECT a->'coberturaDeCandidatos'->>'comparados' FROM ultimo), '—'),
           coalesce((SELECT a->'coberturaDeCandidatos'->>'afines' FROM ultimo), '—'),
           CASE WHEN (SELECT a->'coberturaDeCandidatos'->>'comparados' FROM ultimo) IS NULL THEN 'sin comparados guardados'
                WHEN (SELECT (a->'coberturaDeCandidatos'->>'comparados')::int FROM ultimo) = (SELECT count(*) FROM cola WHERE al_juez) THEN 'coinciden'
                ELSE '⚠️ NO COINCIDEN' END,
           coalesce((SELECT cont->>'criba.con_indicios_no_comparados' FROM ultimo), '—'),
           CASE WHEN (SELECT si FROM del_analizado) THEN 'sí' ELSE 'NO (se dice «consulta i»)' END)
  FROM criba
  UNION ALL
  SELECT '2 · la cola', k.puesto,
         format('%s · %s%s · %s de %s consultas · mejor %s · %s · %s · parejas: %s',
           k.puesto, coalesce(d.name, '¿borrado? ' || k.id),
           coalesce(' [CONTROL ' || (SELECT prefijo FROM ctrl_docs WHERE id = k.id AND cuantos = 1) || ']', ''),
           k.trozos, cr.c->>'consultas', round(k.mejor, 4),
           CASE WHEN k.afin THEN 'afín' ELSE 'NO afín' END, CASE WHEN k.al_juez THEN 'AL JUEZ' ELSE 'no juzgado' END,
           coalesce((SELECT string_agg(pa.consulta || '→' || pa.trozo || ' ' || round(pa.score, 4) || ' (' || pa.que_candidato || CASE WHEN pa.desde_el_choque THEN ', desde la frase que choca' ELSE '' END || ')', ' · ' ORDER BY pa.o)
              FROM parejas pa WHERE pa.puesto = k.puesto), 'ninguna'))
  FROM cola k CROSS JOIN criba cr LEFT JOIN docs d ON d.id = k.id
  UNION ALL
  SELECT '3 · los controles', k.n,
         k.prefijo || ' · ' || CASE WHEN k.choque IS NOT NULL THEN 'CHOCA con este analizado' ELSE 'no choca con este analizado' END || ' · '
         || CASE
              WHEN k.cuantos = 0 THEN '⚠️ no está en la organización'
              WHEN k.cuantos > 1 THEN '⚠️ casa con ' || k.cuantos || ' documentos; no se lee'
              WHEN NOT EXISTS (SELECT 1 FROM criba) THEN 'sin criba'
              WHEN q.puesto IS NULL THEN CASE WHEN (SELECT (c->>'documentosConIndicios')::int FROM criba) > (SELECT count(*) FROM cola)
                                              THEN 'no está entre los ' || (SELECT count(*) FROM cola) || ' guardados de la cola'
                                              ELSE 'NO ESTÁ EN LA COLA: ninguna consulta lo encuentra' END
              ELSE 'puesto ' || q.puesto || ' de ' || (SELECT c->>'documentosConIndicios' FROM criba) || ' · ' || q.trozos || ' consultas lo encuentran · mejor '
                   || round(q.mejor, 4) || ' · mejor pareja: '
                   || coalesce((SELECT pa.que_analizado || ' → trozo ' || pa.trozo || ': ' || pa.que_candidato
                                FROM parejas pa WHERE pa.puesto = q.puesto ORDER BY pa.score DESC, pa.o LIMIT 1), 'ninguna guardada')
                   || ' · parejas guardadas que tocan el párrafo sembrado: '
                   || (SELECT count(*) FILTER (WHERE toca_la_siembra) || ' de ' || count(*) FROM parejas pa WHERE pa.puesto = q.puesto)
                   || ' · ' || CASE WHEN q.afin THEN 'afín' ELSE 'NO afín' END || ' · ' || CASE WHEN q.al_juez THEN 'AL JUEZ' ELSE 'no juzgado' END
            END
         || CASE WHEN k.cuantos = 1 THEN ' · trozos con el párrafo sembrado: '
                   || coalesce((SELECT en FROM sembrado s WHERE s.n = k.n), '⚠️ NINGUNO (la frase no está en los trozos guardados)')
                   || ' · tarjetas contra él: ' || (SELECT count(*) FROM tarjeta_control tc WHERE tc.control = k.prefijo)
                 ELSE '' END
  FROM ctrl_docs k LEFT JOIN cola q ON q.id = k.id
  WHERE EXISTS (SELECT 1 FROM ultimo)
  UNION ALL
  SELECT '4 · las tarjetas', 0,
         'tarjetas publicadas en esta pasada: ' || (SELECT count(*) FROM tarjetas) || ' · contra un control: ' || (SELECT count(*) FROM tarjeta_control)
         || ' · solapamientos: ' || coalesce(jsonb_array_length(CASE WHEN jsonb_typeof(u.a->'overlaps') = 'array' THEN u.a->'overlaps' END), 0)
         || coalesce(' (' || (SELECT string_agg(DISTINCT o->>'existingDocument', ' · ') FROM jsonb_array_elements(
                CASE WHEN jsonb_typeof(u.a->'overlaps') = 'array' THEN u.a->'overlaps' ELSE '[]'::jsonb END) o) || ')', '')
  FROM ultimo u
  UNION ALL
  SELECT '4 · las tarjetas', t.t,
         t.t || ' · ' || t.clase || ' · «' || coalesce(t.titulo, 'sin título') || '» · contra ' || coalesce(t.contra, '¿sin documento?')
         || coalesce(' · [CONTROL ' || tc.control || ']', '')
  FROM tarjetas t LEFT JOIN tarjeta_control tc ON tc.t = t.t
  UNION ALL
  SELECT '5 · el choque', k.n * 1000,
         k.prefijo || ' · ⚠️ la frase que choca no está en ningún trozo guardado del analizado'
  FROM ctrl_docs k
  WHERE k.choque IS NOT NULL AND k.cuantos = 1 AND EXISTS (SELECT 1 FROM ultimo) AND NOT EXISTS (SELECT 1 FROM choque h WHERE h.n = k.n)
  UNION ALL
  SELECT '5 · el choque', h.n * 1000 + h.consulta,
         h.prefijo || ' · trozo ' || h.consulta || ' del analizado, con la frase que choca · '
         || CASE
              WHEN NOT EXISTS (SELECT 1 FROM criba) THEN 'sin criba'
              WHEN coalesce((SELECT (c->>'version')::int FROM criba), 1) < 2 THEN 'criba de la versión ' || (SELECT c->>'version' FROM criba) || ': no guarda todos los pasajes; no se puede decir'
              WHEN NOT (SELECT si FROM del_analizado) THEN 'la consulta ' || h.consulta || ' no es ese trozo (hay más o menos consultas que trozos): no se puede decir'
              WHEN q.id IS NULL THEN 'el control no está en la cola guardada: ninguna consulta lo encuentra, o está fuera de los guardados'
              WHEN q.pasajes IS NULL THEN 'el control no tiene pasajes guardados (tope de la pasada): no se puede decir'
              WHEN ps.id IS NULL THEN 'esta consulta NO ENCUENTRA el control: ningún trozo suyo entre sus 25'
              ELSE 'la consulta lo encuentra con su trozo ' || ps.trozo || ': '
                   || CASE WHEN tc.i IS NULL THEN 'trozo sin fila guardada'
                           WHEN position(k.marca IN tc.t) > 0 THEN 'EL PÁRRAFO SEMBRADO'
                           WHEN tc.i = 0 THEN 'el principio del documento (el sembrado puntuó esto o menos)'
                           ELSE coalesce('empieza en el apartado ' || tc.apartado, 'sin encabezado propio') || ' (el sembrado puntuó esto o menos)' END
                   || ' · score ' || round(ps.score, 4) || ' · puesto ' || ps.puesto || ' de ' || ps.guardados || ' documentos de esa consulta'
                   || CASE WHEN (SELECT (c->'documentosPorConsulta'->>h.consulta)::int FROM criba) > ps.guardados
                           THEN ' · ⚠️ esa consulta encuentra ' || (SELECT c->'documentosPorConsulta'->>h.consulta FROM criba)
                                || ' documentos y sólo ' || ps.guardados || ' llevan pasajes guardados: el puesto puede ser peor'
                           ELSE '' END
            END
  FROM choque h JOIN ctrl_docs k ON k.n = h.n
  LEFT JOIN cola q ON q.id = h.id
  LEFT JOIN pasajes ps ON ps.id = h.id AND ps.consulta = h.consulta
  LEFT JOIN trozos tc ON tc.id = h.id AND tc.i = ps.trozo
) x
ORDER BY bloque, o1;
