-- ============================================================================
-- SQL_ENS_02 · EL ENSAYO AL REVÉS: EL RÁPIDO DE CADA CONTROL NUEVO, CON NOR-11 Y NOR-10 EN EL CORPUS — SÓLO LECTURA
-- ESTADO: ✅ EJECUTADO por el director el 18/12/2026, después de subir los seis controles y antes de borrar los NOR
-- (salida archivada en claude/Predicciones_34_Conflicto_Normativo.md). Sólo SELECT. Sin parámetros que tocar.
--
-- ⚠️ SE EJECUTA DESPUÉS DE SUBIR LOS SEIS CONTROLES Y ANTES DE BORRAR NOR-11 Y NOR-10. La cola de cada rápido guarda el
-- id que NOR-11 y NOR-10 tenían al analizarlo; al borrarlos y volver a subirlos, ese id y sus trozos desaparecen, y
-- este fichero ya no puede decir nada de ellos (lo dice: «se volvió a subir después de este rápido»).
--
-- QUÉ CONTESTA (arquitecto, 18/12/2026, 12:55, punto 4c): al subir cada uno de los seis controles nuevos, el producto
-- lanza su rápido con NOR-11 y NOR-10 ya en el corpus. De cada uno, en la organización del ENSAYO:
--   · 1: su último rápido, y por cada uno de NOR-11 y NOR-10: su puesto en la cola, si llegó al juez y las tarjetas
--     contra él. Una tarjeta de un FALSO AMIGO contra NOR-11 o NOR-10 es un FALSO POSITIVO, y se marca;
--   · 2: EL CHOQUE EN ESTE SENTIDO (FIN-01 → NOR-11, TIC-01 → NOR-10, WEB-01 → NOR-10): la consulta del control que
--     lleva la frase sembrada, si encuentra el NOR, con qué trozo (¿el de la frase que choca?), con qué score, en qué
--     puesto entre los documentos de esa consulta, y la cota entre sus pasajes (como el bloque 5 de SQL_ENS_01).
--
-- Las frases son las de SQL_ENS_01 (una prueba del arnés comprueba que no se separan). Se buscan en minúsculas y con
-- los espacios juntados, y no se imprimen. La consulta i del control es su trozo i sólo si hay tantas consultas como
-- trozos guardados. Los límites de la cota son los de SQL_ENS_01: se guarda el mejor trozo de cada documento en cada
-- consulta, no los 25.
--
-- Probada en PGlite (claude/arneses/ens/sql-ens-02-el-sentido-contrario.test.ts).
-- ============================================================================
WITH parametros AS (
  SELECT 'b109fa08-c443-46e0-b5a1-eb8f784a6b26'::uuid AS usuario   -- USUARIO DEL ENSAYO (UID; NO es la organización)
),
controles AS (   -- prefijo, clase, la frase sembrada, contra qué NOR choca y la frase del NOR con la que choca
  SELECT * FROM (VALUES
    (1, 'FIN-01', 'siembra', 'se guardan dos años', 'NOR-11', 'mínimo de cinco años'),
    (2, 'TIC-01', 'siembra', 'a los doce meses', 'NOR-10', 'de forma indefinida'),
    (3, 'WEB-01', 'siembra', '121 grados durante quince minutos', 'NOR-10', 'durante 18 minutos'),
    (4, 'OPE-17', 'falso amigo', NULL::text, NULL::text, NULL::text),
    (5, 'OPE-18', 'falso amigo', NULL::text, NULL::text, NULL::text),
    (6, 'CLI-21', 'falso amigo', NULL::text, NULL::text, NULL::text)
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
ctrl AS (   -- cada control con su documento (tiene que casar con UNO) y su último rápido
  SELECT k.*, count(d.id) AS cuantos, min(d.id) AS id
  FROM controles k LEFT JOIN docs d ON d.name ~ ('^' || k.prefijo || '([^0-9]|$)')
  GROUP BY k.n, k.prefijo, k.clase, k.marca, k.nor, k.choque
),
nor_docs AS (
  SELECT x.j, x.prefijo, count(d.id) AS cuantos, min(d.id) AS id, min(d.name) AS name, min(d.created_at) AS creado
  FROM nors x LEFT JOIN docs d ON d.name ~ ('^' || x.prefijo || '([^0-9]|$)') GROUP BY x.j, x.prefijo
),
ultimos AS (
  SELECT DISTINCT ON (k.n) k.n, ar.created_at, ar.analysis AS a,
         (SELECT count(*) FROM public.analysis_results r2 WHERE r2.org_id::text = (SELECT org FROM resolucion)
            AND r2.document_id::text = k.id AND r2.analysis_type = 'quick') AS rapidos
  FROM ctrl k JOIN public.analysis_results ar ON ar.org_id::text = (SELECT org FROM resolucion)
       AND ar.document_id::text = k.id AND ar.analysis_type = 'quick'
  WHERE k.cuantos = 1
  ORDER BY k.n, ar.created_at DESC
),
cribas AS (SELECT u.n, u.a->'criba' AS c FROM ultimos u WHERE jsonb_typeof(u.a->'criba') = 'object'),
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
  SELECT u.n, x.d->>'existingDocument' AS contra, x.d->>'existingDocumentId' AS contra_id
  FROM ultimos u
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(u.a->'discrepancies') = 'array' THEN u.a->'discrepancies' ELSE '[]'::jsonb END) x(d)
),
trozos AS (   -- los trozos de la generación activa de los controles y de los dos NOR
  SELECT dc.document_id::text AS id, dc.chunk_index AS i, regexp_replace(lower(dc.text), '\s+', ' ', 'g') AS t
  FROM public.document_chunks dc JOIN docs d ON d.id = dc.document_id::text AND dc.generation = d.active_generation
  WHERE dc.document_id::text IN (SELECT id FROM ctrl WHERE cuantos = 1 UNION SELECT id FROM nor_docs WHERE cuantos = 1)
),
por_nor AS (   -- cada control con cada NOR
  SELECT k.n, k.prefijo, k.clase, x.j, x.prefijo AS nor, x.cuantos AS nor_cuantos, x.id AS nor_id, x.name AS nor_name,
         x.creado > u.created_at AS resubido, q.puesto, q.trozos, q.mejor, q.al_juez,
         (SELECT count(*) FROM tarjetas t WHERE t.n = k.n AND (t.contra_id = x.id OR (t.contra_id IS NULL AND t.contra = x.name))) AS contra_el
  FROM ctrl k JOIN ultimos u ON u.n = k.n CROSS JOIN nor_docs x
  LEFT JOIN cola q ON q.n = k.n AND q.id = x.id
),
choque AS (   -- la consulta del control con la frase sembrada (= su trozo, si hay tantas consultas como trozos)
  SELECT k.n, k.prefijo, k.marca, k.nor, k.choque, t.i AS consulta,
         (SELECT count(*) FROM trozos z WHERE z.id = k.id) = (SELECT (c->>'consultas')::bigint FROM cribas cr WHERE cr.n = k.n) AS es_su_trozo
  FROM ctrl k JOIN trozos t ON t.id = k.id AND position(k.marca IN t.t) > 0
  WHERE k.cuantos = 1 AND k.clase = 'siembra'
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
  SELECT '1 · los controles', k.n * 10,
         k.prefijo || ' · ' || CASE WHEN k.clase = 'falso amigo' THEN 'falso amigo' ELSE 'siembra un choque con ' || k.nor END || ' · '
         || CASE WHEN k.cuantos <> 1 THEN '⚠️ casa con ' || k.cuantos || ' documentos (tiene que ser uno): no se lee'
                 WHEN u.n IS NULL THEN '⚠️ no tiene ningún rápido guardado (¿se subió con «Analizar documento» y «Añadir al corpus»?)'
                 ELSE 'su rápido: ' || to_char(u.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' (rápidos: ' || u.rapidos || ') · '
                      || coalesce('criba de la versión ' || (cr.c->>'version') || ' · consultas: ' || (cr.c->>'consultas') || ' · documentos con indicios: '
                                  || (cr.c->>'documentosConIndicios'), '⚠️ SIN CRIBA')
                      || ' · comparados: ' || coalesce(u.a->'coberturaDeCandidatos'->>'comparados', '—')
                      || ' · tarjetas: ' || (SELECT count(*) FROM tarjetas t WHERE t.n = k.n) END
  FROM ctrl k LEFT JOIN ultimos u ON u.n = k.n LEFT JOIN cribas cr ON cr.n = k.n
  WHERE (SELECT org FROM resolucion) IS NOT NULL
  UNION ALL
  SELECT '1 · los controles', p.n * 10 + p.j,
         p.prefijo || ' → ' || p.nor || ' · '
         || CASE WHEN p.nor_cuantos <> 1 THEN '⚠️ ' || p.nor || ' casa con ' || p.nor_cuantos || ' documentos: no se lee'
                 WHEN p.resubido THEN '⚠️ ' || p.nor || ' se volvió a subir después de este rápido: su id de entonces ya no está; este fichero va ANTES de borrarlo'
                 ELSE CASE WHEN p.puesto IS NULL THEN 'no está en la cola guardada' ELSE 'puesto ' || p.puesto || ' de '
                             || (SELECT c->>'documentosConIndicios' FROM cribas cr WHERE cr.n = p.n) || ' · ' || p.trozos || ' consultas lo encuentran · mejor '
                             || round(p.mejor, 4) || ' · ' || CASE WHEN p.al_juez THEN 'AL JUEZ' ELSE 'no juzgado' END END
                      || ' · tarjetas contra él: ' || p.contra_el
                      || CASE WHEN p.clase = 'falso amigo' AND p.contra_el > 0 THEN ' ⚠️ FALSO POSITIVO' ELSE '' END END
  FROM por_nor p
  UNION ALL
  SELECT '2 · el choque', h.n * 1000 + h.consulta,
         h.prefijo || ' · trozo ' || h.consulta || ' del control, con la frase sembrada → ' || h.nor || ' · '
         || CASE WHEN x.cuantos <> 1 THEN '⚠️ ' || h.nor || ' casa con ' || x.cuantos || ' documentos: no se lee'
                 WHEN NOT EXISTS (SELECT 1 FROM cribas cr WHERE cr.n = h.n) THEN 'sin criba'
                 WHEN coalesce((SELECT (c->>'version')::int FROM cribas cr WHERE cr.n = h.n), 1) < 2 THEN 'criba de la versión 1: no se puede decir'
                 WHEN x.creado > u.created_at THEN '⚠️ ' || h.nor || ' se volvió a subir después de este rápido: no se puede decir'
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
  FROM choque h JOIN ultimos u ON u.n = h.n JOIN nor_docs x ON x.prefijo = h.nor
  LEFT JOIN cola q ON q.n = h.n AND q.id = x.id
  LEFT JOIN pasajes ps ON ps.n = h.n AND ps.id = x.id AND ps.consulta = h.consulta
  LEFT JOIN trozos tz ON tz.id = x.id AND tz.i = ps.trozo
) x
ORDER BY bloque, o1;
