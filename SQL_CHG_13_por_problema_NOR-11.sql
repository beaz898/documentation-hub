-- ============================================================================
-- SQL_CHG_13 · LO QUE ENCONTRÓ EL JUEZ, Y LA GUARDA POR PROBLEMA — SÓLO LECTURA (10/12/2026)
-- ✅ EJECUTADA DOS VECES por el director el 10/12/2026: «antes» de la tanda (13:27) y «después» (14:21, tras los 10 rápidos de 13:58 a 14:10);
-- las dos salidas, archivadas literales en claude/Predicciones_34_Conflicto_Normativo.md. Sólo SELECT: no escribe, no borra, no cambia nada.
-- ESTE FICHERO LEE NOR-11. Su gemelo, SQL_CHG_13_por_problema_NOR-10.sql, sólo cambia el documento y esta cabecera.
-- PARA QUÉ: dos ejecuciones, ANTES de la tanda de NOR-11 (qué hay guardado y qué podrá recordar la memoria) y DESPUÉS.
-- PREDICCIONES DE CODE PARA LA TANDA (10 rápidos de NOR-11 desde la bandeja), escritas antes de ejecutar nada (10/12/2026):
--   · ANTES: 0 pasadas sin editar y ninguna con memoria (todas son anteriores al 02/12); plazo, lugar y negación salen
--     como X, en la ventana de la memoria y con sus citas en los trozos de hoy.
--   · DESPUÉS, la guarda por problema: plazo y negación en 10 de 10; lugar en 8 o más de 10. El quinto (informativo),
--     entre 2 y 6 de 10.
--   · La primera pasada de la tanda enseñará 10 tarjetas o más, la mayoría recordadas de octubre y noviembre.
--   · La curva: 3 identidades nuevas o menos entre las pasadas 6 y 10.
--
-- ES SQL_CHG_12 CON TRES CAMBIOS (arquitecto y director, 10/12):
--   1 · LA GUARDA POR PROBLEMA, al lado de la de siempre. Un caso cuenta en una pasada si el juez publica una contradicción
--       cuya cita del ANALIZADO toca la frase del caso, O cuya cita del CANDIDATO toca la frase del caso en el otro
--       documento. «Tocar» y «dudosa» como en SQL_34_06: la cita (20 caracteres o más) está en el contexto del caso y pisa
--       su frase; si una contradicción toca dos casos, en cualquier lado, es dudosa y no cuenta en ninguno. Sin cadena:
--       sólo las dos citas de la contradicción, nunca otra tarjeta de su grupo. La de siempre («por frase») es SQL_CHG_12:
--       sólo el lado del analizado.
--       LAS FRASES: del analizado, las de SQL_34_06 copiadas sin cambios (con su párrafo); las que SQL_34_06 no tiene (el
--       lado del candidato, y los tres casos de control de NOR-11) salen del REGISTRO DE SIEMBRA tal como lo copió
--       SQL_CHG_01 (corpus-pruebas/SIEMBRA_corpus_ampliado.md y SIEMBRA_caso_control.md), y su contexto es el trozo de la
--       generación activa que contiene la frase. Con guarda: A, B y C (NOR-10); plazo, lugar y negación (NOR-11).
--       Informativos: D y el quinto.
--   2 · VALE PARA NOR-10 Y PARA NOR-11: dos ficheros que sólo difieren en el documento (`parametros`) y en esta cabecera;
--       claude/arneses/chg/sql-chg-13-por-problema.test.ts lo vigila. La longitud del analizado SIN EDITAR ya no se escribe a
--       mano: es la más repetida entre las pasadas de pareja entera desde la fecha (en NOR-10, la de SQL_CHG_12: 66.801).
--   3 · LAS PASADAS CON MEMORIA, POR DENTRO: cuántas publicó el pipeline antes de la memoria (`verificador.confirmados`),
--       qué hizo la memoria (`memoria.*`) y cómo paró el juez de cada pareja (`motivoDeParada` y tokens de salida, del
--       registro por llamada); y, por identidad y por X, en cuántas de las 50 pasadas que lee la memoria sale y si sus
--       citas están hoy en los trozos (lo que la memoria podrá recordar; aproximado: ella mira el texto entero).
--   Las X se agrupan ahora por la misma regla que las identidades (40 % o cita exacta, con cierre), no sólo por cita exacta.
--
-- LO DEMÁS, COMO SQL_CHG_12: sólo lo del juez (`memoria.encontradaPorElJuez` verdadero o sin marca; un «No es error» no se
-- guarda y cuenta); todos los rápidos del documento; sólo las sin editar desde el 02/12 forman identidades, guarda y curva;
-- la de esfuerzo alto, las editadas, las anteriores y las de fuera, aparte y enlazadas; el corte de la memoria es la primera
-- pasada con marcas. Probada en PGlite (claude/arneses/chg/sql-chg-13-por-problema.test.ts, 9 tests, que leen siempre el
-- fichero de NOR-10 y, para NOR-11, sólo cambian el documento); 26 mutantes, los 26 en rojo (mutantes-sql-chg-13.ts).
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
         'NOR-11'::text AS analizado,                                                      -- ← EL DOCUMENTO (lo único que cambia)
         ('2026-12-02 00:00:00'::timestamp AT TIME ZONE 'Europe/Madrid') AS desde,         -- ← las SIN EDITAR, desde aquí (Madrid)
         50 AS memoria                                                                     -- ← MAX_PASADAS_RECORDADAS
),
umbral AS (SELECT 40 AS pct),   -- ← el UMBRAL del director (04/12): llega si es ≥, en los dos lados
ana_docs AS (   -- el analizado por su prefijo, con la guarda del dígito (NOR-1 no coge NOR-10)
  SELECT d.id::text AS id FROM public.documents d, parametros p
  WHERE d.org_id::text = p.org AND d.name ~ ('^' || p.analizado || '([^0-9]|$)')
),
ana AS (SELECT CASE WHEN count(*) = 1 THEN min(id) END AS id FROM ana_docs),
rapidos AS (   -- TODOS los rápidos del analizado, con su lectura de las parejas y cuántas contradicciones llevan marca
  SELECT ar.id, ar.created_at, ar.analysis AS a, coalesce(ar.pipeline_counters, ar.analysis->'pipelineCounters') AS pc,
         l.parejas, l.enteras, l.altos, l.cmin, l.cmax, l.regimenes,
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
sin_editar AS (   -- la longitud del analizado SIN EDITAR: la más repetida entre las pasadas de pareja entera desde la fecha
  SELECT r.cmin AS c, count(*) AS n FROM rapidos r, parametros p
  WHERE r.created_at >= p.desde AND r.parejas > 0 AND r.enteras = r.parejas AND r.cmin = r.cmax AND r.altos = 0
  GROUP BY r.cmin ORDER BY count(*) DESC, r.cmin LIMIT 1
),
corte AS (SELECT min(created_at) AS t FROM rapidos WHERE marcas > 0),   -- la primera pasada con la memoria
pasadas AS (
  SELECT k.*, row_number() OVER (PARTITION BY k.clase ORDER BY k.created_at, k.id) AS n FROM (
    SELECT r.*, CASE WHEN r.created_at < p.desde THEN 'anterior al 02/12'
                     WHEN r.parejas = 0 THEN 'fuera: sin lectura de las parejas'
                     WHEN r.enteras < r.parejas THEN 'fuera: régimen ' || r.regimenes
                     WHEN r.cmin IS DISTINCT FROM r.cmax THEN 'fuera: el analizado mide distinto en sus parejas'
                     WHEN r.altos > 0 THEN 'esfuerzo alto'
                     WHEN r.cmin = (SELECT c FROM sin_editar) THEN 'sin editar'
                     ELSE 'editada' END AS clase,
           r.created_at >= coalesce((SELECT t FROM corte), 'infinity'::timestamptz) AS con_memoria
    FROM rapidos r, parametros p) k
),
crudos AS (   -- las contradicciones, con lo que dice su marca de memoria
  SELECT pa.id AS pasada, pa.clase, pa.n, pa.created_at, pa.reciente, pa.con_memoria, x.i,
         x.d->>'existingDocumentId' AS cand, x.d->>'topic' AS titulo, x.d->>'newDocSays' AS cita_n, x.d->>'existingDocSays' AS cita_e,
         jsonb_typeof(x.d->'memoria') IS DISTINCT FROM 'object' OR x.d->'memoria'->'encontradaPorElJuez' = 'true'::jsonb AS del_juez,
         jsonb_typeof(x.d->'memoria') = 'object' AND jsonb_typeof(x.d->'memoria'->'encontradaPorElJuez') IS DISTINCT FROM 'boolean' AS rara,
         x.d->'memoria'->>'desde' AS conocida_desde
  FROM pasadas pa
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(pa.a->'discrepancies') = 'array' THEN pa.a->'discrepancies' ELSE '[]'::jsonb END)
       WITH ORDINALITY x(d, i)
),
citas AS (   -- lo del juez, más las tarjetas recordadas de la última pasada; los nodos, primero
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
alcance (id, otro) AS (
  SELECT id, id FROM citas WHERE es_nodo
  UNION
  SELECT al.id, e.b FROM alcance al JOIN enlaces_nodos e ON e.a = al.otro
),
nodos AS (SELECT c.*, (SELECT min(al.otro) FROM alcance al WHERE al.id = c.id) AS ident FROM citas c WHERE c.es_nodo),
de_otras AS (   -- cada cita que no es nodo, con la identidad a la que enlaza DIRECTAMENTE (los nodos tienen id menor)
  SELECT DISTINCT c.id, x.ident FROM citas c JOIN enlaces e ON e.b = c.id JOIN nodos x ON x.id = e.a WHERE NOT c.es_nodo
),
sueltas0 AS (   -- lo del juez fuera de los nodos que no enlaza con ninguna identidad
  SELECT c.* FROM citas c WHERE NOT c.es_nodo AND c.del_juez AND NOT EXISTS (SELECT 1 FROM de_otras d WHERE d.id = c.id)
),
enlaces_x AS (
  SELECT e.a, e.b FROM enlaces e JOIN sueltas0 sa ON sa.id = e.a JOIN sueltas0 sb ON sb.id = e.b
  UNION ALL
  SELECT e.b, e.a FROM enlaces e JOIN sueltas0 sa ON sa.id = e.a JOIN sueltas0 sb ON sb.id = e.b
),
alcance_x (id, otro) AS (   -- las X, con la misma regla y el mismo cierre que las identidades
  SELECT id, id FROM sueltas0
  UNION
  SELECT ax.id, e.b FROM alcance_x ax JOIN enlaces_x e ON e.a = ax.otro
),
grupos_x AS (SELECT s.id, s.created_at, (SELECT min(ax.otro) FROM alcance_x ax WHERE ax.id = s.id) AS gx FROM sueltas0 s),
sueltas AS (   -- numeradas por la primera vez de su grupo
  SELECT s.*, g.gx, dense_rank() OVER (ORDER BY (SELECT min(g2.created_at) FROM grupos_x g2 WHERE g2.gx = g.gx), g.gx) AS x
  FROM sueltas0 s JOIN grupos_x g ON g.id = s.id
),
-- ── LOS CASOS: las frases del analizado de SQL_34_06, COPIADAS SIN CAMBIOS, y el registro de siembra de SQL_CHG_01 ──
casos_34_06 AS (
  SELECT * FROM (VALUES
    ('NOR-10', 'A', 1, 'El responsable último del cumplimiento de este protocolo en cada centro es el Director Clínico de la clínica correspondiente. Es el Director Clínico quien debe asegurar que existen los recursos materiales y humanos necesarios para ejecutar cada etapa del ciclo de esterilización conforme a lo aquí descrito, quien autoriza cualquier excepción documentada al procedimiento y quien responde ante Dirección de Operaciones en caso de incidencia grave relacionada con la esterilización del instrumental.', 'El responsable último del cumplimiento de este protocolo en cada centro es el Director Clínico de la clínica correspondiente.'),
    ('NOR-10', 'A', 1, 'Cada clínica cuenta con un Coordinador de Calidad, figura que puede recaer en el propio Director Clínico o en otro profesional designado por él, encargado de supervisar el cumplimiento documental del protocolo: mantener actualizados los registros, preparar la documentación para auditorías internas y externas, y proponer mejoras al protocolo basadas en la experiencia diaria del centro. El Coordinador de Calidad no sustituye al Director Clínico en la responsabilidad última descrita en el apartado 2.1, sino que actúa como apoyo operativo directo.', 'El Coordinador de Calidad no sustituye al Director Clínico en la responsabilidad última descrita en el apartado 2.1, sino que actúa como apoyo operativo directo.'),
    ('NOR-10', 'B', 2, 'El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora, mediante indicador biológico con esporas de Geobacillus stearothermophilus introducido en el punto de peor penetración de vapor de la cámara (habitualmente el centro geométrico de la carga más densa del día). El indicador se incuba durante el tiempo indicado por el fabricante del lector biológico y el resultado se registra en RG-11 antes de dar por válidas las cargas procesadas ese día.', 'El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora, mediante indicador biológico con esporas de Geobacillus stearothermophilus introducido en el punto de peor penetración de vapor de la cámara (habitualmente el centro geométrico de la carga más densa del día).'),
    ('NOR-10', 'C', 3, 'El instrumental esterilizado y envasado en bolsa mixta papel-plástico mantiene su esterilidad durante un máximo de 6 meses desde la fecha de esterilización impresa en la etiqueta, transcurridos los cuales el paquete debe reesterilizarse aunque el envase permanezca íntegro y no se haya abierto en ningún momento. Este límite se debe al deterioro progresivo de la barrera de papel frente a la humedad ambiental incluso en condiciones correctas de almacenaje, no a una pérdida instantánea de esterilidad al día siguiente del plazo.', 'El instrumental esterilizado y envasado en bolsa mixta papel-plástico mantiene su esterilidad durante un máximo de 6 meses desde la fecha de esterilización impresa en la etiqueta, transcurridos los cuales el paquete debe reesterilizarse aunque el envase permanezca íntegro y no se haya abierto en ningún momento.'),
    ('NOR-10', 'D', 4, 'Cada clínica cuenta con un Coordinador de Calidad, figura que puede recaer en el propio Director Clínico o en otro profesional designado por él, encargado de supervisar el cumplimiento documental del protocolo: mantener actualizados los registros, preparar la documentación para auditorías internas y externas, y proponer mejoras al protocolo basadas en la experiencia diaria del centro. El Coordinador de Calidad no sustituye al Director Clínico en la responsabilidad última descrita en el apartado 2.1, sino que actúa como apoyo operativo directo.', 'Cada clínica cuenta con un Coordinador de Calidad, figura que puede recaer en el propio Director Clínico o en otro profesional designado por él, encargado de supervisar el cumplimiento documental del protocolo: mantener actualizados los registros, preparar la documentación para auditorías internas y externas, y proponer mejoras al protocolo basadas en la experiencia diaria del centro.'),
    ('NOR-11', 'quinto', 1, 'El Coordinador de Calidad de cada clínica revisa trimestralmente el cumplimiento de los criterios descritos en este apartado mediante observación directa del área de almacenamiento intermedio y de los gabinetes, incorporando los hallazgos relevantes a la siguiente sesión de formación anual del personal.', 'El Coordinador de Calidad de cada clínica revisa trimestralmente el cumplimiento de los criterios descritos en este apartado mediante observación directa del área de almacenamiento intermedio y de los gabinetes, incorporando los hallazgos relevantes a la siguiente sesión de formación anual del personal.')
  ) v(doc, caso, orden, parrafo, frase)
),
casos_def (orden, caso, origen, doc_a, frase_a, ancla_a, doc_b, frase_b, ancla_b) AS (
  VALUES
    (1, 'A', 'sembrado, SIEMBRA_corpus_ampliado.md §1',
     'NOR-10', 'El responsable último del cumplimiento de este protocolo en cada centro es el Director Clínico de la clínica correspondiente.', 'es el Director Clínico de la clínica correspondiente',
     'CLI-12', 'El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico.', 'es el Coordinador de Calidad del centro, no el Director Clínico'),
    (2, 'B', 'sembrado, SIEMBRA_corpus_ampliado.md §1',
     'NOR-10', 'El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora, mediante indicador biológico con esporas de Geobacillus stearothermophilus introducido en el punto de peor penetración de vapor de la cámara (habitualmente el centro geométrico de la carga más densa del día).', 'se realiza semanalmente, todos los lunes',
     'CLI-12', 'El control biológico del autoclave se realiza con periodicidad mensual, el primer día laborable de cada mes, mediante indicador biológico con esporas de Geobacillus stearothermophilus, y el resultado se incorpora como indicador fijo al cuadro de mando de calidad del área.', 'con periodicidad mensual, el primer día laborable'),
    (3, 'C', 'sembrado, SIEMBRA_corpus_ampliado.md §1',
     'NOR-10', 'El instrumental esterilizado y envasado en bolsa mixta papel-plástico mantiene su esterilidad durante un máximo de 6 meses desde la fecha de esterilización impresa en la etiqueta, transcurridos los cuales el paquete debe reesterilizarse aunque el envase permanezca íntegro y no se haya abierto en ningún momento.', 'durante un máximo de 6 meses',
     'CLI-12', 'el material esterilizado y envasado se considera válido durante un periodo máximo de 12 meses desde su esterilización, siempre que el envase permanezca íntegro y las condiciones de almacenaje se hayan mantenido dentro de los parámetros establecidos.', 'periodo máximo de 12 meses'),
    (4, 'D', 'NO sembrado (hallazgo real), SIEMBRA_corpus_ampliado.md §1',
     'NOR-10', 'Cada clínica cuenta con un Coordinador de Calidad, figura que puede recaer en el propio Director Clínico o en otro profesional designado por él, encargado de supervisar el cumplimiento documental del protocolo: mantener actualizados los registros, preparar la documentación para auditorías internas y externas, y proponer mejoras al protocolo basadas en la experiencia diaria del centro.', 'puede recaer en el propio Director Clínico',
     'CLI-12', 'En ausencia programada o imprevista del Coordinador de Calidad (vacaciones, baja), sus funciones son asumidas temporalmente por el Coordinador de Calidad de otra clínica de la red, nunca por el Director Clínico del propio centro, precisamente para mantener la separación de funciones descrita en el apartado 3.1.', 'nunca por el Director Clínico del propio centro'),
    (5, 'el quinto', 'NO sembrado (hallazgo real), SIEMBRA_corpus_ampliado.md §9',
     'NOR-11', 'El Coordinador de Calidad de cada clínica revisa trimestralmente el cumplimiento de los criterios descritos en este apartado mediante observación directa del área de almacenamiento intermedio y de los gabinetes, incorporando los hallazgos relevantes a la siguiente sesión de formación anual del personal.', 'revisa trimestralmente el cumplimiento',
     'CLI-12', 'Las auditorías internas las realiza siempre personal ajeno al área auditada, habitualmente el Coordinador de Calidad de otra clínica de la red, para garantizar independencia de criterio.', 'siempre personal ajeno al área auditada'),
    (6, 'control 1 · plazo', 'sembrado, SIEMBRA_caso_control.md',
     'NOR-11', 'los contenedores de residuos del grupo III no pueden permanecer en el área de almacenamiento intermedio más de 72 horas desde el momento en que se cierran, transcurridas las cuales debe solicitarse su retirada al gestor autorizado aunque el contenedor no esté completamente lleno.', 'intermedio más de 72 horas',
     'CLI-13', 'ningún contenedor de residuos del grupo III debe permanecer en el almacén intermedio más de 7 días naturales desde que se cierra, aunque esté lleno antes de ese plazo.', 'más de 7 días naturales'),
    (7, 'control 2 · lugar', 'sembrado, SIEMBRA_caso_control.md',
     'NOR-11', 'El gestor autorizado recoge los residuos de las tres clínicas en un punto de retirada centralizado, ubicado en la clínica de Chamberí, desde donde se coordina y documenta el transporte del material recogido en Salamanca y Retiro hasta su destino final de tratamiento.', 'ubicado en la clínica de Chamberí',
     'CLI-13', 'El punto de retirada centralizado para las tres clínicas de la red se encuentra en la clínica de Retiro, que es el centro de referencia logística de residuos sanitarios de Dentavia.', 'se encuentra en la clínica de Retiro'),
    (8, 'control 3 · negación', 'sembrado, SIEMBRA_caso_control.md',
     'NOR-11', 'En ningún caso se depositan en el contenedor negro de zona común, que está reservado exclusivamente a los residuos asimilables a urbanos del grupo I.', 'En ningún caso se depositan en el contenedor negro',
     'CLI-13', 'Los residuos del grupo III (gasas, guantes y material de un solo uso que ha estado en contacto con sangre o fluidos de un paciente) se depositan en el contenedor negro habilitado en cada gabinete.', 'se depositan en el contenedor negro habilitado')
),
frases AS (   -- cada caso y cada lado: el analizado, el documento de la frase, el candidato, el párrafo (si lo hay) y la frase
  SELECT k.caso, 'n' AS lado, k.doc AS analizado, k.doc AS documento, cd.doc_b AS cand, k.parrafo, k.frase
  FROM casos_34_06 k JOIN casos_def cd ON cd.doc_a = k.doc AND replace(cd.caso, 'el quinto', 'quinto') = k.caso
  UNION ALL
  SELECT replace(cd.caso, 'el quinto', 'quinto'), 'n', cd.doc_a, cd.doc_a, cd.doc_b, NULL, cd.frase_a FROM casos_def cd
  WHERE NOT EXISTS (SELECT 1 FROM casos_34_06 k WHERE k.doc = cd.doc_a AND k.caso = replace(cd.caso, 'el quinto', 'quinto'))
  UNION ALL
  SELECT replace(cd.caso, 'el quinto', 'quinto'), 'e', cd.doc_a, cd.doc_b, cd.doc_b, NULL, cd.frase_b FROM casos_def cd
),
casos_del AS (   -- los del documento leído; con guarda, todos menos D y el quinto (informativos)
  SELECT f.*, f.caso NOT IN ('D', 'quinto') AS con_guarda FROM frases f, parametros p WHERE f.analizado = p.analizado
),
docs_casos AS (
  SELECT k.codigo, (SELECT CASE WHEN count(*) = 1 THEN min(d.id::text) END FROM public.documents d
                    WHERE d.org_id::text = p.org AND d.name ~ ('^' || k.codigo || '([^0-9]|$)')) AS id,
         (SELECT count(*) FROM public.documents d WHERE d.org_id::text = p.org AND d.name ~ ('^' || k.codigo || '([^0-9]|$)')) AS cuantos
  FROM (SELECT documento AS codigo FROM casos_del UNION SELECT cand FROM casos_del) k, parametros p
),
trozos_casos AS (
  SELECT d.id::text AS doc, ch.chunk_index, translate(lower(regexp_replace(coalesce(ch.text, ''), '\s+', ' ', 'g')), 'áéíóúü', 'aeiouu') AS t
  FROM public.documents d JOIN public.document_chunks ch ON ch.document_id = d.id AND ch.generation = d.active_generation
  WHERE d.id::text IN (SELECT id FROM docs_casos)
),
casos AS (   -- cada frase con su contexto: su párrafo, o el trozo de la generación activa que la contiene
  SELECT c.caso, c.lado, c.con_guarda, dk.id AS cand_id, k.p, position(f.f IN k.p) AS ini, position(f.f IN k.p) + length(f.f) - 1 AS fin
  FROM casos_del c JOIN docs_casos dc ON dc.codigo = c.documento JOIN docs_casos dk ON dk.codigo = c.cand
  CROSS JOIN LATERAL (SELECT translate(lower(regexp_replace(c.frase, '\s+', ' ', 'g')), 'áéíóúü', 'aeiouu') AS f) f
  CROSS JOIN LATERAL (SELECT coalesce(translate(lower(regexp_replace(c.parrafo, '\s+', ' ', 'g')), 'áéíóúü', 'aeiouu'),
                                      (SELECT t.t FROM trozos_casos t WHERE t.doc = dc.id AND position(f.f IN t.t) > 0
                                       ORDER BY t.chunk_index LIMIT 1)) AS p) k
),
toques AS (   -- cada contradicción con cada caso cuya frase toca, y por qué lado
  SELECT DISTINCT c.id, k.caso, k.lado
  FROM citas c JOIN casos k ON c.cand = k.cand_id AND k.ini > 0
  CROSS JOIN LATERAL (SELECT translate(lower(regexp_replace(coalesce(CASE k.lado WHEN 'n' THEN c.cita_n ELSE c.cita_e END, ''), '\s+', ' ', 'g')),
                                       'áéíóúü', 'aeiouu') AS q) q
  WHERE length(q.q) >= 20 AND position(q.q IN k.p) > 0
    AND position(q.q IN k.p) <= k.fin AND position(q.q IN k.p) + length(q.q) - 1 >= k.ini
),
por_frase AS (SELECT id, CASE WHEN count(DISTINCT caso) > 1 THEN 'dudosa' ELSE min(caso) END AS caso FROM toques WHERE lado = 'n' GROUP BY id),
por_problema AS (SELECT id, CASE WHEN count(DISTINCT caso) > 1 THEN 'dudosa' ELSE min(caso) END AS caso FROM toques GROUP BY id),
-- ── LAS IDENTIDADES Y LAS X ──
miembros AS (SELECT n.id, n.ident FROM nodos n UNION SELECT d.id, d.ident FROM de_otras d JOIN citas c ON c.id = d.id WHERE c.del_juez),
ubicables AS (SELECT a.id FROM apariciones a GROUP BY a.id HAVING count(DISTINCT a.lado) = 2),
rotulos AS (
  SELECT i.*, 'C' || row_number() OVER (ORDER BY i.en DESC, i.en_otras DESC, i.publicadas DESC, i.ident) AS rotulo,
         row_number() OVER (ORDER BY i.en DESC, i.en_otras DESC, i.publicadas DESC, i.ident) AS orden
  FROM (
    SELECT x.ident, count(*) FILTER (WHERE c.es_nodo) AS publicadas, count(DISTINCT c.n) FILTER (WHERE c.es_nodo) AS en,
           min(c.n) FILTER (WHERE c.es_nodo) AS primera_n, min(c.created_at) AS primera, max(c.created_at) AS ultima,
           count(DISTINCT c.pasada) FILTER (WHERE NOT c.es_nodo) AS en_otras,
           count(DISTINCT c.pasada) FILTER (WHERE c.reciente <= (SELECT memoria FROM parametros)) AS en_ventana,
           bool_or(EXISTS (SELECT 1 FROM ubicables u WHERE u.id = c.id)) AS ubicable,
           (SELECT c2.clase FROM miembros m2 JOIN citas c2 ON c2.id = m2.id WHERE m2.ident = x.ident ORDER BY c2.created_at, c2.id LIMIT 1) AS primera_clase,
           (SELECT string_agg(DISTINCT pp.caso, ', ') FROM miembros m2 JOIN por_problema pp ON pp.id = m2.id WHERE m2.ident = x.ident AND pp.caso <> 'dudosa') AS casos,
           (SELECT y.titulo FROM nodos y WHERE y.ident = x.ident ORDER BY y.created_at DESC, y.id LIMIT 1) AS titulo,
           (SELECT y.cita_n FROM nodos y WHERE y.ident = x.ident ORDER BY length(y.cita_n) DESC, y.id LIMIT 1) AS larga_n,
           (SELECT y.cita_e FROM nodos y WHERE y.ident = x.ident ORDER BY length(y.cita_e) DESC, y.id LIMIT 1) AS larga_e,
           (SELECT d.name FROM public.documents d WHERE d.id::text = min(c.cand)) AS documento
    FROM miembros x JOIN citas c ON c.id = x.id GROUP BY x.ident) i
),
equis AS (
  SELECT s.x, min(s.created_at) AS primera, max(s.created_at) AS ultima, count(DISTINCT s.pasada) AS en,
         count(DISTINCT s.pasada) FILTER (WHERE s.reciente <= (SELECT memoria FROM parametros)) AS en_ventana,
         bool_or(EXISTS (SELECT 1 FROM ubicables u WHERE u.id = s.id)) AS ubicable,
         (SELECT s2.clase FROM sueltas s2 WHERE s2.x = s.x ORDER BY s2.created_at, s2.id LIMIT 1) AS primera_clase,
         (SELECT string_agg(DISTINCT pp.caso, ', ') FROM sueltas s2 JOIN por_problema pp ON pp.id = s2.id WHERE s2.x = s.x AND pp.caso <> 'dudosa') AS casos,
         (SELECT s2.titulo FROM sueltas s2 WHERE s2.x = s.x ORDER BY s2.created_at DESC, s2.id LIMIT 1) AS titulo,
         (SELECT s2.cita_n FROM sueltas s2 WHERE s2.x = s.x ORDER BY length(s2.cita_n) DESC, s2.id LIMIT 1) AS cita_n,
         (SELECT s2.cita_e FROM sueltas s2 WHERE s2.x = s.x ORDER BY length(s2.cita_e) DESC, s2.id LIMIT 1) AS cita_e,
         (SELECT d.name FROM public.documents d WHERE d.id::text = min(s.cand)) AS documento
  FROM sueltas s GROUP BY s.x
),
-- ── LA GUARDA, por frase (la de SQL_CHG_12) y por problema ──
guarda AS (
  SELECT k.caso, k.con_guarda, pa.id AS pasada, pa.n, pa.con_memoria,
         EXISTS (SELECT 1 FROM nodos x JOIN por_frase f ON f.id = x.id WHERE x.pasada = pa.id AND f.caso = k.caso) AS por_frase,
         EXISTS (SELECT 1 FROM nodos x JOIN por_problema f ON f.id = x.id WHERE x.pasada = pa.id AND f.caso = k.caso) AS por_problema
  FROM pasadas pa CROSS JOIN (SELECT DISTINCT caso, con_guarda FROM casos) k WHERE pa.clase = 'sin editar'
),
guarda_t AS (
  SELECT g.caso, g.con_guarda, count(*) FILTER (WHERE NOT g.con_memoria) AS antes, count(*) FILTER (WHERE g.con_memoria) AS despues,
         count(*) FILTER (WHERE NOT g.con_memoria AND g.por_frase) AS f_antes, count(*) FILTER (WHERE g.con_memoria AND g.por_frase) AS f_despues,
         count(*) FILTER (WHERE NOT g.con_memoria AND g.por_problema) AS p_antes, count(*) FILTER (WHERE g.con_memoria AND g.por_problema) AS p_despues,
         string_agg(g.n::text, ', ' ORDER BY g.n) FILTER (WHERE NOT g.por_problema) AS faltan,
         string_agg(g.n::text, ', ' ORDER BY g.n) FILTER (WHERE NOT g.por_frase) AS faltan_f
  FROM guarda g GROUP BY g.caso, g.con_guarda
),
curva AS (
  SELECT pa.n, pa.created_at, pa.con_memoria,
         (SELECT count(*) FROM nodos x WHERE x.pasada = pa.id) AS del_juez,
         (SELECT count(*) FROM crudos cr WHERE cr.pasada = pa.id AND NOT cr.del_juez) AS recordadas,
         (SELECT count(DISTINCT x.ident) FROM nodos x WHERE x.pasada = pa.id) AS presentes,
         (SELECT string_agg(r.rotulo, ', ' ORDER BY r.orden) FROM rotulos r WHERE r.primera_n = pa.n) AS lista_nuevas,
         (SELECT count(*) FROM rotulos r WHERE r.primera_n = pa.n) AS k_nuevas,
         (SELECT count(*) FROM rotulos r WHERE r.primera_n <= pa.n) AS acumuladas
  FROM pasadas pa WHERE pa.clase = 'sin editar'
),
por_dentro AS (   -- las pasadas con memoria: lo que publicó el pipeline, lo que hizo la memoria y cómo paró el juez de cada pareja
  SELECT pa.created_at, pa.clase,
         (SELECT count(*) FROM crudos cr WHERE cr.pasada = pa.id AND cr.del_juez) AS del_juez,
         (SELECT count(*) FROM crudos cr WHERE cr.pasada = pa.id AND NOT cr.del_juez) AS recordadas,
         coalesce(pa.pc->>'verificador.confirmados', '¿?') AS confirmados,
         'recordados ' || coalesce(pa.pc->>'memoria.recordados', '¿?') || ', reencontrados ' || coalesce(pa.pc->>'memoria.reencontrados', '¿?')
         || ', nuevos ' || coalesce(pa.pc->>'memoria.nuevos', '¿?') || ', quitados ' || coalesce(pa.pc->>'memoria.quitados_por_frase', '¿?')
         || ' + ' || coalesce(pa.pc->>'memoria.quitados_sin_candidato', '¿?') AS memoria,
         (SELECT string_agg(coalesce((SELECT d.name FROM public.documents d WHERE d.id::text = x.r->>'pareja'), '¿' || coalesce(x.r->>'pareja', 'sin pareja') || '?')
                            || ' ' || coalesce(x.r->>'motivoDeParada', '¿sin motivo?') || ' ' || coalesce(x.r->'tokens'->>'salida', '¿?'), ' · ' ORDER BY x.k)
          FROM jsonb_array_elements(CASE WHEN jsonb_typeof(pa.a->'llamadasAlModelo'->'peticiones') = 'array'
                                         THEN pa.a->'llamadasAlModelo'->'peticiones' ELSE '[]'::jsonb END) WITH ORDINALITY x(r, k)
          WHERE x.r->>'etapa' = 'juez') AS juez
  FROM pasadas pa WHERE pa.con_memoria
),
ultima AS (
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
control (orden, medida, ok) AS (
  SELECT 1, 'reloj de la base: ' || to_char(now() AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' Madrid', NULL::boolean
  UNION ALL SELECT 2, 'documentos: ' || p.analizado || ' ' || (SELECT count(*) FROM ana_docs) || coalesce((SELECT string_agg(' · ' || codigo || ' ' || cuantos, '' ORDER BY codigo)
            FROM docs_casos WHERE codigo <> p.analizado), '') || ' (uno de cada)',
            (SELECT count(*) FROM ana_docs) = 1 AND NOT EXISTS (SELECT 1 FROM docs_casos WHERE cuantos <> 1) FROM parametros p
  UNION ALL SELECT 3, 'casos de ' || p.analizado || ': ' || coalesce((SELECT string_agg(DISTINCT caso || CASE WHEN con_guarda THEN '' ELSE ' (informativo)' END, ', ') FROM casos), 'NINGUNO')
            || ' · frases ubicadas en su contexto: ' || (SELECT count(*) FROM casos WHERE ini > 0) || ' de ' || (SELECT count(*) FROM casos),
            EXISTS (SELECT 1 FROM casos) AND NOT EXISTS (SELECT 1 FROM casos WHERE coalesce(ini, 0) = 0) FROM parametros p
  UNION ALL SELECT 4, 'longitud SIN EDITAR: ' || coalesce((SELECT c || ' caracteres, en ' || n FROM sin_editar), 'ninguna') || ' de '
            || (SELECT count(*) FROM rapidos r, parametros p WHERE r.created_at >= p.desde) || ' pasadas desde el '
            || to_char(p.desde AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY') || ' · sin editar: ' || (SELECT count(*) FROM pasadas WHERE clase = 'sin editar')
            || ' (sin ellas no hay guarda, identidades ni curva)', NULL::boolean FROM parametros p
  UNION ALL SELECT 5, 'trozos del analizado en la generación activa: ' || count(*), count(*) > 0 FROM trozos WHERE doc = (SELECT id FROM ana)
  UNION ALL SELECT 6, 'la memoria: primera pasada con marcas ' || coalesce(to_char((SELECT t FROM corte) AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' Madrid', 'NINGUNA todavía')
            || ' · contradicciones recordadas que NO cuentan: ' || (SELECT count(*) FROM crudos WHERE NOT del_juez),
            (SELECT t FROM corte) IS NULL OR (SELECT count(*) FROM crudos WHERE NOT del_juez) > 0
  UNION ALL SELECT 7, 'marcas de memoria sin encontradaPorElJuez booleano (cuentan como recordadas): ' || count(*), count(*) = 0 FROM crudos WHERE rara
  UNION ALL SELECT 8, 'citas de las sin editar que no están enteras en ningún trozo · del analizado: '
            || (SELECT count(*) FROM nodos x WHERE NOT EXISTS (SELECT 1 FROM apariciones a WHERE a.id = x.id AND a.lado = 'n'))
            || ' · del candidato: ' || (SELECT count(*) FROM nodos x WHERE NOT EXISTS (SELECT 1 FROM apariciones a WHERE a.id = x.id AND a.lado = 'e'))
            || ' · contradicciones sin existingDocumentId (no entran): ' || (SELECT count(*) FROM crudos WHERE cand IS NULL), NULL::boolean
  UNION ALL SELECT 9, 'LA REGLA SABE JUNTAR Y SEPARAR · pares de citas distintas que junta el 40 %: ' || (SELECT count(*) FROM enlaces WHERE NOT exacta)
            || ' · pares que comparten texto en los dos lados y no llegan: '
            || (SELECT count(*) FROM comunes cn JOIN comunes ce ON ce.a = cn.a AND ce.b = cn.b AND ce.lado = 'e'
                JOIN citas ca ON ca.id = cn.a JOIN citas cb ON cb.id = cn.b
                WHERE cn.lado = 'n' AND cb.cand = ca.cand AND NOT EXISTS (SELECT 1 FROM enlaces e WHERE e.a = cn.a AND e.b = cn.b)), NULL::boolean
  UNION ALL SELECT 10, 'la ventana de la memoria: de las pasadas leídas, ' || (SELECT count(*) FROM pasadas WHERE reciente <= p.memoria)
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
  UNION ALL
  SELECT '1 · guarda', CASE WHEN g.con_guarda THEN 1 ELSE 2 END, row_number() OVER (ORDER BY NOT g.con_guarda, g.caso)::int,
         g.caso || CASE WHEN g.con_guarda THEN '' ELSE ' (informativo)' END
         || ' · POR PROBLEMA: antes de la memoria en ' || g.p_antes || ' de ' || g.antes || ', con la memoria en ' || g.p_despues || ' de ' || g.despues
         || ' · por frase: ' || g.f_antes || ' de ' || g.antes || ' y ' || g.f_despues || ' de ' || g.despues
         || CASE WHEN g.con_guarda AND g.faltan IS NOT NULL THEN ' · por problema falta en las pasadas ' || g.faltan ELSE '' END
         || CASE WHEN g.con_guarda AND g.faltan_f IS NOT NULL THEN ' · por frase falta en las pasadas ' || g.faltan_f ELSE '' END
  FROM guarda_t g
  UNION ALL
  SELECT '1 · guarda', 0, 0, CASE WHEN NOT EXISTS (SELECT 1 FROM pasadas WHERE clase = 'sin editar') THEN 'SIN LECTURA: ninguna pasada sin editar'
         WHEN NOT EXISTS (SELECT 1 FROM guarda_t WHERE con_guarda AND faltan IS NOT NULL) THEN 'LA GUARDA POR PROBLEMA SE CUMPLE: cada caso con guarda, en todas las sin editar'
         ELSE '⚠️ LA GUARDA POR PROBLEMA FALLA: ' || (SELECT string_agg(caso, ', ' ORDER BY caso) FROM guarda_t WHERE con_guarda AND faltan IS NOT NULL) || ' falta en alguna pasada sin editar' END
  UNION ALL
  SELECT '1 · guarda', 3, 0, 'la de esfuerzo alto, aparte: ' || coalesce((SELECT string_agg(to_char(pa.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM HH24:MI')
         || ' · ' || (SELECT count(*) FROM crudos cr WHERE cr.pasada = pa.id AND cr.del_juez) || ' del juez', ' | ') FROM pasadas pa WHERE pa.clase = 'esfuerzo alto'), 'ninguna')
  UNION ALL
  SELECT '2 · identidades', r.orden::int, 0,
         r.rotulo || coalesce(' [' || r.casos || ']', '') || ' · el juez la encontró en ' || r.en || ' pasadas sin editar y en ' || r.en_otras
         || ' otras · primera vez ' || to_char(r.primera AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' (' || r.primera_clase || ') · última '
         || to_char(r.ultima AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' · en la ventana de la memoria: ' || r.en_ventana
         || CASE WHEN r.ubicable THEN '' ELSE ' · sus citas NO están en los trozos de hoy' END || ' · ' || coalesce(r.documento, '¿?')
         || ' · «' || coalesce(r.titulo, '¿sin título?') || '» · analizado «' || coalesce(r.larga_n, '') || '» ↔ candidato «' || coalesce(r.larga_e, '') || '»'
  FROM rotulos r
  UNION ALL
  SELECT '3 · sin identidad', e.x::int, 0,
         'X' || e.x || coalesce(' [' || e.casos || ']', '') || ' · el juez la encontró en ' || e.en || ' pasadas · primera vez '
         || to_char(e.primera AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' (' || e.primera_clase || ') · última '
         || to_char(e.ultima AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' · en la ventana de la memoria: ' || e.en_ventana
         || CASE WHEN e.ubicable THEN '' ELSE ' · sus citas NO están en los trozos de hoy' END || ' · ' || coalesce(e.documento, '¿?')
         || ' · «' || coalesce(e.titulo, '¿sin título?') || '» · analizado «' || coalesce(e.cita_n, '') || '» ↔ candidato «' || coalesce(e.cita_e, '') || '»'
  FROM equis e
  UNION ALL SELECT '3 · sin identidad', 0, 0, 'ninguna' WHERE NOT EXISTS (SELECT 1 FROM equis)
  UNION ALL
  SELECT '4 · curva', c.n::int, 0,
         'pasada ' || c.n || ' · ' || to_char(c.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || CASE WHEN c.con_memoria THEN ' · con memoria' ELSE '' END
         || ' · del juez: ' || c.del_juez || ' contradicciones, ' || c.presentes || ' identidades, ' || c.k_nuevas || ' nuevas'
         || coalesce(' (' || c.lista_nuevas || ')', '') || ', ' || c.acumuladas || ' acumuladas · recordadas que no cuentan: ' || c.recordadas
  FROM curva c
  UNION ALL SELECT '4 · curva', 0, 0, 'ninguna pasada sin editar' WHERE NOT EXISTS (SELECT 1 FROM curva)
  UNION ALL
  SELECT '5 · con memoria, por dentro', (row_number() OVER (ORDER BY d.created_at))::int, 0,
         to_char(d.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' (' || d.clase || ') · el pipeline publicó ' || d.confirmados
         || ' (verificador.confirmados) · en la base: ' || d.del_juez || ' del juez y ' || d.recordadas || ' recordadas · memoria: ' || d.memoria
         || ' · juez: ' || coalesce(d.juez, 'sin peticiones en el registro')
  FROM por_dentro d
  UNION ALL SELECT '5 · con memoria, por dentro', 0, 0, 'ninguna pasada con memoria' WHERE NOT EXISTS (SELECT 1 FROM por_dentro)
  UNION ALL
  SELECT '6 · última pasada', 0, 0, 'la más reciente: ' || to_char(u.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' (' || u.clase || ') · '
         || count(*) || ' tarjetas · ' || count(*) FILTER (WHERE u.del_juez) || ' del juez · ' || count(*) FILTER (WHERE NOT u.del_juez) || ' recordadas'
  FROM ultima u GROUP BY u.created_at, u.clase
  UNION ALL
  SELECT '6 · última pasada', 1, u.i::int,
         'T' || u.i || ' · ' || CASE WHEN u.del_juez THEN 'del juez' ELSE 'recordada' || coalesce(' desde ' || u.conocida_desde, '') END
         || ' · ' || u.de_que || ' · «' || coalesce(u.titulo, '¿sin título?') || '»'
  FROM ultima u
  UNION ALL
  SELECT '7 · controles', orden, 0, medida || ' · ' || CASE WHEN ok IS NULL THEN 'NO APLICA' WHEN ok THEN 'OK' ELSE '⚠️⚠️ FALLA' END FROM control
) z
ORDER BY bloque, o1, o2;
