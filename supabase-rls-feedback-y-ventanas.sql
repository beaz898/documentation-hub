-- ============================================================================
-- supabase-rls-feedback-y-ventanas.sql — RLS en las dos tablas que no lo tenían
-- ----------------------------------------------------------------------------
-- ⚠️ ESTADO: PENDIENTE DE EJECUTAR. Pasa a EJECUTADO sólo cuando el director lo
-- confirme.
--
-- POR QUÉ (Security Advisor de Supabase, 09/12/2026, rls_disabled_in_public):
-- `public.feedback` y `public.llm_rate_limit_windows` no tienen RLS. Sin RLS,
-- cualquiera con la clave anónima —que viaja en el navegador— puede leerlas y
-- escribirlas por la API REST de Supabase: los mensajes de feedback de todos
-- los usuarios, y las ventanas del limitador de llamadas al modelo.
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
-- El navegador no consulta ninguna tabla (grep de `.from(` y `.rpc(` en
-- app/(authenticated), app/page.tsx, app/invite, app/login, components y
-- hooks: cero resultados).
--
-- QUÉ HACE: activa RLS y NO crea políticas. La service role se salta RLS, así
-- que todo lo de arriba sigue igual; anon y authenticated dejan de ver y de
-- escribir nada. Es el mismo patrón que finding_dismissals y por la misma
-- razón: una política que no otorga nada es un comentario disfrazado.
-- Efecto secundario buscado: hoy cualquiera con la clave anónima puede llamar
-- a las dos funciones del limitador por /rest/v1/rpc; con RLS activado, esa
-- llamada falla al tocar la tabla.
--
-- El Advisor pasará a dar, como INFO, «RLS enabled, no policy» para estas dos
-- tablas. Es lo esperado.
--
-- SE PUEDE EJECUTAR DOS VECES: ENABLE ROW LEVEL SECURITY no falla si ya está
-- activado. Probado en PGlite (scratchpad, 09/12): dos ejecuciones seguidas,
-- un rol sin BYPASSRLS ve 0 filas e inserta con error, y un rol con BYPASSRLS
-- inserta, lee, borra y llama a las dos funciones.
--
-- VUELTA ATRÁS:
--   ALTER TABLE public.feedback               DISABLE ROW LEVEL SECURITY;
--   ALTER TABLE public.llm_rate_limit_windows DISABLE ROW LEVEL SECURITY;
-- ============================================================================

ALTER TABLE public.feedback               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.llm_rate_limit_windows ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- COMPROBACIÓN. Esperado: dos filas, rls_activado = true y politicas = 0 en las
-- dos.
-- ----------------------------------------------------------------------------
SELECT c.relname                                    AS tabla,
       c.relrowsecurity                             AS rls_activado,
       (SELECT count(*) FROM pg_policies p
         WHERE p.schemaname = 'public' AND p.tablename = c.relname) AS politicas
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname IN ('feedback', 'llm_rate_limit_windows')
ORDER BY c.relname;
