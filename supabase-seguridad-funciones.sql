-- ============================================================================
-- supabase-seguridad-funciones.sql — las funciones de public: search_path fijo,
-- y las que sólo llama el servidor, sólo para service_role
-- ----------------------------------------------------------------------------
-- ESTADO: EJECUTADO por el director el 09/12/2026. Salida leída por Code: las
-- nueve con search_path=public, pg_temp; las cinco que no son de trigger con
-- anon=false · authenticated=false · service_role=true; las cuatro de trigger
-- con sus permisos de antes. La comprobación de antes dio exactamente estas
-- nueve funciones en public (ninguna más); la de después lo confirma.
--
-- POR QUÉ (Security Advisor de Supabase, 09/12/2026, tras cerrar los errores):
-- avisos function_search_path_mutable en las nueve funciones de abajo. Y,
-- mirando de paso quién puede ejecutarlas: las nueve se crean sin REVOKE, así
-- que anon y authenticated pueden llamar por /rest/v1/rpc a las tres que no
-- son de trigger y que hoy no se tocaron (consume_credits, transfer_owner,
-- append_step_to_message).
--
-- LAS NUEVE (las de supabase-setup.sql y supabase-transfer-owner-rpc.sql;
-- ninguna es SECURITY DEFINER, todas corren con el rol de quien llama):
--   con llamador, y el llamador es SIEMPRE el servidor con createServiceClient()
--   (censo con grep del 09/12 de `.rpc(` en app, lib, hooks, components y worker):
--     consume_credits(uuid, integer)         lib/credits.ts:88; agent/.../message:162
--     transfer_owner(uuid, uuid, uuid)       api/team/transfer-owner:49, que antes
--                                            comprueba que quien llama es el owner
--     append_step_to_message(uuid, jsonb)    lib/agent/persist-conv.ts:105
--     try_acquire_rate_limit(...)            lib/llm/rate-limiter.ts:51  (permisos
--     adjust_rate_limit_window(...)          lib/llm/rate-limiter.ts:105  ya cerrados hoy)
--   de trigger (nadie las llama; un trigger las dispara):
--     set_updated_at(), update_updated_at(), update_agent_tasks_updated_at(),
--     propagate_last_message_at()
--
-- QUÉ HACE, en un solo bloque (si algo falla, no cambia nada):
--   1. Fija `search_path = public, pg_temp` en las nueve. Todas usan tablas de
--      public sin esquema y funciones de pg_catalog, que se busca siempre.
--   2. Quita a PUBLIC, anon y authenticated el permiso de EJECUTAR las tres
--      que no estaban cerradas, y se lo da explícito a service_role.
--      A las de trigger no se les quitan permisos: llamarlas fuera de un
--      trigger ya falla, y no es lo que avisa el Advisor.
--   3. Comprueba al final, sobre TODAS las funciones de public que no son de
--      una extensión, conozca o no este fichero sus nombres: que ninguna que
--      no sea de trigger la puedan ejecutar anon o authenticated, y que todas
--      tienen el search_path fijado. Si no, falla entero: hay una función en
--      la base que el repo no tiene, y se mira antes de tocarla.
-- SE PUEDE EJECUTAR DOS VECES.
--
-- Probado en PGlite (scratchpad, 09/12) con las nueve funciones copiadas de
-- los ficheros del repo, sus tablas y sus políticas: control antes (anon y un
-- usuario con sesión pueden llamar a las tres), dos ejecuciones, después sólo
-- service_role las llama y descuenta, transfiere y añade el paso; los
-- triggers siguen disparando para un usuario con sesión; con una firma
-- cambiada, o con una función de más en public, falla y no cambia nada.
--
-- VUELTA ATRÁS (deja las nueve como estaban antes de este fichero):
--   ALTER FUNCTION public.consume_credits(uuid, integer) RESET search_path;
--   ALTER FUNCTION public.transfer_owner(uuid, uuid, uuid) RESET search_path;
--   ALTER FUNCTION public.append_step_to_message(uuid, jsonb) RESET search_path;
--   ALTER FUNCTION public.try_acquire_rate_limit(timestamp with time zone, integer, integer, integer, integer, integer) RESET search_path;
--   ALTER FUNCTION public.adjust_rate_limit_window(timestamp with time zone, integer, integer, integer) RESET search_path;
--   ALTER FUNCTION public.set_updated_at() RESET search_path;
--   ALTER FUNCTION public.update_updated_at() RESET search_path;
--   ALTER FUNCTION public.update_agent_tasks_updated_at() RESET search_path;
--   ALTER FUNCTION public.propagate_last_message_at() RESET search_path;
--   GRANT EXECUTE ON FUNCTION public.consume_credits(uuid, integer) TO PUBLIC, anon, authenticated;
--   GRANT EXECUTE ON FUNCTION public.transfer_owner(uuid, uuid, uuid) TO PUBLIC, anon, authenticated;
--   GRANT EXECUTE ON FUNCTION public.append_step_to_message(uuid, jsonb) TO PUBLIC, anon, authenticated;
-- ============================================================================

