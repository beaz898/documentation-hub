-- ============================================================================
-- supabase-rls-feedback-y-ventanas.sql — RLS en las dos tablas que no lo tenían
-- y las dos funciones del limitador, sólo para el servidor
-- ----------------------------------------------------------------------------
-- ESTADO: EJECUTADO por el director el 09/12/2026, tras la comprobación de las
-- 15:30. Salida leída por Code: feedback y llm_rate_limit_windows con
-- rls=true · politicas=0; las dos funciones con anon=false · authenticated=false
-- · service_role=true. La comprobación de después lo confirma (public=false).
--
-- POR QUÉ (Security Advisor de Supabase, 09/12/2026, rls_disabled_in_public):
-- `public.feedback` y `public.llm_rate_limit_windows` no tienen RLS. Sin RLS,
-- cualquiera con la clave anónima —que viaja en el navegador— puede leerlas y
-- escribirlas por la API REST de Supabase: los mensajes de feedback de todos
-- los usuarios, y las ventanas del limitador de llamadas al modelo. Y puede
-- llamar a las dos funciones del limitador por /rest/v1/rpc.
--
-- QUIÉN LAS TOCA HOY (censo con grep del 09/12, `from('feedback')`,
-- `llm_rate_limit_windows`, `try_acquire_rate_limit`, `adjust_rate_limit_window`):
--   feedback
--     · INSERT  POST /api/feedback            createServiceClient()
--     · DELETE  lib/purge-org.ts (purga)      createServiceClient() en sus tres
--               llamadores: /api/org/purge, /api/admin/purge-expired y el worker
--     · nadie la LEE desde el código.
--   llm_rate_limit_windows
--     · sólo a través de las funciones try_acquire_rate_limit y
--       adjust_rate_limit_window, que llama lib/llm/rate-limiter.ts con
--       createServiceClient() (el worker usa el mismo módulo con su clave de
--       servicio). Las funciones no son SECURITY DEFINER: corren con el rol
--       de quien llama.
-- El navegador no consulta ninguna tabla ni llama a ninguna función (grep de
-- `.from(` y `.rpc(` en app/(authenticated), app/page.tsx, app/invite,
-- app/login, components y hooks: cero resultados).
--
-- QUÉ HACE, en un solo bloque (si algo falla, no cambia nada):
--   1. Activa RLS en las dos tablas y NO crea políticas. La service role se
--      salta RLS, así que todo lo de arriba sigue igual; anon y authenticated
--      dejan de ver y de escribir nada. Es el mismo patrón que
--      finding_dismissals: una política que no otorga nada es un comentario
--      disfrazado.
--   2. Quita a PUBLIC, anon y authenticated el permiso de EJECUTAR las dos
--      funciones, y se lo da explícito a service_role, para que no dependa de
--      haberlo tenido por PUBLIC. Si la firma de una función no es la de abajo,
--      el bloque falla entero (la comprobación enseña la firma real).
--
-- El Advisor pasará a dar, como INFO, «RLS enabled, no policy» para estas dos
-- tablas. Es lo esperado.
--
-- SE PUEDE EJECUTAR DOS VECES: activar RLS ya activado, quitar un permiso que
-- no está y dar uno que ya está no fallan. Probado en PGlite (scratchpad,
-- 09/12) con roles anon, authenticated y service_role: control antes (sin el
-- arreglo, anon y authenticated leen, insertan y llaman al limitador), dos
-- ejecuciones, y después sólo service_role; y con una firma cambiada, el
-- bloque falla y RLS sigue desactivado.
--
-- VUELTA ATRÁS:
--   ALTER TABLE public.feedback               DISABLE ROW LEVEL SECURITY;
--   ALTER TABLE public.llm_rate_limit_windows DISABLE ROW LEVEL SECURITY;
--   GRANT EXECUTE ON FUNCTION public.try_acquire_rate_limit(timestamp with time zone, integer, integer, integer, integer, integer) TO PUBLIC, anon, authenticated;
--   GRANT EXECUTE ON FUNCTION public.adjust_rate_limit_window(timestamp with time zone, integer, integer, integer) TO PUBLIC, anon, authenticated;
-- ============================================================================

DO $parte_a$
BEGIN
  ALTER TABLE public.feedback               ENABLE ROW LEVEL SECURITY;
  ALTER TABLE public.llm_rate_limit_windows ENABLE ROW LEVEL SECURITY;

  REVOKE EXECUTE ON FUNCTION public.try_acquire_rate_limit(timestamp with time zone, integer, integer, integer, integer, integer)
    FROM PUBLIC, anon, authenticated;
  REVOKE EXECUTE ON FUNCTION public.adjust_rate_limit_window(timestamp with time zone, integer, integer, integer)
    FROM PUBLIC, anon, authenticated;
  GRANT EXECUTE ON FUNCTION public.try_acquire_rate_limit(timestamp with time zone, integer, integer, integer, integer, integer)
    TO service_role;
  GRANT EXECUTE ON FUNCTION public.adjust_rate_limit_window(timestamp with time zone, integer, integer, integer)
    TO service_role;
END
$parte_a$;

-- ----------------------------------------------------------------------------
-- COMPROBACIÓN. Esperado: cuatro filas.
--   tabla feedback y llm_rate_limit_windows: rls=true · politicas=0
--   funcion de las dos: anon=false · authenticated=false · service_role=true
-- ----------------------------------------------------------------------------
SELECT 'tabla' AS que, c.relname::text AS objeto,
       format('rls=%s · politicas=%s', c.relrowsecurity::text,
              (SELECT count(*) FROM pg_policies p WHERE p.schemaname = 'public' AND p.tablename = c.relname)) AS valor
FROM pg_class c
WHERE c.relnamespace = 'public'::regnamespace
  AND c.relname IN ('feedback', 'llm_rate_limit_windows')
UNION ALL
SELECT 'funcion', f.proname::text,
       format('anon=%s · authenticated=%s · service_role=%s',
              has_function_privilege('anon', f.oid, 'EXECUTE')::text,
              has_function_privilege('authenticated', f.oid, 'EXECUTE')::text,
              has_function_privilege('service_role', f.oid, 'EXECUTE')::text)
FROM pg_proc f
WHERE f.pronamespace = 'public'::regnamespace
  AND f.proname IN ('try_acquire_rate_limit', 'adjust_rate_limit_window')
ORDER BY 1 DESC, 2;
