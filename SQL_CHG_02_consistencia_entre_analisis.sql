-- ============================================================================
-- SQL_CHG_02 · LA CONSISTENCIA ENTRE ANÁLISIS DEL MISMO PAR, CON LO YA PAGADO — SÓLO LECTURA (02/12/2026)
-- ✅ EJECUTADA LA PULSACIÓN DE RESUMEN por el director el 02/12/2026 (reloj de la base: 11:09 Madrid); la salida,
-- literal, en claude/Predicciones_34_Conflicto_Normativo.md, «SALIDA DE SQL_CHG_02». ✅ EJECUTADA TAMBIÉN LA DE DETALLE de
-- NOR-10 → CLI-12 el mismo día (reloj de la base: 11:56), con las nueve pasadas de hoy; literal en el mismo registro.
-- Sólo SELECT: no escribe, no borra, no cambia nada. Cero créditos, ningún modelo.
--
-- PARA QUÉ (arquitecto, 02/12, segundo paso del chequeo global): la pregunta del director, «¿aparecen 4 hallazgos, luego
-- 5, luego 6?». Nunca se contó, y está en la base. Para cada PAR (documento analizado → candidato) con más de un análisis
-- guardado del MISMO MODO, cuánto publicó cada análisis y cuánto varía.
--
-- UN PAR ES DIRIGIDO: NOR-10 analizado contra CLI-12 y CLI-12 analizado contra NOR-10 son dos pares. Se agrupa por los
-- NOMBRES de los dos documentos y por el modo (rápido o exhaustivo, que no se comparan entre sí: el exhaustivo lee
-- entero y pasa por Sonnet). Si el nombre del analizado tuvo más de un id (se volvió a subir), el grupo lo dice.
-- Un candidato está en un análisis si tiene juicio (`judgments`) o un hallazgo publicado contra él.
--
-- QUÉ CUENTA POR ANÁLISIS, contra ese candidato:
--   · CONTRADICCIONES: las de `discrepancies` (lo publicado; en el exhaustivo, las confirmadas por Sonnet). Aparte, las
--     INCONSISTENCIAS MENORES (`minorInconsistencies`), que sólo publica el exhaustivo, en su propia sección.
--   · SOLAPAMIENTOS: los PUNTOS de la tarjeta del candidato (`overlaps[].puntos`, B.314: una tarjeta por pareja, y cada
--     punto es un solapamiento con sus dos citas). Una tarjeta sin `puntos` guardados cuenta 1 y se marca.
--   · EXCLUSIVOS: ⚠️ EL USUARIO NO LOS VE COMO LISTA. Lo que el juez escribió en `uniqueToNewDoc` del juicio de esa
--     pareja sólo llega al usuario dentro del resumen (`newInformation`, lib/analysis/synthesize.ts). Se cuentan del
--     juicio porque es lo único guardado; sin juicio, «sin juicio».
--
-- ⚠️ EL CONTROL QUE SEPARA «EL MODELO VARÍA» DE «EL USUARIO DESCARTÓ ALGO» (leído en el código el 02/12):
--   · RÁPIDO: un descarte NO cambia lo guardado. `analyze-v2` guarda el análisis y DESPUÉS marca los descartados en la
--     respuesta (app/api/analyze-v2/route.ts, bloque «LA LECTURA EN EL MODO RÁPIDO»: «MARCA, NO FILTRA, y va DESPUÉS de
--     saveAnalysisResult a propósito»). Lo que cuenta esta consulta es lo guardado, así que en el rápido la variación no
--     la explica un descarte.
--   · EXHAUSTIVO: un descarte SÍ cambia lo publicado. La huella ya descartada (la de la sesión, `excludeFingerprints`, y
--     la permanente, `finding_dismissals`) se salta a Sonnet y no se publica (lib/analysis/double-check.ts), y queda
--     contada en `discardedFindings` como `exhaustivo.huella_ya_descartada`. Ese contador, por análisis, es el control.
--   · Y en el exhaustivo, además, los descartes permanentes creados en la organización ENTRE un análisis y el anterior
--     del mismo grupo. `finding_dismissals` guarda sólo la huella (sha256), no la pareja: la cuenta es de TODA la
--     organización. En el rápido no se muestran, porque no pueden confundir (arquitecto, 02/12: el confusor queda acotado
--     al exhaustivo, y la salida lo dice así).
-- ⚠️ Y EL OTRO CONTROL, el de la ENTRADA: `lecturaDeLasParejas[].huellaDelPrompt` (desde el 11/11) es la huella del texto
-- que se le envió al juez de esa pareja. Dos análisis con la misma huella le mandaron EXACTAMENTE lo mismo: la diferencia
-- es del modelo. Con huellas distintas cambió la entrada (el documento, el régimen de lectura o el prompt) y la variación
-- no es sólo del modelo. Antes del 11/11 no hay huella y se dice.
--
-- DOS PULSACIONES: sin par elegido, el RESUMEN por grupo; con el par elegido (los dos nombres, o un prefijo de cada uno
-- como 'NOR-10' y 'CLI-12'), el DETALLE de ese par, análisis por análisis. Las horas, en hora de Madrid.
-- LO QUE NO CONTESTA: si dos hallazgos de dos análisis son EL MISMO hallazgo. Cuenta cuántos, no cuáles.
-- ✅ PROBADA EN PGLITE (claude/arneses/chg/sql-chg-02-consistencia.test.ts) y con sus mutantes
-- (claude/arneses/chg/mutantes-sql-chg-02.ts). CON DATOS REALES NO SE HA EJECUTADO.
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
         NULL::text AS analizado,    -- ← PAR, el documento ANALIZADO: su nombre o un prefijo ('NOR-10'); NULL = resumen
         NULL::text AS candidato     -- ← PAR, el CANDIDATO: su nombre o un prefijo ('CLI-12'); NULL = resumen
),
analisis AS (   -- los análisis rápidos y exhaustivos de la organización (los de estilo no tienen parejas)
  SELECT ar.id, ar.created_at, ar.analysis_type AS modo, ar.document_id, ar.document_name, ar.analysis AS a
  FROM public.analysis_results ar, parametros p
  WHERE ar.org_id::text = p.org AND ar.analysis_type IN ('quick', 'exhaustive')
),
lista AS (   -- cada lista del análisis, siempre como array
  SELECT an.id,
         CASE WHEN jsonb_typeof(an.a->'judgments') = 'array' THEN an.a->'judgments' ELSE '[]'::jsonb END AS juicios,
         CASE WHEN jsonb_typeof(an.a->'discrepancies') = 'array' THEN an.a->'discrepancies' ELSE '[]'::jsonb END AS contra,
         CASE WHEN jsonb_typeof(an.a->'minorInconsistencies') = 'array' THEN an.a->'minorInconsistencies' ELSE '[]'::jsonb END AS menores,
         CASE WHEN jsonb_typeof(an.a->'overlaps') = 'array' THEN an.a->'overlaps' ELSE '[]'::jsonb END AS solapes,
         CASE WHEN jsonb_typeof(an.a->'lecturaDeLasParejas') = 'array' THEN an.a->'lecturaDeLasParejas' ELSE '[]'::jsonb END AS lecturas
  FROM analisis an
),
candidatos AS (   -- cada candidato de cada análisis, por su id; el nombre, del propio análisis
  SELECT l.id, x.cand, max(x.nombre) AS nombre
  FROM lista l
  CROSS JOIN LATERAL (
    SELECT j->>'documentId' AS cand, j->>'documentName' AS nombre FROM jsonb_array_elements(l.juicios) j
    UNION ALL SELECT d->>'existingDocumentId', d->>'existingDocument' FROM jsonb_array_elements(l.contra) d
    UNION ALL SELECT d->>'existingDocumentId', d->>'existingDocument' FROM jsonb_array_elements(l.menores) d
    UNION ALL SELECT o->>'existingDocumentId', o->>'existingDocument' FROM jsonb_array_elements(l.solapes) o
  ) x
  WHERE x.cand IS NOT NULL
  GROUP BY l.id, x.cand
),
por_par AS (   -- lo publicado por cada análisis contra cada candidato
  SELECT an.id, an.created_at, an.modo, an.document_id, an.document_name AS analizado, c.cand, c.nombre AS candidato,
         (SELECT count(*) FROM jsonb_array_elements(l.contra) d WHERE d->>'existingDocumentId' = c.cand) AS contradicciones,
         (SELECT count(*) FROM jsonb_array_elements(l.menores) d WHERE d->>'existingDocumentId' = c.cand) AS menores,
         (SELECT coalesce(sum(CASE WHEN jsonb_typeof(o->'puntos') = 'array' THEN jsonb_array_length(o->'puntos') ELSE 1 END), 0)
            FROM jsonb_array_elements(l.solapes) o WHERE o->>'existingDocumentId' = c.cand) AS solapamientos,
         EXISTS (SELECT 1 FROM jsonb_array_elements(l.solapes) o
                  WHERE o->>'existingDocumentId' = c.cand AND jsonb_typeof(o->'puntos') IS DISTINCT FROM 'array') AS solape_sin_puntos,
         (SELECT CASE WHEN jsonb_typeof(j->'uniqueToNewDoc') = 'array' THEN jsonb_array_length(j->'uniqueToNewDoc') END
            FROM jsonb_array_elements(l.juicios) j WHERE j->>'documentId' = c.cand LIMIT 1) AS exclusivos,
         EXISTS (SELECT 1 FROM jsonb_array_elements(l.juicios) j WHERE j->>'documentId' = c.cand) AS con_juicio,
         (SELECT x->>'modelo' FROM jsonb_array_elements(l.lecturas) x WHERE x->>'documentId' = c.cand LIMIT 1) AS modelo,
         (SELECT x->>'regimen' FROM jsonb_array_elements(l.lecturas) x WHERE x->>'documentId' = c.cand LIMIT 1) AS regimen,
         (SELECT x->>'huellaDelPrompt' FROM jsonb_array_elements(l.lecturas) x WHERE x->>'documentId' = c.cand LIMIT 1) AS huella,
         CASE WHEN jsonb_typeof(an.a->'discardedFindings') = 'object'
              THEN coalesce((an.a->'discardedFindings'->>'exhaustivo.huella_ya_descartada')::int, 0) END AS ya_descartadas
  FROM analisis an JOIN lista l ON l.id = an.id JOIN candidatos c ON c.id = an.id
),
numerados AS (
  SELECT pp.*,
         row_number() OVER w AS n,
         count(*) OVER (PARTITION BY pp.analizado, pp.candidato, pp.modo) AS en_grupo,
         lag(pp.created_at) OVER w AS anterior
  FROM por_par pp
  WINDOW w AS (PARTITION BY pp.analizado, pp.candidato, pp.modo ORDER BY pp.created_at, pp.id)
),
con_descartes AS (   -- los descartes permanentes de la organización entre el análisis anterior del grupo y éste
  SELECT nu.*,
         CASE WHEN nu.anterior IS NULL THEN NULL
              ELSE (SELECT count(*) FROM public.finding_dismissals fd, parametros p
                     WHERE fd.org_id::text = p.org AND fd.created_at > nu.anterior AND fd.created_at <= nu.created_at) END AS descartes_entre
  FROM numerados nu
),
grupos AS (   -- sólo los pares con MÁS DE UN análisis del mismo modo
  SELECT analizado, candidato, modo, count(*) AS k, min(created_at) AS desde, max(created_at) AS hasta,
         count(DISTINCT document_id) AS ids_analizado, count(DISTINCT cand) AS ids_candidato,
         min(contradicciones) AS c_min, max(contradicciones) AS c_max,
         min(menores) AS m_min, max(menores) AS m_max,
         min(solapamientos) AS s_min, max(solapamientos) AS s_max,
         min(exclusivos) AS e_min, max(exclusivos) AS e_max, count(*) FILTER (WHERE NOT con_juicio) AS sin_juicio,
         count(*) FILTER (WHERE solape_sin_puntos) AS sin_puntos,
         count(DISTINCT huella) AS huellas, count(*) FILTER (WHERE huella IS NULL) AS sin_huella,
         coalesce(string_agg(DISTINCT modelo, ', '), 'sin guardar') AS modelos, count(*) FILTER (WHERE modelo IS NULL) AS sin_modelo,
         coalesce(string_agg(DISTINCT regimen, ', '), 'sin guardar') AS regimenes,
         coalesce(sum(descartes_entre), 0) AS descartes_entre, coalesce(sum(ya_descartadas), 0) AS ya_descartadas
  FROM con_descartes
  GROUP BY analizado, candidato, modo
  HAVING count(*) > 1
),
modo_pulsacion AS (
  SELECT (p.analizado IS NULL AND p.candidato IS NULL) AS resumen FROM parametros p
),
elegidos AS (   -- con el par elegido: sus grupos (el prefijo casa con la guarda del dígito, para que NOR-1 no coja NOR-10)
  SELECT g.* FROM grupos g, parametros p
  WHERE (g.analizado = p.analizado OR g.analizado ~ ('^' || p.analizado || '([^0-9]|$)'))
    AND (g.candidato = p.candidato OR g.candidato ~ ('^' || p.candidato || '([^0-9]|$)'))
),
nom AS (SELECT 'DD/MM/YYYY HH24:MI'::text AS fmt, 'DD/MM HH24:MI:SS'::text AS corto)

