-- ============================================================================
-- SQL_CHG_01 · EL INVENTARIO DE LA SIEMBRA — SÓLO LECTURA (02/12/2026)
-- ⏳ PENDIENTE DE EJECUTAR. Sólo SELECT: no escribe, no borra, no cambia nada. Cero créditos, ningún modelo.
--
-- PARA QUÉ (arquitecto, 02/12, primer paso del chequeo global tras cerrar F-130): la purga del 25/10 se llevó el corpus
-- del piloto y lo que hay hoy es lo que el director volvió a subir a la organización nueva. Un caso sin su pareja no se
-- puede detectar, así que esto delimita qué se puede medir y qué no. Contesta tres cosas:
--   1 · qué documentos hay hoy, con su código, su generación activa, si tienen texto completo y cuántos trozos;
--   2 · de los casos sembrados conocidos, cuáles conservan LOS DOS lados: A, B, C y D (NOR-10 ↔ CLI-12), el quinto
--       (NOR-11 ↔ CLI-12) y las tres siembras del caso de control (NOR-11 ↔ CLI-13: plazo, lugar y negación);
--   3 · qué documentos sembrados ya no están en ningún análisis, ni como analizado ni como candidato.
--
-- LAS FRASES, una por lado y caso, literales del .docx de `corpus-pruebas/` (extraídas con el método de
-- SIEMBRA_caso_control.md §A). Comprobado por Code el 02/12: las 16 aparecen UNA vez en su documento con esta misma
-- normalización, y las de NOR-10 y NOR-11 son las mismas que reconoce SQL_34_06, que salieron del texto troceado de la
-- base. De dónde sale cada caso: A, B, C y D, SIEMBRA_corpus_ampliado.md §1; el quinto, ibíd. §9; las tres del control,
-- SIEMBRA_caso_control.md. D y el quinto NO son sembrados: son hallazgos reales del corpus, y van porque se miden.
-- LA BÚSQUEDA, como en SQL_34_06: minúsculas, sin tildes ni ñ (también en mayúscula), espacios (y el espacio duro) colapsados. Cada frase se
-- busca en dos sitios: el TEXTO COMPLETO de la fila y UN SOLO TROZO de la generación activa (una frase partida entre dos
-- trozos sale «en el texto, no en un trozo», y se dice). Y aparte, un ANCLA corta de la misma frase: si la frase no está
-- y el ancla sí, el documento es otra versión, no otro documento.
-- EL ESTADO DE CADA CASO: «LOS DOS LADOS» si la frase de cada lado está en un documento de su código; si no, qué lado
-- falta y por qué (no está el documento, o está pero sin la frase).
--
-- LO QUE NO CONTESTA: los vectores de Pinecone no están en Supabase. «Trozos» es la tabla document_chunks de la
-- generación activa, que es lo que arma el texto del juez; no dice si el índice los tiene.
--
-- CONTROLES (bloque 0), que pueden FALLAR: la normalización de una cadena conocida; que cada ancla esté dentro de su
-- frase; y que cada código del caso case con UN documento (con dos, no se sabe cuál lee el análisis, B.373).
-- CÓMO SE EJECUTA: una sola consulta, entera; se copia el resultado completo. Las horas, en hora de Madrid.
-- ✅ PROBADA EN PGLITE (claude/arneses/chg/sql-chg-01-inventario-de-la-siembra.test.ts) y con sus mutantes
-- (claude/arneses/chg/mutantes-sql-chg-01.ts). CON DATOS REALES NO SE HA EJECUTADO.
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
p AS (SELECT (SELECT org FROM resolucion) AS org),
docs AS (
  SELECT d.id, d.name, coalesce(d.source, 'manual') AS source, d.active_generation, d.created_at,
         coalesce(substring(d.name FROM '^[A-Za-z]+-[0-9]+'), '(sin código)') AS codigo,
         (d.full_text IS NOT NULL AND length(d.full_text) > 0) AS con_texto,
         translate(lower(regexp_replace(replace(coalesce(d.full_text, ''), chr(160), ' '), '\s+', ' ', 'g')), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun') AS t
  FROM public.documents d, p WHERE d.org_id::text = p.org
),
trozos AS (   -- los trozos de la GENERACIÓN ACTIVA, normalizados como las frases
  SELECT dc.id AS doc, c.chunk_index,
         translate(lower(regexp_replace(replace(coalesce(c.text, ''), chr(160), ' '), '\s+', ' ', 'g')), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun') AS t
  FROM docs dc JOIN public.document_chunks c ON c.document_id = dc.id AND c.generation = dc.active_generation
),
analisis AS (
  SELECT ar.id, ar.document_id, ar.analysis FROM public.analysis_results ar, p WHERE ar.org_id::text = p.org
),
como_candidato AS (   -- cada documento que aparece como candidato en un análisis: su juicio, o un hallazgo publicado contra él
  SELECT a.id AS analisis, x.cand   -- el UNION de abajo ya deja un candidato UNA vez por análisis
  FROM analisis a
  CROSS JOIN LATERAL (
    SELECT j->>'documentId' AS cand
      FROM jsonb_array_elements(CASE WHEN jsonb_typeof(a.analysis->'judgments') = 'array' THEN a.analysis->'judgments' ELSE '[]'::jsonb END) j
    UNION
    SELECT d->>'existingDocumentId'
      FROM jsonb_array_elements(CASE WHEN jsonb_typeof(a.analysis->'discrepancies') = 'array' THEN a.analysis->'discrepancies' ELSE '[]'::jsonb END) d
  ) x
  WHERE x.cand IS NOT NULL
),
docs_uso AS (
  SELECT dc.*,
         (SELECT count(*) FROM trozos t WHERE t.doc = dc.id) AS n_trozos,
         (SELECT count(*) FROM analisis a WHERE a.document_id = dc.id) AS como_analizado,
         (SELECT count(*) FROM como_candidato c WHERE c.cand = dc.id::text) AS como_cand
  FROM docs dc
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
lados AS (   -- cada caso partido en sus dos lados, con la frase y el ancla normalizadas como el texto
  SELECT c.orden, c.caso, c.origen, l.lado, l.codigo,
         translate(lower(regexp_replace(l.frase, '\s+', ' ', 'g')), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun') AS frase,
         translate(lower(regexp_replace(l.ancla, '\s+', ' ', 'g')), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun') AS ancla
  FROM casos_def c
  CROSS JOIN LATERAL (VALUES (1, c.doc_a, c.frase_a, c.ancla_a), (2, c.doc_b, c.frase_b, c.ancla_b)) l(lado, codigo, frase, ancla)
),
busqueda AS (   -- por lado: cuántos documentos de su código, y en cuántos está la frase (texto, trozo) o sólo el ancla
  SELECT l.orden, l.caso, l.lado, l.codigo,
         count(d.id) AS docs,
         count(d.id) FILTER (WHERE strpos(d.t, l.frase) > 0) AS en_texto,
         count(d.id) FILTER (WHERE EXISTS (SELECT 1 FROM trozos t WHERE t.doc = d.id AND strpos(t.t, l.frase) > 0)) AS en_trozo,
         count(d.id) FILTER (WHERE strpos(d.t, l.ancla) > 0
                                OR EXISTS (SELECT 1 FROM trozos t WHERE t.doc = d.id AND strpos(t.t, l.ancla) > 0)) AS con_ancla
  FROM lados l LEFT JOIN docs d ON d.name ~ ('^' || l.codigo || '([^0-9]|$)')
  GROUP BY l.orden, l.caso, l.lado, l.codigo
),
lado_estado AS (
  SELECT b.*,
         CASE WHEN b.docs = 0 THEN 'NO ESTÁ ' || b.codigo
              WHEN b.en_texto > 0 OR b.en_trozo > 0 THEN 'está'
              WHEN b.con_ancla > 0 THEN b.codigo || ' ESTÁ, PERO ES OTRA VERSIÓN: la frase no, el ancla sí'
              ELSE b.codigo || ' ESTÁ, PERO SIN LA FRASE NI EL ANCLA' END AS estado,
         b.codigo || ': ' || b.docs || ' documento' || CASE WHEN b.docs = 1 THEN '' ELSE 's' END
           || ' · frase en el texto completo: ' || b.en_texto || ' · en un solo trozo: ' || b.en_trozo
           || ' · ancla: ' || b.con_ancla AS detalle
  FROM busqueda b
),
caso_estado AS (
  SELECT a.orden, a.caso, c.origen,
         CASE WHEN a.estado = 'está' AND b.estado = 'está' THEN 'LOS DOS LADOS: se puede medir'
              ELSE '⚠️ SIN PAREJA, NO SE PUEDE MEDIR: '
                   || concat_ws(' · ', CASE WHEN a.estado <> 'está' THEN a.estado END, CASE WHEN b.estado <> 'está' THEN b.estado END) END AS estado,
         a.detalle AS detalle_a, b.detalle AS detalle_b,
         (a.en_texto > a.en_trozo OR b.en_texto > b.en_trozo) AS partida
  FROM lado_estado a JOIN lado_estado b ON b.orden = a.orden AND b.lado = 2 AND a.lado = 1
  JOIN casos_def c ON c.orden = a.orden
),
sembrados (n, codigo, siembra) AS (   -- los documentos que llevan una siembra, por su registro en corpus-pruebas/
  VALUES (1, 'NOR-10', 'SIEMBRA_corpus_ampliado.md'), (2, 'CLI-12', 'SIEMBRA_corpus_ampliado.md'),
         (3, 'NOR-11', 'SIEMBRA_caso_control.md'), (4, 'CLI-13', 'SIEMBRA_caso_control.md'),
         (5, 'OPE-10', 'SIEMBRA_corpus_ampliado.md y SIEMBRA_OPE-15.md'), (6, 'OPE-11', 'SIEMBRA_corpus_ampliado.md y SIEMBRA_OPE-14.md'),
         (7, 'OPE-14', 'SIEMBRA_OPE-14.md'), (8, 'OPE-15', 'SIEMBRA_OPE-15.md'), (9, 'CLI-20', 'SIEMBRA_CLI-20.md'),
         (10, 'RRHH-08', 'SIEMBRA_guardias_cobertura.md'), (11, 'OPE-13', 'SIEMBRA_guardias_cobertura.md')
),
control (orden, medida, ok) AS (
  SELECT 1, 'la normalización: «  Árbol\nÑU  ü» sale «arbol nu u»',
         translate(lower(regexp_replace(replace('  Árbol' || chr(10) || 'ÑU' || chr(160) || ' ü', chr(160), ' '), '\s+', ' ', 'g')), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun') = ' arbol nu u'
  UNION ALL
  SELECT 2, 'anclas dentro de su frase: ' || count(*) FILTER (WHERE strpos(frase, ancla) > 0) || ' de ' || count(*),
         count(*) FILTER (WHERE strpos(frase, ancla) > 0) = count(*)
  FROM lados
  UNION ALL
  SELECT 3, 'códigos de los casos con MÁS DE UN documento: '
            || coalesce((SELECT string_agg(DISTINCT codigo || ' (' || docs || ')', ', ') FROM busqueda WHERE docs > 1), 'ninguno'),
         NOT EXISTS (SELECT 1 FROM busqueda WHERE docs > 1)
),
f AS (SELECT 'DD/MM/YYYY HH24:MI'::text AS fmt)

SELECT bloque, n, texto FROM (
  SELECT '0 · cuenta' AS bloque, 0 AS n, (SELECT linea FROM organizacion_leida) AS texto
  UNION ALL
  SELECT '0 · cuenta', 1, 'reloj de la base: ' || to_char(now() AT TIME ZONE 'Europe/Madrid', (SELECT fmt FROM f)) || ' Madrid'
  UNION ALL
  SELECT '0 · control', 10 + orden, medida || ' → ' || CASE WHEN ok THEN 'OK' ELSE '⚠️⚠️ FALLA' END FROM control

  -- ── 1 · LOS DOCUMENTOS ──
  UNION ALL
  SELECT '1 · documentos', 0,
         'documentos en el corpus: ' || count(*) || ' · con texto completo: ' || count(*) FILTER (WHERE con_texto)
         || ' · con trozos en la generación activa: ' || count(*) FILTER (WHERE n_trozos > 0)
  FROM docs_uso
  UNION ALL
  SELECT '1 · documentos', row_number() OVER (ORDER BY codigo, name, created_at)::int,
         codigo || ' · ' || name || ' · id ' || id || ' · origen ' || source
         || ' · generación activa ' || coalesce(active_generation::text, '(nula)')
         || ' · texto completo ' || CASE WHEN con_texto THEN 'sí' ELSE 'NO' END
         || ' · trozos ' || n_trozos
         || ' · análisis como analizado ' || como_analizado || ' · como candidato ' || como_cand
         || ' · alta ' || to_char(created_at AT TIME ZONE 'Europe/Madrid', (SELECT fmt FROM f))
  FROM docs_uso

  -- ── 2 · LOS CASOS ──
  UNION ALL
  SELECT '2 · casos', 0,
         'casos con LOS DOS LADOS: ' || count(*) FILTER (WHERE estado LIKE 'LOS DOS LADOS%') || ' de ' || count(*)
         || coalesce(' · sin pareja: ' || string_agg(caso, ', ' ORDER BY orden) FILTER (WHERE estado NOT LIKE 'LOS DOS LADOS%'), '')
  FROM caso_estado
  UNION ALL
  SELECT '2 · casos', orden * 10,
         caso || ' (' || origen || ') → ' || estado
         || CASE WHEN partida THEN ' · ⚠️ una frase está en el texto completo pero partida entre dos trozos' ELSE '' END
  FROM caso_estado
  UNION ALL
  SELECT '2 · casos', orden * 10 + 1, '   ' || detalle_a FROM caso_estado
  UNION ALL
  SELECT '2 · casos', orden * 10 + 2, '   ' || detalle_b FROM caso_estado

  -- ── 3 · LOS DOCUMENTOS SEMBRADOS Y LOS ANÁLISIS ──
  UNION ALL
  SELECT '3 · sembrados', s.n,
         s.codigo || ' (' || s.siembra || ') → '
         || CASE WHEN count(d.id) = 0 THEN 'NO ESTÁ EN EL CORPUS'
                 WHEN sum(d.como_analizado + d.como_cand) = 0 THEN '⚠️ ESTÁ, Y NO APARECE EN NINGÚN ANÁLISIS'
                 ELSE 'está, en ' || sum(d.como_analizado) || ' análisis como analizado y ' || sum(d.como_cand) || ' como candidato' END
         || CASE WHEN count(d.id) > 1 THEN ' · ⚠️ ' || count(d.id) || ' documentos con este código' ELSE '' END
  FROM sembrados s LEFT JOIN docs_uso d ON d.name ~ ('^' || s.codigo || '([^0-9]|$)')
  GROUP BY s.n, s.codigo, s.siembra
) z
ORDER BY (bloque <> '0 · cuenta'), bloque, n;
