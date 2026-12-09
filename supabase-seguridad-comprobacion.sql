-- ============================================================================
-- supabase-seguridad-comprobacion.sql — cómo está la seguridad de las tablas
-- ----------------------------------------------------------------------------
-- SÓLO LEE. No cambia nada, así que no tiene estado de ejecución: se ejecuta
-- ANTES y DESPUÉS de supabase-rls-feedback-y-ventanas.sql y de
-- supabase-seguridad-cierre-politicas.sql (arquitecto, 09/12/2026).
--
-- Devuelve UNA sola tabla (el editor de Supabase sólo enseña el resultado de la
-- última consulta), con tres columnas: comprobacion · objeto · valor.
-- No devuelve ningún token ni texto de documento: sólo nombres, roles,
-- definiciones de políticas y recuentos.
--
--   B-1     a cuántos miembros les coincide el org_id de user_metadata con su
--           organización real (recuentos).
--   B-2     usuarios cuyo user_metadata apunta a una organización que existe y
--           de la que no son miembros (recuento). Mayor que 0 no prueba un
--           ataque: también lo da quien salió de una organización.
--   B-3     las políticas abiertas (USING o WITH CHECK = true), las que miran
--           user_metadata y todas las de Storage: tabla · nombre · orden ·
--           roles · USING · WITH CHECK.
--   tabla   las diez tablas vigiladas: RLS sí o no, y qué pueden anon y
--           authenticated (S select, I insert, U update, D delete; «-» nada).
--   funcion las dos funciones del limitador: SECURITY DEFINER sí o no, y quién
--           puede ejecutarlas (PUBLIC, anon, authenticated, service_role).
--   otra_tabla_sin_rls     cualquier otra tabla de public sin RLS.
--   otra_politica_abierta  cualquier otra política de public con USING o
--           WITH CHECK = true para public, anon o authenticated.
--
-- Probado en PGlite (scratchpad, 09/12) con roles anon, authenticated y
-- service_role, antes y después de los dos arreglos.
-- ============================================================================

