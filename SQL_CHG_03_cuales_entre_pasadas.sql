-- ============================================================================
-- SQL_CHG_03 · CUÁLES, NO CUÁNTOS: LOS HALLAZGOS DE LAS PASADAS CON LA MISMA ENTRADA — SÓLO LECTURA (02/12/2026)
-- ⏳ PENDIENTE DE EJECUTAR. La ejecuta el director desde GitHub y pega la salida a Code primero.
-- Sólo SELECT: no escribe, no borra, no cambia nada. Cero créditos, ningún modelo.
--
-- PARA QUÉ (arquitecto, 02/12, tercer paso del chequeo global): SQL_CHG_02 midió que nueve pasadas rápidas de NOR-10
-- contra CLI-12 con la MISMA huella del prompt (5734d0b9869a11a4) publican de 3 a 7 contradicciones. Eso dice CUÁNTOS.
-- Lo que decide si es un problema o ruido de borde es CUÁLES. Tres bloques, y el primero se lee solo:
--   1 · ¿APARECEN A, B Y C EN CADA PASADA? Una tabla caso × pasada (A, B, C y D). Las cinco primeras líneas de la
--       salida ya lo contestan.
--   2 · EL NÚCLEO Y EL BORDE de las contradicciones: cuántos hallazgos salen en todas las pasadas, en algunas y en una.
--   3 · Lo mismo para los SOLAPAMIENTOS, punto a punto.
--
-- EL CRITERIO DE CASO (bloque 1) ES EL DE SQL_34_06, SIN CAMBIOS: el congelado, que ya sirvió de control positivo
-- (reprodujo a SQL_34_05). Una pasada tiene un caso si publicó una contradicción con el candidato cuya cita del lado de
-- NOR-10 toca la FRASE DEL CASO dentro de su párrafo; las frases y los párrafos, copiados literales de SQL_34_06, con su
-- misma normalización. Una cita que toca la frase de DOS casos (en §2.4 conviven A y D) es DUDOSA en los dos y no cuenta
-- en ninguno. ⚠️ El titular dice cuántas celdas salen DUDOSAS: si son las de A, esa fila no contesta la pregunta de A, y
-- no se inventa aquí un discriminador entre A y D (arquitecto, 02/12: lo deciden ellos).
--
-- LA IDENTIDAD DE UN HALLAZGO ENTRE PASADAS (bloques 2 y 3), a dos niveles y los dos en la salida:
--   (a) EXACTA: las dos citas, iguales salvo los espacios. Es la identidad que usa el producto para reconocer un
--       hallazgo ya descartado (`huellaDeProsa`, lib/analysis/huella-hallazgo.ts, desde lib/analysis/descartes.ts), que
--       ni siquiera perdona los espacios. Una cita con una palabra de más ya es otro hallazgo.
--   (b) POR UBICACIÓN, UN PROXY DECLARADO: el trozo de la generación activa donde cae cada cita (el primero, si cae en el
--       solape de dos). ⚠️ EL NÚMERO DE TROZO ES UN ARTEFACTO DE LA INDEXACIÓN, NO LO QUE LEYÓ EL JUEZ: con
--       `pareja_entera` el juez lee los dos documentos enteros y los límites de trozo no existen para él; es un
--       localizador que ponemos nosotros. Junta dos citas distintas del mismo sitio, que es lo que se busca, y también
--       dos hallazgos distintos que caigan en el mismo par de trozos, que es su debilidad (se cuenta). Una cita que no
--       está entera en un solo trozo no se ubica y conserva su identidad exacta, así que (b) nunca separa lo que (a)
--       junta.
--   La LECTURA de la comparación, escrita en la salida, con el UMBRAL de abajo sobre «qué parte de lo publicado sale en
--   todas las pasadas»:
--     · (b) por debajo del umbral ................ FONDO: el juez encuentra cosas distintas.
--     · (b) por encima y (a) por debajo .......... PRESENTACIÓN: encuentra lo mismo y lo cita distinto (más leve).
--     · los dos por encima ....................... ESTABLE: lo mismo y citado igual.
--   ⚠️ EL UMBRAL ES UNA DEFINICIÓN, NO UNA MEDIDA: lo propone Code y lo decide el director. Los dos porcentajes salen
--   siempre al lado, para que se pueda leer con otro.
--   Descartado `topic`: lo redacta el modelo en cada pasada y no sirve ni de proxy.
-- Una tarjeta de solapamiento SIN `puntos` no tiene citas: no se identifica, se cuenta aparte y no entra en la lectura.
--
-- LAS PASADAS: los análisis RÁPIDOS de NOR-10 cuyo juicio de la pareja con CLI-12 lleva la huella del prompt de abajo
-- (`lecturaDeLasParejas[].huellaDelPrompt`). Misma huella = el juez recibió exactamente el mismo texto.
-- ✅ PROBADA EN PGLITE (claude/arneses/chg/sql-chg-03-cuales.test.ts, 6 tests: las tres lecturas con el umbral movido, la
-- dudosa, lo sin ubicar, el solape, la tarjeta sin puntos y los señuelos) y con sus mutantes
-- (claude/arneses/chg/mutantes-sql-chg-03.ts, 28 de 28 rojos). CON DATOS REALES NO SE HA EJECUTADO.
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
         'NOR-10'::text AS analizado,               -- ← el documento ANALIZADO (prefijo); los casos A, B, C y D son suyos
         'CLI-12'::text AS candidato,               -- ← el CANDIDATO (prefijo)
         '5734d0b9869a11a4'::text AS huella,        -- ← la HUELLA DEL PROMPT de las pasadas (SQL_CHG_02, detalle del 02/12)
         9 AS esperado,                             -- ← cuántas pasadas tienen que salir (las nueve del 02/12, 11:27 a 11:50)
         0.75::numeric AS umbral                    -- ← UMBRAL de la lectura: parte de lo publicado que sale en TODAS (propuesto)
),
cand_docs AS (   -- el candidato por su prefijo, con la guarda del dígito (CLI-1 no coge CLI-12)
  SELECT d.id::text AS id, d.active_generation
  FROM public.documents d, parametros p
  WHERE d.org_id::text = p.org AND d.name ~ ('^' || p.candidato || '([^0-9]|$)')
),
cand AS (SELECT CASE WHEN count(*) = 1 THEN min(id) END AS id FROM cand_docs),
pasadas AS (   -- los rápidos del analizado con ESA huella en su pareja con el candidato
  SELECT ar.id, ar.created_at, ar.document_id::text AS doc, ar.analysis AS a,
         row_number() OVER (ORDER BY ar.created_at, ar.id) AS n
  FROM public.analysis_results ar, parametros p, cand c
  WHERE ar.org_id::text = p.org AND ar.analysis_type = 'quick'
    AND ar.document_name ~ ('^' || p.analizado || '([^0-9]|$)')
    AND ar.analysis->'lecturaDeLasParejas' @> jsonb_build_array(jsonb_build_object('documentId', c.id, 'huellaDelPrompt', p.huella))
),
total AS (SELECT count(*) AS n FROM pasadas),
trozos AS (   -- los trozos de la GENERACIÓN ACTIVA del analizado y del candidato, normalizados como en SQL_CHG_01
  SELECT d.id::text AS doc, ch.chunk_index,
         translate(lower(regexp_replace(replace(coalesce(ch.text, ''), chr(160), ' '), '\s+', ' ', 'g')), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun') AS t
  FROM public.documents d JOIN public.document_chunks ch ON ch.document_id = d.id AND ch.generation = d.active_generation
  WHERE d.id::text IN (SELECT doc FROM pasadas UNION SELECT id FROM cand)
),
-- ── LO PUBLICADO CONTRA EL CANDIDATO, por pasada: las contradicciones y los puntos de solapamiento ──
crudos AS (
  SELECT pa.n, pa.doc, 'contradiccion'::text AS tipo, x.i, x.d->>'newDocSays' AS cita_n, x.d->>'existingDocSays' AS cita_e, false AS sin_puntos
  FROM pasadas pa CROSS JOIN cand c
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(pa.a->'discrepancies') = 'array' THEN pa.a->'discrepancies' ELSE '[]'::jsonb END)
       WITH ORDINALITY x(d, i)
  WHERE x.d->>'existingDocumentId' = c.id
  UNION ALL
  SELECT pa.n, pa.doc, 'solapamiento', o.i * 1000 + coalesce(pu.j, 0), pu.p->>'citaNuevo', pu.p->>'citaExistente', jsonb_typeof(o.t->'puntos') IS DISTINCT FROM 'array'
  FROM pasadas pa CROSS JOIN cand c
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(pa.a->'overlaps') = 'array' THEN pa.a->'overlaps' ELSE '[]'::jsonb END)
       WITH ORDINALITY o(t, i)
  LEFT JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(o.t->'puntos') = 'array' THEN o.t->'puntos' END)
       WITH ORDINALITY pu(p, j) ON true
  WHERE o.t->>'existingDocumentId' = c.id AND (pu.p IS NOT NULL OR jsonb_typeof(o.t->'puntos') IS DISTINCT FROM 'array')
),
hallazgos AS (   -- cada hallazgo con sus dos identidades; las tarjetas sin puntos se quedan fuera (no tienen citas)
  SELECT cr.n, cr.tipo, cr.i, cr.cita_n,
         jsonb_build_array(btrim(regexp_replace(replace(coalesce(cr.cita_n, ''), chr(160), ' '), '\s+', ' ', 'g')),
                           btrim(regexp_replace(replace(coalesce(cr.cita_e, ''), chr(160), ' '), '\s+', ' ', 'g')))::text AS clave_a,
         un.trozo AS trozo_n, un.veces AS veces_n, ue.trozo AS trozo_e, ue.veces AS veces_e
  FROM crudos cr CROSS JOIN cand c
  CROSS JOIN LATERAL (SELECT translate(lower(regexp_replace(replace(coalesce(cr.cita_n, ''), chr(160), ' '), '\s+', ' ', 'g')), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun') AS q) nn
  CROSS JOIN LATERAL (SELECT translate(lower(regexp_replace(replace(coalesce(cr.cita_e, ''), chr(160), ' '), '\s+', ' ', 'g')), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun') AS q) ne
  CROSS JOIN LATERAL (SELECT min(t.chunk_index) AS trozo, count(*) AS veces FROM trozos t
                      WHERE t.doc = cr.doc AND btrim(nn.q) <> '' AND strpos(t.t, btrim(nn.q)) > 0) un
  CROSS JOIN LATERAL (SELECT min(t.chunk_index) AS trozo, count(*) AS veces FROM trozos t
                      WHERE t.doc = c.id AND btrim(ne.q) <> '' AND strpos(t.t, btrim(ne.q)) > 0) ue
  WHERE NOT cr.sin_puntos
),
con_claves AS (
  SELECT h.*, (h.trozo_n IS NOT NULL AND h.trozo_e IS NOT NULL) AS ubicado,
         CASE WHEN h.trozo_n IS NOT NULL AND h.trozo_e IS NOT NULL THEN 'trozos ' || h.trozo_n || ' ↔ ' || h.trozo_e
              ELSE 'sin ubicar · ' || h.clave_a END AS clave_b
  FROM hallazgos h
),
-- ── EL CRITERIO DE CASO, COPIADO DE SQL_34_06 SIN CAMBIOS (sus frases, sus párrafos y su normalización) ──
casos AS (
  SELECT v.caso, v.orden, k.p, position(f.f IN k.p) AS ini, position(f.f IN k.p) + length(f.f) - 1 AS fin
  FROM (VALUES
    ('A', 1, 'El responsable último del cumplimiento de este protocolo en cada centro es el Director Clínico de la clínica correspondiente. Es el Director Clínico quien debe asegurar que existen los recursos materiales y humanos necesarios para ejecutar cada etapa del ciclo de esterilización conforme a lo aquí descrito, quien autoriza cualquier excepción documentada al procedimiento y quien responde ante Dirección de Operaciones en caso de incidencia grave relacionada con la esterilización del instrumental.', 'El responsable último del cumplimiento de este protocolo en cada centro es el Director Clínico de la clínica correspondiente.'),
    ('A', 1, 'Cada clínica cuenta con un Coordinador de Calidad, figura que puede recaer en el propio Director Clínico o en otro profesional designado por él, encargado de supervisar el cumplimiento documental del protocolo: mantener actualizados los registros, preparar la documentación para auditorías internas y externas, y proponer mejoras al protocolo basadas en la experiencia diaria del centro. El Coordinador de Calidad no sustituye al Director Clínico en la responsabilidad última descrita en el apartado 2.1, sino que actúa como apoyo operativo directo.', 'El Coordinador de Calidad no sustituye al Director Clínico en la responsabilidad última descrita en el apartado 2.1, sino que actúa como apoyo operativo directo.'),
    ('B', 2, 'El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora, mediante indicador biológico con esporas de Geobacillus stearothermophilus introducido en el punto de peor penetración de vapor de la cámara (habitualmente el centro geométrico de la carga más densa del día). El indicador se incuba durante el tiempo indicado por el fabricante del lector biológico y el resultado se registra en RG-11 antes de dar por válidas las cargas procesadas ese día.', 'El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora, mediante indicador biológico con esporas de Geobacillus stearothermophilus introducido en el punto de peor penetración de vapor de la cámara (habitualmente el centro geométrico de la carga más densa del día).'),
    ('C', 3, 'El instrumental esterilizado y envasado en bolsa mixta papel-plástico mantiene su esterilidad durante un máximo de 6 meses desde la fecha de esterilización impresa en la etiqueta, transcurridos los cuales el paquete debe reesterilizarse aunque el envase permanezca íntegro y no se haya abierto en ningún momento. Este límite se debe al deterioro progresivo de la barrera de papel frente a la humedad ambiental incluso en condiciones correctas de almacenaje, no a una pérdida instantánea de esterilidad al día siguiente del plazo.', 'El instrumental esterilizado y envasado en bolsa mixta papel-plástico mantiene su esterilidad durante un máximo de 6 meses desde la fecha de esterilización impresa en la etiqueta, transcurridos los cuales el paquete debe reesterilizarse aunque el envase permanezca íntegro y no se haya abierto en ningún momento.'),
    ('D', 4, 'Cada clínica cuenta con un Coordinador de Calidad, figura que puede recaer en el propio Director Clínico o en otro profesional designado por él, encargado de supervisar el cumplimiento documental del protocolo: mantener actualizados los registros, preparar la documentación para auditorías internas y externas, y proponer mejoras al protocolo basadas en la experiencia diaria del centro. El Coordinador de Calidad no sustituye al Director Clínico en la responsabilidad última descrita en el apartado 2.1, sino que actúa como apoyo operativo directo.', 'Cada clínica cuenta con un Coordinador de Calidad, figura que puede recaer en el propio Director Clínico o en otro profesional designado por él, encargado de supervisar el cumplimiento documental del protocolo: mantener actualizados los registros, preparar la documentación para auditorías internas y externas, y proponer mejoras al protocolo basadas en la experiencia diaria del centro.')
  ) v(caso, orden, parrafo, frase)
  CROSS JOIN LATERAL (SELECT translate(lower(regexp_replace(v.parrafo, '\s+', ' ', 'g')), 'áéíóúü', 'aeiouu') AS p) k
  CROSS JOIN LATERAL (SELECT translate(lower(regexp_replace(v.frase, '\s+', ' ', 'g')), 'áéíóúü', 'aeiouu') AS f) f
),
contras_norm AS (   -- las contradicciones, con la cita del analizado normalizada como en SQL_34_06
  SELECT h.n, h.i, translate(lower(regexp_replace(coalesce(h.cita_n, ''), '\s+', ' ', 'g')), 'áéíóúü', 'aeiouu') AS nn
  FROM con_claves h WHERE h.tipo = 'contradiccion'
),
toques AS (   -- SQL_34_06: la cita está en el párrafo y su tramo toca la frase del caso
  SELECT DISTINCT cn.n, cn.i, c.caso
  FROM contras_norm cn JOIN casos c
    ON length(cn.nn) >= 20 AND position(cn.nn IN c.p) > 0
   AND position(cn.nn IN c.p) <= c.fin AND position(cn.nn IN c.p) + length(cn.nn) - 1 >= c.ini
),
encontrados AS (   -- el hallazgo, su caso, y DUDOSO si toca la frase de más de un caso
  SELECT t.n, t.i, t.caso, (SELECT count(DISTINCT t2.caso) FROM toques t2 WHERE t2.n = t.n AND t2.i = t.i) > 1 AS dudoso
  FROM toques t
),
por_caso AS (   -- cada caso en cada pasada: sí, dudosa o no
  SELECT pa.n, c.caso, c.orden,
         CASE WHEN EXISTS (SELECT 1 FROM encontrados e WHERE e.n = pa.n AND e.caso = c.caso AND NOT e.dudoso) THEN 'sí'
              WHEN EXISTS (SELECT 1 FROM encontrados e WHERE e.n = pa.n AND e.caso = c.caso AND e.dudoso) THEN 'dudosa'
              ELSE 'no' END AS estado
  FROM pasadas pa CROSS JOIN (SELECT DISTINCT caso, orden FROM casos) c
),
fila_caso AS (
  SELECT caso, orden, count(*) FILTER (WHERE estado = 'sí') AS si, count(*) FILTER (WHERE estado = 'dudosa') AS dudosas,
         count(*) FILTER (WHERE estado = 'no') AS no,
         string_agg(n || ' ' || estado, ' · ' ORDER BY n) AS celdas
  FROM por_caso GROUP BY caso, orden
),
-- ── EL NÚCLEO Y EL BORDE, por tipo y por nivel de identidad ──
identidades AS (
  SELECT tipo, 'a' AS nivel, clave_a AS clave, count(DISTINCT n) AS en, count(*) AS publicados,
         (count(*) > count(DISTINCT n)) AS repetida
  FROM con_claves GROUP BY tipo, clave_a
  UNION ALL
  SELECT tipo, 'b', clave_b, count(DISTINCT n), count(*), (count(*) > count(DISTINCT n))
  FROM con_claves GROUP BY tipo, clave_b
),
niveles AS (
  SELECT tp.tipo, nv.nivel,
         count(i.clave) AS identidades,
         coalesce(sum(i.publicados), 0) AS publicados,
         count(i.clave) FILTER (WHERE i.en = t.n) AS en_todas,
         coalesce(sum(i.publicados) FILTER (WHERE i.en = t.n), 0) AS pub_en_todas,
         count(i.clave) FILTER (WHERE i.en <> t.n AND i.en > 1) AS en_algunas,
         count(i.clave) FILTER (WHERE i.en <> t.n AND i.en = 1) AS en_una,
         count(i.clave) FILTER (WHERE i.repetida) AS repetidas
  FROM (VALUES ('contradiccion'), ('solapamiento')) tp(tipo)
  CROSS JOIN (VALUES ('a'), ('b')) nv(nivel)
  CROSS JOIN total t
  LEFT JOIN identidades i ON i.tipo = tp.tipo AND i.nivel = nv.nivel
  GROUP BY tp.tipo, nv.nivel, t.n
),
lectura AS (   -- la comparación de (a) y (b), escrita
  SELECT a.tipo, a.publicados,
         round(100.0 * a.pub_en_todas / nullif(a.publicados, 0)) AS pa,
         round(100.0 * b.pub_en_todas / nullif(b.publicados, 0)) AS pb,
         CASE WHEN t.n < 2 THEN 'SIN LECTURA: con menos de dos pasadas no hay nada que comparar.'
              WHEN a.publicados = 0 THEN 'SIN LECTURA: ninguna pasada publicó nada de este tipo contra el candidato.'
              WHEN b.pub_en_todas < p.umbral * b.publicados
                THEN 'FONDO: incluso por ubicación, la parte de lo publicado que sale en todas las pasadas está por debajo del umbral. El juez encuentra cosas distintas.'
              WHEN a.pub_en_todas < p.umbral * a.publicados
                THEN 'PRESENTACIÓN: por ubicación lo publicado sale en todas las pasadas, pero con las citas exactas no. El juez encuentra lo mismo y lo cita distinto (más leve que el fondo).'
              ELSE 'ESTABLE: lo publicado sale en todas las pasadas, y con las mismas citas.' END AS texto
  FROM niveles a JOIN niveles b ON b.tipo = a.tipo AND b.nivel = 'b'
  CROSS JOIN total t CROSS JOIN parametros p
  WHERE a.nivel = 'a'
),
sin_puntos AS (SELECT count(*) AS k FROM crudos WHERE sin_puntos),
ubicacion AS (
  SELECT tipo, count(*) FILTER (WHERE NOT ubicado) AS sin_ubicar,
         count(*) FILTER (WHERE veces_n > 1 OR veces_e > 1) AS en_solape
  FROM con_claves GROUP BY tipo
),
lista_b AS (   -- cada identidad por ubicación, con su presencia, sus casos (sólo contradicciones) y una muestra de la cita
  -- publicados por (pasada, hallazgo) y no count(*): un hallazgo DUDOSO toca dos casos y la unión lo duplica
  SELECT h.tipo, h.clave_b, count(DISTINCT h.n) AS en, count(DISTINCT (h.n, h.i)) AS publicados,
         string_agg(DISTINCT e.caso || CASE WHEN e.dudoso THEN ' dudosa' ELSE '' END, ', ' ORDER BY e.caso || CASE WHEN e.dudoso THEN ' dudosa' ELSE '' END) AS casos,
         -- la del PRIMER hallazgo (pasada, posición), no min(): el orden de un texto depende de la intercalación de la base
         left((array_agg(btrim(regexp_replace(replace(coalesce(h.cita_n, ''), chr(160), ' '), '\s+', ' ', 'g')) ORDER BY h.n, h.i))[1], 90) AS muestra
  FROM con_claves h LEFT JOIN encontrados e ON e.n = h.n AND e.i = h.i AND h.tipo = 'contradiccion'
  GROUP BY h.tipo, h.clave_b
),
control (orden, medida, ok) AS (
  SELECT 1, 'reloj de la base: ' || to_char(now() AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' Madrid', NULL::boolean
  UNION ALL
  SELECT 2, 'documentos ' || p.candidato || ' en la organización: ' || (SELECT count(*) FROM cand_docs) || ' (tiene que ser uno)',
         (SELECT count(*) FROM cand_docs) = 1
  FROM parametros p
  UNION ALL
  SELECT 3, 'pasadas leídas: ' || (SELECT n FROM total) || ' · esperadas: ' || p.esperado, (SELECT n FROM total) = p.esperado
  FROM parametros p
  UNION ALL
  SELECT 4, 'ids del analizado en esas pasadas: ' || (SELECT count(DISTINCT doc) FROM pasadas) || ' (tiene que ser uno)',
         (SELECT count(DISTINCT doc) FROM pasadas) = 1
  UNION ALL
  SELECT 5, 'trozos en la generación activa · del analizado: ' || (SELECT count(*) FROM trozos WHERE doc IN (SELECT doc FROM pasadas))
            || ' · del candidato: ' || (SELECT count(*) FROM trozos WHERE doc = (SELECT id FROM cand)),
         (SELECT count(*) FROM trozos WHERE doc IN (SELECT doc FROM pasadas)) > 0 AND (SELECT count(*) FROM trozos WHERE doc = (SELECT id FROM cand)) > 0
  UNION ALL
  SELECT 6, 'frases de los casos dentro de su párrafo: ' || (SELECT count(*) FROM casos WHERE ini > 0) || ' de ' || (SELECT count(*) FROM casos),
         (SELECT count(*) FROM casos WHERE ini <= 0) = 0
),
falla AS (SELECT coalesce(bool_or(NOT ok), false) AS alguna FROM control)

SELECT bloque, o1, o2, texto FROM (
  -- ── 0 · EL TITULAR: las cinco primeras líneas contestan ya si A, B y C salen en todas ──
  SELECT '0 · titular' AS bloque, 0 AS o1, 0 AS o2, (SELECT linea FROM organizacion_leida) AS texto
  UNION ALL
  SELECT '0 · titular', 1, 0,
         CASE WHEN f.alguna THEN '⚠️⚠️ UN CONTROL FALLA (bloque 4): LO QUE SIGUE NO ES UN RESULTADO · ' ELSE '' END
         || '¿A, B Y C EN TODAS? en ' || t.n || ' pasadas con la misma entrada · '
         || coalesce((SELECT string_agg(caso || ' sale en ' || si || ' de ' || t.n || CASE WHEN dudosas > 0 THEN ' (+' || dudosas || ' dudosa' || CASE WHEN dudosas > 1 THEN 's' ELSE '' END || ')' ELSE '' END
                               || CASE WHEN caso = 'D' THEN ' (no sembrada, sin guarda)' ELSE '' END, ' · ' ORDER BY orden) FROM fila_caso),
                     '⚠️ NINGUNA PASADA: no hay nada que contestar')
  FROM falla f, total t
  UNION ALL
  SELECT '0 · titular', 2, 0,
         'celdas DUDOSAS: ' || coalesce((SELECT sum(dudosas) FROM fila_caso), 0) || ' de ' || (4 * t.n)
         || coalesce(' · ⚠️ ' || (SELECT string_agg(caso || ' dudosa en ' || dudosas, ', ' ORDER BY orden) FROM fila_caso WHERE dudosas > 0)
                     || ': en esas celdas la cita toca a la vez la frase de A y la de D (§2.4) y esta tabla NO contesta si salió ese caso.'
                     || ' No hay discriminador entre A y D: lo deciden el arquitecto y el director.', ' · ninguna: la tabla contesta entera.')
  FROM total t
  UNION ALL
  SELECT '0 · titular', 3, 0,
         'las pasadas: los rápidos de ' || p.analizado || ' cuyo juicio con ' || p.candidato || ' lleva la huella del prompt ' || p.huella
         || ' (el juez recibió exactamente el mismo texto) · ' || t.n || ' de ' || p.esperado || ' esperadas'
         || coalesce(' · del ' || to_char((SELECT min(created_at) FROM pasadas) AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI')
                     || ' al ' || to_char((SELECT max(created_at) FROM pasadas) AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' Madrid', '')
  FROM parametros p, total t
  UNION ALL
  SELECT '0 · titular', 4, 0,
         'CÓMO SE LEE el bloque 1: el criterio de SQL_34_06 sin cambios. Un caso sale en una pasada si publicó una contradicción con el candidato'
         || ' cuya cita del lado del analizado toca la frase del caso dentro de su párrafo; si toca la de dos casos, es DUDOSA y no cuenta en ninguno.'

  -- ── 1 · LOS CASOS, pasada a pasada ──
  UNION ALL
  SELECT '1 · casos', orden, 0, caso || ' · ' || celdas || ' · sale ' || si || ' · dudosa ' || dudosas || ' · no ' || no
  FROM fila_caso

  -- ── 2 y 3 · EL NÚCLEO Y EL BORDE ──
  UNION ALL
  SELECT CASE tp.tipo WHEN 'contradiccion' THEN '2 · contradicciones' ELSE '3 · solapamientos' END, 0, 0,
         'CÓMO SE LEE: (a) EXACTA, las dos citas iguales salvo los espacios: la identidad del producto al descartar (huellaDeProsa); una'
         || ' palabra de más ya es otro hallazgo. (b) POR UBICACIÓN, UN PROXY: el trozo donde cae cada cita en la generación activa.'
         || ' ⚠️ El número de trozo es un artefacto de la indexación, no lo que leyó el juez: con pareja_entera el juez lee los documentos'
         || ' enteros y los límites de trozo no existen para él; es un localizador que ponemos nosotros. Junta citas distintas del mismo'
         || ' sitio y también hallazgos distintos del mismo par de trozos (las identidades con dos en una misma pasada lo delatan). Una cita'
         || ' que no cabe en un solo trozo conserva su identidad exacta.'
         || CASE WHEN tp.tipo = 'solapamiento' THEN ' Los solapamientos se cuentan punto a punto.' ELSE '' END
  FROM (VALUES ('contradiccion'), ('solapamiento')) tp(tipo)
  UNION ALL
  SELECT CASE nv.tipo WHEN 'contradiccion' THEN '2 · contradicciones' ELSE '3 · solapamientos' END,
         CASE nv.nivel WHEN 'a' THEN 1 ELSE 2 END, 0,
         CASE nv.nivel WHEN 'a' THEN '(a) exacta' ELSE '(b) por ubicación' END || ': ' || nv.publicados || ' publicados en ' || t.n
         || ' pasadas · ' || nv.identidades || ' distintos · EN TODAS: ' || nv.en_todas || ' (' || nv.pub_en_todas || ' de lo publicado, '
         || coalesce(round(100.0 * nv.pub_en_todas / nullif(nv.publicados, 0)) || ' %', '—') || ') · en algunas: ' || nv.en_algunas
         || ' · en una sola: ' || nv.en_una
         || CASE WHEN nv.nivel = 'b' THEN ' · sin ubicar: ' || coalesce(u.sin_ubicar, 0) || ' · en el solape de dos trozos: ' || coalesce(u.en_solape, 0)
                                         || ' · con dos o más en una misma pasada: ' || nv.repetidas
                 ELSE '' END
  FROM niveles nv CROSS JOIN total t LEFT JOIN ubicacion u ON u.tipo = nv.tipo
  UNION ALL
  SELECT CASE l.tipo WHEN 'contradiccion' THEN '2 · contradicciones' ELSE '3 · solapamientos' END, 3, 0,
         'LECTURA: ' || l.texto || ' En todas: (a) ' || coalesce(l.pa || ' %', '—') || ' · (b) ' || coalesce(l.pb || ' %', '—')
         || ' · umbral ' || round(100 * p.umbral) || ' % (propuesto por Code; lo decide el director)'
  FROM lectura l, parametros p
  UNION ALL
  SELECT '3 · solapamientos', 4, 0,
         'tarjetas sin puntos: ' || k || CASE WHEN k > 0 THEN ' (no tienen citas: no se identifican y no entran en la cuenta)' ELSE '' END
  FROM sin_puntos
  UNION ALL
  SELECT CASE lb.tipo WHEN 'contradiccion' THEN '2 · contradicciones' ELSE '3 · solapamientos' END,
         10, (row_number() OVER (PARTITION BY lb.tipo ORDER BY lb.en DESC, lb.clave_b))::int,
         CASE WHEN lb.clave_b LIKE 'sin ubicar%' THEN 'sin ubicar' ELSE lb.clave_b END || ' · en ' || lb.en || ' de ' || t.n || ' · ' || lb.publicados || ' publicado' || CASE WHEN lb.publicados > 1 THEN 's' ELSE '' END
         || coalesce(' · casos: ' || lb.casos, '') || ' · «' || coalesce(lb.muestra, '') || '…»'
  FROM lista_b lb CROSS JOIN total t

  -- ── 4 · LOS CONTROLES ──
  UNION ALL
  SELECT '4 · controles', orden, 0, medida || ' · ' || CASE WHEN ok IS NULL THEN 'NO APLICA' WHEN ok THEN 'OK' ELSE '⚠️⚠️ FALLA' END
  FROM control
) z
ORDER BY bloque, o1, o2;   -- '0 · titular' va primero, y en él la organización leída (o1 = 0)
