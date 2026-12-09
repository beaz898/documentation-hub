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
--   funcion_public  TODAS las funciones de public que no son de una
--           extensión: si es de trigger, SECURITY DEFINER sí o no, si tiene
--           el search_path fijado, y si anon, authenticated y service_role
--           pueden ejecutarla. Sólo nombres y permisos. Añadido el 09/12 tras
--           los avisos function_search_path_mutable del Advisor.
--   otra_tabla_sin_rls     cualquier otra tabla de public sin RLS.
--   otra_politica_abierta  cualquier otra política de public con USING o
--           WITH CHECK = true para public, anon o authenticated.
--   storage       RLS de storage.objects.
--   bucket        cada bucket: si es público y cuántos objetos tiene.
--   bucket_rutas  por bucket, de qué es la primera carpeta de cada ruta: un
--           usuario miembro, un usuario sin membresía, una organización u otra
--           cosa (recuentos; ningún nombre de fichero). Añadido el 09/12 tras
--           ver las políticas de Storage abiertas a public.
--   bucket_propietario  por bucket, si la primera carpeta de la ruta es el
--           propietario del objeto (quien lo subió, según Storage), otro, o el
--           objeto no tiene propietario (recuentos; ningún nombre de fichero).
--           Añadido el 09/12, antes de la política por carpeta propia: un
--           objeto en la carpeta de otro es uno que quien lo subió deja de
--           poder borrar desde el navegador.
--   drive_total       cuántas conexiones de Drive hay, y cuántos documentos
--           vienen de cada proveedor (recuentos).
--   drive_conexion    por conexión, numerada por fecha de creación y SIN
--           organización, cuenta ni token: proveedor; si cada token tiene la
--           forma cifrada de lib/crypto.ts (iv:authTag:texto, en hex), está en
--           claro o vacío; si la carpeta guardada es la raíz; y las fechas:
--           creada, updated_at (si la columna existe; el repo no la tiene),
--           última sincronización y caducidad del acceso (cada renovación la
--           mueve a una hora después). Añadido el 09/12: la tabla estuvo
--           abierta para leer y escribir sin sesión. Ninguna de estas fechas
--           cambia por fuerza si alguien escribió en la fila sin pasar por la
--           aplicación.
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
  -- Todas las funciones de public que no son de una extensión: sólo nombres y permisos
  SELECT 61, 'funcion_public', format('%s(%s)', f.proname, pg_get_function_identity_arguments(f.oid)),
         format('trigger=%s · security_definer=%s · search_path_fijo=%s · anon=%s · authenticated=%s · service_role=%s',
                (f.prorettype = 'trigger'::regtype)::text,
                f.prosecdef::text,
                EXISTS (SELECT 1 FROM unnest(coalesce(f.proconfig, '{}'::text[])) c WHERE c LIKE 'search_path=%')::text,
                has_function_privilege('anon', f.oid, 'EXECUTE')::text,
                has_function_privilege('authenticated', f.oid, 'EXECUTE')::text,
                has_function_privilege('service_role', f.oid, 'EXECUTE')::text)
  FROM pg_proc f
  WHERE f.pronamespace = 'public'::regnamespace
    AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.classid = 'pg_proc'::regclass AND d.objid = f.oid AND d.deptype = 'e')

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

  UNION ALL
  -- Storage: RLS de storage.objects
  SELECT 90, 'storage', 'storage.objects', format('rls=%s', c.relrowsecurity::text)
  FROM pg_class c
  WHERE c.relnamespace = 'storage'::regnamespace AND c.relname = 'objects'

  UNION ALL
  -- Storage: cada bucket, si es público y cuántos objetos tiene (sin nombres de fichero)
  SELECT 91, 'bucket', b.id,
         format('public=%s · objetos=%s', b.public::text,
                (SELECT count(*) FROM storage.objects o WHERE o.bucket_id = b.id))
  FROM storage.buckets b

  UNION ALL
  -- Storage: de qué es la primera carpeta de cada ruta, por bucket (recuentos, sin nombres)
  SELECT 92, 'bucket_rutas', r.bucket_id,
         format('usuario_miembro=%s · usuario_sin_membresia=%s · organizacion=%s · otra=%s',
                count(*) FILTER (WHERE r.clase = 'miembro'), count(*) FILTER (WHERE r.clase = 'usuario'),
                count(*) FILTER (WHERE r.clase = 'org'), count(*) FILTER (WHERE r.clase = 'otra'))
  FROM (
    SELECT o.bucket_id,
           CASE
             WHEN EXISTS (SELECT 1 FROM public.memberships m WHERE m.user_id::text = split_part(o.name, '/', 1)) THEN 'miembro'
             WHEN EXISTS (SELECT 1 FROM auth.users u WHERE u.id::text = split_part(o.name, '/', 1)) THEN 'usuario'
             WHEN EXISTS (SELECT 1 FROM public.organizations g WHERE g.id::text = split_part(o.name, '/', 1)) THEN 'org'
             ELSE 'otra'
           END AS clase
    FROM storage.objects o
  ) r
  GROUP BY r.bucket_id

  UNION ALL
  -- Storage: si la primera carpeta es el propietario del objeto (recuentos, sin nombres).
  -- El propietario se lee de owner_id o, si no está, de owner, por to_jsonb: así no
  -- falla aunque la versión de Storage del proyecto no tenga una de las dos columnas.
  SELECT 93, 'bucket_propietario', r.bucket_id,
         format('carpeta_del_propietario=%s · carpeta_de_otro=%s · sin_propietario=%s',
                count(*) FILTER (WHERE r.clase = 'propia'), count(*) FILTER (WHERE r.clase = 'otra'),
                count(*) FILTER (WHERE r.clase = 'sin'))
  FROM (
    SELECT o.bucket_id,
           CASE
             WHEN coalesce(to_jsonb(o) ->> 'owner_id', to_jsonb(o) ->> 'owner') IS NULL THEN 'sin'
             WHEN coalesce(to_jsonb(o) ->> 'owner_id', to_jsonb(o) ->> 'owner') = split_part(o.name, '/', 1) THEN 'propia'
             ELSE 'otra'
           END AS clase
    FROM storage.objects o
  ) r
  GROUP BY r.bucket_id

  UNION ALL
  -- Drive: cuántas conexiones y cuántos documentos de cada proveedor (recuentos)
  SELECT 94, 'drive_total', 'conexiones', (SELECT count(*) FROM public.drive_connections)::text
  UNION ALL
  SELECT 94, 'drive_total', 'documentos ' || p.source, count(d.id)::text
  FROM (VALUES ('google_drive'), ('onedrive')) AS p(source)
  LEFT JOIN public.documents d ON d.source = p.source
  GROUP BY p.source

  UNION ALL
  -- Drive: por conexión, sin organización, cuenta ni token. La forma cifrada es la que
  -- reconoce decrypt() en lib/crypto.ts: tres partes en hexadecimal separadas por «:».
  SELECT 95, 'drive_conexion', format('conexion %s', k.n),
         format('proveedor=%s · access_token=%s · refresh_token=%s · carpeta_raiz=%s · creada=%s · updated_at=%s · ultima_sync=%s · acceso_caduca=%s',
                k.provider, k.access, k.refresh, k.raiz, k.creada, k.actualizada, k.sync, k.caduca)
  FROM (
    SELECT row_number() OVER (ORDER BY c.created_at, c.id) AS n,
           c.provider,
           CASE WHEN coalesce(c.access_token, '') = '' THEN 'vacio'
                WHEN c.access_token ~* '^[0-9a-f]+:[0-9a-f]+:[0-9a-f]+$' THEN 'cifrado' ELSE 'EN_CLARO' END AS access,
           CASE WHEN coalesce(c.refresh_token, '') = '' THEN 'vacio'
                WHEN c.refresh_token ~* '^[0-9a-f]+:[0-9a-f]+:[0-9a-f]+$' THEN 'cifrado' ELSE 'EN_CLARO' END AS refresh,
           (c.folder_id = 'root')::text AS raiz,
           coalesce(to_char(c.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI "UTC"'), '-') AS creada,
           coalesce(to_char((to_jsonb(c) ->> 'updated_at')::timestamptz AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI "UTC"'),
                    'sin columna o vacía') AS actualizada,
           coalesce(to_char(c.last_synced_at AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI "UTC"'), '-') AS sync,
           coalesce(to_char(c.token_expires_at AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI "UTC"'), '-') AS caduca
    FROM public.drive_connections c
  ) k
)
SELECT comprobacion, objeto, valor
FROM filas
ORDER BY o, objeto;