DO $funciones$
BEGIN
  -- 1. search_path fijo en las nueve.
  ALTER FUNCTION public.consume_credits(uuid, integer) SET search_path = public, pg_temp;
  ALTER FUNCTION public.transfer_owner(uuid, uuid, uuid) SET search_path = public, pg_temp;
  ALTER FUNCTION public.append_step_to_message(uuid, jsonb) SET search_path = public, pg_temp;
  ALTER FUNCTION public.try_acquire_rate_limit(timestamp with time zone, integer, integer, integer, integer, integer) SET search_path = public, pg_temp;
  ALTER FUNCTION public.adjust_rate_limit_window(timestamp with time zone, integer, integer, integer) SET search_path = public, pg_temp;
  ALTER FUNCTION public.set_updated_at() SET search_path = public, pg_temp;
  ALTER FUNCTION public.update_updated_at() SET search_path = public, pg_temp;
  ALTER FUNCTION public.update_agent_tasks_updated_at() SET search_path = public, pg_temp;
  ALTER FUNCTION public.propagate_last_message_at() SET search_path = public, pg_temp;

  -- 2. Las tres que sólo llama el servidor, sólo para service_role.
  REVOKE EXECUTE ON FUNCTION public.consume_credits(uuid, integer) FROM PUBLIC, anon, authenticated;
  REVOKE EXECUTE ON FUNCTION public.transfer_owner(uuid, uuid, uuid) FROM PUBLIC, anon, authenticated;
  REVOKE EXECUTE ON FUNCTION public.append_step_to_message(uuid, jsonb) FROM PUBLIC, anon, authenticated;
  GRANT EXECUTE ON FUNCTION public.consume_credits(uuid, integer) TO service_role;
  GRANT EXECUTE ON FUNCTION public.transfer_owner(uuid, uuid, uuid) TO service_role;
  GRANT EXECUTE ON FUNCTION public.append_step_to_message(uuid, jsonb) TO service_role;

  -- 3. Sobre TODAS las de public que no son de una extensión, se llamen como se llamen.
  IF EXISTS (
    SELECT 1 FROM pg_proc f
    WHERE f.pronamespace = 'public'::regnamespace
      AND f.prorettype <> 'trigger'::regtype
      AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.classid = 'pg_proc'::regclass AND d.objid = f.oid AND d.deptype = 'e')
      AND (has_function_privilege('anon', f.oid, 'EXECUTE') OR has_function_privilege('authenticated', f.oid, 'EXECUTE'))
  ) THEN
    RAISE EXCEPTION 'Queda una función de public que anon o authenticated pueden ejecutar, con un nombre o una firma que este fichero no conoce. No se ha cambiado nada.';
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_proc f
    WHERE f.pronamespace = 'public'::regnamespace
      AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.classid = 'pg_proc'::regclass AND d.objid = f.oid AND d.deptype = 'e')
      AND NOT EXISTS (SELECT 1 FROM unnest(coalesce(f.proconfig, '{}'::text[])) c WHERE c LIKE 'search_path=%')
  ) THEN
    RAISE EXCEPTION 'Queda una función de public sin search_path fijo, con un nombre o una firma que este fichero no conoce. No se ha cambiado nada.';
  END IF;
END
$funciones$;

-- ----------------------------------------------------------------------------
-- CÓMO QUEDAN. Esperado: nueve filas, todas con search_path_fijo=true; las
-- cinco que no son de trigger con anon=false · authenticated=false ·
-- service_role=true; las cuatro de trigger, con sus permisos de antes.
-- ----------------------------------------------------------------------------
SELECT format('%s(%s)', f.proname, pg_get_function_identity_arguments(f.oid)) AS funcion,
       (f.prorettype = 'trigger'::regtype)::text AS trigger,
       f.prosecdef::text AS security_definer,
       coalesce(array_to_string(f.proconfig, ' '), '-') AS config,
       has_function_privilege('anon', f.oid, 'EXECUTE')::text AS anon,
       has_function_privilege('authenticated', f.oid, 'EXECUTE')::text AS authenticated,
       has_function_privilege('service_role', f.oid, 'EXECUTE')::text AS service_role
FROM pg_proc f
WHERE f.pronamespace = 'public'::regnamespace
  AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.classid = 'pg_proc'::regclass AND d.objid = f.oid AND d.deptype = 'e')
ORDER BY 2, 1;