SELECT bloque, o1, o2, texto FROM (
  SELECT '0 · cuenta' AS bloque, 0 AS o1, 0 AS o2, (SELECT linea FROM organizacion_leida) AS texto
  UNION ALL
  SELECT '0 · cuenta', 1, 0, 'reloj de la base: ' || to_char(now() AT TIME ZONE 'Europe/Madrid', (SELECT fmt FROM nom)) || ' Madrid'
  UNION ALL
  SELECT '0 · cuenta', 2, 0,
         'análisis rápidos: ' || count(*) FILTER (WHERE modo = 'quick') || ' · exhaustivos: ' || count(*) FILTER (WHERE modo = 'exhaustive')
         || ' · sin `judgments` guardado: ' || count(*) FILTER (WHERE jsonb_typeof(a->'judgments') IS DISTINCT FROM 'array')
         || ' · sin `lecturaDeLasParejas`: ' || count(*) FILTER (WHERE jsonb_typeof(a->'lecturaDeLasParejas') IS DISTINCT FROM 'array')
  FROM analisis
  UNION ALL
  SELECT '0 · cuenta', 3, 0,
         'pares con más de un análisis del mismo modo: ' || count(*) || ' (rápidos ' || count(*) FILTER (WHERE modo = 'quick')
         || ', exhaustivos ' || count(*) FILTER (WHERE modo = 'exhaustive') || ')'
  FROM grupos
  UNION ALL
  SELECT '0 · cuenta', 4, 0,
         CASE WHEN m.resumen THEN 'pulsación: RESUMEN (sin par elegido)'
              ELSE 'pulsación: DETALLE de ' || coalesce(p.analizado, '¿?') || ' → ' || coalesce(p.candidato, '¿?') || ' · grupos que casan: '
                   || (SELECT count(*) FROM elegidos) || CASE WHEN (SELECT count(*) FROM elegidos) = 0 THEN ' ⚠️ NINGUNO: revisa los nombres' ELSE '' END END
  FROM modo_pulsacion m, parametros p
  UNION ALL
  SELECT '0 · cuenta', 5, 0,
         'CÓMO SE LEE: en el RÁPIDO los descartes del usuario no confunden (se marcan después de guardar, y esto cuenta lo guardado);'
         || ' el confusor queda acotado al EXHAUSTIVO, con su contador. Misma huella del prompt = el juez leyó lo mismo = la variación'
         || ' es del modelo. Los exclusivos son un PROXY declarado: salen del juicio de la pareja y el usuario no los ve como lista.'
         || ' Se cuenta CUÁNTOS, no CUÁLES: dos análisis con 4 pueden ser 4 distintos.'

  -- ── 1 · EL RESUMEN, un grupo por fila: el recorrido de cada cifra y los controles ──
  UNION ALL
  SELECT '1 · resumen', row_number() OVER (ORDER BY g.analizado, g.candidato, g.modo)::int, 0,
         g.analizado || ' → ' || g.candidato || ' · ' || CASE g.modo WHEN 'quick' THEN 'rápido' ELSE 'exhaustivo' END
         || ' · ' || g.k || ' análisis del ' || to_char(g.desde AT TIME ZONE 'Europe/Madrid', (SELECT fmt FROM nom))
         || ' al ' || to_char(g.hasta AT TIME ZONE 'Europe/Madrid', (SELECT fmt FROM nom))
         || ' · CONTRADICCIONES ' || g.c_min || '–' || g.c_max || ' (recorrido ' || (g.c_max - g.c_min) || ')'
         || CASE WHEN g.modo = 'exhaustive' THEN ' · menores ' || g.m_min || '–' || g.m_max ELSE '' END
         || ' · SOLAPAMIENTOS ' || g.s_min || '–' || g.s_max || ' (recorrido ' || (g.s_max - g.s_min) || ')'
         || ' · exclusivos del juicio ' || coalesce(g.e_min || '–' || g.e_max, CASE WHEN g.sin_juicio = g.k THEN 'sin juicio' ELSE 'sin la lista' END)
         || ' · modelo: ' || g.modelos || CASE WHEN g.sin_modelo > 0 AND g.modelos <> 'sin guardar' THEN ' (y ' || g.sin_modelo || ' sin guardar)' ELSE '' END
         || ' · régimen: ' || g.regimenes
         || ' · ENTRADA: ' || CASE WHEN g.sin_huella = g.k THEN 'sin huella del prompt (anteriores al 11/11)'
                                  WHEN g.sin_huella > 0 THEN g.huellas || ' huellas distintas y ' || g.sin_huella || ' sin huella'
                                  WHEN g.huellas = 1 THEN 'la MISMA en todos (la variación es del modelo)'
                                  ELSE g.huellas || ' huellas distintas (cambió lo que leyó el juez)' END
         || ' · DESCARTES: ' || CASE WHEN g.modo = 'exhaustive'
                                     THEN 'huellas ya descartadas que no se publicaron ' || g.ya_descartadas
                                          || ' · permanentes creados en la organización entre análisis ' || g.descartes_entre
                                     ELSE 'no confunden en el rápido' END
         || CASE WHEN g.ids_analizado > 1 THEN ' · ⚠️ el analizado tuvo ' || g.ids_analizado || ' ids (se volvió a subir)' ELSE '' END
         || CASE WHEN g.ids_candidato > 1 THEN ' · ⚠️ el candidato tuvo ' || g.ids_candidato || ' ids' ELSE '' END
         || CASE WHEN g.sin_juicio > 0 THEN ' · ⚠️ ' || g.sin_juicio || ' sin juicio de la pareja' ELSE '' END
         || CASE WHEN g.sin_puntos > 0 THEN ' · ⚠️ ' || g.sin_puntos || ' con una tarjeta de solapamiento sin puntos (cuenta 1)' ELSE '' END
  FROM grupos g, modo_pulsacion m WHERE m.resumen

  -- ── 2 · EL TOTAL: cuántos grupos varían, y cuántos de ésos con la misma entrada ──
  UNION ALL
  SELECT '2 · total', 1, 0,
         'grupos: ' || t.k || ' · con las contradicciones VARIANDO: ' || t.c_varian
         || ' (de ellos con la MISMA entrada en todos: ' || t.c_misma || ')'
         || ' · con los solapamientos VARIANDO: ' || t.s_varian || ' (con la MISMA entrada: ' || t.s_misma || ')'
  FROM (SELECT count(*) AS k, count(*) FILTER (WHERE c_max > c_min) AS c_varian,
               count(*) FILTER (WHERE c_max > c_min AND huellas = 1 AND sin_huella = 0) AS c_misma,
               count(*) FILTER (WHERE s_max > s_min) AS s_varian,
               count(*) FILTER (WHERE s_max > s_min AND huellas = 1 AND sin_huella = 0) AS s_misma
        FROM grupos) t, modo_pulsacion m WHERE m.resumen

  -- ── 3 · EL DETALLE DEL PAR ELEGIDO, análisis por análisis ──
  UNION ALL
  SELECT '3 · detalle', dense_rank() OVER (ORDER BY e.analizado, e.candidato, e.modo)::int, cd.n::int,
         e.analizado || ' → ' || e.candidato || ' · ' || CASE e.modo WHEN 'quick' THEN 'rápido' ELSE 'exhaustivo' END
         || ' · ' || cd.n || ' de ' || cd.en_grupo || ' · ' || to_char(cd.created_at AT TIME ZONE 'Europe/Madrid', (SELECT corto FROM nom))
         || ' · ' || coalesce(cd.modelo, 'modelo sin guardar') || ' · ' || coalesce(cd.regimen, 'régimen sin guardar')
         || ' · huella ' || coalesce(cd.huella, 'sin guardar')
         || ' · contradicciones ' || cd.contradicciones
         || CASE WHEN cd.modo = 'exhaustive' THEN ' · menores ' || cd.menores ELSE '' END
         || ' · solapamientos ' || cd.solapamientos || CASE WHEN cd.solape_sin_puntos THEN ' (tarjeta sin puntos)' ELSE '' END
         || ' · exclusivos ' || coalesce(cd.exclusivos::text, CASE WHEN cd.con_juicio THEN 'sin la lista' ELSE 'sin juicio' END)
         || CASE WHEN cd.modo = 'exhaustive'
                 THEN ' · ya descartadas sin publicar ' || coalesce(cd.ya_descartadas::text, 'sin contador')
                      || ' · descartes permanentes desde el anterior ' || coalesce(cd.descartes_entre::text, '— (es el primero)')
                 ELSE '' END
         || CASE WHEN cd.document_id IS DISTINCT FROM first_value(cd.document_id) OVER (PARTITION BY e.analizado, e.candidato, e.modo ORDER BY cd.n)
                 THEN ' · ⚠️ otro id del analizado' ELSE '' END
  FROM elegidos e
  JOIN con_descartes cd ON cd.analizado = e.analizado AND cd.candidato = e.candidato AND cd.modo = e.modo
  CROSS JOIN modo_pulsacion m WHERE NOT m.resumen
) z
ORDER BY bloque, o1, o2;   -- '0 · cuenta' va primero por orden, y en él la organización leída (o1 = 0)
