-- ============================================================================
-- SQL_CHG_03 · CUÁLES, NO CUÁNTOS: LOS HALLAZGOS DE LAS PASADAS CON LA MISMA ENTRADA — SÓLO LECTURA (02/12/2026)
-- ✅ EJECUTADA por el director el 02/12/2026 (reloj de la base: 13:59 Madrid). La salida, literal, en
-- claude/Predicciones_34_Conflicto_Normativo.md, «SALIDA DE SQL_CHG_03»: A, B y C en 9 de 9, SÍ.
-- Sólo SELECT: no escribe, no borra, no cambia nada. Cero créditos, ningún modelo.
--
-- PARA QUÉ (arquitecto, 02/12, tercer paso del chequeo global): SQL_CHG_02 midió que nueve pasadas rápidas de NOR-10
-- contra CLI-12 con la MISMA huella del prompt (5734d0b9869a11a4) publican de 3 a 7 contradicciones. Eso dice CUÁNTOS.
-- Lo que decide si es un problema o ruido de borde es CUÁLES. TRES PREGUNTAS, que no se mezclan (arquitecto, 02/12):
--   1 · ¿ES FIABLE EL NÚCLEO? ¿Salen A, B y C en TODAS las pasadas? SÍ o NO, con el umbral ya archivado: el 100 %
--       (F-130: «A, B y C, con guarda: si bajan del 100 %, es regresión»). Es la promesa al cliente. Tres valores, y
--       todo caso cae en uno: SÍ (las tres en todas), NO (alguna falta en alguna pasada) y NO CONTESTA (ninguna falta,
--       pero hay celdas DUDOSAS). D sale en la tabla y no entra en el veredicto: no tiene guarda.
--   2 · ¿CUÁNTA BASURA PUBLICA? Qué parte de lo publicado sale en una o dos pasadas. No es fiabilidad: es ruido, y se
--       arregla subiendo el nivel para publicar. SIN VEREDICTO: el reparto por número de pasadas.
--   3 · ¿VARÍA LO QUE ENCUENTRA O CÓMO LO CITA? La comparación entre (a) y (b), abajo. Da un veredicto SIN UMBRAL.
-- El bloque 1 (la tabla caso × pasada) va primero y las cinco primeras líneas de la salida ya contestan la pregunta 1.
-- Los bloques 2 (contradicciones) y 3 (solapamientos, punto a punto) contestan las preguntas 2 y 3.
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
--   LA PREGUNTA 3, SIN UMBRAL. Como (b) nunca separa lo que (a) junta, lo publicado se parte EXACTAMENTE en tres:
--     · IGUAL EN TODAS ............ su identidad exacta (a) sale en todas las pasadas;
--     · CITADO DISTINTO ........... su ubicación (b) sale en todas, pero no su cita exacta: varía CÓMO LO CITA;
--     · NO SALE EN TODAS .......... ni su ubicación sale en todas: varía LO QUE ENCUENTRA.
--   El veredicto dice CUÁNTO varía y QUÉ varía más, sin parámetro: «VARÍA EL 83 % DE LO PUBLICADO, Y SOBRE TODO LO QUE
--   ENCUENTRA» (o «CÓMO LO CITA», o «A PARTES IGUALES»), donde el porcentaje es citado + encuentra sobre lo publicado; o
--   «NO VARÍA» si las dos son cero. La magnitud va en la frase para que se sostenga sola (arquitecto, 02/12): sin ella,
--   un 95 % igual con un 3 % citado distinto se leería «varía sobre todo cómo lo cita». Las cifras salen al lado.
--   (Hasta la versión anterior de esta consulta, el 02/12, la lectura llevaba un umbral del 75 % propuesto por Code. Se
--   retira: el arquitecto separa la fiabilidad —umbral 100 %, el archivado, sólo para A, B y C— del ruido, que va sin
--   veredicto, y de esta comparación, que no lo necesita.)
--   Descartado `topic`: lo redacta el modelo en cada pasada y no sirve ni de proxy.
-- Una tarjeta de solapamiento SIN `puntos` no tiene citas: no se identifica, se cuenta aparte y no entra en la lectura.
--
-- ⚠️ 04/12/2026: EL ESFUERZO, PARÁMETRO NUEVO (arquitecto). La huella del prompt no cambia con el esfuerzo, así que las pasadas
-- se separan por el esfuerzo de su juez en el registro por llamada (`parametros.esfuerzo`); el titular dice siempre qué
-- esfuerzo y qué fechas lee, y cuántas deja fuera con la misma huella. Con 'medium' lee lo mismo que la versión ejecutada
-- arriba: las nueve llevaban 'medium' (SQL_CHG_04, ejecutada). 
-- LAS PASADAS: los análisis RÁPIDOS de NOR-10 cuyo juicio de la pareja con CLI-12 lleva la huella del prompt de abajo
-- (`lecturaDeLasParejas[].huellaDelPrompt`). Misma huella = el juez recibió exactamente el mismo texto.
-- ✅ PROBADA EN PGLITE (claude/arneses/chg/sql-chg-03-cuales.test.ts, 8 tests —el octavo, el esfuerzo, del 04/12—: los tres valores del veredicto —con D
-- dudosa fuera de él—, las cuatro lecturas de la pregunta 3 con su magnitud —y mucho igual con poca variación, que no se
-- lee como si variara mucho—, el reparto del ruido, la dudosa, lo sin ubicar, el solape, la tarjeta sin puntos y los
-- señuelos) y con sus mutantes (claude/arneses/chg/mutantes-sql-chg-03.ts, 43 de 43 rojos).
-- Con datos reales, ejecutada el 02/12 (arriba), con la versión sin el parámetro del esfuerzo.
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
         'medium'::text AS esfuerzo,                -- ← el ESFUERZO del juez de las pasadas: 'medium' o 'high' (04/12)
         9 AS esperado                              -- ← cuántas pasadas tienen que salir (las nueve del 02/12, 11:27 a 11:50)
),
cand_docs AS (   -- el candidato por su prefijo, con la guarda del dígito (CLI-1 no coge CLI-12)
  SELECT d.id::text AS id, d.active_generation
  FROM public.documents d, parametros p
  WHERE d.org_id::text = p.org AND d.name ~ ('^' || p.candidato || '([^0-9]|$)')
),
cand AS (SELECT CASE WHEN count(*) = 1 THEN min(id) END AS id FROM cand_docs),
con_huella AS (   -- los rápidos del analizado con ESA huella en su pareja con el candidato, y el esfuerzo de su juez
  SELECT ar.id, ar.created_at, ar.document_id::text AS doc, ar.analysis AS a,
         -- 04/12: la huella no cambia con el esfuerzo (sólo cambia output_config), así que el esfuerzo se lee aparte: el de
         -- las peticiones del juez en el registro por llamada. Dos esfuerzos distintos en una pasada no casan con ninguno;
         -- sin registro, NULL, que no casa con ninguno y se cuenta en «LO QUE SE LEE».
         (SELECT string_agg(DISTINCT x.r->'parametros'->>'esfuerzo', ', ')
          FROM jsonb_array_elements(CASE WHEN jsonb_typeof(ar.analysis->'llamadasAlModelo'->'peticiones') = 'array'
                                         THEN ar.analysis->'llamadasAlModelo'->'peticiones' ELSE '[]'::jsonb END) x(r)
          WHERE x.r->>'etapa' = 'juez') AS esfuerzo
  FROM public.analysis_results ar, parametros p, cand c
  WHERE ar.org_id::text = p.org AND ar.analysis_type = 'quick'
    AND ar.document_name ~ ('^' || p.analizado || '([^0-9]|$)')
    AND ar.analysis->'lecturaDeLasParejas' @> jsonb_build_array(jsonb_build_object('documentId', c.id, 'huellaDelPrompt', p.huella))
),
pasadas AS (   -- las de ESE esfuerzo, numeradas por su orden
  SELECT h.id, h.created_at, h.doc, h.a, row_number() OVER (ORDER BY h.created_at, h.id) AS n
  FROM con_huella h, parametros p
  WHERE h.esfuerzo = p.esfuerzo
),
lo_que_se_lee AS (   -- 04/12: el titular dice SIEMPRE qué esfuerzo y qué fechas lee, y qué deja fuera con la misma huella
  SELECT 'LO QUE SE LEE: el juez con esfuerzo «' || p.esfuerzo || '» · ' || count(pa.id) || CASE WHEN count(pa.id) = 1 THEN ' pasada' ELSE ' pasadas' END
         || coalesce(', del ' || to_char(min(pa.created_at) AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' al '
                     || to_char(max(pa.created_at) AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' Madrid', '')
         || ' · con la misma huella quedan fuera ' || (SELECT count(*) FROM con_huella h WHERE h.esfuerzo <> p.esfuerzo) || ' de otro esfuerzo'
         || coalesce(' (' || (SELECT string_agg(DISTINCT h.esfuerzo, ' · ') FROM con_huella h WHERE h.esfuerzo <> p.esfuerzo) || ')', '')
         || ' y ' || (SELECT count(*) FROM con_huella h WHERE h.esfuerzo IS NULL) || ' sin el esfuerzo en el registro' AS linea
  FROM parametros p LEFT JOIN pasadas pa ON true
  GROUP BY p.esfuerzo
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
         string_agg(n || ' ' || estado, ' · ' ORDER BY n) AS celdas,
         string_agg(n::text, ', ' ORDER BY n) FILTER (WHERE estado = 'no') AS pasadas_no
  FROM por_caso GROUP BY caso, orden
),
veredicto AS (   -- PREGUNTA 1, al 100 % archivado y sólo con A, B y C: SÍ, NO o NO CONTESTA; todo caso cae en uno
  SELECT CASE WHEN EXISTS (SELECT 1 FROM fila_caso WHERE caso IN ('A', 'B', 'C') AND no > 0)
              THEN 'NO: ' || (SELECT string_agg(caso || ' falta en ' || no || ' (pasada' || CASE WHEN no > 1 THEN 's ' ELSE ' ' END || pasadas_no || ')', ' · ' ORDER BY orden)
                                FROM fila_caso WHERE caso IN ('A', 'B', 'C') AND no > 0)
              WHEN EXISTS (SELECT 1 FROM fila_caso WHERE caso IN ('A', 'B', 'C') AND dudosas > 0)
              THEN 'NO CONTESTA: ninguna falta, pero ' || (SELECT string_agg(caso || ' sale dudosa en ' || dudosas, ' · ' ORDER BY orden)
                                FROM fila_caso WHERE caso IN ('A', 'B', 'C') AND dudosas > 0) || ' (ver la línea siguiente)'
              ELSE 'SÍ' END AS texto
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
partes AS (   -- PREGUNTA 3: lo publicado partido en tres, exacto porque (b) nunca separa lo que (a) junta
  SELECT a.tipo, a.publicados,
         a.pub_en_todas AS igual,                           -- su cita exacta sale en todas
         b.pub_en_todas - a.pub_en_todas AS citado,         -- su ubicación sale en todas, su cita no: varía CÓMO LO CITA
         b.publicados - b.pub_en_todas AS encuentra         -- ni su ubicación sale en todas: varía LO QUE ENCUENTRA
  FROM niveles a JOIN niveles b ON b.tipo = a.tipo AND b.nivel = 'b'
  WHERE a.nivel = 'a'
),
lectura AS (   -- el veredicto, SIN UMBRAL: CUÁNTO varía (citado + encuentra sobre lo publicado) y QUÉ varía más
  -- La magnitud va en la frase (arquitecto, 02/12): «sobre todo cómo lo cita» con un 95 % igual sería cierto y engañoso.
  -- Si varía algo pero redondea a 0, dice «MENOS DEL 1 %»: «varía el 0 %» se contradiría. Es redacción, no un umbral.
  SELECT pt.*,
         CASE WHEN t.n < 2 THEN 'SIN LECTURA: con menos de dos pasadas no hay nada que comparar.'
              WHEN pt.publicados = 0 THEN 'SIN LECTURA: ninguna pasada publicó nada de este tipo contra el candidato.'
              WHEN pt.citado = 0 AND pt.encuentra = 0 THEN 'NO VARÍA: todo lo publicado sale en todas las pasadas, con la misma cita.'
              ELSE 'VARÍA ' || CASE WHEN round(100.0 * (pt.citado + pt.encuentra) / pt.publicados) = 0 THEN 'MENOS DEL 1 %'
                                    ELSE 'EL ' || round(100.0 * (pt.citado + pt.encuentra) / pt.publicados) || ' %' END
                   || ' DE LO PUBLICADO, '
                   || CASE WHEN pt.encuentra > pt.citado THEN 'Y SOBRE TODO LO QUE ENCUENTRA.'
                           WHEN pt.citado > pt.encuentra THEN 'Y SOBRE TODO CÓMO LO CITA.'
                           ELSE 'A PARTES IGUALES ENTRE LO QUE ENCUENTRA Y CÓMO LO CITA.' END END AS texto
  FROM partes pt CROSS JOIN total t
),
reparto AS (   -- PREGUNTA 2, sin veredicto: lo publicado según en cuántas pasadas sale su hallazgo, POR UBICACIÓN
  SELECT r.tipo, sum(r.pub) AS publicados, coalesce(sum(r.pub) FILTER (WHERE r.en <= 2), 0) AS en_1_o_2,
         string_agg(r.en || ' → ' || r.pub, ' · ' ORDER BY r.en) AS texto
  FROM (SELECT tipo, en, sum(publicados) AS pub FROM identidades WHERE nivel = 'b' GROUP BY tipo, en) r
  GROUP BY r.tipo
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
  SELECT '0 · titular' AS bloque, 0 AS o1, 0 AS o2, (SELECT linea FROM organizacion_leida) || ' · ' || (SELECT linea FROM lo_que_se_lee) AS texto
  UNION ALL
  SELECT '0 · titular', 1, 0,
         CASE WHEN f.alguna THEN '⚠️⚠️ UN CONTROL FALLA (bloque 4): LO QUE SIGUE NO ES UN RESULTADO · ' ELSE '' END
         || '¿A, B Y C EN TODAS LAS PASADAS? '
         || CASE WHEN t.n = 0 THEN '⚠️ NINGUNA PASADA: no hay nada que contestar'
                 ELSE v.texto || ' (umbral 100 %, el archivado: una sola ausencia es regresión) · en ' || t.n || ' pasadas con la misma entrada: '
                      || (SELECT string_agg(caso || ' sale en ' || si || ' de ' || t.n || CASE WHEN dudosas > 0 THEN ' (+' || dudosas || ' dudosa' || CASE WHEN dudosas > 1 THEN 's' ELSE '' END || ')' ELSE '' END
                                            || CASE WHEN caso = 'D' THEN ' (no sembrada, sin guarda, fuera del veredicto)' ELSE '' END, ' · ' ORDER BY orden) FROM fila_caso) END
  FROM falla f, total t, veredicto v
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
  SELECT CASE tp.tipo WHEN 'contradiccion' THEN '2 · contradicciones' ELSE '3 · solapamientos' END, 3, 0,
         '¿CUÁNTA BASURA PUBLICA? (sin veredicto: es ruido, no fiabilidad, y se arregla subiendo el nivel para publicar) · '
         || CASE WHEN r.publicados IS NULL THEN 'nada publicado'
                 ELSE 'de ' || r.publicados || ' publicados, salen en 1 o 2 pasadas: ' || r.en_1_o_2 || ' ('
                      || round(100.0 * r.en_1_o_2 / r.publicados) || ' %) · el reparto, por ubicación (una cita distinta del mismo'
                      || ' hallazgo no es ruido), pasadas → publicados: ' || r.texto END
  FROM (VALUES ('contradiccion'), ('solapamiento')) tp(tipo) LEFT JOIN reparto r ON r.tipo = tp.tipo
  UNION ALL
  SELECT CASE l.tipo WHEN 'contradiccion' THEN '2 · contradicciones' ELSE '3 · solapamientos' END, 4, 0,
         '¿VARÍA LO QUE ENCUENTRA O CÓMO LO CITA? ' || l.texto
         || CASE WHEN l.publicados > 0 THEN
              ' · de ' || l.publicados || ' publicados: igual en todas ' || l.igual || ' (' || round(100.0 * l.igual / l.publicados) || ' %)'
              || ' · en todas pero citado distinto ' || l.citado || ' (' || round(100.0 * l.citado / l.publicados) || ' %)'
              || ' · no sale en todas ' || l.encuentra || ' (' || round(100.0 * l.encuentra / l.publicados) || ' %)'
            ELSE '' END
  FROM lectura l
  UNION ALL
  SELECT '3 · solapamientos', 5, 0,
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
