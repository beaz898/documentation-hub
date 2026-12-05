-- ============================================================================
-- SQL_CHG_07 · LA IDENTIDAD DEL HALLAZGO POR TRAMO, SIMULADA SOBRE LAS NUEVE PASADAS — SÓLO LECTURA (04/12/2026)
-- ✅ EJECUTADA por el director el 04/12/2026 (reloj de la base: 22:00 Madrid). La salida, literal, en
-- claude/Predicciones_34_Conflicto_Normativo.md, «SALIDA DE SQL_CHG_07»: por tramo, 8 identidades de contradicción y 16
-- de solapamiento (6 y 13 por par de trozos); la regla no junta ningún par de sitios, sólo separa. P1 y P2, FALLAN.
-- ✅ CON EL 40 % (director, 04/12, después de esa ejecución), EJECUTADA por el director el 05/12/2026 (reloj de la base: 10:40
-- Madrid). La salida, literal, en el mismo archivo, «SALIDA DE SQL_CHG_07 CON EL 40 %»: 9 contradicciones y 16 solapamientos;
-- sólo se parte C4, en dos (el par de «quien decide», 7,0 %); 0 citas con un lado de menos de 40. Lo anterior no cambia: el 40 % va en
-- dos líneas nuevas del titular (o1 = 5 y 6). LA REGLA DEL DIRECTOR: en cada lado, solape = caracteres compartidos / la
-- longitud de la cita MÁS CORTA; el mismo hallazgo sólo si llega al umbral (≥ 40 %, decidido antes de ver el resultado)
-- EN LOS DOS LADOS, o si la cita exacta es igual. Se falla hacia MOSTRAR. Precisiones de Code, declaradas:
--   · los caracteres compartidos son los de la mejor pareja de apariciones dentro de un MISMO trozo (como «se pisan»);
--   · la cuenta de identidades usa el cierre, como la de un carácter: los pares que junta sin llegar al 40 % salen
--     contados en la línea 5 y marcados «NO LLEGA, pero el cierre los junta» en la lista, para que se vea qué funde;
--   · «entre el 1 % y el 99 %» se lee «parcial: más de 0 y menos de 100 %», para que no se escape nada por debajo del 1 %;
--     la lista sale una vez por cada dos citas exactas distintas, con cuántos pares de publicadas representa.
-- ⚠️ LÍMITE, visto en el arnés: dos citas que comparten texto en el solape de dos trozos pero que están enteras cada una en
-- un trozo distinto no se comparan (0 %), porque las posiciones son por trozo. La posición en el DOCUMENTO lo resolvería.
-- La parte del 40 % se prueba SÓLO CON EL ARNÉS, sin mutantes ni suite: consultas de medida de sólo lectura (propuesta
-- del arquitecto, aprobada por el director con su mensaje del 04/12). Su caso decisivo: 22 de 55 llega, 22 de 56 no.
-- Sólo SELECT: no escribe, no borra, no cambia nada. Cero créditos, ningún modelo.
--
-- PARA QUÉ: la fase 1 del plan del director del 04/12 («identidad del hallazgo por TRAMO»), la única aprobada hoy y la
-- única que no toca el producto. Las fases 2 a 5 se aprueban una a una. Sobre las MISMAS nueve pasadas de SQL_CHG_03 y
-- SQL_CHG_05 (huella 5734d0b9869a11a4, esfuerzo 'medium'), contesta tres cosas, en el titular:
--   1 · Cuántas identidades distintas salen POR TRAMO, al lado de las EXACTAS y las de POR PAR DE TROZOS, que esta misma
--       consulta recalcula con el criterio de SQL_CHG_03 y compara con lo que dio aquella (control 5).
--   2 · Las repeticiones dentro de una misma pasada (dos publicadas en el mismo par de trozos): ¿la misma cita, el mismo
--       tramo citado distinto, o dos tramos distintos del mismo par de trozos? Es la duda del director: si identificar
--       por par de trozos funde hallazgos distintos.
--   3 · Los casos difíciles, con su texto y sin resolverlos: citas que se pisan sólo en un lado, cadenas (X pisa a Y, Y
--       pisa a Z, X no pisa a Z), citas que no están enteras en ningún trozo y citas que aparecen en más de un sitio.
--
-- LA POSICIÓN DE UNA CITA: dentro de cada trozo de la generación activa donde aparece entera, [inicio–fin] en caracteres
-- (desde 1, los dos incluidos), buscada con la normalización de SQL_CHG_03: espacios colapsados, minúsculas, sin tildes.
-- ⚠️ La posición es sobre el texto NORMALIZADO del trozo: sirve para comparar tramos entre sí, no para señalar un carácter
-- del original. TODAS las apariciones, no la primera: una cita puede estar dos veces en un trozo, o en el solape de dos.
--
-- LA REGLA, la del arquitecto con dos precisiones de Code, declaradas:
--   · Dos citas SE PISAN EN UN LADO si en algún trozo de ese documento aparecen las dos y algún par de apariciones
--     comparte al menos un carácter (inicio ≤ fin del otro, en los dos sentidos; tocarse no es pisarse).
--   · Dos hallazgos son DIRECTAMENTE EL MISMO si se pisan en los dos lados, o si sus dos citas son exactamente iguales
--     (la identidad exacta de SQL_CHG_03: así una cita que no se puede ubicar conserva la suya, como allí).
--   · PRECISIÓN 1 · «en algún trozo, cualquier aparición» y no «el primer trozo, la primera aparición» (SQL_CHG_03 se
--     queda con el trozo menor): con el solape de dos trozos, una cita del solape cae en los dos, y quedarse con uno
--     separaría citas que comparten texto en el otro.
--   · PRECISIÓN 2 · LA IDENTIDAD ES EL CIERRE TRANSITIVO: X e Y son la misma si los une una cadena de «directamente el
--     mismo». Sin cierre no hay recuento posible (la relación no es transitiva). Las cadenas que el cierre une sin que
--     sus extremos se pisen salen en el bloque 3, para que se vea qué junta.
--   · Contradicciones y puntos de solapamiento, cada uno con los suyos: aquí no se comparan entre sí, ni se aplica la
--     precedencia de SQL_CHG_05.
--
-- PREDICCIÓN DEL ARQUITECTO (04/12, archivada ANTES de ejecutar en claude/Predicciones_34_Conflicto_Normativo.md), con su
-- regla escrita aquí antes de ver el dato:
--   · P1: las contradicciones siguen siendo 6 identidades por tramo. ACIERTA si salen 6; si no, FALLA.
--   · P2: las dos repeticiones de la pasada 8 son la misma frase. Se lee como «cada par de citas de cada repetición de
--     esa pasada se pisa en los dos lados (o es la misma cita exacta)». ACIERTA si es así; FALLA si algún par no se pisa
--     en algún lado; SIN LECTURA si la pasada 8 no tiene exactamente dos repeticiones. ⚠️ Un caso que esta lectura
--     califica FALLA y el arquitecto quizá no: dos trozos disjuntos de UNA misma frase. Por eso las citas salen enteras.
--
-- LAS PASADAS: las de SQL_CHG_03, con su mismo criterio (la huella del prompt en la pareja con el candidato), del
-- esfuerzo de `parametros` (el del juez en el registro por llamada, como en SQL_CHG_05 desde el 04/12).
-- ✅ PROBADA EN PGLITE (claude/arneses/chg/sql-chg-07-tramo.test.ts, 8 tests más 1 del 40 %, con las cuentas a mano: la misma frase
-- del candidato con otra del analizado en el mismo par de trozos, que se separa; dos tramos distintos del mismo par; una
-- cadena por el cierre cuyo extremo lleva el id menor; una cita en el solape de dos trozos; una cita dos veces en un trozo;
-- una que cruza dos trozos; un solo carácter compartido; las cuatro ramas de P2) y con sus mutantes
-- (claude/arneses/chg/mutantes-sql-chg-07.ts, 31 de 31 rojos). Con datos reales, ejecutada el 04/12 (arriba).
-- LATENTES, sin caso decisivo: (1) «tocarse no es pisarse» frente a «tocarse es pisarse»: dos citas normalizadas y
-- recortadas casi nunca se tocan sin compartir nada, porque entre dos frases media un espacio; haría falta un texto sin
-- espacio entre frases. (2) El ejemplo de cada grupo del bloque 3 es UNO (el de ids menores): los demás no se ven, sólo
-- se cuentan. (3) El rótulo de cada identidad lleva los 90 primeros caracteres de la cita de id menor, que no tiene por
-- qué ser la más representativa.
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
         'NOR-10'::text AS analizado,               -- ← el documento ANALIZADO (prefijo)
         'CLI-12'::text AS candidato,               -- ← el CANDIDATO (prefijo)
         '5734d0b9869a11a4'::text AS huella,        -- ← la HUELLA DEL PROMPT de las pasadas (las de SQL_CHG_03)
         'medium'::text AS esfuerzo,                -- ← el ESFUERZO del juez de las pasadas
         9 AS esperado,                             -- ← cuántas pasadas tienen que salir
         14 AS ref_c_exactas, 6 AS ref_c_trozos,    -- ← lo que dio SQL_CHG_03 (02/12) en contradicciones…
         23 AS ref_s_exactas, 13 AS ref_s_trozos    -- ← …y en puntos de solapamiento (13 sin la precedencia de SQL_CHG_05)
),
prediccion AS (   -- las cifras de la predicción del arquitecto, escritas ANTES de ejecutar (ver la cabecera)
  SELECT 6 AS p1_identidades, 8 AS p2_pasada, 2 AS p2_repeticiones
),
cand_docs AS (   -- el candidato por su prefijo, con la guarda del dígito (CLI-1 no coge CLI-12)
  SELECT d.id::text AS id FROM public.documents d, parametros p
  WHERE d.org_id::text = p.org AND d.name ~ ('^' || p.candidato || '([^0-9]|$)')
),
cand AS (SELECT CASE WHEN count(*) = 1 THEN min(id) END AS id FROM cand_docs),
con_huella AS (   -- los rápidos del analizado con ESA huella en su pareja con el candidato, y el esfuerzo de su juez
  SELECT ar.id, ar.created_at, ar.document_id::text AS doc, ar.analysis AS a,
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
lo_que_se_lee AS (   -- el titular dice SIEMPRE qué esfuerzo y qué fechas lee, y qué deja fuera con la misma huella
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
trozos AS (   -- los trozos de la GENERACIÓN ACTIVA, normalizados como en SQL_CHG_01 y SQL_CHG_03
  SELECT d.id::text AS doc, ch.chunk_index,
         translate(lower(regexp_replace(replace(coalesce(ch.text, ''), chr(160), ' '), '\s+', ' ', 'g')), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun') AS t
  FROM public.documents d JOIN public.document_chunks ch ON ch.document_id = d.id AND ch.generation = d.active_generation
  WHERE d.id::text IN (SELECT doc FROM pasadas UNION SELECT id FROM cand)
),
-- ── LO PUBLICADO: copiado de SQL_CHG_05 (crudos), y de SQL_CHG_03 la clave exacta y el sitio, sin cambios de criterio ──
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
citas AS (   -- cada cita publicada (una tarjeta sin puntos no tiene citas), con su clave exacta y sus dos textos normalizados
  SELECT row_number() OVER (ORDER BY cr.tipo, cr.n, cr.i) AS id, cr.n, cr.doc, cr.tipo, cr.i, cr.cita_n, cr.cita_e,
         jsonb_build_array(btrim(regexp_replace(replace(coalesce(cr.cita_n, ''), chr(160), ' '), '\s+', ' ', 'g')),
                           btrim(regexp_replace(replace(coalesce(cr.cita_e, ''), chr(160), ' '), '\s+', ' ', 'g')))::text AS clave_a,
         btrim(translate(lower(regexp_replace(replace(coalesce(cr.cita_n, ''), chr(160), ' '), '\s+', ' ', 'g')), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun')) AS qn,
         btrim(translate(lower(regexp_replace(replace(coalesce(cr.cita_e, ''), chr(160), ' '), '\s+', ' ', 'g')), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun')) AS qe
  FROM crudos cr
  WHERE NOT cr.sin_puntos
),
-- ── LAS POSICIONES: cada aparición entera de cada cita en cada trozo de su lado ──
apariciones AS (
  SELECT c.id, l.lado, t.chunk_index AS trozo, s.ini, s.ini + length(l.q) - 1 AS fin
  FROM citas c
  CROSS JOIN LATERAL (VALUES ('n', c.doc, c.qn), ('e', (SELECT id FROM cand), c.qe)) l(lado, doc, q)
  JOIN trozos t ON t.doc = l.doc AND l.q <> '' AND strpos(t.t, l.q) > 0
  CROSS JOIN LATERAL generate_series(strpos(t.t, l.q), length(t.t) - length(l.q) + 1) s(ini)
  WHERE substr(t.t, s.ini, length(l.q)) = l.q
),
con_sitio AS (   -- el sitio de SQL_CHG_03: el trozo MENOR de cada lado; sin ubicar en un lado, la clave exacta
  SELECT c.*,
         CASE WHEN un.trozo IS NOT NULL AND ue.trozo IS NOT NULL THEN 'trozos ' || un.trozo || ' ↔ ' || ue.trozo
              ELSE 'sin ubicar · ' || c.clave_a END AS sitio
  FROM citas c
  CROSS JOIN LATERAL (SELECT min(a.trozo) AS trozo FROM apariciones a WHERE a.id = c.id AND a.lado = 'n') un
  CROSS JOIN LATERAL (SELECT min(a.trozo) AS trozo FROM apariciones a WHERE a.id = c.id AND a.lado = 'e') ue
),
donde AS (   -- dónde está cada cita en cada lado, para leerlo: «trozo [inicio–fin]», todas las apariciones
  SELECT c.id, l.lado,
         (SELECT count(DISTINCT a.trozo) FROM apariciones a WHERE a.id = c.id AND a.lado = l.lado) AS trozos,
         (SELECT count(*) FROM apariciones a WHERE a.id = c.id AND a.lado = l.lado) AS veces,
         coalesce((SELECT string_agg('trozo ' || a.trozo || ' [' || a.ini || '–' || a.fin || ']', ' y ' ORDER BY a.trozo, a.ini)
                   FROM apariciones a WHERE a.id = c.id AND a.lado = l.lado), 'en ningún trozo entera') AS texto
  FROM citas c CROSS JOIN (VALUES ('n'), ('e')) l(lado)
),
-- ── LA REGLA: los pares del mismo tipo, si se pisan en cada lado, y la identidad por cierre transitivo ──
pares AS (
  SELECT a.id AS a, b.id AS b, a.tipo,
         EXISTS (SELECT 1 FROM apariciones x JOIN apariciones y ON y.id = b.id AND y.lado = x.lado AND y.trozo = x.trozo
                                                            AND x.ini <= y.fin AND y.ini <= x.fin
                 WHERE x.id = a.id AND x.lado = 'n') AS pisa_n,
         EXISTS (SELECT 1 FROM apariciones x JOIN apariciones y ON y.id = b.id AND y.lado = x.lado AND y.trozo = x.trozo
                                                            AND x.ini <= y.fin AND y.ini <= x.fin
                 WHERE x.id = a.id AND x.lado = 'e') AS pisa_e,
         a.clave_a = b.clave_a AS exacta
  FROM citas a JOIN citas b ON b.tipo = a.tipo AND b.id > a.id
),
enlaces AS (   -- «directamente el mismo», en los dos sentidos
  SELECT a, b FROM pares WHERE (pisa_n AND pisa_e) OR exacta
  UNION ALL
  SELECT b, a FROM pares WHERE (pisa_n AND pisa_e) OR exacta
),
alcance (id, otro) AS (   -- el cierre transitivo: a quién llega cada cita por una cadena de enlaces
  SELECT id, id FROM citas
  UNION
  SELECT al.id, e.b FROM alcance al JOIN enlaces e ON e.a = al.otro
),
nodos AS (SELECT s.*, (SELECT min(al.otro) FROM alcance al WHERE al.id = s.id) AS ident FROM con_sitio s),
-- ── EL CRITERIO DE CASO, COPIADO DE SQL_34_06 SIN CAMBIOS (como en SQL_CHG_03 y SQL_CHG_05), sólo para rotular ──
casos AS (
  SELECT v.caso, k.p, position(f.f IN k.p) AS ini, position(f.f IN k.p) + length(f.f) - 1 AS fin
  FROM (VALUES
    ('A', 'El responsable último del cumplimiento de este protocolo en cada centro es el Director Clínico de la clínica correspondiente. Es el Director Clínico quien debe asegurar que existen los recursos materiales y humanos necesarios para ejecutar cada etapa del ciclo de esterilización conforme a lo aquí descrito, quien autoriza cualquier excepción documentada al procedimiento y quien responde ante Dirección de Operaciones en caso de incidencia grave relacionada con la esterilización del instrumental.', 'El responsable último del cumplimiento de este protocolo en cada centro es el Director Clínico de la clínica correspondiente.'),
    ('A', 'Cada clínica cuenta con un Coordinador de Calidad, figura que puede recaer en el propio Director Clínico o en otro profesional designado por él, encargado de supervisar el cumplimiento documental del protocolo: mantener actualizados los registros, preparar la documentación para auditorías internas y externas, y proponer mejoras al protocolo basadas en la experiencia diaria del centro. El Coordinador de Calidad no sustituye al Director Clínico en la responsabilidad última descrita en el apartado 2.1, sino que actúa como apoyo operativo directo.', 'El Coordinador de Calidad no sustituye al Director Clínico en la responsabilidad última descrita en el apartado 2.1, sino que actúa como apoyo operativo directo.'),
    ('B', 'El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora, mediante indicador biológico con esporas de Geobacillus stearothermophilus introducido en el punto de peor penetración de vapor de la cámara (habitualmente el centro geométrico de la carga más densa del día). El indicador se incuba durante el tiempo indicado por el fabricante del lector biológico y el resultado se registra en RG-11 antes de dar por válidas las cargas procesadas ese día.', 'El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora, mediante indicador biológico con esporas de Geobacillus stearothermophilus introducido en el punto de peor penetración de vapor de la cámara (habitualmente el centro geométrico de la carga más densa del día).'),
    ('C', 'El instrumental esterilizado y envasado en bolsa mixta papel-plástico mantiene su esterilidad durante un máximo de 6 meses desde la fecha de esterilización impresa en la etiqueta, transcurridos los cuales el paquete debe reesterilizarse aunque el envase permanezca íntegro y no se haya abierto en ningún momento. Este límite se debe al deterioro progresivo de la barrera de papel frente a la humedad ambiental incluso en condiciones correctas de almacenaje, no a una pérdida instantánea de esterilidad al día siguiente del plazo.', 'El instrumental esterilizado y envasado en bolsa mixta papel-plástico mantiene su esterilidad durante un máximo de 6 meses desde la fecha de esterilización impresa en la etiqueta, transcurridos los cuales el paquete debe reesterilizarse aunque el envase permanezca íntegro y no se haya abierto en ningún momento.'),
    ('D', 'Cada clínica cuenta con un Coordinador de Calidad, figura que puede recaer en el propio Director Clínico o en otro profesional designado por él, encargado de supervisar el cumplimiento documental del protocolo: mantener actualizados los registros, preparar la documentación para auditorías internas y externas, y proponer mejoras al protocolo basadas en la experiencia diaria del centro. El Coordinador de Calidad no sustituye al Director Clínico en la responsabilidad última descrita en el apartado 2.1, sino que actúa como apoyo operativo directo.', 'Cada clínica cuenta con un Coordinador de Calidad, figura que puede recaer en el propio Director Clínico o en otro profesional designado por él, encargado de supervisar el cumplimiento documental del protocolo: mantener actualizados los registros, preparar la documentación para auditorías internas y externas, y proponer mejoras al protocolo basadas en la experiencia diaria del centro.')
  ) v(caso, parrafo, frase)
  CROSS JOIN LATERAL (SELECT translate(lower(regexp_replace(v.parrafo, '\s+', ' ', 'g')), 'áéíóúü', 'aeiouu') AS p) k
  CROSS JOIN LATERAL (SELECT translate(lower(regexp_replace(v.frase, '\s+', ' ', 'g')), 'áéíóúü', 'aeiouu') AS f) f
),
toques AS (
  SELECT DISTINCT h.id, c.caso
  FROM nodos h
  CROSS JOIN LATERAL (SELECT translate(lower(regexp_replace(coalesce(h.cita_n, ''), '\s+', ' ', 'g')), 'áéíóúü', 'aeiouu') AS nn) q
  JOIN casos c ON length(q.nn) >= 20 AND position(q.nn IN c.p) > 0
              AND position(q.nn IN c.p) <= c.fin AND position(q.nn IN c.p) + length(q.nn) - 1 >= c.ini
  WHERE h.tipo = 'contradiccion'
),
-- ── LAS IDENTIDADES, con su rótulo (C1… y S1…, por cuántas pasadas) ──
identidades AS (
  SELECT x.tipo, x.ident, count(*) AS publicados, count(DISTINCT x.n) AS en, count(DISTINCT x.clave_a) AS exactas,
         count(DISTINCT x.sitio) AS sitios, string_agg(DISTINCT x.sitio, ' · ') AS sitios_texto,
         (SELECT max(k) FROM (SELECT count(*) AS k FROM nodos y WHERE y.tipo = x.tipo AND y.ident = x.ident GROUP BY y.n) z) AS max_por_pasada,
         (SELECT string_agg(DISTINCT t.caso, ', ' ORDER BY t.caso) FROM nodos y JOIN toques t ON t.id = y.id
          WHERE y.tipo = x.tipo AND y.ident = x.ident AND (SELECT count(*) FROM toques t2 WHERE t2.id = y.id) = 1) AS casos
  FROM nodos x GROUP BY x.tipo, x.ident
),
rotulos AS (
  SELECT i.*, CASE i.tipo WHEN 'contradiccion' THEN 'C' ELSE 'S' END
              || row_number() OVER (PARTITION BY i.tipo ORDER BY i.en DESC, i.publicados DESC, i.ident) AS rotulo
  FROM identidades i
),
envolvente AS (   -- el tramo que cubre cada identidad en cada lado, trozo a trozo (de la primera a la última posición)
  SELECT x.tipo, x.ident, a.lado,
         string_agg('trozo ' || a.trozo || ' [' || a.ini || '–' || a.fin || ']', ' y ' ORDER BY a.trozo) AS texto
  FROM (SELECT y.tipo, y.ident, ap.lado, ap.trozo, min(ap.ini) AS ini, max(ap.fin) AS fin
        FROM nodos y JOIN apariciones ap ON ap.id = y.id GROUP BY y.tipo, y.ident, ap.lado, ap.trozo) a
  JOIN (SELECT DISTINCT tipo, ident FROM nodos) x ON x.tipo = a.tipo AND x.ident = a.ident
  GROUP BY x.tipo, x.ident, a.lado
),
cuentas AS (
  SELECT tp.tipo, tp.orden,
         (SELECT count(*) FROM nodos x WHERE x.tipo = tp.tipo) AS publicados,
         (SELECT count(DISTINCT x.clave_a) FROM nodos x WHERE x.tipo = tp.tipo) AS exactas,
         (SELECT count(DISTINCT x.sitio) FROM nodos x WHERE x.tipo = tp.tipo) AS por_trozos,
         (SELECT count(DISTINCT x.ident) FROM nodos x WHERE x.tipo = tp.tipo) AS por_tramo
  FROM (VALUES ('contradiccion', 1), ('solapamiento', 2)) tp(tipo, orden)
),
-- ── LAS REPETICIONES: dos o más publicadas en el mismo par de trozos de una misma pasada, par a par ──
repes AS (
  SELECT tipo, n, sitio, count(*) AS k FROM nodos WHERE sitio LIKE 'trozos %' GROUP BY tipo, n, sitio HAVING count(*) >= 2
),
repes_pares AS (
  SELECT r.tipo, r.n, r.sitio, p.a, p.b, p.pisa_n, p.pisa_e, p.exacta,
         CASE WHEN p.exacta THEN 'LA MISMA CITA dos veces'
              WHEN p.pisa_n AND p.pisa_e THEN 'EL MISMO TRAMO citado distinto: se pisan en los dos lados'
              WHEN p.pisa_n THEN 'se pisan SÓLO en el lado del analizado'
              WHEN p.pisa_e THEN 'se pisan SÓLO en el lado del candidato'
              ELSE 'DOS TRAMOS DISTINTOS del mismo par de trozos: no se pisan en ningún lado' END AS veredicto
  FROM repes r
  JOIN nodos x ON x.tipo = r.tipo AND x.n = r.n AND x.sitio = r.sitio
  JOIN pares p ON p.a = x.id
  JOIN nodos y ON y.id = p.b AND y.n = r.n AND y.sitio = r.sitio
),
-- ── LOS CASOS DIFÍCILES ──
un_lado AS (   -- pares que se pisan en UN solo lado, agrupados por las identidades de sus dos citas
  SELECT p.tipo, CASE WHEN p.pisa_n THEN 'n' ELSE 'e' END AS lado, least(ra.rotulo, rb.rotulo) AS r1, greatest(ra.rotulo, rb.rotulo) AS r2,
         count(*) AS pares
  FROM pares p
  JOIN nodos x ON x.id = p.a JOIN nodos y ON y.id = p.b
  JOIN rotulos ra ON ra.tipo = x.tipo AND ra.ident = x.ident
  JOIN rotulos rb ON rb.tipo = y.tipo AND rb.ident = y.ident
  WHERE p.pisa_n <> p.pisa_e AND NOT p.exacta
  GROUP BY p.tipo, CASE WHEN p.pisa_n THEN 'n' ELSE 'e' END, least(ra.rotulo, rb.rotulo), greatest(ra.rotulo, rb.rotulo)
),
un_lado_ej AS (   -- un par de ejemplo de cada grupo: el de las dos citas con el id menor
  SELECT u.*, e.a AS ea, e.b AS eb
  FROM un_lado u
  CROSS JOIN LATERAL (
    SELECT p.a, p.b FROM pares p
    JOIN nodos x ON x.id = p.a JOIN nodos y ON y.id = p.b
    JOIN rotulos ra ON ra.tipo = x.tipo AND ra.ident = x.ident
    JOIN rotulos rb ON rb.tipo = y.tipo AND rb.ident = y.ident
    -- sin repetir aquí el filtro de un_lado: el grupo ya lo decidió (un par exacto no cae nunca entre dos identidades)
    WHERE p.tipo = u.tipo AND p.pisa_n <> p.pisa_e AND (CASE WHEN p.pisa_n THEN 'n' ELSE 'e' END) = u.lado
      AND least(ra.rotulo, rb.rotulo) = u.r1 AND greatest(ra.rotulo, rb.rotulo) = u.r2
    ORDER BY p.a, p.b LIMIT 1) e
),
no_directos AS (   -- pares de la MISMA identidad que no son directamente el mismo: los une el cierre
  SELECT p.* FROM pares p JOIN nodos x ON x.id = p.a JOIN nodos y ON y.id = p.b
  WHERE x.ident = y.ident AND NOT ((p.pisa_n AND p.pisa_e) OR p.exacta)
),
cadenas AS (   -- las de dos pasos: X y Z no se pisan, y una Y es directamente la misma que las dos
  SELECT nd.a AS x, e1.b AS y, nd.b AS z
  FROM no_directos nd JOIN enlaces e1 ON e1.a = nd.a JOIN enlaces e2 ON e2.a = nd.b AND e2.b = e1.b
),
cadenas_por_ident AS (
  SELECT r.tipo, r.rotulo, r.publicados,
         (SELECT count(*) FROM no_directos nd JOIN nodos x ON x.id = nd.a WHERE x.tipo = r.tipo AND x.ident = r.ident) AS no_directos,
         (SELECT count(DISTINCT (c.x, c.z)) FROM cadenas c JOIN nodos x ON x.id = c.x WHERE x.tipo = r.tipo AND x.ident = r.ident) AS a_dos_pasos,
         (SELECT array[c.x, c.y, c.z] FROM cadenas c JOIN nodos x ON x.id = c.x WHERE x.tipo = r.tipo AND x.ident = r.ident
          ORDER BY c.x, c.z, c.y LIMIT 1) AS ejemplo
  FROM rotulos r
),
raras AS (   -- citas que no están enteras en ningún trozo de un lado, o que aparecen en más de un sitio
  SELECT c.id, c.tipo, c.n, d.lado, d.trozos, d.veces, d.texto AS donde
  FROM nodos c JOIN donde d ON d.id = c.id
  WHERE d.veces <> 1
),
cita AS (   -- cómo se escribe una cita en la salida: pasada, rótulo, las dos citas enteras y dónde está cada una
  SELECT c.id, 'pasada ' || c.n || ' · ' || r.rotulo || ' · analizado «' || coalesce(c.cita_n, '') || '» (' || dn.texto || ') ↔ candidato «'
         || coalesce(c.cita_e, '') || '» (' || de.texto || ')' AS texto
  FROM nodos c JOIN rotulos r ON r.tipo = c.tipo AND r.ident = c.ident
  JOIN donde dn ON dn.id = c.id AND dn.lado = 'n' JOIN donde de ON de.id = c.id AND de.lado = 'e'
),
-- ── AL 40 % (director, 04/12, tras la primera ejecución): el solape de cada lado sobre la cita MÁS CORTA ──
umbral AS (SELECT 40 AS pct),   -- ← el UMBRAL del director, decidido antes de ver el resultado; llega si es ≥
minimo AS (SELECT 40 AS chars), -- ← la LONGITUD MÍNIMA que propone Code (sin decidir): aquí sólo se cuenta, no filtra
cortas AS (   -- cuántas citas publicadas tienen algún lado por debajo del mínimo, y cuánto mide la más corta
  SELECT tp.tipo,
         (SELECT count(*) FROM citas c, minimo m WHERE c.tipo = tp.tipo AND least(length(c.qn), length(c.qe)) < m.chars) AS bajo,
         (SELECT count(*) FROM citas c WHERE c.tipo = tp.tipo) AS de,
         (SELECT min(least(length(c.qn), length(c.qe))) FROM citas c WHERE c.tipo = tp.tipo) AS la_menor
  FROM (VALUES ('contradiccion'), ('solapamiento')) tp(tipo)
),
solapes AS (   -- por par y lado: los caracteres compartidos (el máximo entre apariciones de un mismo trozo) y la cita más corta
  SELECT p.a, p.b, p.tipo, p.exacta, l.lado, l.corta,
         coalesce((SELECT max(least(x.fin, y.fin) - greatest(x.ini, y.ini) + 1)
                   FROM apariciones x JOIN apariciones y ON y.id = p.b AND y.lado = x.lado AND y.trozo = x.trozo
                                                       AND x.ini <= y.fin AND y.ini <= x.fin
                   WHERE x.id = p.a AND x.lado = l.lado), 0) AS comunes
  FROM pares p JOIN citas ca ON ca.id = p.a JOIN citas cb ON cb.id = p.b
  CROSS JOIN LATERAL (VALUES ('n', least(length(ca.qn), length(cb.qn))), ('e', least(length(ca.qe), length(cb.qe)))) l(lado, corta)
),
pct AS (   -- los dos lados de cada par en una fila; llega si comunes ≥ umbral × corta EN LOS DOS LADOS (sin redondear)
  SELECT sn.a, sn.b, sn.tipo, sn.exacta, sn.comunes AS cn, sn.corta AS ln, se.comunes AS ce, se.corta AS le,
         CASE WHEN sn.corta > 0 THEN 100.0 * sn.comunes / sn.corta END AS pn,
         CASE WHEN se.corta > 0 THEN 100.0 * se.comunes / se.corta END AS pe,
         (sn.corta > 0 AND se.corta > 0 AND 100 * sn.comunes >= u.pct * sn.corta AND 100 * se.comunes >= u.pct * se.corta) AS llega
  FROM solapes sn JOIN solapes se ON se.a = sn.a AND se.b = sn.b AND se.lado = 'e' CROSS JOIN umbral u
  WHERE sn.lado = 'n'
),
enlaces40 AS (   -- «el mismo al 40 %», o la cita exacta igual, en los dos sentidos
  SELECT a, b FROM pct WHERE llega OR exacta
  UNION ALL
  SELECT b, a FROM pct WHERE llega OR exacta
),
alcance40 (id, otro) AS (   -- el cierre, como el de un carácter: los pares que junta sin llegar salen contados y marcados
  SELECT id, id FROM citas
  UNION
  SELECT al.id, e.b FROM alcance40 al JOIN enlaces40 e ON e.a = al.otro
),
nodos40 AS (SELECT x.id, x.tipo, x.ident, (SELECT min(al.otro) FROM alcance40 al WHERE al.id = x.id) AS ident40 FROM nodos x),
cuentas40 AS (   -- cuántas al 40 %, qué identidades de un carácter se parten y cuántos pares junta el cierre sin que lleguen
  SELECT c.tipo, c.por_tramo,
         (SELECT count(DISTINCT x.ident40) FROM nodos40 x WHERE x.tipo = c.tipo) AS al40,
         coalesce((SELECT string_agg(r.rotulo || ' en ' || k.partes, ', ' ORDER BY r.en DESC, r.publicados DESC, r.ident)
                   FROM rotulos r JOIN (SELECT tipo, ident, count(DISTINCT ident40) AS partes FROM nodos40 GROUP BY tipo, ident) k
                     ON k.tipo = r.tipo AND k.ident = r.ident
                   WHERE r.tipo = c.tipo AND k.partes > 1), 'ninguna') AS se_parten,
         (SELECT count(*) FROM pct p JOIN nodos40 x ON x.id = p.a JOIN nodos40 y ON y.id = p.b
          WHERE p.tipo = c.tipo AND x.ident40 = y.ident40 AND NOT (p.llega OR p.exacta)) AS por_cierre
  FROM cuentas c
),
parciales AS (   -- los pares con solape PARCIAL (más de 0 y menos de 100 %) en algún lado: uno por cada dos citas exactas distintas
  SELECT z.*, row_number() OVER (ORDER BY z.tipo, z.ident, z.a, z.b) AS orden FROM (
    SELECT p.*, x.ident, x.ident40 = y.ident40 AS misma40, ra.rotulo AS r1, rb.rotulo AS r2,
           row_number() OVER (PARTITION BY p.tipo, least(ca.clave_a, cb.clave_a), greatest(ca.clave_a, cb.clave_a) ORDER BY p.a, p.b) AS r,
           count(*) OVER (PARTITION BY p.tipo, least(ca.clave_a, cb.clave_a), greatest(ca.clave_a, cb.clave_a)) AS veces
    FROM pct p JOIN citas ca ON ca.id = p.a JOIN citas cb ON cb.id = p.b
    JOIN nodos40 x ON x.id = p.a JOIN nodos40 y ON y.id = p.b
    JOIN rotulos ra ON ra.tipo = x.tipo AND ra.ident = x.ident JOIN rotulos rb ON rb.tipo = y.tipo AND rb.ident = y.ident
    WHERE NOT p.exacta AND ((p.pn > 0 AND p.pn < 100) OR (p.pe > 0 AND p.pe < 100))
  ) z WHERE z.r = 1
),
-- ── LA PREDICCIÓN DEL ARQUITECTO, con su regla de la cabecera ──
veredictos AS (
  SELECT
    CASE WHEN (SELECT n FROM total) = 0 THEN 'SIN LECTURA'
         WHEN (SELECT por_tramo FROM cuentas WHERE tipo = 'contradiccion') = pr.p1_identidades THEN 'ACIERTA' ELSE 'FALLA' END AS p1,
    (SELECT count(*) FROM repes r WHERE r.tipo = 'contradiccion' AND r.n = pr.p2_pasada) AS p2_repes,
    CASE WHEN (SELECT count(*) FROM repes r WHERE r.tipo = 'contradiccion' AND r.n = pr.p2_pasada) <> pr.p2_repeticiones THEN 'SIN LECTURA'
         WHEN EXISTS (SELECT 1 FROM repes_pares rp WHERE rp.tipo = 'contradiccion' AND rp.n = pr.p2_pasada
                      AND NOT ((rp.pisa_n AND rp.pisa_e) OR rp.exacta)) THEN 'FALLA' ELSE 'ACIERTA' END AS p2
  FROM prediccion pr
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
  SELECT 4, 'trozos en la generación activa · del analizado: ' || (SELECT count(*) FROM trozos WHERE doc IN (SELECT doc FROM pasadas))
            || ' · del candidato: ' || (SELECT count(*) FROM trozos WHERE doc = (SELECT id FROM cand)),
         (SELECT count(*) FROM trozos WHERE doc IN (SELECT doc FROM pasadas)) > 0 AND (SELECT count(*) FROM trozos WHERE doc = (SELECT id FROM cand)) > 0
  UNION ALL
  SELECT 5, 'reproduce SQL_CHG_03 · contradicciones: exactas ' || c.exactas || ' (allí ' || p.ref_c_exactas || ') · por par de trozos '
            || c.por_trozos || ' (allí ' || p.ref_c_trozos || ') · solapamientos: exactas ' || s.exactas || ' (allí ' || p.ref_s_exactas
            || ') · por par de trozos ' || s.por_trozos || ' (allí ' || p.ref_s_trozos || ')',
         c.exactas = p.ref_c_exactas AND c.por_trozos = p.ref_c_trozos AND s.exactas = p.ref_s_exactas AND s.por_trozos = p.ref_s_trozos
  FROM parametros p, cuentas c, cuentas s WHERE c.tipo = 'contradiccion' AND s.tipo = 'solapamiento'
  UNION ALL
  SELECT 6, 'LA REGLA SABE JUNTAR Y SEPARAR (sin umbral: si los dos fueran cero, la identidad por tramo no se distinguiría de la del par de trozos)'
            || ' · pares de sitios DISTINTOS que la regla junta (se pisan en los dos lados): '
            || (SELECT count(*) FROM pares p JOIN nodos x ON x.id = p.a JOIN nodos y ON y.id = p.b
                WHERE p.pisa_n AND p.pisa_e AND x.sitio <> y.sitio)
            || ' · pares del MISMO sitio que la regla separa (no se pisan en algún lado): '
            || (SELECT count(*) FROM pares p JOIN nodos x ON x.id = p.a JOIN nodos y ON y.id = p.b
                WHERE NOT ((p.pisa_n AND p.pisa_e) OR p.exacta) AND x.sitio = y.sitio),
         NULL::boolean
),
falla AS (SELECT coalesce(bool_or(NOT ok), false) AS alguna FROM control)

SELECT bloque, o1, o2, texto FROM (
  -- ── 0 · EL TITULAR ──
  SELECT '0 · titular' AS bloque, 0 AS o1, 0 AS o2, (SELECT linea FROM organizacion_leida) || ' · ' || (SELECT linea FROM lo_que_se_lee) AS texto
  UNION ALL
  SELECT '0 · titular', 1, 0,
         CASE WHEN f.alguna THEN '⚠️⚠️ UN CONTROL FALLA (bloque 4): LO QUE SIGUE NO ES UN RESULTADO · ' ELSE '' END
         || '1 · IDENTIDADES DISTINTAS · contradicciones (' || c.publicados || ' publicadas): exactas ' || c.exactas
         || ' · por par de trozos ' || c.por_trozos || ' · POR TRAMO ' || c.por_tramo
         || ' · puntos de solapamiento (' || s.publicados || '): exactas ' || s.exactas || ' · por par de trozos ' || s.por_trozos
         || ' · POR TRAMO ' || s.por_tramo
  FROM falla f, cuentas c, cuentas s WHERE c.tipo = 'contradiccion' AND s.tipo = 'solapamiento'
  UNION ALL
  SELECT '0 · titular', 2, 0,
         '2 · LAS REPETICIONES EN UNA MISMA PASADA (dos o más en el mismo par de trozos), par a par · contradicciones: '
         || coalesce((SELECT string_agg('pasada ' || rp.n || ', ' || rp.sitio || ': ' || rp.veredicto, ' · ' ORDER BY rp.n, rp.sitio, rp.a, rp.b)
                      FROM repes_pares rp WHERE rp.tipo = 'contradiccion'), 'ninguna')
         || ' · solapamientos: '
         || coalesce((SELECT string_agg('pasada ' || rp.n || ', ' || rp.sitio || ': ' || rp.veredicto, ' · ' ORDER BY rp.n, rp.sitio, rp.a, rp.b)
                      FROM repes_pares rp WHERE rp.tipo = 'solapamiento'), 'ninguna')
         || ' (las citas, enteras, en los bloques 1 y 2)'
  UNION ALL
  SELECT '0 · titular', 3, 0,
         '3 · LOS CASOS DIFÍCILES, sin resolver (detalle en el bloque 3) · pares de citas que se pisan SÓLO en un lado: '
         || (SELECT count(*) FROM pares p WHERE p.tipo = 'contradiccion' AND p.pisa_n <> p.pisa_e AND NOT p.exacta) || ' en contradicciones, '
         || (SELECT count(*) FROM pares p WHERE p.tipo = 'solapamiento' AND p.pisa_n <> p.pisa_e AND NOT p.exacta) || ' en solapamientos'
         || ' · pares que el cierre une sin que se pisen: ' || (SELECT count(*) FROM no_directos WHERE tipo = 'contradiccion') || ' en contradicciones ('
         || (SELECT count(*) FROM cadenas c JOIN nodos x ON x.id = c.x WHERE x.tipo = 'contradiccion') || ' cadenas X–Y–Z, una por cada Y), '
         || (SELECT count(*) FROM no_directos WHERE tipo = 'solapamiento') || ' en solapamientos ('
         || (SELECT count(*) FROM cadenas c JOIN nodos x ON x.id = c.x WHERE x.tipo = 'solapamiento') || ' cadenas X–Y–Z, una por cada Y)'
         || ' · citas que no están enteras en ningún trozo de un lado: ' || (SELECT count(*) FROM raras WHERE veces = 0)
         || ' · citas que aparecen en más de un sitio de un lado: ' || (SELECT count(*) FROM raras WHERE veces > 1)
  UNION ALL
  SELECT '0 · titular', 4, 0,
         'PREDICCIÓN DEL ARQUITECTO (04/12, antes de ejecutar) · P1, «las contradicciones siguen siendo ' || pr.p1_identidades
         || ' identidades»: ' || v.p1 || ' (salen ' || (SELECT por_tramo FROM cuentas WHERE tipo = 'contradiccion') || ')'
         || ' · P2, «las dos repeticiones de la pasada ' || pr.p2_pasada || ' son la misma frase» (cada par se pisa en los dos lados): '
         || v.p2 || CASE WHEN v.p2 = 'SIN LECTURA' THEN ' (la pasada ' || pr.p2_pasada || ' tiene ' || v.p2_repes || ' repeticiones)' ELSE '' END
  FROM veredictos v, prediccion pr
  UNION ALL
  SELECT '0 · titular', 5, 0,
         '5 · AL ' || u.pct || ' % (director, 04/12: en cada lado, caracteres compartidos / la cita MÁS CORTA; el mismo hallazgo sólo si'
         || ' llega al ' || u.pct || ' % EN LOS DOS LADOS, o si la cita exacta es igual; con el cierre) · contradicciones: ' || c.al40
         || ' identidades (a un carácter, ' || c.por_tramo || ') · se parten: ' || c.se_parten || ' · pares que junta el cierre sin llegar: '
         || c.por_cierre || ' · puntos de solapamiento: ' || s.al40 || ' identidades (a un carácter, ' || s.por_tramo || ') · se parten: '
         || s.se_parten || ' · pares que junta el cierre sin llegar: ' || s.por_cierre
         || ' · pares de citas distintas con solape PARCIAL (más de 0 y menos de 100 %) en algún lado: '
         || (SELECT count(*) FROM parciales WHERE tipo = 'contradiccion') || ' en contradicciones y '
         || (SELECT count(*) FROM parciales WHERE tipo = 'solapamiento') || ' en solapamientos (todos, debajo, con sus dos porcentajes)'
         || ' · citas con algún lado de menos de ' || m.chars || ' caracteres (el mínimo que propone Code, sin decidir): '
         || kc.bajo || ' de ' || kc.de || ' en contradicciones (la más corta, ' || coalesce(kc.la_menor::text, '—') || ') y '
         || ks.bajo || ' de ' || ks.de || ' en solapamientos (la más corta, ' || coalesce(ks.la_menor::text, '—') || ')'
  FROM umbral u, minimo m, cuentas40 c, cuentas40 s, cortas kc, cortas ks
  WHERE c.tipo = 'contradiccion' AND s.tipo = 'solapamiento' AND kc.tipo = 'contradiccion' AND ks.tipo = 'solapamiento'
  UNION ALL
  SELECT '0 · titular', 6, pa.orden::int,
         CASE pa.tipo WHEN 'contradiccion' THEN 'contradicciones' ELSE 'solapamientos' END || ' · '
         || CASE WHEN pa.r1 = pa.r2 THEN 'dentro de ' || pa.r1 ELSE 'entre ' || pa.r1 || ' y ' || pa.r2 END
         || ' · analizado ' || coalesce(replace(to_char(round(pa.pn, 1), 'FM990.0'), '.', ',') || ' % (' || pa.cn || ' de ' || pa.ln || ')', 'sin cita')
         || ' · candidato ' || coalesce(replace(to_char(round(pa.pe, 1), 'FM990.0'), '.', ',') || ' % (' || pa.ce || ' de ' || pa.le || ')', 'sin cita')
         || ' · AL ' || u.pct || ' %: ' || CASE WHEN pa.llega THEN 'EL MISMO' WHEN pa.misma40 THEN 'NO LLEGA, pero el cierre los junta' ELSE 'DISTINTOS' END
         || ' · ' || pa.veces || CASE WHEN pa.veces = 1 THEN ' par' ELSE ' pares' END || ' de publicadas con estas dos citas · '
         || (SELECT texto FROM cita WHERE id = pa.a) || ' ⟷ ' || (SELECT texto FROM cita WHERE id = pa.b)
  FROM parciales pa, umbral u
  UNION ALL
  SELECT '0 · titular', 6, 0, 'ningún par con solape parcial en ningún lado' WHERE NOT EXISTS (SELECT 1 FROM parciales)

  -- ── 1 y 2 ·LAS IDENTIDADES Y LAS REPETICIONES, contradicciones y solapamientos por separado ──
  UNION ALL
  SELECT CASE c.tipo WHEN 'contradiccion' THEN '1 · contradicciones' ELSE '2 · solapamientos' END, 0, 0,
         'CÓMO SE LEE: cada identidad por tramo (la cadena de citas que se pisan en los dos lados), en cuántas pasadas sale, cuántas'
         || ' publicadas, cuántas citas exactas y cuántos pares de trozos junta, y el tramo que cubre en cada lado (de la primera a la última'
         || ' posición, sobre el texto normalizado). Después, cada repetición de una misma pasada con sus citas enteras.'
  FROM cuentas c
  UNION ALL
  SELECT CASE r.tipo WHEN 'contradiccion' THEN '1 · contradicciones' ELSE '2 · solapamientos' END, 1,
         (row_number() OVER (PARTITION BY r.tipo ORDER BY r.en DESC, r.publicados DESC, r.ident))::int,
         r.rotulo || ' · en ' || r.en || ' de ' || (SELECT n FROM total) || ' · ' || r.publicados || CASE WHEN r.publicados = 1 THEN ' publicada' ELSE ' publicadas' END
         || CASE WHEN r.max_por_pasada > 1 THEN ' (hasta ' || r.max_por_pasada || ' en una misma pasada)' ELSE '' END
         || ' · ' || r.exactas || CASE WHEN r.exactas = 1 THEN ' cita exacta' ELSE ' citas exactas' END
         || ' · ' || r.sitios || CASE WHEN r.sitios = 1 THEN ' sitio: ' ELSE ' sitios: ' END || r.sitios_texto
         || coalesce(' · casos: ' || r.casos, '')
         || ' · analizado ' || coalesce((SELECT e.texto FROM envolvente e WHERE e.tipo = r.tipo AND e.ident = r.ident AND e.lado = 'n'), 'sin posición')
         || ' · candidato ' || coalesce((SELECT e.texto FROM envolvente e WHERE e.tipo = r.tipo AND e.ident = r.ident AND e.lado = 'e'), 'sin posición')
         || ' · «' || (SELECT left(y.cita_n, 90) FROM nodos y WHERE y.id = r.ident) || '…»'
  FROM rotulos r
  UNION ALL
  SELECT CASE rp.tipo WHEN 'contradiccion' THEN '1 · contradicciones' ELSE '2 · solapamientos' END, 2,
         (row_number() OVER (PARTITION BY rp.tipo ORDER BY rp.n, rp.sitio, rp.a, rp.b))::int,
         'REPETICIÓN · pasada ' || rp.n || ' · ' || rp.sitio || ' · ' || rp.veredicto
         || ' · 1: ' || (SELECT texto FROM cita WHERE id = rp.a) || ' · 2: ' || (SELECT texto FROM cita WHERE id = rp.b)
  FROM repes_pares rp

  -- ── 3 · LOS CASOS DIFÍCILES, con su texto ──
  UNION ALL
  SELECT '3 · casos difíciles', 0, 0,
         'CÓMO SE LEE: (a) pares de citas que se pisan en un solo lado, agrupados por las identidades de sus dos citas, con un par de'
         || ' ejemplo; (b) identidades que el cierre arma con citas que no se pisan entre sí, con una cadena de ejemplo; (c) citas que en'
         || ' un lado no están enteras en ningún trozo (cruzan dos trozos o no son literales) o aparecen en más de un sitio. No se resuelve nada.'
  UNION ALL
  SELECT '3 · casos difíciles', CASE u.tipo WHEN 'contradiccion' THEN 1 ELSE 2 END,
         (row_number() OVER (PARTITION BY u.tipo ORDER BY u.r1, u.r2, u.lado))::int,
         '(a) ' || CASE u.tipo WHEN 'contradiccion' THEN 'contradicciones' ELSE 'solapamientos' END || ' · '
         || CASE WHEN u.r1 = u.r2 THEN 'dentro de ' || u.r1 ELSE 'entre ' || u.r1 || ' y ' || u.r2 END
         || ' · se pisan SÓLO en el lado ' || CASE u.lado WHEN 'n' THEN 'del analizado' ELSE 'del candidato' END
         || ' · ' || u.pares || CASE WHEN u.pares = 1 THEN ' par' ELSE ' pares' END
         || ' · ejemplo: ' || (SELECT texto FROM cita WHERE id = u.ea) || ' ⟷ ' || (SELECT texto FROM cita WHERE id = u.eb)
  FROM un_lado_ej u
  UNION ALL
  SELECT '3 · casos difíciles', CASE k.tipo WHEN 'contradiccion' THEN 3 ELSE 4 END,
         (row_number() OVER (PARTITION BY k.tipo ORDER BY k.rotulo))::int,
         '(b) ' || CASE k.tipo WHEN 'contradiccion' THEN 'contradicciones' ELSE 'solapamientos' END || ' · ' || k.rotulo
         || ' (' || k.publicados || ' publicadas) · ' || k.no_directos || CASE WHEN k.no_directos = 1 THEN ' par' ELSE ' pares' END
         || ' sin pisarse, ' || k.a_dos_pasos || ' a dos pasos y ' || (k.no_directos - k.a_dos_pasos) || ' a más'
         || coalesce(' · ejemplo: X = ' || (SELECT texto FROM cita WHERE id = k.ejemplo[1]) || ' · Y = ' || (SELECT texto FROM cita WHERE id = k.ejemplo[2])
                     || ' · Z = ' || (SELECT texto FROM cita WHERE id = k.ejemplo[3]) || ' · X pisa a Y, Y pisa a Z, X no pisa a Z', '')
  FROM cadenas_por_ident k WHERE k.no_directos > 0
  UNION ALL
  SELECT '3 · casos difíciles', 5, (row_number() OVER (ORDER BY ra.tipo, ra.n, ra.id, ra.lado))::int,
         '(c) ' || CASE ra.tipo WHEN 'contradiccion' THEN 'contradicción' ELSE 'solapamiento' END || ' · lado '
         || CASE ra.lado WHEN 'n' THEN 'del analizado' ELSE 'del candidato' END || ' · '
         || CASE WHEN ra.veces = 0 THEN 'NO ESTÁ ENTERA EN NINGÚN TROZO' ELSE 'APARECE ' || ra.veces || ' VECES (' || ra.donde || ')' END
         || ' · ' || (SELECT texto FROM cita WHERE id = ra.id)
  FROM raras ra
  UNION ALL
  SELECT '3 · casos difíciles', 9, 0, 'ninguno: todo par se pisa en los dos lados o en ninguno, ninguna identidad necesita el cierre y toda cita está una vez en un trozo'
  WHERE NOT EXISTS (SELECT 1 FROM un_lado) AND NOT EXISTS (SELECT 1 FROM no_directos) AND NOT EXISTS (SELECT 1 FROM raras)

  -- ── 4 · LOS CONTROLES ──
  UNION ALL
  SELECT '4 · controles', orden, 0, medida || ' · ' || CASE WHEN ok IS NULL THEN 'NO APLICA' WHEN ok THEN 'OK' ELSE '⚠️⚠️ FALLA' END
  FROM control
) z
ORDER BY bloque, o1, o2;   -- '0 · titular' va primero, y en él la organización leída (o1 = 0)
