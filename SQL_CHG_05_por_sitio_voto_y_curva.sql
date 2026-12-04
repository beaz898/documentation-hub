-- ============================================================================
-- SQL_CHG_05 · POR SITIO: EL RECUENTO COLAPSADO, EL VOTO «≥2 DE 3» SIMULADO, LA CURVA DE SOLAPAMIENTOS Y LA LATENCIA
--   DEL JUEZ — SÓLO LECTURA (02/12/2026)
-- ✅ EJECUTADA por el director el 04/12/2026 (reloj de la base: 17:04 Madrid). La salida, literal, en
-- claude/Predicciones_34_Conflicto_Normativo.md, «SALIDA DE SQL_CHG_05»: P-C3, P-C1 y las dos del arquitecto aciertan; P-C2 falla.
-- Sólo SELECT: no escribe, no borra, no cambia nada. Cero créditos, ningún modelo.
--
-- PARA QUÉ: las «tres cuentas gratis» de la respuesta de Fable del 02/12, sobre las MISMAS nueve pasadas de SQL_CHG_03
-- (claude/consultas-fable/F-130_2026-12-02_consulta-corta-consistencia-del-juez.md), con el retoque del arquitecto del
-- 02/12: el voto se simula a UN nivel, «≥2 de 3» (el director retiró el diseño de dos niveles: quiere que el NÚMERO no
-- varíe), y se añade la latencia. NADA DE ESTO CONSTRUYE NI DECIDE UNA VOTACIÓN: la decide el director.
--   1 · COLAPSAR POR SITIO Y APLICAR LA PRECEDENCIA, y recontar por pasada: recuento y recorrido, antes y después.
--   2 · SIMULAR «≥2 DE 3» EN TODAS LAS TERNAS DE PASADAS (84 con nueve), por sitio: el recuento de contradicciones que
--       publicaría cada terna, con su reparto, y qué sitios pasan en cuántas.
--   3 · LA CURVA DE ACUMULACIÓN DE LOS SOLAPAMIENTOS POR SITIO (la E5 de F-130 P3, desbloqueada por la identidad).
--   4 · LA LATENCIA del juez de la pareja (`latenciaMs` del registro por llamada) frente a la del análisis entero.
-- Y CALIFICA, con su regla escrita ANTES de ver el dato:
--   · P-C1 (Fable): A, B y C salen en TODAS las ternas, y cada sitio del borde (el que sale en 1 o 2 de las pasadas,
--     la misma frontera que el ruido de SQL_CHG_03) pasa el voto en MENOS DEL 10 % de las ternas.
--   · P-C2 (Fable): la curva NO se aplana: aparece al menos un sitio nuevo en las tres últimas pasadas (la 7, la 8 y
--     la 9 con nueve), en el orden en que ocurrieron, después de la precedencia.
--   · P-C3 (Fable): tras colapsar y aplicar la precedencia, el recorrido (máximo − mínimo) de las contradicciones por
--     pasada es 2 O MENOS.
--   · PREDICCIÓN DEL ARQUITECTO contra P-C3 (archivada antes de ejecutar): el recorrido es 2 O 3.
--   · PREDICCIÓN DEL ARQUITECTO sobre el voto (02/12, archivada antes de ejecutar): el recuento publicado es 4 en
--     ~83 % de las ternas y 5 en ~17 %. Regla: acierta si 4 sale en el 83 % y 5 en el 17 %, redondeados. (Una cláusula
--     «y ningún otro recuento» no decide nada: con 4 y 5 en 83 y 17 lo demás no llega al 1 %, y su mutante vivía.)
--
-- EL SITIO es la identidad (b) de SQL_CHG_03, SIN CAMBIOS: el par de trozos de la generación activa donde caen las dos
-- citas («trozos n ↔ e»); una cita que no cabe en un solo trozo conserva su identidad exacta. ⚠️ Es un PROXY DECLARADO:
-- el número de trozo lo pone la indexación, no lo lee el juez. ⚠️ Y NO JUNTA LAS DOS CARAS DE A: la responsabilidad
-- (§2.1, «trozos 2 ↔ 3» en SQL_CHG_03) y la retirada del autoclave («trozos 2 ↔ 4») son dos sitios. Colapsar quita
-- el MISMO sitio publicado dos veces en una pasada (en SQL_CHG_03, B y la retirada del autoclave); decidir que las dos
-- caras de A son un hallazgo es otro criterio, y aquí no se inventa.
-- LA PRECEDENCIA (Fable, 02/12, «como vuestro cubierto_por_diff»): DENTRO DE CADA PASADA, un sitio que se publica como
-- contradicción no se publica además como solapamiento. Sólo quita solapamientos: las contradicciones no cambian.
-- EL VOTO: un sitio pasa en una terna si sale (con ese tipo, tras la precedencia) en 2 o 3 de sus pasadas. Un caso
-- (A, B, C) sale en una terna si pasa algún sitio donde se publicó ese caso (criterio de SQL_34_06, como en SQL_CHG_03;
-- una cita DUDOSA no le da caso al sitio).
-- LA CURVA: los sitios de solapamiento distintos acumulados al sumar pasadas, en el orden en que ocurrieron, antes y
-- después de la precedencia; y la ESPERADA sobre todos los órdenes posibles, exacta y sin muestreo:
-- E(k) = Σ por sitio de 1 − C(n − m, k) / C(n, k), con m las pasadas en que sale el sitio.
-- LA LATENCIA: la suma de `latenciaMs` de las peticiones del juez con la pareja (reintentos incluidos), y el tramo del
-- análisis entero, del comienzo de la primera petición al final de la última (`comienzoMs + esperaMs + latenciaMs`).
-- Es lo que añadiría como mucho esperar a la primera llamada para que las otras dos lean la caché.
--
-- ⚠️ 04/12/2026: EL ESFUERZO, PARÁMETRO NUEVO (arquitecto). La huella del prompt no cambia con el esfuerzo, así que las pasadas
-- se separan por el esfuerzo de su juez en el registro por llamada (`parametros.esfuerzo`); el titular dice siempre qué
-- esfuerzo y qué fechas lee, y cuántas deja fuera con la misma huella. Con 'medium' lee lo mismo que la versión ejecutada
-- arriba: las nueve llevaban 'medium' (SQL_CHG_04, ejecutada). 
-- LAS PASADAS: las de SQL_CHG_03, con su mismo criterio (la huella del prompt en la pareja con el candidato).
-- ✅ PROBADA EN PGLITE (claude/arneses/chg/sql-chg-05-sitio.test.ts, 10 tests —el décimo, el esfuerzo con una sola pasada, del 04/12— con las cuentas a mano: cada calificación
-- en sus dos ramas, la precedencia que retrasa la primera aparición de un sitio, la esperada sin sitios, la dudosa sin
-- caso, y dos tandas de nueve pasadas con la forma del dato real) y con sus mutantes
-- (claude/arneses/chg/mutantes-sql-chg-05.ts, 44 de 44 rojos). Con datos reales, ejecutada el 04/12 (arriba), con la versión sin
-- el parámetro del esfuerzo. ⚠️ El 04/12 se corrigió además un defecto que esa ejecución no podía mostrar: con una o dos
-- pasadas (cero ternas) la línea de cada sitio del bloque 2 salía VACÍA y el titular de P-C1 decía «ningún sitio».
-- ============================================================================
-- ── LA RESOLUCIÓN DE LA ORGANIZACIÓN (26/10/2026), IDÉNTICA EN TODAS LAS CONSULTAS QUE MIRAN HACIA DELANTE ──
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
         'NOR-10'::text AS analizado,               -- ← el documento ANALIZADO (prefijo)
         'CLI-12'::text AS candidato,               -- ← el CANDIDATO (prefijo)
         '5734d0b9869a11a4'::text AS huella,        -- ← la HUELLA DEL PROMPT de las pasadas (las de SQL_CHG_03)
         'medium'::text AS esfuerzo,                -- ← el ESFUERZO del juez de las pasadas: 'medium' o 'high' (04/12)
         9 AS esperado                              -- ← cuántas pasadas tienen que salir
),
prediccion AS (   -- las cifras de las predicciones, escritas ANTES de ejecutar (ver la cabecera)
  SELECT 2 AS pc3_recorrido_max,                    -- P-C3: recorrido 2 o menos
         2 AS arq_recorrido_min, 3 AS arq_recorrido_max,   -- arquitecto: recorrido 2 o 3
         10 AS pc1_borde_pct,                       -- P-C1: cada sitio del borde pasa en menos del 10 %
         4 AS arq_bajo, 83 AS arq_bajo_pct, 5 AS arq_alto, 17 AS arq_alto_pct   -- arquitecto: 4 en ~83 %, 5 en ~17 %
),
cand_docs AS (   -- el candidato por su prefijo, con la guarda del dígito (CLI-1 no coge CLI-12)
  SELECT d.id::text AS id FROM public.documents d, parametros p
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
trozos AS (   -- los trozos de la GENERACIÓN ACTIVA, normalizados como en SQL_CHG_01 y SQL_CHG_03
  SELECT d.id::text AS doc, ch.chunk_index,
         translate(lower(regexp_replace(replace(coalesce(ch.text, ''), chr(160), ' '), '\s+', ' ', 'g')), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun') AS t
  FROM public.documents d JOIN public.document_chunks ch ON ch.document_id = d.id AND ch.generation = d.active_generation
  WHERE d.id::text IN (SELECT doc FROM pasadas UNION SELECT id FROM cand)
),
-- ── LO PUBLICADO Y SU SITIO: copiado de SQL_CHG_03 (crudos, hallazgos, con_claves) sin cambios de criterio ──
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
hallazgos AS (
  SELECT cr.n, cr.tipo, cr.i, cr.cita_n,
         jsonb_build_array(btrim(regexp_replace(replace(coalesce(cr.cita_n, ''), chr(160), ' '), '\s+', ' ', 'g')),
                           btrim(regexp_replace(replace(coalesce(cr.cita_e, ''), chr(160), ' '), '\s+', ' ', 'g')))::text AS clave_a,
         un.trozo AS trozo_n, ue.trozo AS trozo_e
  FROM crudos cr CROSS JOIN cand c
  CROSS JOIN LATERAL (SELECT translate(lower(regexp_replace(replace(coalesce(cr.cita_n, ''), chr(160), ' '), '\s+', ' ', 'g')), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun') AS q) nn
  CROSS JOIN LATERAL (SELECT translate(lower(regexp_replace(replace(coalesce(cr.cita_e, ''), chr(160), ' '), '\s+', ' ', 'g')), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun') AS q) ne
  CROSS JOIN LATERAL (SELECT min(t.chunk_index) AS trozo FROM trozos t
                      WHERE t.doc = cr.doc AND btrim(nn.q) <> '' AND strpos(t.t, btrim(nn.q)) > 0) un
  CROSS JOIN LATERAL (SELECT min(t.chunk_index) AS trozo FROM trozos t
                      WHERE t.doc = c.id AND btrim(ne.q) <> '' AND strpos(t.t, btrim(ne.q)) > 0) ue
  WHERE NOT cr.sin_puntos
),
con_claves AS (
  SELECT h.*, CASE WHEN h.trozo_n IS NOT NULL AND h.trozo_e IS NOT NULL THEN 'trozos ' || h.trozo_n || ' ↔ ' || h.trozo_e
                   ELSE 'sin ubicar · ' || h.clave_a END AS sitio
  FROM hallazgos h
),
-- ── EL CRITERIO DE CASO, COPIADO DE SQL_34_06 SIN CAMBIOS (como en SQL_CHG_03) ──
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
  SELECT DISTINCT h.n, h.i, c.caso
  FROM con_claves h
  CROSS JOIN LATERAL (SELECT translate(lower(regexp_replace(coalesce(h.cita_n, ''), '\s+', ' ', 'g')), 'áéíóúü', 'aeiouu') AS nn) q
  JOIN casos c ON length(q.nn) >= 20 AND position(q.nn IN c.p) > 0
              AND position(q.nn IN c.p) <= c.fin AND position(q.nn IN c.p) + length(q.nn) - 1 >= c.ini
  WHERE h.tipo = 'contradiccion'
),
casos_del_sitio AS (   -- los casos de un sitio: los de sus contradicciones NO dudosas (las que tocan un solo caso)
  SELECT h.sitio, string_agg(DISTINCT t.caso, ', ' ORDER BY t.caso) AS casos
  FROM con_claves h JOIN toques t ON t.n = h.n AND t.i = h.i
  WHERE h.tipo = 'contradiccion' AND (SELECT count(*) FROM toques t2 WHERE t2.n = h.n AND t2.i = h.i) = 1
  GROUP BY h.sitio
),
-- ── 1 · COLAPSAR POR SITIO Y APLICAR LA PRECEDENCIA ──
sitios AS (SELECT DISTINCT n, tipo, sitio FROM con_claves),
publicado AS (   -- lo que quedaría publicado en cada pasada: un sitio una vez, y la contradicción por delante
  SELECT s.* FROM sitios s
  WHERE s.tipo = 'contradiccion'
     OR NOT EXISTS (SELECT 1 FROM sitios c WHERE c.n = s.n AND c.tipo = 'contradiccion' AND c.sitio = s.sitio)
),
por_pasada AS (
  SELECT pa.n,
         (SELECT count(*) FROM con_claves h WHERE h.n = pa.n AND h.tipo = 'contradiccion') AS c_antes,
         (SELECT count(*) FROM publicado p WHERE p.n = pa.n AND p.tipo = 'contradiccion') AS c_despues,
         (SELECT count(*) FROM con_claves h WHERE h.n = pa.n AND h.tipo = 'solapamiento') AS s_antes,
         (SELECT count(*) FROM sitios s WHERE s.n = pa.n AND s.tipo = 'solapamiento') AS s_colapsado,
         (SELECT count(*) FROM publicado p WHERE p.n = pa.n AND p.tipo = 'solapamiento') AS s_despues
  FROM pasadas pa
),
recorrido AS (
  SELECT max(c_antes) - min(c_antes) AS c_antes, max(c_despues) - min(c_despues) AS c_despues,
         min(c_despues) AS c_min, max(c_despues) AS c_max, sum(c_antes) AS c_tot_antes, sum(c_despues) AS c_tot_despues,
         max(s_despues) - min(s_despues) AS s_despues, sum(s_antes) AS s_tot_antes, sum(s_colapsado) AS s_tot_colapsado,
         sum(s_despues) AS s_tot_despues
  FROM por_pasada
),
-- ── 2 · EL VOTO «≥2 DE 3», EN TODAS LAS TERNAS ──
ternas AS (
  SELECT row_number() OVER (ORDER BY a.n, b.n, c.n) AS t, a.n AS n1, b.n AS n2, c.n AS n3
  FROM pasadas a JOIN pasadas b ON b.n > a.n JOIN pasadas c ON c.n > b.n
),
nternas AS (SELECT count(*) AS k FROM ternas),
votos AS (   -- en cuántas pasadas de la terna sale cada sitio (ya colapsado y con la precedencia)
  SELECT te.t, p.tipo, p.sitio, count(*) AS veces
  FROM ternas te JOIN publicado p ON p.n IN (te.n1, te.n2, te.n3)
  GROUP BY te.t, p.tipo, p.sitio
),
recuento_terna AS (
  SELECT te.t,
         count(v.sitio) FILTER (WHERE v.tipo = 'contradiccion' AND v.veces >= 2) AS c_pasan,
         count(v.sitio) FILTER (WHERE v.tipo = 'contradiccion' AND v.veces < 2) AS c_caen,
         count(v.sitio) FILTER (WHERE v.tipo = 'solapamiento' AND v.veces >= 2) AS s_pasan
  FROM ternas te LEFT JOIN votos v ON v.t = te.t
  GROUP BY te.t
),
reparto_voto AS (
  SELECT c_pasan, count(*) AS ternas FROM recuento_terna GROUP BY c_pasan
),
sitio_voto AS (   -- cada sitio de contradicción: en cuántas pasadas sale y en cuántas ternas pasa el voto
  SELECT s.sitio, count(DISTINCT s.n) AS en,
         (SELECT count(*) FROM votos v WHERE v.tipo = 'contradiccion' AND v.sitio = s.sitio AND v.veces >= 2) AS pasa,
         cs.casos
  FROM publicado s LEFT JOIN casos_del_sitio cs ON cs.sitio = s.sitio
  WHERE s.tipo = 'contradiccion'
  GROUP BY s.sitio, cs.casos
),
caso_terna AS (   -- A, B y C: en cuántas ternas pasa algún sitio con ese caso
  SELECT c.caso, c.orden,
         (SELECT count(DISTINCT v.t) FROM votos v JOIN casos_del_sitio cs ON cs.sitio = v.sitio
          WHERE v.tipo = 'contradiccion' AND v.veces >= 2 AND position(c.caso IN cs.casos) > 0) AS ternas
  FROM (VALUES ('A', 1), ('B', 2), ('C', 3)) c(caso, orden)
),
-- ── 3 · LA CURVA DE ACUMULACIÓN DE LOS SOLAPAMIENTOS POR SITIO ──
sol_fase AS (
  SELECT 'antes' AS fase, n, sitio FROM sitios WHERE tipo = 'solapamiento'
  UNION ALL
  SELECT 'despues', n, sitio FROM publicado WHERE tipo = 'solapamiento'
),
primera AS (SELECT fase, sitio, min(n) AS primera, count(DISTINCT n) AS m FROM sol_fase GROUP BY fase, sitio),
curva AS (
  SELECT f.fase, pa.n,
         (SELECT count(*) FROM primera q WHERE q.fase = f.fase AND q.primera <= pa.n) AS acumulado,
         (SELECT count(*) FROM primera q WHERE q.fase = f.fase AND q.primera = pa.n) AS nuevos
  FROM pasadas pa CROSS JOIN (VALUES ('antes'), ('despues')) f(fase)
),
esperada AS (   -- sobre todos los órdenes posibles: Σ por sitio de 1 − C(n − m, k) / C(n, k)
  SELECT pa.n AS k,
         -- FILTER: sin ningún sitio, la fila nula del LEFT JOIN sumaría 1 en cada k
         coalesce(sum(1 - CASE WHEN t.n - q.m >= pa.n THEN factorial(t.n - q.m) / (factorial(pa.n) * factorial(t.n - q.m - pa.n)) ELSE 0 END
                          / (factorial(t.n) / (factorial(pa.n) * factorial(t.n - pa.n)))) FILTER (WHERE q.sitio IS NOT NULL), 0) AS e
  FROM pasadas pa CROSS JOIN total t LEFT JOIN primera q ON q.fase = 'despues'
  GROUP BY pa.n
),
ultimas AS (   -- P-C2: los sitios nuevos en las tres últimas pasadas, en el orden real, después de la precedencia
  SELECT coalesce(sum(c.nuevos), 0) AS nuevos FROM curva c, total t WHERE c.fase = 'despues' AND c.n > t.n - 3
),
-- ── 4 · LA LATENCIA ──
peticiones AS (
  SELECT pa.n, x.r->>'etapa' AS etapa, x.r->>'pareja' AS pareja,
         coalesce((x.r->>'latenciaMs')::bigint, 0) AS lat, coalesce((x.r->>'esperaMs')::bigint, 0) AS espera,
         coalesce((x.r->>'comienzoMs')::bigint, 0) AS comienzo
  FROM pasadas pa
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(pa.a->'llamadasAlModelo'->'peticiones') = 'array'
                                               THEN pa.a->'llamadasAlModelo'->'peticiones' ELSE '[]'::jsonb END) x(r)
),
latencia AS (
  SELECT pa.n,
         (SELECT sum(lat) FROM peticiones pe WHERE pe.n = pa.n AND pe.etapa = 'juez' AND pe.pareja = (SELECT id FROM cand)) AS juez_ms,
         (SELECT count(*) FROM peticiones pe WHERE pe.n = pa.n AND pe.etapa = 'juez' AND pe.pareja = (SELECT id FROM cand)) AS juez_pet,
         (SELECT max(comienzo + espera + lat) - min(comienzo) FROM peticiones pe WHERE pe.n = pa.n) AS tramo_ms,
         jsonb_typeof(pa.a->'llamadasAlModelo'->'fueraDelDetalle') = 'object' AS con_fuera
  FROM pasadas pa
),
fmt AS (SELECT 'FM9990.0'::text AS s),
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
  SELECT 4, 'ternas: ' || (SELECT k FROM nternas) || ' (todas las de 3 pasadas distintas de ' || (SELECT n FROM total) || ')', NULL::boolean
  UNION ALL
  SELECT 5, 'trozos en la generación activa · del analizado: ' || (SELECT count(*) FROM trozos WHERE doc IN (SELECT doc FROM pasadas))
            || ' · del candidato: ' || (SELECT count(*) FROM trozos WHERE doc = (SELECT id FROM cand)),
         (SELECT count(*) FROM trozos WHERE doc IN (SELECT doc FROM pasadas)) > 0 AND (SELECT count(*) FROM trozos WHERE doc = (SELECT id FROM cand)) > 0
  UNION ALL
  SELECT 6, 'pasadas sin peticiones del juez con la pareja en el registro: ' || count(*) FILTER (WHERE juez_pet = 0)
            || ' · con peticiones fuera del detalle: ' || count(*) FILTER (WHERE con_fuera),
         count(*) FILTER (WHERE juez_pet = 0 OR con_fuera) = 0
  FROM latencia
),
falla AS (SELECT coalesce(bool_or(NOT ok), false) AS alguna FROM control),
veredictos AS (
  SELECT
    -- P-C3 y la del arquitecto: el recorrido después de colapsar
    CASE WHEN (SELECT n FROM total) < 2 THEN 'SIN LECTURA'
         WHEN r.c_despues <= pr.pc3_recorrido_max THEN 'ACIERTA' ELSE 'FALLA' END AS pc3,
    CASE WHEN (SELECT n FROM total) < 2 THEN 'SIN LECTURA'
         WHEN r.c_despues BETWEEN pr.arq_recorrido_min AND pr.arq_recorrido_max THEN 'ACIERTA' ELSE 'FALLA' END AS arq_recorrido,
    -- P-C1: A, B y C en todas las ternas, y cada sitio del borde en menos del 10 %
    CASE WHEN (SELECT k FROM nternas) = 0 THEN 'SIN LECTURA'
         WHEN (SELECT bool_and(ternas = (SELECT k FROM nternas)) FROM caso_terna)
          AND NOT EXISTS (SELECT 1 FROM sitio_voto WHERE en <= 2 AND 100.0 * pasa / (SELECT k FROM nternas) >= pr.pc1_borde_pct)
         THEN 'ACIERTA' ELSE 'FALLA' END AS pc1,
    -- arquitecto, el voto: 4 en el 83 % y 5 en el 17 %, redondeados
    CASE WHEN (SELECT k FROM nternas) = 0 THEN 'SIN LECTURA'
         WHEN (SELECT round(100.0 * ternas / (SELECT k FROM nternas)) FROM reparto_voto WHERE c_pasan = pr.arq_bajo) = pr.arq_bajo_pct
          AND (SELECT round(100.0 * ternas / (SELECT k FROM nternas)) FROM reparto_voto WHERE c_pasan = pr.arq_alto) = pr.arq_alto_pct
         THEN 'ACIERTA' ELSE 'FALLA' END AS arq_voto,
    -- P-C2: algún sitio nuevo en las tres últimas pasadas
    CASE WHEN (SELECT n FROM total) < 4 THEN 'SIN LECTURA'
         WHEN (SELECT nuevos FROM ultimas) > 0 THEN 'ACIERTA' ELSE 'FALLA' END AS pc2
  FROM recorrido r, prediccion pr
)

SELECT bloque, o1, o2, texto FROM (
  -- ── 0 · EL TITULAR: las cinco calificaciones, cada una con su cifra ──
  SELECT '0 · titular' AS bloque, 0 AS o1, 0 AS o2, (SELECT linea FROM organizacion_leida) || ' · ' || (SELECT linea FROM lo_que_se_lee) AS texto
  UNION ALL
  SELECT '0 · titular', 1, 0,
         CASE WHEN f.alguna THEN '⚠️⚠️ UN CONTROL FALLA (bloque 5): LO QUE SIGUE NO ES UN RESULTADO · ' ELSE '' END
         || 'P-C3 (Fable, recorrido de 2 o menos tras colapsar): ' || v.pc3
         || ' · PREDICCIÓN DEL ARQUITECTO (recorrido de 2 o 3): ' || v.arq_recorrido
         || ' · contradicciones por pasada tras colapsar: de ' || coalesce(r.c_min::text, '—') || ' a ' || coalesce(r.c_max::text, '—')
         || ', recorrido ' || coalesce(r.c_despues::text, '—') || ' (antes de colapsar: ' || coalesce(r.c_antes::text, '—') || ')'
  FROM falla f, veredictos v, recorrido r
  UNION ALL
  SELECT '0 · titular', 2, 0,
         'EL VOTO «≥2 DE 3» (simulado, sin construir nada) · recuento de contradicciones publicado por terna: '
         || coalesce((SELECT string_agg(c_pasan || ' en ' || ternas || ' (' || round(100.0 * ternas / (SELECT k FROM nternas)) || ' %)', ' · ' ORDER BY c_pasan)
                      FROM reparto_voto), 'ninguna terna')
         || ' · de ' || (SELECT k FROM nternas) || ' ternas · PREDICCIÓN DEL ARQUITECTO (4 en ~83 %, 5 en ~17 %): ' || v.arq_voto
  FROM veredictos v
  UNION ALL
  SELECT '0 · titular', 3, 0,
         'P-C1 (Fable: A, B y C en todas las ternas; cada sitio del borde en menos del 10 %): ' || v.pc1 || ' · '
         || (SELECT string_agg(caso || ' en ' || ternas || ' de ' || (SELECT k FROM nternas), ' · ' ORDER BY orden) FROM caso_terna)
         || ' · borde: ' || coalesce((SELECT string_agg(sitio || ' (en ' || en || ' de ' || (SELECT n FROM total) || ') pasa en ' || pasa || ' ('
                                                  || coalesce(round(100.0 * pasa / nullif((SELECT k FROM nternas), 0))::text, '—') || ' %)', ' · ' ORDER BY sitio)
                                      FROM sitio_voto WHERE en <= 2), 'ningún sitio sale en 1 o 2 pasadas')
  FROM veredictos v
  UNION ALL
  SELECT '0 · titular', 4, 0,
         'P-C2 (Fable: la curva de solapamientos no se aplana, hay sitios nuevos en las tres últimas pasadas): ' || v.pc2
         || ' · sitios nuevos en las pasadas ' || greatest(t.n - 2, 1) || ' a ' || t.n || ': ' || u.nuevos
         || ' · en total ' || (SELECT count(*) FROM primera WHERE fase = 'despues') || ' sitios distintos en ' || t.n || ' pasadas'
  FROM veredictos v, total t, ultimas u
  UNION ALL
  SELECT '0 · titular', 5, 0,
         'LA LATENCIA (sin medir hasta hoy): el juez de la pareja tarda de ' || coalesce(to_char(min(juez_ms) / 1000.0, (SELECT s FROM fmt)), '—')
         || ' a ' || coalesce(to_char(max(juez_ms) / 1000.0, (SELECT s FROM fmt)), '—') || ' s (mediana '
         || coalesce(to_char(percentile_cont(0.5) WITHIN GROUP (ORDER BY juez_ms) / 1000.0, (SELECT s FROM fmt)), '—')
         || ' s) · el análisis entero, de ' || coalesce(to_char(min(tramo_ms) / 1000.0, (SELECT s FROM fmt)), '—') || ' a '
         || coalesce(to_char(max(tramo_ms) / 1000.0, (SELECT s FROM fmt)), '—') || ' s (mediana '
         || coalesce(to_char(percentile_cont(0.5) WITHIN GROUP (ORDER BY tramo_ms) / 1000.0, (SELECT s FROM fmt)), '—')
         || ' s) · esperar a la primera llamada para leer la caché añadiría, como mucho, lo que tarda una del juez'
  FROM latencia

  -- ── 1 · COLAPSAR POR SITIO Y LA PRECEDENCIA, pasada a pasada ──
  UNION ALL
  SELECT '1 · por sitio', 0, 0,
         'CÓMO SE LEE: el sitio es la identidad (b) de SQL_CHG_03, un proxy: el par de trozos donde caen las dos citas. Colapsar deja'
         || ' cada sitio UNA vez por pasada; la precedencia quita el solapamiento de un sitio que esa misma pasada publica como contradicción.'
         || ' ⚠️ Las dos caras de A (la responsabilidad y la retirada del autoclave) son DOS sitios: colapsar no las junta.'
  UNION ALL
  SELECT '1 · por sitio', pp.n::int, 0,
         'pasada ' || pp.n || ' · contradicciones ' || pp.c_antes || ' → ' || pp.c_despues
         || ' · solapamientos (puntos) ' || pp.s_antes || ' → por sitio ' || pp.s_colapsado || ' → con la precedencia ' || pp.s_despues
  FROM por_pasada pp
  UNION ALL
  SELECT '1 · por sitio', 100, 0,
         'en total · contradicciones ' || coalesce(r.c_tot_antes, 0) || ' → ' || coalesce(r.c_tot_despues, 0)
         || ' (recorrido ' || coalesce(r.c_antes::text, '—') || ' → ' || coalesce(r.c_despues::text, '—') || ')'
         || ' · solapamientos ' || coalesce(r.s_tot_antes, 0) || ' → ' || coalesce(r.s_tot_colapsado, 0) || ' → ' || coalesce(r.s_tot_despues, 0)
         || ' (recorrido con la precedencia ' || coalesce(r.s_despues::text, '—') || ')'
  FROM recorrido r

  -- ── 2 · EL VOTO, sitio a sitio ──
  UNION ALL
  SELECT '2 · voto', 0, 0,
         'CÓMO SE LEE: cada sitio de contradicción, en cuántas pasadas sale y en cuántas de las ' || (SELECT k FROM nternas)
         || ' ternas pasaría «≥2 de 3». Lo que no pasa NO SE PUBLICARÍA: un hallazgo que hoy sale a veces dejaría de salir en esa terna.'
         || ' Lo decide el director.'
  UNION ALL
  SELECT '2 · voto', 1, (row_number() OVER (ORDER BY sv.en DESC, sv.sitio))::int,
         sv.sitio || ' · en ' || sv.en || ' de ' || (SELECT n FROM total) || ' · pasa en ' || sv.pasa || ' de ' || (SELECT k FROM nternas)
         || ' ternas (' || coalesce(round(100.0 * sv.pasa / nullif((SELECT k FROM nternas), 0))::text, '—') || ' %)' || coalesce(' · casos: ' || sv.casos, '')
  FROM sitio_voto sv
  UNION ALL
  SELECT '2 · voto', 2, 0,
         'lo que el voto tira, por terna: sitios de contradicción vistos en alguna de sus pasadas que no pasan · '
         || coalesce((SELECT string_agg(c || ' en ' || k || ' ternas', ' · ' ORDER BY c) FROM (SELECT c_caen AS c, count(*) AS k FROM recuento_terna GROUP BY c_caen) z), '—')
  UNION ALL
  SELECT '2 · voto', 3, 0,
         'los solapamientos con el mismo voto (por sitio, tras la precedencia), recuento por terna: '
         || coalesce((SELECT string_agg(c || ' en ' || k || ' ternas', ' · ' ORDER BY c) FROM (SELECT s_pasan AS c, count(*) AS k FROM recuento_terna GROUP BY s_pasan) z), '—')

  -- ── 3 · LA CURVA DE LOS SOLAPAMIENTOS ──
  UNION ALL
  SELECT '3 · curva', CASE f.fase WHEN 'antes' THEN 1 ELSE 2 END, 0,
         CASE f.fase WHEN 'antes' THEN 'antes de la precedencia' ELSE 'después de la precedencia' END
         || ', en el orden real · sitios acumulados por pasada: '
         || coalesce((SELECT string_agg(c.n || ' → ' || c.acumulado || ' (+' || c.nuevos || ')', ' · ' ORDER BY c.n) FROM curva c WHERE c.fase = f.fase), '—')
  FROM (VALUES ('antes'), ('despues')) f(fase)
  UNION ALL
  SELECT '3 · curva', 3, 0,
         'después de la precedencia, la ESPERADA sobre todos los órdenes (exacta): '
         || coalesce((SELECT string_agg(e.k || ' → ' || to_char(e.e, (SELECT s FROM fmt)), ' · ' ORDER BY e.k) FROM esperada e), '—')
  UNION ALL
  SELECT '3 · curva', 4, (row_number() OVER (ORDER BY q.m DESC, q.sitio))::int,
         q.sitio || ' · en ' || q.m || ' de ' || (SELECT n FROM total) || ' · aparece por primera vez en la pasada ' || q.primera
  FROM primera q WHERE q.fase = 'despues'

  -- ── 4 · LA LATENCIA, pasada a pasada ──
  UNION ALL
  SELECT '4 · latencia', l.n::int, 0,
         'pasada ' || l.n || ' · juez de la pareja ' || coalesce(to_char(l.juez_ms / 1000.0, (SELECT s FROM fmt)), '—') || ' s en '
         || l.juez_pet || CASE WHEN l.juez_pet <> 1 THEN ' peticiones' ELSE ' petición' END
         || ' · análisis entero ' || coalesce(to_char(l.tramo_ms / 1000.0, (SELECT s FROM fmt)), '—') || ' s'
         || coalesce(' · el juez de la pareja es el ' || round(100.0 * l.juez_ms / nullif(l.tramo_ms, 0)) || ' % del tramo', '')
  FROM latencia l

  -- ── 5 · LOS CONTROLES ──
  UNION ALL
  SELECT '5 · controles', orden, 0, medida || ' · ' || CASE WHEN ok IS NULL THEN 'NO APLICA' WHEN ok THEN 'OK' ELSE '⚠️⚠️ FALLA' END
  FROM control
) z
ORDER BY bloque, o1, o2;   -- '0 · titular' va primero, y en él la organización leída (o1 = 0)
