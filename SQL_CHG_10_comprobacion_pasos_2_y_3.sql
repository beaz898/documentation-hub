-- ============================================================================
-- SQL_CHG_10 · COMPROBACIÓN DE LOS PASOS 2 Y 3 DE LOS DESCARTES POR TRAMO — SÓLO LECTURA (06/12/2026)
-- ✅ EJECUTADA (director; salida recibida por Code el 07/12/2026, 08:48). Salida literal y lectura en
-- claude/Predicciones_34_Conflicto_Normativo.md, «SALIDA DE SQL_CHG_10»: columnas y reglas, todas; el paso 2 CORRE en
-- el exhaustivo del 07/12 08:35 (el worker); el rápido no salió, porque el más reciente era ese exhaustivo.
-- Sólo SELECT: no escribe, no borra, no cambia nada. Cero créditos, ningún modelo.
--
-- PARA QUÉ (arquitecto, 06/12): un solo resultado que diga
--   1 · si están las cuatro columnas nuevas de `finding_dismissals` (paso 3, `supabase-descartes-por-tramo.sql`);
--   2 · si están sus seis reglas: las cuatro CHECK y las dos claves ajenas con borrado en cascada;
--   3 · si el paso 2 CORRE EN PRODUCCIÓN: los cinco contadores `ubicacion.*` del análisis más reciente de la
--       organización (rápido o exhaustivo; los de estilo no cuentan), con su fecha y su tipo, y aparte el del
--       exhaustivo más reciente, que corre en el worker. El fallo del paso 2 es SILENCIOSO por diseño (si lanza, el
--       análisis sale sin posiciones y sin sus contadores), y sin esto no se vería hasta el paso 6.
-- CÓMO SE LEE EL 3. Un análisis guardado ANTES del push no tiene los contadores, y eso no es un fallo: hay que lanzar
-- uno después y volver a ejecutar esto. Que el paso 2 corre se afirma sólo si están los cinco contadores Y cuadran
-- con lo guardado: cada hallazgo con citas (contradicción, inconsistencia menor, punto de solapamiento) lleva
-- `posicion`, y cada contador es igual al número de lados guardados en ese estado. Un contador que existe pero no
-- cuadra con el análisis no prueba nada.
--
-- ORGANIZACIÓN: la del usuario del director, resuelta por su pertenencia (tiene que ser UNA), como en SQL_CHG_09.
-- PROBADO EN PGLITE (`claude/arneses/chg/sql-chg-10-comprobacion.test.ts`), con y sin el SQL del paso 3 ejecutado.
-- ============================================================================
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
                   || ' pertenencias y tiene que tener UNA. EL BLOQUE 3 ESTÁ LEYENDO NADA: NO ES UN RESULTADO.' END AS linea
  FROM resolucion r LEFT JOIN public.organizations o ON o.id::text = r.org
),
-- ── 1 · LAS CUATRO COLUMNAS ──
columnas AS (
  SELECT n.o, n.nombre, n.tipo, c.data_type, c.is_nullable
  FROM (VALUES (1, 'doc_a', 'uuid'), (2, 'cita_a', 'text'), (3, 'doc_b', 'uuid'), (4, 'cita_b', 'text')) n(o, nombre, tipo)
  LEFT JOIN information_schema.columns c
         ON c.table_schema = 'public' AND c.table_name = 'finding_dismissals' AND c.column_name = n.nombre
),
-- ── 2 · LAS SEIS REGLAS ──
reglas AS (
  SELECT n.o, n.nombre, pg_get_constraintdef(k.oid) AS def
  FROM (VALUES (1, 'finding_dismissals_citas_completas'), (2, 'finding_dismissals_citas_solo_en_prosa'),
               (3, 'finding_dismissals_citas_en_orden_canonico'), (4, 'finding_dismissals_citas_no_vacias'),
               (5, 'finding_dismissals_doc_a_fkey'), (6, 'finding_dismissals_doc_b_fkey')) n(o, nombre)
  LEFT JOIN pg_constraint k ON k.conname = n.nombre AND k.conrelid = 'public.finding_dismissals'::regclass
),
-- ── 3 · EL PASO 2 EN PRODUCCIÓN ──
analisis AS (
  SELECT a.id, a.created_at, a.analysis_type, a.document_name, a.analysis, a.pipeline_counters,
         row_number() OVER (ORDER BY a.created_at DESC, a.id DESC) AS rn_todos,
         row_number() OVER (PARTITION BY a.analysis_type ORDER BY a.created_at DESC, a.id DESC) AS rn_tipo
  FROM public.analysis_results a, resolucion r
  WHERE a.org_id::text = r.org AND a.analysis_type IN ('quick', 'exhaustive')
),
elegidos AS (
  SELECT 1 AS o, 'el más reciente' AS cual, x.* FROM analisis x WHERE x.rn_todos = 1
  UNION ALL
  SELECT 2, 'el exhaustivo más reciente (el worker)', x.* FROM analisis x WHERE x.analysis_type = 'exhaustive' AND x.rn_tipo = 1
),
lista AS (SELECT * FROM (VALUES (1, 'el más reciente'), (2, 'el exhaustivo más reciente (el worker)')) v(o, cual)),
items AS (
  SELECT e.o, x.d FROM elegidos e
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(e.analysis->'discrepancies') = 'array' THEN e.analysis->'discrepancies' ELSE '[]'::jsonb END) x(d)
  UNION ALL
  SELECT e.o, x.d FROM elegidos e
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(e.analysis->'minorInconsistencies') = 'array' THEN e.analysis->'minorInconsistencies' ELSE '[]'::jsonb END) x(d)
  UNION ALL
  SELECT e.o, pu.p FROM elegidos e
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(e.analysis->'overlaps') = 'array' THEN e.analysis->'overlaps' ELSE '[]'::jsonb END) ov(t)
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(ov.t->'puntos') = 'array' THEN ov.t->'puntos' ELSE '[]'::jsonb END) pu(p)
),
cuenta AS (
  SELECT e.o, count(i.d) AS hallazgos, count(i.d) FILTER (WHERE i.d ? 'posicion') AS con_posicion
  FROM elegidos e LEFT JOIN items i ON i.o = e.o GROUP BY e.o
),
estados AS (SELECT * FROM (VALUES (1, 'ubicada', 'ubicacion.citas_ubicadas'), (2, 'fila_de_tabla', 'ubicacion.citas_fila_de_tabla'),
                                  (3, 'no_encontrada', 'ubicacion.citas_no_encontradas'), (4, 'cita_vacia', 'ubicacion.citas_vacias'),
                                  (5, 'sin_texto', 'ubicacion.citas_sin_texto')) v(k, estado, contador)),