WITH
vigiladas(orden, tabla, por_que) AS (VALUES
  (1, 'drive_connections',      'USING (true)'),
  (2, 'document_chunks',        'USING (true)'),
  (3, 'document_staged',        'USING (true)'),
  (4, 'document_tombstones',    'USING (true)'),
  (5, 'usage_logs',             'WITH CHECK (true)'),
  (6, 'documents',              'user_metadata'),
  (7, 'analysis_results',       'user_metadata'),
  (8, 'chat_queries',           'user_metadata'),
  (9, 'feedback',               'sin RLS (parte A)'),
  (10, 'llm_rate_limit_windows', 'sin RLS (parte A)')
),
permisos(rol) AS (VALUES ('anon'), ('authenticated')),
filas AS (
  -- B-1
  SELECT 10 AS o, 'B-1'::text AS comprobacion, x.objeto, x.valor
  FROM (
    SELECT count(*)::text AS miembros,
           count(*) FILTER (WHERE u.raw_user_meta_data ->> 'org_id' = m.org_id::text)::text  AS coincide,
           count(*) FILTER (WHERE u.raw_user_meta_data ->> 'org_id' IS NULL)::text          AS sin_metadata,
           count(*) FILTER (WHERE u.raw_user_meta_data ->> 'org_id' <> m.org_id::text)::text AS distinta
    FROM public.memberships m JOIN auth.users u ON u.id = m.user_id
  ) b, LATERAL (VALUES ('miembros', b.miembros), ('metadata_coincide', b.coincide),
                       ('sin_metadata', b.sin_metadata), ('metadata_distinta', b.distinta)) x(objeto, valor)

  UNION ALL
  -- B-2
  SELECT 20, 'B-2', 'usuarios_que_apuntan_a_una_org_ajena', count(*)::text
  FROM auth.users u
  WHERE EXISTS (SELECT 1 FROM public.organizations o WHERE o.id::text = u.raw_user_meta_data ->> 'org_id')
    AND NOT EXISTS (SELECT 1 FROM public.memberships m
                     WHERE m.user_id = u.id AND m.org_id::text = u.raw_user_meta_data ->> 'org_id')

  UNION ALL
  -- B-3
  SELECT 30, 'B-3', format('%s.%s · %s', p.schemaname, p.tablename, p.policyname),
         format('%s · roles=%s · using=%s · check=%s', p.cmd, p.roles::text,
                coalesce(p.qual, '-'), coalesce(p.with_check, '-'))
  FROM pg_policies p
  WHERE p.qual = 'true' OR p.with_check = 'true'
     OR p.qual ILIKE '%user_metadata%' OR p.with_check ILIKE '%user_metadata%'
     OR p.schemaname = 'storage'

  UNION ALL
  -- Las diez tablas vigiladas
  SELECT 40 + v.orden, 'tabla', format('%s (%s)', v.tabla, v.por_que),
         CASE WHEN c.oid IS NULL THEN 'NO EXISTE' ELSE format('rls=%s · %s', c.relrowsecurity::text, (
           SELECT string_agg(format('%s=%s', r.rol, coalesce(nullif(concat(
                    CASE WHEN has_table_privilege(r.rol, c.oid, 'SELECT') THEN 'S' END,
                    CASE WHEN has_table_privilege(r.rol, c.oid, 'INSERT') THEN 'I' END,
                    CASE WHEN has_table_privilege(r.rol, c.oid, 'UPDATE') THEN 'U' END,
                    CASE WHEN has_table_privilege(r.rol, c.oid, 'DELETE') THEN 'D' END), ''), '-')), ' · ' ORDER BY r.rol)
           FROM permisos r)) END
  FROM vigiladas v
  LEFT JOIN pg_class c ON c.relname = v.tabla
                      AND c.relnamespace = 'public'::regnamespace AND c.relkind IN ('r', 'p')

  UNION ALL
  -- Las dos funciones del limitador
  SELECT 60, 'funcion', format('%s(%s)', f.proname, pg_get_function_identity_arguments(f.oid)),
         format('security_definer=%s · public=%s · anon=%s · authenticated=%s · service_role=%s',
                f.prosecdef::text,
                EXISTS (SELECT 1 FROM aclexplode(coalesce(f.proacl, acldefault('f', f.proowner))) a
                         WHERE a.grantee = 0 AND a.privilege_type = 'EXECUTE')::text,
                has_function_privilege('anon', f.oid, 'EXECUTE')::text,
                has_function_privilege('authenticated', f.oid, 'EXECUTE')::text,
                has_function_privilege('service_role', f.oid, 'EXECUTE')::text)
  FROM pg_proc f
  WHERE f.pronamespace = 'public'::regnamespace
    AND f.proname IN ('try_acquire_rate_limit', 'adjust_rate_limit_window')

  UNION ALL
  -- Cualquier otra tabla de public sin RLS
  SELECT 70, 'otra_tabla_sin_rls', c.relname, 'rls=false'
  FROM pg_class c
  WHERE c.relnamespace = 'public'::regnamespace AND c.relkind IN ('r', 'p')
    AND NOT c.relrowsecurity
    AND c.relname NOT IN (SELECT tabla FROM vigiladas)

  UNION ALL
  -- Cualquier otra política abierta de public
  SELECT 80, 'otra_politica_abierta', format('%s · %s', p.tablename, p.policyname),
         format('%s · roles=%s · using=%s · check=%s', p.cmd, p.roles::text,
                coalesce(p.qual, '-'), coalesce(p.with_check, '-'))
  FROM pg_policies p
  WHERE p.schemaname = 'public'
    AND (p.qual = 'true' OR p.with_check = 'true')
    AND p.roles && ARRAY['public', 'anon', 'authenticated']::name[]
    AND p.tablename NOT IN (SELECT tabla FROM vigiladas)
)
SELECT comprobacion, objeto, valor
FROM filas
ORDER BY o, objeto;
