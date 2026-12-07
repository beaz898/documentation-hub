-- ============================================================================
-- SQL_CHG_11 · QUÉ HALLAZGOS VARÍAN ENTRE PASADAS DE NOR-10, AGRUPADOS POR IDENTIDAD AL 40 % — SÓLO LECTURA (07/12/2026)
-- ✅ EJECUTADA por el director el 07/12/2026 (reloj de la base: 18:22 Madrid); salida recibida por Code ese día, todos los
-- controles en OK: 20 pasadas sin editar y 7 editadas; 12 identidades de contradicción y 19 de solapamiento. La salida
-- literal no está archivada todavía. Sólo SELECT: no escribe, no borra, no cambia nada. Cero créditos, ningún modelo.
--
-- PARA QUÉ (arquitecto y director, 07/12): qué son los hallazgos que cambian de una pasada a otra y si tienen sentido.
-- Es el E5 de F-130 (la curva de acumulación), que esperaba un criterio de «el mismo hallazgo»: es el de SQL_CHG_07.
--
-- LA POBLACIÓN: los rápidos guardados de NOR-10 desde el 02/12/2026 (00:00 Madrid), de la organización del director.
--   · SIN EDITAR: todas sus parejas con régimen `pareja_entera` y el analizado con 66.801 caracteres en todas
--     (`lecturaDeLasParejas[].analizado.caracteres`): el texto montado desde los trozos guardados. Entran los de la
--     bandeja y los del modal sin editar; el registro guardado no distingue unos de otros.
--   · EDITADAS: pareja entera en todas sus parejas, con otra longitud del analizado (el modal sobre texto editado; el
--     07/12 se esperan siete, de 16:17 a 16:28). Van APARTE y marcadas: NO forman las identidades ni la curva.
--   · FUERA, contadas en el titular con su motivo: sin lectura de las parejas, algún régimen que no es la pareja entera
--     (la tijera vieja, `sin_fuente_comun`, el corte honesto) o el analizado con longitudes distintas entre parejas.
--   · No se filtra por modelo, esfuerzo ni huella del prompt: el titular dice cuántas pasadas hay de cada versión.
--
-- LA IDENTIDAD, la de SQL_CHG_07 con el 40 % (director, 04/12), sin cambios de criterio:
--   · la posición de una cita: cada aparición entera en un trozo de la GENERACIÓN ACTIVA de su documento, sobre el
--     texto normalizado (espacios colapsados, minúsculas, sin tildes); en cada lado, los caracteres compartidos son los
--     de la mejor pareja de apariciones dentro de un MISMO trozo;
--   · dos hallazgos del mismo tipo y del MISMO candidato son el mismo si en LOS DOS LADOS comparten al menos el 40 % de
--     la cita más corta, o si sus dos citas son exactamente iguales; la identidad es el CIERRE de esa relación;
--   · contradicciones y puntos de solapamiento, cada uno con los suyos. Una tarjeta de solapamiento sin puntos no
--     tiene citas: se cuenta y no entra. Un hallazgo sin `existingDocumentId` tampoco: se cuenta.
--   Lo que se añade a SQL_CHG_07: varios candidatos (allí sólo CLI-12), así que la identidad exige el mismo candidato.
-- ⚠️ LÍMITE heredado: dos citas que comparten texto en el solape de dos trozos, pero que están enteras cada una en un
-- trozo distinto, no se comparan (0 %). Y una cita que no está entera en ningún trozo (cruza dos, o no es literal)
-- sólo se junta por cita exacta: se cuentan en los controles.
--
-- LAS EDITADAS: cada hallazgo editado se enlaza DIRECTAMENTE (40 % en los dos lados o cita exacta, sin cierre) con las
-- identidades de las sin editar. Si no enlaza con ninguna, sale como NUEVA con su título y sus citas. Su analizado se
-- busca en los trozos guardados de NOR-10: una cita de la frase corregida no está ahí, y eso se dice.
--
-- LO QUE SALE: 1 · las contradicciones por identidad, de más a menos frecuente: en cuántas pasadas sin editar sale (y
-- en cuántas editadas), con qué documento, los títulos distintos que ha recibido y las dos citas literales más largas
-- que la representan (la más larga del analizado y la más larga del candidato, que pueden venir de publicaciones
-- distintas); 2 · lo mismo para los solapamientos (el título es la `descripcion` del punto); 3 · la curva: por orden de
-- fecha, cuántas identidades nuevas trae cada pasada sin editar; 4 · las editadas; 5 · los controles.
-- Las citas son texto de los documentos: salen en el resultado, no van a ningún registro.
--
-- PROBADA EN PGLITE (claude/arneses/chg/sql-chg-11-entre-pasadas.test.ts), con las cuentas a mano. Consulta de medida:
-- arnés y nada más (regla de las consultas de medida, 04/12). Caso decisivo del 40 %: 40 de 100 llega, 39 de 100 no.
-- ============================================================================
-- ── LA RESOLUCIÓN DE LA ORGANIZACIÓN (26/10/2026), IDÉNTICA EN TODAS LAS CONSULTAS QUE MIRAN HACIA DELANTE ──
-- ⚠️ a9625e93-af2a-4416-a465-5c2fa2a25bdf ES A LA VEZ EL ID DEL USUARIO DEL DIRECTOR Y EL DE LA ORGANIZACIÓN DEL
-- PILOTO (purgada el 25/10/2026). AQUÍ ES EL USUARIO. NO SE UNIFICA con ORG_DEL_PILOTO de SQL_SEG_02.
WITH RECURSIVE usuario AS (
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
         'NOR-10'::text AS analizado,                                              -- ← el documento ANALIZADO (prefijo)
         ('2026-12-02 00:00:00'::timestamp AT TIME ZONE 'Europe/Madrid') AS desde, -- ← DESDE (hora de Madrid)
         66801 AS sin_editar,                                                      -- ← caracteres del analizado SIN EDITAR
         7 AS editadas_esperadas                                                   -- ← cuántas editadas tienen que salir
),
umbral AS (SELECT 40 AS pct),   -- ← el UMBRAL del director (04/12): llega si es ≥, en los dos lados
ana_docs AS (   -- el analizado por su prefijo, con la guarda del dígito (NOR-1 no coge NOR-10)
  SELECT d.id::text AS id FROM public.documents d, parametros p
  WHERE d.org_id::text = p.org AND d.name ~ ('^' || p.analizado || '([^0-9]|$)')
),
ana AS (SELECT CASE WHEN count(*) = 1 THEN min(id) END AS id FROM ana_docs),
rapidos AS (   -- los rápidos del analizado desde la fecha, con lo que dice su lectura de las parejas
  SELECT ar.id, ar.created_at, ar.analysis AS a, l.parejas, l.enteras, l.cmin, l.cmax, l.regimenes
  FROM public.analysis_results ar CROSS JOIN parametros p
  CROSS JOIN LATERAL (
    SELECT count(*) AS parejas, count(*) FILTER (WHERE x.l->>'regimen' = 'pareja_entera') AS enteras,
           min((x.l->'analizado'->>'caracteres')::int) AS cmin, max((x.l->'analizado'->>'caracteres')::int) AS cmax,
           string_agg(DISTINCT coalesce(x.l->>'regimen', '¿sin régimen?'), ', ') AS regimenes
    FROM jsonb_array_elements(CASE WHEN jsonb_typeof(ar.analysis->'lecturaDeLasParejas') = 'array'
                                   THEN ar.analysis->'lecturaDeLasParejas' ELSE '[]'::jsonb END) x(l)
  ) l
  WHERE ar.org_id::text = p.org AND ar.analysis_type = 'quick'
    AND ar.document_name ~ ('^' || p.analizado || '([^0-9]|$)') AND ar.created_at >= p.desde
),
clasificados AS (
  SELECT r.*, CASE WHEN r.parejas = 0 THEN 'fuera: sin lectura de las parejas'
                   WHEN r.enteras < r.parejas THEN 'fuera: régimen ' || r.regimenes
                   WHEN r.cmin IS DISTINCT FROM r.cmax THEN 'fuera: el analizado mide distinto en sus parejas'
                   WHEN r.cmin = p.sin_editar THEN 'sin_editar'
                   ELSE 'editada' END AS clase
  FROM rapidos r, parametros p
),
pasadas AS (   -- numeradas por fecha dentro de su clase: «pasada n» las sin editar, «E n» las editadas
  SELECT c.id, c.created_at, c.a, c.clase, c.cmin AS caracteres,
         row_number() OVER (PARTITION BY c.clase ORDER BY c.created_at, c.id) AS n
  FROM clasificados c WHERE c.clase IN ('sin_editar', 'editada')
),
total AS (SELECT count(*) FILTER (WHERE clase = 'sin_editar') AS n, count(*) FILTER (WHERE clase = 'editada') AS e FROM pasadas),
-- ── LO PUBLICADO: cada contradicción y cada punto de solapamiento, con su candidato, su título y sus dos citas ──
crudos AS (
  SELECT pa.clase, pa.n, 'contradiccion'::text AS tipo, x.i, x.d->>'existingDocumentId' AS cand,
         x.d->>'topic' AS titulo, x.d->>'newDocSays' AS cita_n, x.d->>'existingDocSays' AS cita_e
  FROM pasadas pa
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(pa.a->'discrepancies') = 'array' THEN pa.a->'discrepancies' ELSE '[]'::jsonb END)
       WITH ORDINALITY x(d, i)
  UNION ALL
  SELECT pa.clase, pa.n, 'solapamiento', o.i * 1000 + pu.j, o.t->>'existingDocumentId',
         pu.p->>'descripcion', pu.p->>'citaNuevo', pu.p->>'citaExistente'
  FROM pasadas pa
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(pa.a->'overlaps') = 'array' THEN pa.a->'overlaps' ELSE '[]'::jsonb END)
       WITH ORDINALITY o(t, i)
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(o.t->'puntos') = 'array' THEN o.t->'puntos' ELSE '[]'::jsonb END)
       WITH ORDINALITY pu(p, j)
),
sin_puntos AS (   -- tarjetas de solapamiento sin puntos: no tienen citas, no entran
  SELECT count(*) AS n FROM pasadas pa
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(pa.a->'overlaps') = 'array' THEN pa.a->'overlaps' ELSE '[]'::jsonb END) o(t)
  WHERE jsonb_typeof(o.t->'puntos') IS DISTINCT FROM 'array' OR jsonb_array_length(o.t->'puntos') = 0
),
citas AS (   -- las que tienen candidato; las sin editar primero, para que su id (el que da nombre a la identidad) sea menor
  SELECT row_number() OVER (ORDER BY cr.tipo, cr.clase <> 'sin_editar', cr.n, cr.i) AS id, cr.*,
         jsonb_build_array(cr.cand, btrim(regexp_replace(replace(coalesce(cr.cita_n, ''), chr(160), ' '), '\s+', ' ', 'g')),
                           btrim(regexp_replace(replace(coalesce(cr.cita_e, ''), chr(160), ' '), '\s+', ' ', 'g')))::text AS clave,
         btrim(translate(lower(regexp_replace(replace(coalesce(cr.cita_n, ''), chr(160), ' '), '\s+', ' ', 'g')), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun')) AS qn,
         btrim(translate(lower(regexp_replace(replace(coalesce(cr.cita_e, ''), chr(160), ' '), '\s+', ' ', 'g')), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun')) AS qe
  FROM crudos cr WHERE cr.cand IS NOT NULL
),
trozos AS (   -- los trozos de la GENERACIÓN ACTIVA del analizado y de cada candidato, normalizados como en SQL_CHG_07
  SELECT d.id::text AS doc, ch.chunk_index,
         translate(lower(regexp_replace(replace(coalesce(ch.text, ''), chr(160), ' '), '\s+', ' ', 'g')), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun') AS t
  FROM public.documents d JOIN public.document_chunks ch ON ch.document_id = d.id AND ch.generation = d.active_generation
  WHERE d.id::text IN (SELECT id FROM ana UNION SELECT cand FROM citas)
),
apariciones AS (   -- cada aparición entera de cada cita en cada trozo de su lado
  SELECT c.id, l.lado, l.doc, t.chunk_index AS trozo, s.ini, s.ini + length(l.q) - 1 AS fin
  FROM citas c
  CROSS JOIN LATERAL (VALUES ('n', (SELECT id FROM ana), c.qn), ('e', c.cand, c.qe)) l(lado, doc, q)
  JOIN trozos t ON t.doc = l.doc AND l.q <> '' AND strpos(t.t, l.q) > 0
  CROSS JOIN LATERAL generate_series(strpos(t.t, l.q), length(t.t) - length(l.q) + 1) s(ini)
  WHERE substr(t.t, s.ini, length(l.q)) = l.q
),
comunes AS (   -- por par de citas y lado: los caracteres compartidos, el máximo entre apariciones de un mismo trozo
  SELECT x.id AS a, y.id AS b, x.lado, max(least(x.fin, y.fin) - greatest(x.ini, y.ini) + 1) AS k
  FROM apariciones x JOIN apariciones y ON y.lado = x.lado AND y.doc = x.doc AND y.trozo = x.trozo AND y.id > x.id
                                       AND x.ini <= y.fin AND y.ini <= x.fin
  GROUP BY x.id, y.id, x.lado
),
enlaces AS (   -- «el mismo» (a < b): la cita exacta igual, o el 40 % de la más corta EN LOS DOS LADOS
  SELECT ca.id AS a, cb.id AS b, true AS exacta
  FROM citas ca JOIN citas cb ON cb.tipo = ca.tipo AND cb.cand = ca.cand AND cb.clave = ca.clave AND cb.id > ca.id
  UNION
  SELECT cn.a, cn.b, false
  FROM comunes cn JOIN comunes ce ON ce.a = cn.a AND ce.b = cn.b AND ce.lado = 'e'
  JOIN citas ca ON ca.id = cn.a JOIN citas cb ON cb.id = cn.b CROSS JOIN umbral u
  WHERE cn.lado = 'n' AND cb.tipo = ca.tipo AND cb.cand = ca.cand AND cb.clave <> ca.clave
    AND 100 * cn.k >= u.pct * least(length(ca.qn), length(cb.qn))
    AND 100 * ce.k >= u.pct * least(length(ca.qe), length(cb.qe))
),
enlaces_se AS (   -- entre dos sin editar, en los dos sentidos: lo único que arma las identidades
  SELECT e.a, e.b FROM enlaces e JOIN citas ca ON ca.id = e.a JOIN citas cb ON cb.id = e.b
  WHERE ca.clase = 'sin_editar' AND cb.clase = 'sin_editar'
  UNION ALL
  SELECT e.b, e.a FROM enlaces e JOIN citas ca ON ca.id = e.a JOIN citas cb ON cb.id = e.b
  WHERE ca.clase = 'sin_editar' AND cb.clase = 'sin_editar'
),
alcance (id, otro) AS (   -- el cierre transitivo, sólo sobre las sin editar
  SELECT id, id FROM citas WHERE clase = 'sin_editar'
  UNION
  SELECT al.id, e.b FROM alcance al JOIN enlaces_se e ON e.a = al.otro
),
nodos AS (SELECT c.*, (SELECT min(al.otro) FROM alcance al WHERE al.id = c.id) AS ident FROM citas c WHERE c.clase = 'sin_editar'),
de_editadas AS (   -- cada cita editada con la identidad a la que enlaza DIRECTAMENTE (ninguna: nueva)
  SELECT DISTINCT c.id, x.ident
  FROM citas c JOIN enlaces e ON e.b = c.id JOIN nodos x ON x.id = e.a
  WHERE c.clase = 'editada'
),
identidades AS (
  SELECT x.tipo, x.ident, min(x.cand) AS cand, count(*) AS publicadas, count(DISTINCT x.n) AS en, min(x.n) AS primera,
         count(DISTINCT coalesce(x.titulo, '¿sin título?')) AS titulos,
         (SELECT string_agg('«' || z.t || '»', ' · ' ORDER BY z.t)
          FROM (SELECT DISTINCT coalesce(y.titulo, '¿sin título?') AS t FROM nodos y WHERE y.ident = x.ident) z) AS titulos_texto,
         (SELECT count(DISTINCT c.n) FROM de_editadas de JOIN citas c ON c.id = de.id WHERE de.ident = x.ident) AS en_editadas
  FROM nodos x GROUP BY x.tipo, x.ident
),
rotulos AS (
  SELECT i.*, CASE i.tipo WHEN 'contradiccion' THEN 'C' ELSE 'S' END
              || row_number() OVER (PARTITION BY i.tipo ORDER BY i.en DESC, i.en_editadas DESC, i.publicadas DESC, i.ident) AS rotulo,
         row_number() OVER (PARTITION BY i.tipo ORDER BY i.en DESC, i.en_editadas DESC, i.publicadas DESC, i.ident) AS orden,
         (SELECT y.cita_n FROM nodos y WHERE y.ident = i.ident ORDER BY length(y.cita_n) DESC, y.id LIMIT 1) AS larga_n,
         (SELECT y.cita_e FROM nodos y WHERE y.ident = i.ident ORDER BY length(y.cita_e) DESC, y.id LIMIT 1) AS larga_e,
         coalesce((SELECT d.name FROM public.documents d WHERE d.id::text = i.cand), '¿documento ' || i.cand || ' no encontrado?') AS documento
  FROM identidades i
),
versiones AS (   -- qué juez leyó las pasadas sin editar: modelo, esfuerzo y huella del prompt de sus parejas
  SELECT coalesce(l.l->>'modelo', '¿sin modelo?') || ' · ' || coalesce(l.l->'parametros'->>'esfuerzo', '¿sin esfuerzo?') || ' · huella '
         || coalesce(l.l->>'huellaDelPrompt', '¿sin huella?') AS version, count(DISTINCT pa.id) AS pasadas
  FROM pasadas pa CROSS JOIN LATERAL jsonb_array_elements(pa.a->'lecturaDeLasParejas') l(l)
  WHERE pa.clase = 'sin_editar' GROUP BY 1
),
curva AS (   -- por pasada sin editar, por orden de fecha: lo publicado, las identidades presentes y las nuevas
  SELECT pa.n, pa.created_at, tp.tipo,
         (SELECT count(*) FROM nodos x WHERE x.tipo = tp.tipo AND x.n = pa.n) AS publicadas,
         (SELECT count(DISTINCT x.ident) FROM nodos x WHERE x.tipo = tp.tipo AND x.n = pa.n) AS presentes,
         (SELECT string_agg(r.rotulo, ', ' ORDER BY r.orden) FROM rotulos r WHERE r.tipo = tp.tipo AND r.primera = pa.n) AS nuevas,
         (SELECT count(*) FROM rotulos r WHERE r.tipo = tp.tipo AND r.primera = pa.n) AS k_nuevas,
         (SELECT count(*) FROM rotulos r WHERE r.tipo = tp.tipo AND r.primera <= pa.n) AS acumuladas
  FROM pasadas pa CROSS JOIN (VALUES ('contradiccion'), ('solapamiento')) tp(tipo)
  WHERE pa.clase = 'sin_editar'
),
editadas AS (   -- cada cita editada: las identidades a las que enlaza, o NUEVA, y si su analizado está en los trozos guardados
  SELECT c.*, (SELECT string_agg(r.rotulo, ', ' ORDER BY r.orden) FROM de_editadas de JOIN rotulos r ON r.ident = de.ident
               WHERE de.id = c.id) AS de_cuales,
         EXISTS (SELECT 1 FROM apariciones a WHERE a.id = c.id AND a.lado = 'n') AS ubicada
  FROM citas c WHERE c.clase = 'editada'
),
sin_ubicar AS (   -- citas sin editar que no están enteras en ningún trozo de un lado: sólo se juntan por cita exacta
  SELECT count(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM apariciones a WHERE a.id = x.id AND a.lado = 'n')) AS n,
         count(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM apariciones a WHERE a.id = x.id AND a.lado = 'e')) AS e
  FROM nodos x
),
control (orden, medida, ok) AS (
  SELECT 1, 'reloj de la base: ' || to_char(now() AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' Madrid', NULL::boolean
  UNION ALL
  SELECT 2, 'documentos ' || p.analizado || ' en la organización: ' || (SELECT count(*) FROM ana_docs) || ' (tiene que ser uno)',
         (SELECT count(*) FROM ana_docs) = 1
  FROM parametros p
  UNION ALL
  SELECT 3, 'pasadas sin editar leídas: ' || t.n || ' (tiene que haber alguna)', t.n > 0 FROM total t
  UNION ALL
  SELECT 4, 'editadas leídas: ' || t.e || ' · esperadas: ' || p.editadas_esperadas, t.e = p.editadas_esperadas FROM total t, parametros p
  UNION ALL
  SELECT 5, 'trozos del analizado en la generación activa: ' || (SELECT count(*) FROM trozos WHERE doc = (SELECT id FROM ana)),
         (SELECT count(*) FROM trozos WHERE doc = (SELECT id FROM ana)) > 0
  UNION ALL
  SELECT 6, 'candidatos sin trozos en la generación activa (sus citas sólo se juntan por cita exacta): '
            || (SELECT count(DISTINCT c.cand) FROM citas c WHERE NOT EXISTS (SELECT 1 FROM trozos t WHERE t.doc = c.cand)),
         NULL::boolean
  UNION ALL
  SELECT 7, 'citas sin editar que no están enteras en ningún trozo · del analizado: ' || s.n || ' · del candidato: ' || s.e
            || ' · hallazgos sin existingDocumentId (no entran): ' || (SELECT count(*) FROM crudos WHERE cand IS NULL)
            || ' · tarjetas de solapamiento sin puntos (no entran): ' || (SELECT n FROM sin_puntos),
         NULL::boolean
  FROM sin_ubicar s
  UNION ALL
  SELECT 8, 'LA REGLA SABE JUNTAR Y SEPARAR · pares de citas distintas que junta el 40 %: '
            || (SELECT count(*) FROM enlaces WHERE NOT exacta)
            || ' · pares que comparten texto en los dos lados y no llegan: '
            || (SELECT count(*) FROM comunes cn JOIN comunes ce ON ce.a = cn.a AND ce.b = cn.b AND ce.lado = 'e'
                JOIN citas ca ON ca.id = cn.a JOIN citas cb ON cb.id = cn.b
                WHERE cn.lado = 'n' AND cb.tipo = ca.tipo AND cb.cand = ca.cand
                  AND NOT EXISTS (SELECT 1 FROM enlaces e WHERE e.a = cn.a AND e.b = cn.b)),
         NULL::boolean
),
falla AS (SELECT coalesce(bool_or(NOT ok), false) AS alguna FROM control)

SELECT bloque, o1, o2, texto FROM (
  -- ── 0 · EL TITULAR ──
  SELECT '0 · titular' AS bloque, 0 AS o1, 0 AS o2,
         (SELECT linea FROM organizacion_leida) || ' · LO QUE SE LEE: los rápidos de ' || p.analizado || ' desde el '
         || to_char(p.desde AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' Madrid · ' || t.n || ' sin editar'
         || coalesce(' (del ' || (SELECT to_char(min(created_at) AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' al '
                                          || to_char(max(created_at) AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI')
                                   FROM pasadas WHERE clase = 'sin_editar') || ')', '')
         || ' · ' || t.e || ' editadas, aparte · fuera: '
         || coalesce((SELECT string_agg(substr(k.clase, 8) || ' (' || k.n || ')', ' · ' ORDER BY k.clase)
                      FROM (SELECT clase, count(*) AS n FROM clasificados WHERE clase LIKE 'fuera%' GROUP BY clase) k), 'ninguno') AS texto
  FROM parametros p, total t
  UNION ALL
  SELECT '0 · titular', 1, 0,
         CASE WHEN f.alguna THEN '⚠️⚠️ UN CONTROL FALLA (bloque 5): LO QUE SIGUE NO ES UN RESULTADO · ' ELSE '' END
         || 'contradicciones: ' || (SELECT count(*) FROM nodos WHERE tipo = 'contradiccion') || ' publicadas, '
         || (SELECT count(*) FROM rotulos WHERE tipo = 'contradiccion') || ' identidades · puntos de solapamiento: '
         || (SELECT count(*) FROM nodos WHERE tipo = 'solapamiento') || ' publicados, '
         || (SELECT count(*) FROM rotulos WHERE tipo = 'solapamiento') || ' identidades · en ' || t.n || ' pasadas sin editar'
  FROM falla f, total t
  UNION ALL
  SELECT '0 · titular', 2, 0,
         'versiones del juez en las sin editar (modelo · esfuerzo · huella del prompt: pasadas): '
         || coalesce((SELECT string_agg(v.version || ': ' || v.pasadas, ' | ' ORDER BY v.version) FROM versiones v), 'ninguna')

  -- ── 1 y 2 · LAS IDENTIDADES ──
  UNION ALL
  SELECT tp.bloque, 0, 0,
         'CÓMO SE LEE: una fila por identidad (40 % de la cita más corta en los dos lados, o cita exacta; con el cierre), de más'
         || ' a menos frecuente en las pasadas sin editar. En cuántas sale de cuántas, en cuántas editadas enlaza, con qué'
         || ' documento, cuántas publicadas, los títulos distintos y la cita más larga de cada lado.'
  FROM (VALUES ('1 · contradicciones'), ('2 · solapamientos')) tp(bloque)
  UNION ALL
  SELECT CASE r.tipo WHEN 'contradiccion' THEN '1 · contradicciones' ELSE '2 · solapamientos' END, 1, r.orden::int,
         r.rotulo || ' · en ' || r.en || ' de ' || t.n || ' sin editar · en ' || r.en_editadas || ' de ' || t.e || ' editadas · '
         || r.documento || ' · ' || r.publicadas || CASE WHEN r.publicadas = 1 THEN ' publicada' ELSE ' publicadas' END
         || ' · ' || r.titulos || CASE WHEN r.titulos = 1 THEN ' título: ' ELSE ' títulos: ' END || r.titulos_texto
         || ' · analizado «' || coalesce(r.larga_n, '') || '» ↔ candidato «' || coalesce(r.larga_e, '') || '»'
  FROM rotulos r, total t
  UNION ALL
  SELECT tp.bloque, 9, 0, 'ninguna'
  FROM (VALUES ('1 · contradicciones', 'contradiccion'), ('2 · solapamientos', 'solapamiento')) tp(bloque, tipo)
  WHERE NOT EXISTS (SELECT 1 FROM rotulos r WHERE r.tipo = tp.tipo)

  -- ── 3 · LA CURVA ──
  UNION ALL
  SELECT '3 · curva', 0, 0,
         'CÓMO SE LEE: las pasadas sin editar por orden de fecha; en cada una, lo publicado, cuántas identidades distintas trae,'
         || ' cuáles aparecen por PRIMERA vez y cuántas van acumuladas.'
  UNION ALL
  SELECT '3 · curva', 1, c.n::int,
         'pasada ' || c.n || ' · ' || to_char(c.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' Madrid · contradicciones: '
         || c.publicadas || ' publicadas, ' || c.presentes || ' identidades, ' || c.k_nuevas || ' nuevas'
         || coalesce(' (' || c.nuevas || ')', '') || ', ' || c.acumuladas || ' acumuladas · solapamientos: '
         || s.publicadas || ' publicados, ' || s.presentes || ' identidades, ' || s.k_nuevas || ' nuevas'
         || coalesce(' (' || s.nuevas || ')', '') || ', ' || s.acumuladas || ' acumuladas'
  FROM curva c JOIN curva s ON s.n = c.n AND s.tipo = 'solapamiento'
  WHERE c.tipo = 'contradiccion'

  -- ── 4 · LAS EDITADAS, aparte ──
  UNION ALL
  SELECT '4 · editadas', 0, 0,
         'CÓMO SE LEE: el modal sobre texto editado, aparte. Cada hallazgo se enlaza directamente (40 % en los dos lados o cita'
         || ' exacta) con las identidades de las sin editar; si no enlaza con ninguna, sale como NUEVA con su título y sus citas.'
         || ' «fuera de los trozos guardados»: su cita del analizado no está en el texto guardado de ' || p.analizado || ' (la frase corregida).'
  FROM parametros p
  UNION ALL
  SELECT '4 · editadas', pa.n::int, 0,
         'E' || pa.n || ' · ' || to_char(pa.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' Madrid · el analizado mide '
         || pa.caracteres || ' · contradicciones: ' || (SELECT count(*) FROM editadas e WHERE e.n = pa.n AND e.tipo = 'contradiccion')
         || ' publicadas, de ' || coalesce((SELECT string_agg(r.rotulo, ', ' ORDER BY r.orden) FROM rotulos r WHERE r.tipo = 'contradiccion'
                                             AND EXISTS (SELECT 1 FROM de_editadas de JOIN citas c ON c.id = de.id
                                                         WHERE de.ident = r.ident AND c.n = pa.n)), 'ninguna')
         || ', nuevas ' || (SELECT count(*) FROM editadas e WHERE e.n = pa.n AND e.tipo = 'contradiccion' AND e.de_cuales IS NULL)
         || ' · solapamientos: ' || (SELECT count(*) FROM editadas e WHERE e.n = pa.n AND e.tipo = 'solapamiento')
         || ' publicados, de ' || coalesce((SELECT string_agg(r.rotulo, ', ' ORDER BY r.orden) FROM rotulos r WHERE r.tipo = 'solapamiento'
                                             AND EXISTS (SELECT 1 FROM de_editadas de JOIN citas c ON c.id = de.id
                                                         WHERE de.ident = r.ident AND c.n = pa.n)), 'ninguna')
         || ', nuevos ' || (SELECT count(*) FROM editadas e WHERE e.n = pa.n AND e.tipo = 'solapamiento' AND e.de_cuales IS NULL)
  FROM pasadas pa WHERE pa.clase = 'editada'
  UNION ALL
  SELECT '4 · editadas', e.n::int, (row_number() OVER (PARTITION BY e.n ORDER BY e.tipo, e.i))::int,
         'E' || e.n || ' · ' || CASE e.tipo WHEN 'contradiccion' THEN 'contradicción' ELSE 'solapamiento' END || ' NUEVA · '
         || coalesce((SELECT d.name FROM public.documents d WHERE d.id::text = e.cand), e.cand) || ' · «' || coalesce(e.titulo, '¿sin título?')
         || '» · analizado «' || coalesce(e.cita_n, '') || '»' || CASE WHEN e.ubicada THEN '' ELSE ' (fuera de los trozos guardados)' END
         || ' ↔ candidato «' || coalesce(e.cita_e, '') || '»'
  FROM editadas e WHERE e.de_cuales IS NULL
  UNION ALL
  SELECT '4 · editadas', 1, 0, 'ninguna editada' WHERE NOT EXISTS (SELECT 1 FROM pasadas WHERE clase = 'editada')

  -- ── 5 · LOS CONTROLES ──
  UNION ALL
  SELECT '5 · controles', orden, 0, medida || ' · ' || CASE WHEN ok IS NULL THEN 'NO APLICA' WHEN ok THEN 'OK' ELSE '⚠️⚠️ FALLA' END
  FROM control
) z
ORDER BY bloque, o1, o2;