guardados AS (   -- cuántos lados hay guardados en cada estado
  SELECT i.o, l.estado, count(*) AS n
  FROM items i CROSS JOIN LATERAL (VALUES (i.d->'posicion'->'nuevo'->>'estado'), (i.d->'posicion'->'existente'->>'estado')) l(estado)
  WHERE i.d ? 'posicion' GROUP BY i.o, l.estado
),
por_contador AS (
  SELECT e.o, s.k, s.contador, (e.pipeline_counters ->> s.contador)::int AS contado, coalesce(g.n, 0) AS en_el_jsonb
  FROM elegidos e CROSS JOIN estados s LEFT JOIN guardados g ON g.o = e.o AND g.estado = s.estado
),
veredicto AS (
  SELECT e.o,
         count(*) FILTER (WHERE p.contado IS NULL) AS ausentes,
         count(*) FILTER (WHERE p.contado IS NOT NULL AND p.contado <> p.en_el_jsonb) AS descuadres,
         sum(p.contado) AS suma,
         (SELECT count(*) FROM guardados g WHERE g.o = e.o AND g.estado NOT IN (SELECT estado FROM estados)) AS estados_raros
  FROM elegidos e JOIN por_contador p ON p.o = e.o GROUP BY e.o
),
salida AS (
  SELECT '0 · titular' AS bloque, 0 AS o1, 0 AS o2, (SELECT linea FROM organizacion_leida) AS texto
  UNION ALL
  SELECT '1 · columnas de finding_dismissals', c.o, 0,
         CASE WHEN c.data_type IS NULL THEN c.nombre || ' · ⚠️ FALTA'
              WHEN c.data_type = c.tipo AND c.is_nullable = 'YES' THEN c.nombre || ' · está · ' || c.data_type || ' · admite NULL · OK'
              ELSE c.nombre || ' · ⚠️ está, pero ' || c.data_type || ' · admite NULL: ' || c.is_nullable || ' (tiene que ser ' || c.tipo || ' y admitirlo)' END
  FROM columnas c
  UNION ALL
  SELECT '2 · reglas de finding_dismissals', r.o, 0,
         CASE WHEN r.def IS NULL THEN r.nombre || ' · ⚠️ FALTA' ELSE r.nombre || ' · está · ' || r.def END
  FROM reglas r
  UNION ALL
  SELECT '3 · el paso 2 en producción', l.o, 0,
         CASE WHEN e.o IS NULL THEN l.cual || ' · no hay ninguno en la organización'
              ELSE l.cual || ' · ' || to_char(e.created_at AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY HH24:MI') || ' (Madrid) · '
                   || CASE e.analysis_type WHEN 'quick' THEN 'rápido' ELSE 'exhaustivo' END || ' · «' || coalesce(e.document_name, '¿sin nombre?') || '» · '
                   || 'hallazgos con citas: ' || cu.hallazgos || ', con posición: ' || cu.con_posicion || ' · lados: ' || 2 * cu.hallazgos
                   || ' · suma de los contadores: ' || coalesce(v.suma::text, '—') || ' · '
                   || CASE WHEN v.ausentes = 5 THEN 'NO CORRIÓ: sin ningún contador ubicacion.* (si es de antes del push, es lo esperado: lanza uno después)'
                           WHEN v.ausentes > 0 THEN '⚠️ ROTO: faltan ' || v.ausentes || ' de los cinco contadores'
                           WHEN v.descuadres > 0 OR v.estados_raros > 0 OR cu.con_posicion <> cu.hallazgos OR v.suma <> 2 * cu.hallazgos
                             THEN '⚠️ NO CUADRA: los contadores no son lo guardado (mira las líneas de debajo)'
                           ELSE 'CORRE: los cinco contadores están y cuadran con lo guardado' END END
  FROM lista l LEFT JOIN elegidos e ON e.o = l.o LEFT JOIN cuenta cu ON cu.o = l.o LEFT JOIN veredicto v ON v.o = l.o
  UNION ALL
  SELECT '3 · el paso 2 en producción', p.o, p.k,
         '   ' || p.contador || ': ' || coalesce(p.contado::text, 'AUSENTE') || ' · lados guardados en «' || s.estado || '»: ' || p.en_el_jsonb
         || CASE WHEN p.contado IS NOT NULL AND p.contado <> p.en_el_jsonb THEN ' · ⚠️ NO CUADRA' ELSE '' END
  FROM por_contador p JOIN estados s ON s.k = p.k
)
SELECT bloque, o1, o2, texto FROM salida ORDER BY bloque, o1, o2;
