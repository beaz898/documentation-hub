-- ============================================================================
-- SQL_CHG_12 · LO QUE ENCONTRÓ EL JUEZ EN CADA PASADA DE NOR-10, SIN LO RECORDADO — SÓLO LECTURA (10/12/2026)
-- ✅ EJECUTADA por el director el 10/12/2026 (reloj de la base: 12:08 Madrid); salida pegada a Code, todos los controles en OK,
-- y archivada literal en claude/Predicciones_34_Conflicto_Normativo.md («SALIDA DE SQL_CHG_12»). P-12a, P-12b y P-12c: FALLAN.
-- Sólo SELECT: no escribe, no borra, no cambia nada. Cero créditos, ningún modelo.
--
-- PARA QUÉ (arquitecto, 10/12): desde la memoria del rápido (`054e9494`, 07/12) cada rápido guarda también lo recordado,
-- y toda cuenta por pasada sale inflada; la guarda de A, B y C se queda ciega. Esto rehace el instrumento.
--
-- LO QUE CUENTA: sólo lo que el juez encontró en esa pasada, es decir, las contradicciones con `memoria.encontradaPorElJuez`
-- verdadero o SIN marca `memoria` (las anteriores a la memoria no la llevan). Lo guardado está sin marcar (el descarte del
-- usuario no entra en el jsonb), así que un punto descartado con «No es error» cuenta como encontrado. Sólo contradicciones:
-- la memoria no toca los solapamientos.
--
-- LA POBLACIÓN Y LA VENTANA (elegida por Code, 10/12): TODOS los rápidos de NOR-10, de cualquier fecha, porque la memoria
-- lee los 50 más recientes del documento y entre ellos hay pasadas anteriores al 02/12. Clases:
--   · SIN EDITAR: desde el 02/12/2026 y con los criterios de SQL_CHG_11 (pareja entera en todas sus parejas y el analizado
--     con 66.801 caracteres). SÓLO ESTAS forman las identidades, la guarda y la curva: es la población de SQL_CHG_11.
--   · ESFUERZO ALTO: la que cumple lo anterior con `esfuerzo: high` (04/12, la que se cortó), aparte.
--   · EDITADA, ANTERIOR AL 02/12 y FUERA (sin lectura, otro régimen, longitudes distintas): aparte, cada una con su clase.
--     Sus contradicciones se enlazan DIRECTAMENTE con las identidades (40 % en los dos lados o cita exacta, sin cierre);
--     las que no enlazan salen agrupadas por cita exacta como X1, X2…
-- LA IDENTIDAD, la de SQL_CHG_07 y SQL_CHG_11 sin cambios (40 % de la cita más corta en los dos lados, o la cita exacta;
-- con el cierre; el mismo candidato). LOS CASOS A, B, C y D, con la regla de SQL_34_06 copiada sin cambios (la cita del
-- analizado toca la frase del caso, con CLI-12; si toca dos, es dudosa y no cuenta en ninguno).
-- «ANTES / DESPUÉS DE LA MEMORIA»: el corte es la primera pasada guardada con alguna marca `memoria`, no una hora escrita.
--
-- LO QUE SALE: 0 · el titular y la línea de control de la población; 1 · la guarda de A, B y C (y D, informativa);
-- 2 · una fila por identidad: primera vez (y si fue sin editar, editada o anterior al 02/12), en cuántas, última vez;
-- 3 · las X; 4 · la curva, comparable con la de SQL_CHG_11; 5 · las tarjetas de la última pasada y de qué identidad es
-- cada una; 6 · las predicciones; 7 · los controles. Las citas son texto de los documentos: salen en el resultado.
-- ⚠️ LA CURVA NO ES IDÉNTICA A LA DE SQL_CHG_11: allí la pasada de esfuerzo alto contaba como sin editar, y aquí va aparte;
-- y los rótulos C1… se vuelven a numerar con las pasadas de después. Se comparan las cifras, no los nombres.
--
-- PREDICCIONES, ESCRITAS ANTES DE EJECUTAR (10/12/2026). Del arquitecto, y de Code al lado:
--   · P-12a: A, B y C, encontradas por el juez en todas las pasadas sin editar y sin cortar, también después del 07/12.
--     Si alguna baja, es lo primero que se mira y no se sigue con lo demás. · CODE: ACIERTA. En SQL_CHG_11 las tres
--     faltaron en una sola pasada, la 10, que publicó una, y es la de esfuerzo alto (04/12 17:26), que aquí va aparte.
--   · P-12b: ninguna identidad nueva desde la noche del 07/12. · CODE: FALLA. A las 22:56 del 07/12 el registro dio
--     `memoria.nuevos` = 1: algo que el juez encontró y que no casaba con nada de lo recordado.
--   · P-12c: D no la encontró el juez la noche del 07/12; viene de una pasada editada o anterior al 02/12, y el juez la
--     ha encontrado en 3 pasadas o menos. · CODE: FALLA por la última cláusula. D viene de antes del 02/12 (el producto
--     la publicó 6 veces de 49 en las tandas de F-130), así que el juez la habrá encontrado en más de 3 pasadas.
--
-- PROBADA EN PGLITE (claude/arneses/chg/sql-chg-12-del-juez.test.ts, 14 tests), con las cuentas a mano; 27 mutantes,
-- los 27 en rojo (claude/arneses/chg/mutantes-sql-chg-12.ts), y el original en verde.
-- ============================================================================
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
         'NOR-10'::text AS analizado,                                                      -- ← el documento ANALIZADO (prefijo)
         ('2026-12-02 00:00:00'::timestamp AT TIME ZONE 'Europe/Madrid') AS desde,         -- ← las SIN EDITAR, desde aquí (Madrid)
         66801 AS sin_editar,                                                              -- ← caracteres del analizado SIN EDITAR
         ('2026-12-08 06:00:00'::timestamp AT TIME ZONE 'Europe/Madrid') AS fin_noche,     -- ← P-12c: hasta aquí, «la noche del 07/12»
         50 AS memoria                                                                     -- ← MAX_PASADAS_RECORDADAS
),
umbral AS (SELECT 40 AS pct),   -- ← el UMBRAL del director (04/12): llega si es ≥, en los dos lados
ana_docs AS (   -- el analizado por su prefijo, con la guarda del dígito (NOR-1 no coge NOR-10)
  SELECT d.id::text AS id FROM public.documents d, parametros p
  WHERE d.org_id::text = p.org AND d.name ~ ('^' || p.analizado || '([^0-9]|$)')
),
ana AS (SELECT CASE WHEN count(*) = 1 THEN min(id) END AS id FROM ana_docs),
cli12_docs AS (SELECT d.id::text AS id FROM public.documents d, parametros p WHERE d.org_id::text = p.org AND d.name ~ '^CLI-12([^0-9]|$)'),
cli12 AS (SELECT CASE WHEN count(*) = 1 THEN min(id) END AS id FROM cli12_docs),
rapidos AS (   -- TODOS los rápidos del analizado, con su lectura de las parejas y cuántas contradicciones llevan marca
  SELECT ar.id, ar.created_at, ar.analysis AS a, l.parejas, l.enteras, l.altos, l.cmin, l.cmax, l.regimenes,
         (SELECT count(*) FROM jsonb_array_elements(CASE WHEN jsonb_typeof(ar.analysis->'discrepancies') = 'array'
                                                         THEN ar.analysis->'discrepancies' ELSE '[]'::jsonb END) x(d)
          WHERE jsonb_typeof(x.d->'memoria') = 'object') AS marcas,
         row_number() OVER (ORDER BY ar.created_at DESC, ar.id DESC) AS reciente
  FROM public.analysis_results ar CROSS JOIN parametros p
  CROSS JOIN LATERAL (
    SELECT count(*) AS parejas, count(*) FILTER (WHERE x.l->>'regimen' = 'pareja_entera') AS enteras,
           count(*) FILTER (WHERE x.l->'parametros'->>'esfuerzo' = 'high') AS altos,
           min((x.l->'analizado'->>'caracteres')::int) AS cmin, max((x.l->'analizado'->>'caracteres')::int) AS cmax,
           string_agg(DISTINCT coalesce(x.l->>'regimen', '¿sin régimen?'), ', ') AS regimenes
    FROM jsonb_array_elements(CASE WHEN jsonb_typeof(ar.analysis->'lecturaDeLasParejas') = 'array'
                                   THEN ar.analysis->'lecturaDeLasParejas' ELSE '[]'::jsonb END) x(l)
  ) l
  WHERE ar.org_id::text = p.org AND ar.analysis_type = 'quick' AND ar.document_name ~ ('^' || p.analizado || '([^0-9]|$)')
),
corte AS (SELECT min(created_at) AS t FROM rapidos WHERE marcas > 0),   -- la primera pasada con la memoria
pasadas AS (
  SELECT k.*, row_number() OVER (PARTITION BY k.clase ORDER BY k.created_at, k.id) AS n FROM (
    SELECT r.*, CASE WHEN r.created_at < p.desde THEN 'anterior al 02/12'
                     WHEN r.parejas = 0 THEN 'fuera: sin lectura de las parejas'
                     WHEN r.enteras < r.parejas THEN 'fuera: régimen ' || r.regimenes
                     WHEN r.cmin IS DISTINCT FROM r.cmax THEN 'fuera: el analizado mide distinto en sus parejas'
                     WHEN r.altos > 0 THEN 'esfuerzo alto'
                     WHEN r.cmin = p.sin_editar THEN 'sin editar'
                     ELSE 'editada' END AS clase,
           r.created_at >= coalesce((SELECT t FROM corte), 'infinity'::timestamptz) AS con_memoria
    FROM rapidos r, parametros p) k
),
-- ── LAS CONTRADICCIONES, con lo que dice su marca de memoria ──
crudos AS (
  SELECT pa.id AS pasada, pa.clase, pa.n, pa.created_at, pa.reciente, pa.con_memoria, x.i,
         x.d->>'existingDocumentId' AS cand, x.d->>'topic' AS titulo, x.d->>'newDocSays' AS cita_n, x.d->>'existingDocSays' AS cita_e,
         jsonb_typeof(x.d->'memoria') IS DISTINCT FROM 'object' OR x.d->'memoria'->'encontradaPorElJuez' = 'true'::jsonb AS del_juez,
         jsonb_typeof(x.d->'memoria') = 'object' AND jsonb_typeof(x.d->'memoria'->'encontradaPorElJuez') IS DISTINCT FROM 'boolean' AS rara,
         x.d->'memoria'->>'desde' AS conocida_desde
  FROM pasadas pa
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(pa.a->'discrepancies') = 'array' THEN pa.a->'discrepancies' ELSE '[]'::jsonb END)
       WITH ORDINALITY x(d, i)
),
citas AS (   -- lo del juez, más las tarjetas recordadas de la última pasada (sólo para decir de qué son); los nodos, primero
  SELECT row_number() OVER (ORDER BY NOT (cr.clase = 'sin editar' AND cr.del_juez), cr.created_at, cr.i) AS id, cr.*,
         cr.clase = 'sin editar' AND cr.del_juez AS es_nodo,
         jsonb_build_array(cr.cand, btrim(regexp_replace(replace(coalesce(cr.cita_n, ''), chr(160), ' '), '\s+', ' ', 'g')),
                           btrim(regexp_replace(replace(coalesce(cr.cita_e, ''), chr(160), ' '), '\s+', ' ', 'g')))::text AS clave,
         btrim(translate(lower(regexp_replace(replace(coalesce(cr.cita_n, ''), chr(160), ' '), '\s+', ' ', 'g')), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun')) AS qn,
         btrim(translate(lower(regexp_replace(replace(coalesce(cr.cita_e, ''), chr(160), ' '), '\s+', ' ', 'g')), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun')) AS qe
  FROM crudos cr WHERE cr.cand IS NOT NULL AND (cr.del_juez OR cr.reciente = 1)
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
  FROM citas ca JOIN citas cb ON cb.cand = ca.cand AND cb.clave = ca.clave AND cb.id > ca.id
  UNION
  SELECT cn.a, cn.b, false
  FROM comunes cn JOIN comunes ce ON ce.a = cn.a AND ce.b = cn.b AND ce.lado = 'e'
  JOIN citas ca ON ca.id = cn.a JOIN citas cb ON cb.id = cn.b CROSS JOIN umbral u
  WHERE cn.lado = 'n' AND cb.cand = ca.cand AND cb.clave <> ca.clave
    AND 100 * cn.k >= u.pct * least(length(ca.qn), length(cb.qn))
    AND 100 * ce.k >= u.pct * least(length(ca.qe), length(cb.qe))
),
enlaces_nodos AS (   -- entre dos nodos, en los dos sentidos: lo único que arma las identidades
  SELECT e.a, e.b FROM enlaces e JOIN citas ca ON ca.id = e.a JOIN citas cb ON cb.id = e.b WHERE ca.es_nodo AND cb.es_nodo
  UNION ALL
  SELECT e.b, e.a FROM enlaces e JOIN citas ca ON ca.id = e.a JOIN citas cb ON cb.id = e.b WHERE ca.es_nodo AND cb.es_nodo
),
alcance (id, otro) AS (   -- el cierre transitivo, sólo sobre los nodos
  SELECT id, id FROM citas WHERE es_nodo
  UNION
  SELECT al.id, e.b FROM alcance al JOIN enlaces_nodos e ON e.a = al.otro
),
nodos AS (SELECT c.*, (SELECT min(al.otro) FROM alcance al WHERE al.id = c.id) AS ident FROM citas c WHERE c.es_nodo),
de_otras AS (   -- cada cita que no es nodo, con la identidad a la que enlaza DIRECTAMENTE (los nodos tienen id menor)
  SELECT DISTINCT c.id, x.ident FROM citas c JOIN enlaces e ON e.b = c.id JOIN nodos x ON x.id = e.a WHERE NOT c.es_nodo
),
sueltas AS (   -- las del juez fuera de los nodos que no enlazan con ninguna identidad: agrupadas por cita exacta
  SELECT c.*, dense_rank() OVER (ORDER BY (SELECT min(c2.created_at) FROM citas c2 WHERE c2.clave = c.clave AND c2.del_juez
                                           AND NOT c2.es_nodo AND NOT EXISTS (SELECT 1 FROM de_otras d WHERE d.id = c2.id)), c.clave) AS x
  FROM citas c WHERE NOT c.es_nodo AND c.del_juez AND NOT EXISTS (SELECT 1 FROM de_otras d WHERE d.id = c.id)
),
-- ── LOS CASOS, la regla de SQL_34_06 COPIADA SIN CAMBIOS ──
casos AS (
  SELECT v.caso, k.p, position(f.f IN k.p) AS ini, position(f.f IN k.p) + length(f.f) - 1 AS fin
  FROM (VALUES
    ('NOR-10', 'A', 1, 'El responsable último del cumplimiento de este protocolo en cada centro es el Director Clínico de la clínica correspondiente. Es el Director Clínico quien debe asegurar que existen los recursos materiales y humanos necesarios para ejecutar cada etapa del ciclo de esterilización conforme a lo aquí descrito, quien autoriza cualquier excepción documentada al procedimiento y quien responde ante Dirección de Operaciones en caso de incidencia grave relacionada con la esterilización del instrumental.', 'El responsable último del cumplimiento de este protocolo en cada centro es el Director Clínico de la clínica correspondiente.'),
    ('NOR-10', 'A', 1, 'Cada clínica cuenta con un Coordinador de Calidad, figura que puede recaer en el propio Director Clínico o en otro profesional designado por él, encargado de supervisar el cumplimiento documental del protocolo: mantener actualizados los registros, preparar la documentación para auditorías internas y externas, y proponer mejoras al protocolo basadas en la experiencia diaria del centro. El Coordinador de Calidad no sustituye al Director Clínico en la responsabilidad última descrita en el apartado 2.1, sino que actúa como apoyo operativo directo.', 'El Coordinador de Calidad no sustituye al Director Clínico en la responsabilidad última descrita en el apartado 2.1, sino que actúa como apoyo operativo directo.'),
    ('NOR-10', 'B', 2, 'El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora, mediante indicador biológico con esporas de Geobacillus stearothermophilus introducido en el punto de peor penetración de vapor de la cámara (habitualmente el centro geométrico de la carga más densa del día). El indicador se incuba durante el tiempo indicado por el fabricante del lector biológico y el resultado se registra en RG-11 antes de dar por válidas las cargas procesadas ese día.', 'El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora, mediante indicador biológico con esporas de Geobacillus stearothermophilus introducido en el punto de peor penetración de vapor de la cámara (habitualmente el centro geométrico de la carga más densa del día).'),
    ('NOR-10', 'C', 3, 'El instrumental esterilizado y envasado en bolsa mixta papel-plástico mantiene su esterilidad durante un máximo de 6 meses desde la fecha de esterilización impresa en la etiqueta, transcurridos los cuales el paquete debe reesterilizarse aunque el envase permanezca íntegro y no se haya abierto en ningún momento. Este límite se debe al deterioro progresivo de la barrera de papel frente a la humedad ambiental incluso en condiciones correctas de almacenaje, no a una pérdida instantánea de esterilidad al día siguiente del plazo.', 'El instrumental esterilizado y envasado en bolsa mixta papel-plástico mantiene su esterilidad durante un máximo de 6 meses desde la fecha de esterilización impresa en la etiqueta, transcurridos los cuales el paquete debe reesterilizarse aunque el envase permanezca íntegro y no se haya abierto en ningún momento.'),
    ('NOR-10', 'D', 4, 'Cada clínica cuenta con un Coordinador de Calidad, figura que puede recaer en el propio Director Clínico o en otro profesional designado por él, encargado de supervisar el cumplimiento documental del protocolo: mantener actualizados los registros, preparar la documentación para auditorías internas y externas, y proponer mejoras al protocolo basadas en la experiencia diaria del centro. El Coordinador de Calidad no sustituye al Director Clínico en la responsabilidad última descrita en el apartado 2.1, sino que actúa como apoyo operativo directo.', 'Cada clínica cuenta con un Coordinador de Calidad, figura que puede recaer en el propio Director Clínico o en otro profesional designado por él, encargado de supervisar el cumplimiento documental del protocolo: mantener actualizados los registros, preparar la documentación para auditorías internas y externas, y proponer mejoras al protocolo basadas en la experiencia diaria del centro.'),
    ('NOR-11', 'quinto', 1, 'El Coordinador de Calidad de cada clínica revisa trimestralmente el cumplimiento de los criterios descritos en este apartado mediante observación directa del área de almacenamiento intermedio y de los gabinetes, incorporando los hallazgos relevantes a la siguiente sesión de formación anual del personal.', 'El Coordinador de Calidad de cada clínica revisa trimestralmente el cumplimiento de los criterios descritos en este apartado mediante observación directa del área de almacenamiento intermedio y de los gabinetes, incorporando los hallazgos relevantes a la siguiente sesión de formación anual del personal.')
  ) v(doc, caso, orden, parrafo, frase)
  CROSS JOIN LATERAL (SELECT translate(lower(regexp_replace(v.parrafo, '\s+', ' ', 'g')), 'áéíóúü', 'aeiouu') AS p) k
  CROSS JOIN LATERAL (SELECT translate(lower(regexp_replace(v.frase, '\s+', ' ', 'g')), 'áéíóúü', 'aeiouu') AS f) f
  WHERE v.doc = 'NOR-10'
),
toques AS (
  SELECT DISTINCT c.id, k.caso
  FROM citas c CROSS JOIN LATERAL (SELECT translate(lower(regexp_replace(coalesce(c.cita_n, ''), '\s+', ' ', 'g')), 'áéíóúü', 'aeiouu') AS nn) q
  JOIN casos k ON length(q.nn) >= 20 AND position(q.nn IN k.p) > 0
              AND position(q.nn IN k.p) <= k.fin AND position(q.nn IN k.p) + length(q.nn) - 1 >= k.ini
  WHERE c.cand = (SELECT id FROM cli12)
),
caso_de AS (SELECT id, CASE WHEN count(*) > 1 THEN 'dudosa' ELSE min(caso) END AS caso FROM toques GROUP BY id),
-- ── LAS IDENTIDADES: los nodos y lo que enlaza con ellos, con su primera y su última vez ──
miembros AS (   -- todo lo del juez que es de una identidad: los nodos y las otras enlazadas
  SELECT n.id, n.ident FROM nodos n UNION SELECT d.id, d.ident FROM de_otras d JOIN citas c ON c.id = d.id WHERE c.del_juez
),
identidades AS (
  SELECT x.ident, count(*) FILTER (WHERE c.es_nodo) AS publicadas, count(DISTINCT c.n) FILTER (WHERE c.es_nodo) AS en,
         min(c.n) FILTER (WHERE c.es_nodo) AS primera_n, min(c.created_at) AS primera, max(c.created_at) AS ultima,
         (SELECT c2.clase FROM miembros m2 JOIN citas c2 ON c2.id = m2.id WHERE m2.ident = x.ident ORDER BY c2.created_at, c2.id LIMIT 1) AS primera_clase,
         count(DISTINCT c.pasada) FILTER (WHERE NOT c.es_nodo) AS en_otras,
         (SELECT string_agg(DISTINCT cd.caso, ', ') FROM miembros m2 JOIN caso_de cd ON cd.id = m2.id WHERE m2.ident = x.ident AND cd.caso <> 'dudosa') AS casos
  FROM miembros x JOIN citas c ON c.id = x.id GROUP BY x.ident
),
rotulos AS (
  SELECT i.*, 'C' || row_number() OVER (ORDER BY i.en DESC, i.en_otras DESC, i.publicadas DESC, i.ident) AS rotulo,
         row_number() OVER (ORDER BY i.en DESC, i.en_otras DESC, i.publicadas DESC, i.ident) AS orden,
         (SELECT y.titulo FROM nodos y WHERE y.ident = i.ident ORDER BY y.created_at DESC, y.id LIMIT 1) AS titulo,
         (SELECT y.cita_n FROM nodos y WHERE y.ident = i.ident ORDER BY length(y.cita_n) DESC, y.id LIMIT 1) AS larga_n,
         (SELECT y.cita_e FROM nodos y WHERE y.ident = i.ident ORDER BY length(y.cita_e) DESC, y.id LIMIT 1) AS larga_e,
         coalesce((SELECT d.name FROM public.documents d WHERE d.id::text = (SELECT y.cand FROM nodos y WHERE y.ident = i.ident LIMIT 1)), '¿?') AS documento
  FROM identidades i
),
equis AS (
  SELECT s.x, min(s.created_at) AS primera, max(s.created_at) AS ultima, count(DISTINCT s.pasada) AS en,
         (SELECT s2.clase FROM sueltas s2 WHERE s2.x = s.x ORDER BY s2.created_at, s2.id LIMIT 1) AS primera_clase,
         (SELECT string_agg(DISTINCT cd.caso, ', ') FROM sueltas s2 JOIN caso_de cd ON cd.id = s2.id WHERE s2.x = s.x AND cd.caso <> 'dudosa') AS casos,
         min(s.titulo) AS titulo, min(s.cita_n) AS cita_n, min(s.cita_e) AS cita_e
  FROM sueltas s GROUP BY s.x
),
nuevas AS (   -- lo que el juez encontró por primera vez desde la memoria: identidades y X
  SELECT r.rotulo AS que FROM rotulos r WHERE r.primera >= (SELECT t FROM corte)
  UNION ALL SELECT 'X' || e.x FROM equis e WHERE e.primera >= (SELECT t FROM corte)
),
-- ── LA GUARDA: en cuántas pasadas sin editar encontró el juez cada caso, antes y después de la memoria ──
guarda AS (
  SELECT k.caso, k.orden,
         count(*) FILTER (WHERE NOT pa.con_memoria) AS antes, count(*) FILTER (WHERE pa.con_memoria) AS despues,
         count(*) FILTER (WHERE NOT pa.con_memoria AND EXISTS (SELECT 1 FROM nodos x JOIN caso_de cd ON cd.id = x.id
                                                            WHERE x.pasada = pa.id AND cd.caso = k.caso)) AS antes_si,
         count(*) FILTER (WHERE pa.con_memoria AND EXISTS (SELECT 1 FROM nodos x JOIN caso_de cd ON cd.id = x.id
                                                        WHERE x.pasada = pa.id AND cd.caso = k.caso)) AS despues_si
  FROM pasadas pa CROSS JOIN (VALUES ('A', 1), ('B', 2), ('C', 3), ('D', 4)) k(caso, orden)
  WHERE pa.clase = 'sin editar' GROUP BY k.caso, k.orden
),
d_del_juez AS (SELECT c.* FROM citas c JOIN caso_de cd ON cd.id = c.id WHERE c.del_juez AND cd.caso = 'D'),
prediccion AS (
  SELECT
    CASE WHEN (SELECT t FROM corte) IS NULL OR (SELECT max(despues) FROM guarda) = 0 THEN 'SIN LECTURA (ninguna pasada sin editar con la memoria)'
         WHEN (SELECT bool_and(antes_si = antes AND despues_si = despues) FROM guarda WHERE caso IN ('A', 'B', 'C')) THEN 'ACIERTA'
         ELSE 'FALLA' END AS p12a,
    CASE WHEN (SELECT t FROM corte) IS NULL THEN 'SIN LECTURA (no hay pasadas con la memoria)'
         WHEN EXISTS (SELECT 1 FROM nuevas) THEN 'FALLA' ELSE 'ACIERTA' END AS p12b,
    CASE WHEN NOT EXISTS (SELECT 1 FROM d_del_juez) THEN 'SIN LECTURA (el juez no ha encontrado D en ninguna pasada leída)'
         WHEN NOT EXISTS (SELECT 1 FROM d_del_juez, parametros p WHERE created_at >= (SELECT t FROM corte) AND created_at < p.fin_noche)
          AND (SELECT clase FROM d_del_juez ORDER BY created_at, id LIMIT 1) IN ('editada', 'anterior al 02/12')
          AND (SELECT count(DISTINCT pasada) FROM d_del_juez) <= 3 THEN 'ACIERTA'
         ELSE 'FALLA' END AS p12c
),
curva AS (   -- por pasada sin editar: lo que encontró el juez, las identidades, las nuevas y lo recordado que no cuenta
  SELECT pa.n, pa.created_at, pa.con_memoria,
         (SELECT count(*) FROM nodos x WHERE x.pasada = pa.id) AS del_juez,
         (SELECT count(*) FROM crudos cr WHERE cr.pasada = pa.id AND NOT cr.del_juez) AS recordadas,
         (SELECT count(DISTINCT x.ident) FROM nodos x WHERE x.pasada = pa.id) AS presentes,
         (SELECT string_agg(r.rotulo, ', ' ORDER BY r.orden) FROM rotulos r WHERE r.primera_n = pa.n) AS lista_nuevas,
         (SELECT count(*) FROM rotulos r WHERE r.primera_n = pa.n) AS k_nuevas,
         (SELECT count(*) FROM rotulos r WHERE r.primera_n <= pa.n) AS acumuladas
  FROM pasadas pa WHERE pa.clase = 'sin editar'
),
ultima AS (   -- las tarjetas de la pasada más reciente, y de qué identidad o X es cada una
  SELECT cr.i, cr.titulo, cr.del_juez, cr.conocida_desde, pa.clase, pa.created_at,
         coalesce((SELECT r.rotulo FROM nodos x JOIN rotulos r ON r.ident = x.ident WHERE x.pasada = cr.pasada AND x.i = cr.i),
                  (SELECT string_agg(r.rotulo, ', ' ORDER BY r.orden) FROM de_otras d JOIN citas c ON c.id = d.id JOIN rotulos r ON r.ident = d.ident
                   WHERE c.pasada = cr.pasada AND c.i = cr.i),
                  (SELECT string_agg(DISTINCT 'X' || s.x, ', ') FROM citas c JOIN sueltas s ON s.clave = c.clave
                     OR EXISTS (SELECT 1 FROM enlaces e WHERE (e.a = c.id AND e.b = s.id) OR (e.b = c.id AND e.a = s.id))
                   WHERE c.pasada = cr.pasada AND c.i = cr.i),
                  CASE WHEN cr.cand IS NULL THEN 'sin candidato' ELSE 'no enlaza con nada' END) AS de_que
  FROM crudos cr JOIN pasadas pa ON pa.id = cr.pasada WHERE cr.reciente = 1
),
sin_ubicar AS (
  SELECT count(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM apariciones a WHERE a.id = x.id AND a.lado = 'n')) AS n,
         count(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM apariciones a WHERE a.id = x.id AND a.lado = 'e')) AS e
  FROM nodos x
),
control (orden, medida, ok) AS (
  SELECT 1, 'reloj de la base: ' || to_char(now() AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' Madrid', NULL::boolean
  UNION ALL SELECT 2, 'documentos ' || p.analizado || ' en la organización: ' || (SELECT count(*) FROM ana_docs) || ' · CLI-12: '
            || (SELECT count(*) FROM cli12_docs) || ' (uno de cada)', (SELECT count(*) FROM ana_docs) = 1 AND (SELECT count(*) FROM cli12_docs) = 1 FROM parametros p
  UNION ALL SELECT 3, 'pasadas sin editar: ' || count(*) || ' (tiene que haber alguna)', count(*) > 0 FROM pasadas WHERE clase = 'sin editar'
  UNION ALL SELECT 4, 'trozos del analizado en la generación activa: ' || count(*), count(*) > 0 FROM trozos WHERE doc = (SELECT id FROM ana)
  UNION ALL SELECT 5, 'la memoria: primera pasada con marcas ' || coalesce(to_char((SELECT t FROM corte) AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' Madrid', 'NINGUNA')
            || ' · contradicciones recordadas que NO cuentan: ' || (SELECT count(*) FROM crudos WHERE NOT del_juez)
            || ' (con la memoria tiene que haber alguna)', (SELECT t FROM corte) IS NOT NULL AND (SELECT count(*) FROM crudos WHERE NOT del_juez) > 0
  UNION ALL SELECT 6, 'marcas de memoria sin encontradaPorElJuez booleano (cuentan como recordadas): ' || count(*), count(*) = 0 FROM crudos WHERE rara
  UNION ALL SELECT 7, 'citas de las sin editar que no están enteras en ningún trozo · del analizado: ' || s.n || ' · del candidato: ' || s.e
            || ' · contradicciones sin existingDocumentId (no entran): ' || (SELECT count(*) FROM crudos WHERE cand IS NULL), NULL::boolean FROM sin_ubicar s
  UNION ALL SELECT 8, 'LA REGLA SABE JUNTAR Y SEPARAR · pares de citas distintas que junta el 40 %: ' || (SELECT count(*) FROM enlaces WHERE NOT exacta)
            || ' · pares que comparten texto en los dos lados y no llegan: '
            || (SELECT count(*) FROM comunes cn JOIN comunes ce ON ce.a = cn.a AND ce.b = cn.b AND ce.lado = 'e'
                JOIN citas ca ON ca.id = cn.a JOIN citas cb ON cb.id = cn.b
                WHERE cn.lado = 'n' AND cb.cand = ca.cand AND NOT EXISTS (SELECT 1 FROM enlaces e WHERE e.a = cn.a AND e.b = cn.b)), NULL::boolean
  UNION ALL SELECT 9, 'la ventana de la memoria: de las pasadas leídas, ' || (SELECT count(*) FROM pasadas WHERE reciente <= p.memoria)
            || ' están entre las ' || p.memoria || ' más recientes; ' || (SELECT count(*) FROM pasadas WHERE reciente > p.memoria)
            || ' son más antiguas', NULL::boolean FROM parametros p
),
falla AS (SELECT coalesce(bool_or(NOT ok), false) AS alguna FROM control)

SELECT bloque, o1, o2, texto FROM (
  SELECT '0 · titular' AS bloque, 0 AS o1, 0 AS o2,
         (SELECT linea FROM organizacion_leida) || ' · LO QUE SE LEE: todos los rápidos de ' || p.analizado || ': ' || (SELECT count(*) FROM pasadas)
         || ' · ' || coalesce((SELECT string_agg(k.clase || ' ' || k.n, ' · ' ORDER BY k.clase) FROM (SELECT clase, count(*) AS n FROM pasadas GROUP BY clase) k), 'ninguno')
         || ' · sólo las sin editar (desde el ' || to_char(p.desde AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY') || ') forman identidades, guarda y curva' AS texto
  FROM parametros p
  UNION ALL
  SELECT '0 · titular', 1, 0,
         CASE WHEN f.alguna THEN '⚠️⚠️ UN CONTROL FALLA (bloque 7): LO QUE SIGUE NO ES UN RESULTADO · ' ELSE '' END
         || 'del juez en las sin editar: ' || (SELECT count(*) FROM nodos) || ' contradicciones, ' || (SELECT count(*) FROM rotulos)
         || ' identidades · fuera de ellas, sin enlazar: ' || (SELECT count(*) FROM equis) || ' (X) · lo recordado no cuenta: '
         || (SELECT count(*) FROM crudos WHERE NOT del_juez) || ' contradicciones'
  FROM falla f
  -- ── 1 · LA GUARDA ──
  UNION ALL
  SELECT '1 · guarda', g.orden, 0,
         g.caso || CASE WHEN g.caso = 'D' THEN ' (sin guarda desde el 02/12; informativa)' ELSE '' END || ' · antes de la memoria: en '
         || g.antes_si || ' de ' || g.antes || ' pasadas sin editar · con la memoria: en ' || g.despues_si || ' de ' || g.despues
  FROM guarda g
  UNION ALL
  SELECT '1 · guarda', 9, 0, 'la de esfuerzo alto, aparte: ' || coalesce((SELECT string_agg(to_char(pa.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI')
         || ' · ' || (SELECT count(*) FROM crudos cr WHERE cr.pasada = pa.id AND cr.del_juez) || ' del juez', ' | ') FROM pasadas pa WHERE pa.clase = 'esfuerzo alto'), 'ninguna')
  -- ── 2 · LAS IDENTIDADES ──
  UNION ALL
  SELECT '2 · identidades', r.orden::int, 0,
         r.rotulo || coalesce(' [' || r.casos || ']', '') || ' · el juez la encontró en ' || r.en || ' pasadas sin editar y en ' || r.en_otras
         || ' otras · primera vez ' || to_char(r.primera AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' (' || r.primera_clase || ') · última '
         || to_char(r.ultima AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' · ' || r.documento || ' · «' || coalesce(r.titulo, '¿sin título?')
         || '» · analizado «' || coalesce(r.larga_n, '') || '» ↔ candidato «' || coalesce(r.larga_e, '') || '»'
  FROM rotulos r
  -- ── 3 · LAS X ──
  UNION ALL
  SELECT '3 · sin identidad', e.x::int, 0,
         'X' || e.x || coalesce(' [' || e.casos || ']', '') || ' · el juez la encontró en ' || e.en || ' pasadas · primera vez '
         || to_char(e.primera AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' (' || e.primera_clase || ') · última '
         || to_char(e.ultima AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' · «' || coalesce(e.titulo, '¿sin título?')
         || '» · analizado «' || coalesce(e.cita_n, '') || '» ↔ candidato «' || coalesce(e.cita_e, '') || '»'
  FROM equis e
  UNION ALL SELECT '3 · sin identidad', 0, 0, 'ninguna' WHERE NOT EXISTS (SELECT 1 FROM equis)
  -- ── 4 · LA CURVA ──
  UNION ALL
  SELECT '4 · curva', c.n::int, 0,
         'pasada ' || c.n || ' · ' || to_char(c.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || CASE WHEN c.con_memoria THEN ' · con memoria' ELSE '' END
         || ' · del juez: ' || c.del_juez || ' contradicciones, ' || c.presentes || ' identidades, ' || c.k_nuevas || ' nuevas'
         || coalesce(' (' || c.lista_nuevas || ')', '') || ', ' || c.acumuladas || ' acumuladas · recordadas que no cuentan: ' || c.recordadas
  FROM curva c
  -- ── 5 · LA ÚLTIMA PASADA ──
  UNION ALL
  SELECT '5 · última pasada', 0, 0, 'la más reciente: ' || to_char(u.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' (' || u.clase || ') · '
         || count(*) || ' tarjetas · ' || count(*) FILTER (WHERE u.del_juez) || ' del juez · ' || count(*) FILTER (WHERE NOT u.del_juez) || ' recordadas'
  FROM ultima u GROUP BY u.created_at, u.clase
  UNION ALL
  SELECT '5 · última pasada', 1, u.i::int,
         'T' || u.i || ' · ' || CASE WHEN u.del_juez THEN 'del juez' ELSE 'recordada' || coalesce(' desde ' || u.conocida_desde, '') END
         || ' · ' || u.de_que || ' · «' || coalesce(u.titulo, '¿sin título?') || '»'
  FROM ultima u
  -- ── 6 · LAS PREDICCIONES ──
  UNION ALL SELECT '6 · predicciones', 1, 0, 'P-12a (A, B y C en todas las sin editar, antes y con la memoria): ' || p12a FROM prediccion
  UNION ALL SELECT '6 · predicciones', 2, 0, 'P-12b (nada nuevo desde la memoria): ' || p12b || ' · nuevas: '
         || coalesce((SELECT string_agg(que, ', ' ORDER BY que) FROM nuevas), 'ninguna') FROM prediccion
  UNION ALL SELECT '6 · predicciones', 3, 0, 'P-12c (D: no en la noche del 07/12; primera vez editada o anterior al 02/12; en 3 pasadas o menos): ' || p12c
         || ' · el juez encontró D en ' || (SELECT count(DISTINCT pasada) FROM d_del_juez) || ' pasadas · primera: '
         || coalesce((SELECT to_char(created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' (' || clase || ')' FROM d_del_juez ORDER BY created_at, id LIMIT 1), 'ninguna')
         || ' · en la noche del 07/12: ' || (SELECT count(DISTINCT pasada) FROM d_del_juez, parametros p WHERE created_at >= (SELECT t FROM corte) AND created_at < p.fin_noche)
  FROM prediccion
  -- ── 7 · LOS CONTROLES ──
  UNION ALL
  SELECT '7 · controles', orden, 0, medida || ' · ' || CASE WHEN ok IS NULL THEN 'NO APLICA' WHEN ok THEN 'OK' ELSE '⚠️⚠️ FALLA' END FROM control
) z
ORDER BY bloque, o1, o2;
