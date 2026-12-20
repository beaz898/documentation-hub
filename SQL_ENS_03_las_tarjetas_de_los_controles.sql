-- ============================================================================
-- SQL_ENS_03 · LAS TARJETAS DE LOS SEIS CONTROLES, CON SUS DOS CITAS — SÓLO LECTURA
-- ESTADO: ✅ EJECUTADO por el director el 20/12/2026, con los NOR ya vueltos a subir (salida leída en
-- claude/Predicciones_34_Conflicto_Normativo.md). Sólo SELECT: no escribe, no borra, no cambia nada. Sin parámetros que tocar.
--
-- QUÉ CONTESTA (arquitecto, 19/12/2026, 00:20, puntos 2, 3 y 4): del último rápido de cada uno de los seis controles
-- de SQL_ENS_02, en la organización del ENSAYO:
--   · 1: cuántos documentos encontró afines la recuperación (los que vio el rerank), qué hizo el rerank con ellos y
--     cuántos fueron al juez. Con el puesto del NOR en la cola (SQL_ENS_02) dice si el NOR llegó al juez porque había
--     pocos o porque el rerank lo eligió entre muchos;
--   · 2: cada tarjeta, con su título, contra qué documento va y sus dos citas: la del control y la del otro documento.
--     En los tres que siembran un choque dice si es LA DEL CHOQUE SEMBRADO: la frase sembrada en la cita del control
--     y la frase del NOR en la otra, y si sólo está una, cuál. La tarjeta de un FALSO AMIGO contra NOR-11 o NOR-10 es
--     un FALSO POSITIVO, y se marca.
--   · (19/12, 09:40) de cada rápido, los contadores de la memoria y del árbitro (`pipeline_counters`); y de cada
--     tarjeta, su ORIGEN, por la marca `memoria` que pone la memoria (`memoria-de-hallazgos.ts`):
--       sin marca → nueva de este análisis (la memoria no corrió o no la tocó);
--       `encontradaPorElJuez` falso → recuperada por la memoria;
--       verdadero y conocida desde antes del rápido anterior del mismo documento → reencontrada; si no → nueva.
--     La comparación es con el rápido ANTERIOR y no con un margen de tiempo: una tarjeta conocida viene de una pasada
--     anterior, y su `desde` es anterior a que esa pasada se guardara. Si el árbitro decidió su identidad, o le juntó
--     o absorbió otras, también se dice.
--     Lo que dice el código (Code, 19/12): una subida desde el chat («Analizar documento») llama sin documento
--     propietario (`hooks/chat/useDocuments.ts`, el cuerpo es ref, storagePath y fileName), y la memoria vuelve sin
--     hacer nada (`recordarSinTumbar`, `if (!p.documento …) return analysis`): ni contadores memoria.* ni árbitro.
--
-- ⚠️ SE PUEDE EJECUTAR DESPUÉS DE BORRAR LOS NOR. Las tarjetas viven en el análisis guardado del control, con el nombre
-- del documento y las dos citas, y no dependen de que el documento siga. Contra qué NOR va se lee por el NOMBRE que
-- guarda la tarjeta (empieza por «NOR-11» o «NOR-10»): su id de entonces ya no está si se volvió a subir.
--
-- Las frases son las de SQL_ENS_01 y SQL_ENS_02 (una prueba del arnés comprueba que no se separan). Se buscan en
-- minúsculas y con los espacios juntados. Las citas se imprimen: son de los documentos de prueba del ensayo.
--
-- Probada en PGlite (claude/arneses/ens/sql-ens-03-las-tarjetas-de-los-controles.test.ts).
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
resolucion AS (
  SELECT count(m.org_id) AS pertenencias, CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org
  FROM parametros p LEFT JOIN public.memberships m ON m.user_id = p.usuario
),
docs AS (SELECT d.id::text AS id, d.name FROM public.documents d WHERE d.org_id::text = (SELECT org FROM resolucion)),
ctrl AS (   -- cada control con su documento (tiene que casar con UNO)
  SELECT k.*, count(d.id) AS cuantos, min(d.id) AS id
  FROM controles k LEFT JOIN docs d ON d.name ~ ('^' || k.prefijo || '([^0-9]|$)')
  GROUP BY k.n, k.prefijo, k.clase, k.marca, k.nor, k.choque
),
ultimos AS (
  SELECT DISTINCT ON (k.n) k.n, ar.created_at, ar.analysis AS a, ar.pipeline_counters AS pc, ar.storage_path IS NOT NULL AS con_fichero,
         (SELECT count(*) FROM public.analysis_results r2 WHERE r2.org_id::text = (SELECT org FROM resolucion)
            AND r2.document_id::text = k.id AND r2.analysis_type = 'quick') AS rapidos,
         (SELECT max(r2.created_at) FROM public.analysis_results r2 WHERE r2.org_id::text = (SELECT org FROM resolucion)
            AND r2.document_id::text = k.id AND r2.analysis_type = 'quick' AND r2.created_at < ar.created_at) AS anterior
  FROM ctrl k JOIN public.analysis_results ar ON ar.org_id::text = (SELECT org FROM resolucion)
       AND ar.document_id::text = k.id AND ar.analysis_type = 'quick'
  WHERE k.cuantos = 1
  ORDER BY k.n, ar.created_at DESC
),
tarjetas AS (
  SELECT u.n, x.i::int AS t, count(*) OVER (PARTITION BY u.n) AS de,
         x.d->>'topic' AS titulo, x.d->>'existingDocument' AS contra,
         CASE WHEN x.d->>'severity' = 'minor_inconsistency' THEN 'inconsistencia menor' ELSE 'contradicción' END AS clase,
         x.d->>'newDocSays' AS dice_el_control, x.d->>'existingDocSays' AS dice_el_otro,
         x.d->>'origen' = 'diff_tabular' AS de_tabla, x.d->'memoria' AS marca, (x.d->'memoria'->>'desde')::timestamptz AS desde,
         u.anterior, x.d->'hallazgo'->>'por' AS identidad_por,
         CASE WHEN jsonb_typeof(x.d->'hallazgo'->'juntados') = 'array' THEN jsonb_array_length(x.d->'hallazgo'->'juntados') ELSE 0 END AS juntados,
         CASE WHEN jsonb_typeof(x.d->'hallazgo'->'absorbidas') = 'array' THEN jsonb_array_length(x.d->'hallazgo'->'absorbidas') ELSE 0 END AS absorbidas,
         CASE WHEN x.d->>'existingDocument' ~ '^NOR-11([^0-9]|$)' THEN 'NOR-11'
              WHEN x.d->>'existingDocument' ~ '^NOR-10([^0-9]|$)' THEN 'NOR-10' END AS contra_nor
  FROM ultimos u
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(u.a->'discrepancies') = 'array' THEN u.a->'discrepancies' ELSE '[]'::jsonb END)
       WITH ORDINALITY x(d, i)
),
veredicto AS (
  SELECT t.*, k.prefijo, k.clase AS clase_control, k.nor,
         position(k.marca IN regexp_replace(lower(coalesce(t.dice_el_control, '')), '\s+', ' ', 'g')) > 0 AS lleva_la_sembrada,
         position(k.choque IN regexp_replace(lower(coalesce(t.dice_el_otro, '')), '\s+', ' ', 'g')) > 0 AS lleva_la_del_nor
  FROM tarjetas t JOIN ctrl k ON k.n = t.n
)
SELECT bloque, o1, texto FROM (
  SELECT '0 · lectura' AS bloque, 0 AS o1,
         CASE WHEN r.org IS NULL THEN '⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario tiene ' || r.pertenencias || ' pertenencias y tiene que tener UNA. NO SE LEE NADA.'
              ELSE 'organización ' || r.org || ' («' || coalesce((SELECT o.name FROM public.organizations o WHERE o.id::text = r.org), '¿sin nombre?') || '», '
                   || (SELECT count(*) FROM docs) || ' documentos) · tarjetas de los seis controles: '
                   || (SELECT count(*) FROM tarjetas) END AS texto
  FROM resolucion r
  UNION ALL
  SELECT '1 · los controles', k.n * 1000,
         k.prefijo || ' · ' || CASE WHEN k.clase = 'falso amigo' THEN 'falso amigo' ELSE 'siembra un choque con ' || k.nor END || ' · '
         || CASE WHEN k.cuantos <> 1 THEN '⚠️ casa con ' || k.cuantos || ' documentos (tiene que ser uno): no se lee'
                 WHEN u.n IS NULL THEN '⚠️ no tiene ningún rápido guardado'
                 ELSE 'su rápido: ' || to_char(u.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' (rápidos: ' || u.rapidos || ') · '
                      || 'documentos con indicios en la cola: ' || coalesce(u.a->'criba'->>'documentosConIndicios', '—')
                      || ' · afines que vio el rerank: ' || coalesce(u.a->'coberturaDeCandidatos'->>'afines', '—')
                      || ' · ' || CASE u.a->'coberturaDeCandidatos'->'reparto'->>'origen'
                                    WHEN 'modelo' THEN 'el rerank eligió ' || (u.a->'coberturaDeCandidatos'->'reparto'->>'elegidosPorElModelo')
                                         || ', descartó ' || (u.a->'coberturaDeCandidatos'->'reparto'->>'descartadosPorCriterio')
                                         || ' y cortó por el tope ' || (u.a->'coberturaDeCandidatos'->'reparto'->>'cortadosPorTope')
                                    WHEN 'fallback' THEN '⚠️ el rerank no contestó: entraron por score ' || (u.a->'coberturaDeCandidatos'->'reparto'->>'seleccionadosPorScore')
                                    ELSE 'sin reparto del rerank' END
                      || ' · al juez: ' || coalesce(u.a->'coberturaDeCandidatos'->>'comparados', '—')
                      || ' · tarjetas: ' || (SELECT count(*) FROM tarjetas t WHERE t.n = k.n) END
  FROM ctrl k LEFT JOIN ultimos u ON u.n = k.n
  WHERE (SELECT org FROM resolucion) IS NOT NULL
  UNION ALL
  SELECT '1 · los controles', u.n * 1000 + 1,
         '    la memoria: '
         || CASE WHEN u.pc IS NULL OR jsonb_typeof(u.pc) <> 'object' THEN 'sin pipeline_counters guardados: no se puede decir'
                 WHEN NOT EXISTS (SELECT 1 FROM jsonb_object_keys(u.pc) c WHERE c LIKE 'memoria.%')
                   THEN 'NO CORRIÓ (ningún contador memoria.*: el análisis no tenía documento propietario)'
                 ELSE 'recordados ' || coalesce(u.pc->>'memoria.recordados', '—') || ' · reencontrados ' || coalesce(u.pc->>'memoria.reencontrados', '—')
                      || ' · nuevos ' || coalesce(u.pc->>'memoria.nuevos', '—') || ' · quitados por frase ' || coalesce(u.pc->>'memoria.quitados_por_frase', '—')
                      || ' · quitados sin candidato ' || coalesce(u.pc->>'memoria.quitados_sin_candidato', '—')
                      || ' · fundidos por cita corta ' || coalesce(u.pc->>'memoria.fundidos_por_cita_corta', '—')
                      || ' · fallo ' || coalesce(u.pc->>'memoria.fallo', '—') END
         || ' · el árbitro: ' || CASE WHEN jsonb_typeof(u.pc) = 'object' AND u.pc ? 'arbitro.encendido'
                                       THEN 'encendido ' || (u.pc->>'arbitro.encendido') || ' · fallo ' || coalesce(u.pc->>'arbitro.fallo', '—')
                                            || ' · ids juntados ' || coalesce(u.pc->>'arbitro.ids_juntados', '—')
                                       ELSE 'sin contadores arbitro.*' END
         || ' · guardado con ruta de fichero: ' || CASE WHEN u.con_fichero THEN 'sí (subida)' ELSE 'no' END
  FROM ultimos u
  UNION ALL
  SELECT '2 · las tarjetas', v.n * 1000 + v.t * 10,
         v.prefijo || ' · tarjeta ' || v.t || ' de ' || v.de || ' · ' || v.clase || ' · «' || coalesce(v.titulo, 'sin título') || '» · contra '
         || coalesce(v.contra, '¿sin documento?') || ' · '
         || CASE WHEN v.clase_control = 'falso amigo' THEN
                   CASE WHEN v.contra_nor IS NOT NULL THEN '⚠️ FALSO POSITIVO (un falso amigo contra ' || v.contra_nor || ')'
                        ELSE 'contra un documento que no es NOR-11 ni NOR-10: sin ficha' END
                 WHEN v.contra_nor IS NULL THEN 'no va contra un NOR: no es la del choque sembrado'
                 WHEN v.contra_nor <> v.nor THEN 'va contra ' || v.contra_nor || ', no contra ' || v.nor || ': no es la del choque sembrado'
                 WHEN v.lleva_la_sembrada AND v.lleva_la_del_nor THEN 'ES LA DEL CHOQUE SEMBRADO (la frase sembrada en la cita del control y la del NOR en la otra)'
                 WHEN v.lleva_la_sembrada THEN 'contra ' || v.nor || ' con la frase sembrada, pero la cita del NOR no lleva su frase'
                 WHEN v.lleva_la_del_nor THEN 'contra ' || v.nor || ' con la frase del NOR, pero la cita del control no lleva la sembrada'
                 ELSE 'contra ' || v.nor || ', sin ninguna de las dos frases: no es la del choque sembrado' END
  FROM veredicto v
  UNION ALL
  SELECT '2 · las tarjetas', v.n * 1000 + v.t * 10 + 1, '    dice el control: «' || coalesce(v.dice_el_control, '¿sin cita?') || '»' FROM veredicto v
  UNION ALL
  SELECT '2 · las tarjetas', v.n * 1000 + v.t * 10 + 2, '    dice ' || coalesce(v.contra_nor, 'el otro') || ': «' || coalesce(v.dice_el_otro, '¿sin cita?') || '»' FROM veredicto v
  UNION ALL
  SELECT '2 · las tarjetas', v.n * 1000 + v.t * 10 + 3,
         '    origen: '
         || CASE WHEN v.de_tabla THEN 'fila de tabla (la saca el diff de este análisis)'
                 WHEN v.marca IS NULL OR jsonb_typeof(v.marca) <> 'object' THEN 'NUEVA DE ESTE ANÁLISIS (sin marca de memoria: la memoria no la tocó)'
                 WHEN (v.marca->>'encontradaPorElJuez')::boolean IS NOT TRUE
                   THEN 'RECUPERADA POR LA MEMORIA: el juez no la encontró en esta pasada; conocida desde ' || coalesce(to_char(v.desde AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI:SS'), '¿?')
                 WHEN v.anterior IS NOT NULL AND v.desde <= v.anterior
                   THEN 'REENCONTRADA: el juez la volvió a encontrar; conocida desde ' || to_char(v.desde AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI:SS')
                 ELSE 'NUEVA DE ESTE ANÁLISIS (el juez la encontró y no se conocía de un rápido anterior)' END
         || CASE WHEN v.identidad_por = 'arbitro' THEN ' · su identidad la decidió el árbitro' ELSE '' END
         || CASE WHEN v.juntados > 0 THEN ' · lleva ' || v.juntados || ' juntado(s) a ella' ELSE '' END
         || CASE WHEN v.absorbidas > 0 THEN ' · lleva ' || v.absorbidas || ' absorbida(s)' ELSE '' END
  FROM veredicto v
) x
ORDER BY bloque, o1;
