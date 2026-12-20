-- ============================================================================
-- SQL_ENS_04 · EL OTRO LADO: EL RÁPIDO DE SEIS DOCUMENTOS VUELTOS A SUBIR CON NOR-11 Y NOR-10 EN EL CORPUS — SÓLO LECTURA
-- ESTADO: NO SE EJECUTA. La medida 4a se descartó (arquitecto, 20/12/2026, 20:15): «mirar desde el otro lado» no
-- criba. Se queda en el repositorio, probado y sin ejecutar. Sólo SELECT: no escribe, no borra, no cambia nada.
--
-- QUÉ CONTESTA (arquitecto, 20/12/2026, 19:30, punto 4a): el director borra y vuelve a subir, uno a uno, RRHH-09,
-- RRHH-10, OPE-16, CLI-13, OPE-01 y RRHH-05, con «Analizar documento» y «Añadir al corpus». Cada rápido mira desde el
-- otro lado a NOR-11 y NOR-10, que siguen en el corpus. De cada uno, en la organización del ENSAYO:
--   · 1: su último rápido (la cola, los afines, el reparto del rerank, los comparados y el tiempo de la búsqueda), y por
--     cada NOR: su puesto en la cola, cuántas consultas lo encuentran, su mejor score, si llegó al juez y las tarjetas
--     contra él;
--   · 2: EL CHOQUE EN ESTE SENTIDO, sólo en los tres que siembran uno (RRHH-09 y RRHH-10 → NOR-11, OPE-16 → NOR-10): la
--     consulta del documento que lleva la frase sembrada, si encuentra el NOR, por qué trozo, con qué score y en qué
--     puesto, y la cota entre sus pasajes (como el bloque 2 de SQL_ENS_02);
--   · 3: las tarjetas contra NOR-11 o NOR-10, con sus dos citas, y en los tres del choque si es la sembrada;
--   · 4: el rápido de cada NOR (los de las 18:42 y 18:44 del 20/12): el reparto de su rerank y el tiempo de su búsqueda.
--
-- ⚠️ Si un documento no se ha vuelto a subir, su último rápido es de antes de los NOR y lo dice: «el documento no se ha
-- vuelto a subir». Las frases de los tres choques son las de SQL_ENS_01 (una prueba del arnés comprueba que no se
-- separan). Se buscan en minúsculas y con los espacios juntados; en el bloque 2 no se imprimen. Las citas de las
-- tarjetas sí se imprimen, como en SQL_ENS_03.
--
-- Probada en PGlite (claude/arneses/ens/sql-ens-04-el-otro-lado.test.ts).
-- ============================================================================
WITH parametros AS (
  SELECT 'b109fa08-c443-46e0-b5a1-eb8f784a6b26'::uuid AS usuario   -- USUARIO DEL ENSAYO (UID; NO es la organización)
),
documentos AS (   -- prefijo, clase, la frase sembrada, contra qué NOR choca y la frase del NOR con la que choca
  SELECT * FROM (VALUES
    (1, 'RRHH-09', 'siembra', 'diez días naturales', 'NOR-11', '72 horas'),
    (2, 'RRHH-10', 'siembra', 'no tiene un punto de retirada centralizado', 'NOR-11', 'punto de retirada centralizado'),
    (3, 'OPE-16', 'siembra', 'periodicidad trimestral', 'NOR-10', 'todos los lunes'),
    (4, 'CLI-13', 'sin frase', NULL::text, NULL::text, NULL::text),
    (5, 'OPE-01', 'sin frase', NULL::text, NULL::text, NULL::text),
    (6, 'RRHH-05', 'sin frase', NULL::text, NULL::text, NULL::text)
  ) v(n, prefijo, clase, marca, nor, choque)
),
nors AS (SELECT * FROM (VALUES (1, 'NOR-11'), (2, 'NOR-10')) v(j, prefijo)),
resolucion AS (
  SELECT count(m.org_id) AS pertenencias, CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org
  FROM parametros p LEFT JOIN public.memberships m ON m.user_id = p.usuario
),
docs AS (
  SELECT d.id::text AS id, d.name, d.created_at, d.active_generation
  FROM public.documents d WHERE d.org_id::text = (SELECT org FROM resolucion)
),
ctrl AS (   -- cada documento de la medida (tiene que casar con UNO)
  SELECT k.*, count(d.id) AS cuantos, min(d.id) AS id
  FROM documentos k LEFT JOIN docs d ON d.name ~ ('^' || k.prefijo || '([^0-9]|$)')
  GROUP BY k.n, k.prefijo, k.clase, k.marca, k.nor, k.choque
),
nor_docs AS (
  SELECT x.j, x.prefijo, count(d.id) AS cuantos, min(d.id) AS id, min(d.name) AS name, min(d.created_at) AS creado
  FROM nors x LEFT JOIN docs d ON d.name ~ ('^' || x.prefijo || '([^0-9]|$)') GROUP BY x.j, x.prefijo
),
rapidos AS (   -- el último rápido de cada documento de la medida (n = 1..6) y de cada NOR (n = 100 + j)
  SELECT DISTINCT ON (s.n) s.n, ar.created_at, ar.analysis AS a,
         count(*) OVER (PARTITION BY s.n) AS rapidos
  FROM (SELECT n, id FROM ctrl WHERE cuantos = 1 UNION ALL SELECT 100 + j, id FROM nor_docs WHERE cuantos = 1) s
  JOIN public.analysis_results ar ON ar.org_id::text = (SELECT org FROM resolucion)
       AND ar.document_id::text = s.id AND ar.analysis_type = 'quick'
  ORDER BY s.n, ar.created_at DESC
),
cribas AS (SELECT u.n, u.a->'criba' AS c FROM rapidos u WHERE u.n < 100 AND jsonb_typeof(u.a->'criba') = 'object'),
cola AS (
  SELECT cr.n, e->>'documentId' AS id, (e->>'puesto')::int AS puesto, (e->>'trozos')::int AS trozos,
         (e->>'mejorScore')::numeric AS mejor, coalesce((e->>'alJuez')::boolean, false) AS al_juez,
         CASE WHEN jsonb_typeof(e->'pasajes') = 'array' THEN e->'pasajes' END AS pasajes
  FROM cribas cr CROSS JOIN LATERAL jsonb_array_elements(cr.c->'cola') e
),
pasajes AS (
  SELECT q.n, q.id, (p->>'consulta')::int AS consulta, (p->>'trozo')::int AS trozo, (p->>'score')::numeric AS score,
         rank() OVER (PARTITION BY q.n, (p->>'consulta')::int ORDER BY (p->>'score')::numeric DESC) AS puesto,
         count(*) OVER (PARTITION BY q.n, (p->>'consulta')::int) AS guardados,
         min((p->>'score')::numeric) OVER (PARTITION BY q.n, (p->>'consulta')::int) AS el_ultimo
  FROM cola q CROSS JOIN LATERAL jsonb_array_elements(q.pasajes) p
),
tarjetas AS (
  SELECT u.n, x.i::int AS t, x.d->>'topic' AS titulo, x.d->>'existingDocument' AS contra, x.d->>'existingDocumentId' AS contra_id,
         CASE WHEN x.d->>'severity' = 'minor_inconsistency' THEN 'inconsistencia menor' ELSE 'contradicción' END AS clase,
         x.d->>'newDocSays' AS dice_el_doc, x.d->>'existingDocSays' AS dice_el_otro,
         CASE WHEN x.d->>'existingDocument' ~ '^NOR-11([^0-9]|$)' THEN 'NOR-11'
              WHEN x.d->>'existingDocument' ~ '^NOR-10([^0-9]|$)' THEN 'NOR-10' END AS contra_nor
  FROM rapidos u
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(u.a->'discrepancies') = 'array' THEN u.a->'discrepancies' ELSE '[]'::jsonb END)
       WITH ORDINALITY x(d, i)
  WHERE u.n < 100
),
trozos AS (   -- los trozos de la generación activa de los documentos de la medida y de los dos NOR
  SELECT dc.document_id::text AS id, dc.chunk_index AS i, regexp_replace(lower(dc.text), '\s+', ' ', 'g') AS t
  FROM public.document_chunks dc JOIN docs d ON d.id = dc.document_id::text AND dc.generation = d.active_generation
  WHERE dc.document_id::text IN (SELECT id FROM ctrl WHERE cuantos = 1 UNION SELECT id FROM nor_docs WHERE cuantos = 1)
),
por_nor AS (   -- cada documento con cada NOR
  SELECT k.n, k.prefijo, x.j, x.prefijo AS nor, x.cuantos AS nor_cuantos, x.id AS nor_id, x.creado,
         x.creado > u.created_at AS sin_resubir, q.puesto, q.trozos, q.mejor, q.al_juez,
         (SELECT count(*) FROM tarjetas t WHERE t.n = k.n AND (t.contra_id = x.id OR t.contra_nor = x.prefijo)) AS contra_el
  FROM ctrl k JOIN rapidos u ON u.n = k.n CROSS JOIN nor_docs x
  LEFT JOIN cola q ON q.n = k.n AND q.id = x.id
),
choque AS (   -- la consulta del documento con la frase sembrada (= su trozo, si hay tantas consultas como trozos)
  SELECT k.n, k.prefijo, k.nor, k.choque, t.i AS consulta,
         (SELECT count(*) FROM trozos z WHERE z.id = k.id) = (SELECT (c->>'consultas')::bigint FROM cribas cr WHERE cr.n = k.n) AS es_su_trozo
  FROM ctrl k JOIN trozos t ON t.id = k.id AND position(k.marca IN t.t) > 0
  WHERE k.cuantos = 1 AND k.clase = 'siembra'
),
veredicto AS (
  SELECT t.*, k.prefijo, k.clase AS clase_doc, k.nor,
         position(k.marca IN regexp_replace(lower(coalesce(t.dice_el_doc, '')), '\s+', ' ', 'g')) > 0 AS lleva_la_sembrada,
         position(k.choque IN regexp_replace(lower(coalesce(t.dice_el_otro, '')), '\s+', ' ', 'g')) > 0 AS lleva_la_del_nor
  FROM tarjetas t JOIN ctrl k ON k.n = t.n
  WHERE t.contra_nor IS NOT NULL
),
reparto AS (
  SELECT u.n, CASE u.a->'coberturaDeCandidatos'->'reparto'->>'origen'
                WHEN 'modelo' THEN 'el rerank eligió ' || (u.a->'coberturaDeCandidatos'->'reparto'->>'elegidosPorElModelo')
                     || ', descartó ' || (u.a->'coberturaDeCandidatos'->'reparto'->>'descartadosPorCriterio')
                     || ' y cortó por el tope ' || (u.a->'coberturaDeCandidatos'->'reparto'->>'cortadosPorTope')
                WHEN 'fallback' THEN '⚠️ el rerank no contestó: entraron por score ' || (u.a->'coberturaDeCandidatos'->'reparto'->>'seleccionadosPorScore')
                ELSE 'sin reparto del rerank' END AS texto,
         ' · búsqueda: ' || coalesce((u.a->'criba'->>'msBusqueda') || ' ms para ' || (u.a->'criba'->>'consultas') || ' consultas', 'sin tiempo guardado') AS busqueda
  FROM rapidos u
)
SELECT bloque, o1, texto FROM (
  SELECT '0 · lectura' AS bloque, 0 AS o1,
         CASE WHEN r.org IS NULL THEN '⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario tiene ' || r.pertenencias || ' pertenencias y tiene que tener UNA. NO SE LEE NADA.'
              ELSE 'organización ' || r.org || ' («' || coalesce((SELECT o.name FROM public.organizations o WHERE o.id::text = r.org), '¿sin nombre?') || '», '
                   || (SELECT count(*) FROM docs) || ' documentos) · '
                   || (SELECT string_agg(x.prefijo || CASE WHEN x.cuantos = 1 THEN ' subido el ' || to_char(x.creado AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI')
                                                          ELSE ' ⚠️ casa con ' || x.cuantos || ' documentos (tiene que ser uno)' END, ' · ' ORDER BY x.j) FROM nor_docs x) END AS texto
  FROM resolucion r
  UNION ALL
  SELECT '1 · los documentos', k.n * 10,
         k.prefijo || ' · ' || CASE WHEN k.clase = 'siembra' THEN 'siembra un choque con ' || k.nor ELSE 'no siembra ningún choque de esta medida' END || ' · '
         || CASE WHEN k.cuantos <> 1 THEN '⚠️ casa con ' || k.cuantos || ' documentos (tiene que ser uno): no se lee'
                 WHEN u.n IS NULL THEN '⚠️ no tiene ningún rápido guardado (¿se subió con «Analizar documento» y «Añadir al corpus»?)'
                 ELSE 'su rápido: ' || to_char(u.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' (rápidos: ' || u.rapidos || ') · '
                      || coalesce('criba de la versión ' || (cr.c->>'version') || ' · consultas: ' || (cr.c->>'consultas') || ' · documentos con indicios: '
                                  || (cr.c->>'documentosConIndicios'), '⚠️ SIN CRIBA')
                      || ' · afines que vio el rerank: ' || coalesce(u.a->'coberturaDeCandidatos'->>'afines', '—') || ' · ' || rp.texto
                      || ' · al juez: ' || coalesce(u.a->'coberturaDeCandidatos'->>'comparados', '—')
                      || ' · tarjetas: ' || (SELECT count(*) FROM tarjetas t WHERE t.n = k.n)
                      || ' (contra un NOR: ' || (SELECT count(*) FROM tarjetas t WHERE t.n = k.n AND t.contra_nor IS NOT NULL) || ')' || rp.busqueda END
  FROM ctrl k LEFT JOIN rapidos u ON u.n = k.n LEFT JOIN cribas cr ON cr.n = k.n LEFT JOIN reparto rp ON rp.n = k.n
  WHERE (SELECT org FROM resolucion) IS NOT NULL
  UNION ALL
  SELECT '1 · los documentos', p.n * 10 + p.j,
         '    → ' || p.nor || ' · '
         || CASE WHEN p.nor_cuantos <> 1 THEN '⚠️ ' || p.nor || ' casa con ' || p.nor_cuantos || ' documentos: no se lee'
                 WHEN p.sin_resubir THEN '⚠️ ' || p.nor || ' se subió el ' || to_char(p.creado AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI')
                      || ', después de este rápido: el documento no se ha vuelto a subir'
                 ELSE CASE WHEN p.puesto IS NULL THEN 'NO ESTÁ EN LA COLA: ninguna consulta lo encuentra' ELSE 'puesto ' || p.puesto || ' de '
                             || (SELECT c->>'documentosConIndicios' FROM cribas cr WHERE cr.n = p.n) || ' · ' || p.trozos || ' consultas lo encuentran · mejor '
                             || round(p.mejor, 4) || ' · ' || CASE WHEN p.al_juez THEN 'AL JUEZ' ELSE 'no juzgado' END END
                      || ' · tarjetas contra él: ' || p.contra_el END
  FROM por_nor p
  UNION ALL
  SELECT '2 · el choque', h.n * 1000 + h.consulta,
         h.prefijo || ' · trozo ' || h.consulta || ' del documento, con la frase sembrada → ' || h.nor || ' · '
         || CASE WHEN x.cuantos <> 1 THEN '⚠️ ' || h.nor || ' casa con ' || x.cuantos || ' documentos: no se lee'
                 WHEN NOT EXISTS (SELECT 1 FROM cribas cr WHERE cr.n = h.n) THEN 'sin criba'
                 WHEN coalesce((SELECT (c->>'version')::int FROM cribas cr WHERE cr.n = h.n), 1) < 2 THEN 'criba de la versión 1: no se puede decir'
                 WHEN x.creado > u.created_at THEN '⚠️ el documento no se ha vuelto a subir: no se puede decir'
                 WHEN NOT h.es_su_trozo THEN 'la consulta ' || h.consulta || ' no es ese trozo (hay más o menos consultas que trozos): no se puede decir'
                 WHEN q.id IS NULL THEN h.nor || ' no está en la cola guardada'
                 WHEN q.pasajes IS NULL THEN h.nor || ' no tiene pasajes guardados (tope de la pasada): no se puede decir'
                 WHEN ps.id IS NULL THEN 'esta consulta NO ENCUENTRA ' || h.nor || ': ningún trozo suyo entre sus 25'
                 ELSE 'la consulta lo encuentra con su trozo ' || ps.trozo || ': '
                      || CASE WHEN tz.i IS NULL THEN 'trozo sin fila guardada'
                              WHEN position(h.choque IN tz.t) > 0 THEN 'EL DE LA FRASE QUE CHOCA'
                              WHEN tz.i = 0 THEN 'el principio del documento (el de la frase puntuó esto o menos)'
                              ELSE 'otro trozo (el de la frase puntuó esto o menos)' END
                      || ' · score ' || round(ps.score, 4) || ' · puesto ' || ps.puesto || ' de ' || ps.guardados || ' documentos de esa consulta'
                      || ' · entre los pasajes de la consulta: puesto ' || ps.puesto || ' o peor, y le sobran al menos '
                      || round(ps.score - ps.el_ultimo, 4) || ' sobre el último de sus 25 (el peor documento guardado: ' || round(ps.el_ultimo, 4) || ')' END
  FROM choque h JOIN rapidos u ON u.n = h.n JOIN nor_docs x ON x.prefijo = h.nor
  LEFT JOIN cola q ON q.n = h.n AND q.id = x.id
  LEFT JOIN pasajes ps ON ps.n = h.n AND ps.id = x.id AND ps.consulta = h.consulta
  LEFT JOIN trozos tz ON tz.id = x.id AND tz.i = ps.trozo
  UNION ALL
  SELECT '3 · las tarjetas', v.n * 1000 + v.t * 10,
         v.prefijo || ' · tarjeta ' || v.t || ' · ' || v.clase || ' · «' || coalesce(v.titulo, 'sin título') || '» · contra ' || v.contra_nor
         || CASE WHEN v.clase_doc <> 'siembra' THEN ''
                 WHEN v.contra_nor <> v.nor THEN ' · va contra ' || v.contra_nor || ', no contra ' || v.nor || ': no es la del choque sembrado'
                 WHEN v.lleva_la_sembrada AND v.lleva_la_del_nor THEN ' · ES LA DEL CHOQUE SEMBRADO (la frase sembrada en la cita del documento y la del NOR en la otra)'
                 WHEN v.lleva_la_sembrada THEN ' · con la frase sembrada, pero la cita del NOR no lleva su frase'
                 WHEN v.lleva_la_del_nor THEN ' · con la frase del NOR, pero la cita del documento no lleva la sembrada'
                 ELSE ' · sin ninguna de las dos frases: no es la del choque sembrado' END
  FROM veredicto v
  UNION ALL
  SELECT '3 · las tarjetas', v.n * 1000 + v.t * 10 + 1, '    dice ' || v.prefijo || ': «' || coalesce(v.dice_el_doc, '¿sin cita?') || '»' FROM veredicto v
  UNION ALL
  SELECT '3 · las tarjetas', v.n * 1000 + v.t * 10 + 2, '    dice ' || v.contra_nor || ': «' || coalesce(v.dice_el_otro, '¿sin cita?') || '»' FROM veredicto v
  UNION ALL
  SELECT '4 · los dos NOR', x.j,
         x.prefijo || ' · ' || CASE WHEN x.cuantos <> 1 THEN '⚠️ casa con ' || x.cuantos || ' documentos: no se lee'
                                    WHEN u.n IS NULL THEN '⚠️ no tiene ningún rápido guardado'
                                    ELSE 'su rápido: ' || to_char(u.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI')
                                         || ' · documentos con indicios: ' || coalesce(u.a->'criba'->>'documentosConIndicios', '—')
                                         || ' · afines que vio el rerank: ' || coalesce(u.a->'coberturaDeCandidatos'->>'afines', '—') || ' · ' || rp.texto
                                         || ' · al juez: ' || coalesce(u.a->'coberturaDeCandidatos'->>'comparados', '—') || rp.busqueda END
  FROM nor_docs x LEFT JOIN rapidos u ON u.n = 100 + x.j LEFT JOIN reparto rp ON rp.n = 100 + x.j
  WHERE (SELECT org FROM resolucion) IS NOT NULL
) x
ORDER BY bloque, o1;
