-- ============================================================================
-- supabase-seguridad-cierre-politicas.sql — las políticas abiertas, sólo para el
-- servidor; las de user_metadata, fuera
-- ----------------------------------------------------------------------------
-- ESTADO: EJECUTADO por el director el 09/12/2026, tras la parte A. Salida leída
-- por Code: las nueve filas esperadas (las cuatro «Service can manage …» y la de
-- insertar en usage_logs con {service_role}; documents, analysis_results y
-- chat_queries con rls=true y sin políticas). La comprobación de después lo
-- confirma: ya no hay ninguna política con user_metadata.
--
-- DECISIONES (arquitecto, 09/12/2026; el director puede cambiarlas):
--   1. Las cinco políticas con USING (true) o WITH CHECK (true) que no dicen a
--      qué rol se aplican —y por eso valen para todos, también anon— pasan a
--      `TO service_role`:
--        drive_connections   «Service can manage drive connections»   (supabase-setup.sql)
--        document_chunks     «Service can manage document chunks»     (supabase-f20-chunks-estructurados.sql)
--        document_staged     «Service can manage document staged»     (supabase-c4-generation-model.sql)
--        document_tombstones «Service can manage document tombstones» (supabase-tombstones.sql)
--        usage_logs          «Service role can insert usage logs»     (supabase-setup.sql)
--   2. Las cinco que deciden la organización por `user_metadata` —que el propio
--      usuario puede cambiar— se QUITAN y no se pone nada en su lugar: RLS
--      sigue activado y sin políticas, sólo servidor, como finding_dismissals.
--      Una política por pertenencia dejaría a cualquier miembro leer por la API
--      las preguntas del chat de sus compañeros. Si un día hace falta leer
--      desde el navegador, se añade entonces.
--        documents        «Users can view org documents», «Users can insert org
--                         documents», «Users can delete org documents»
--        analysis_results «Users can view org analysis_results»
--        chat_queries     «Users can view org chat_queries»
--   3. Storage NO se toca hasta ver sus políticas.
--
-- POR QUÉ NO ROMPE NADA (censo con grep del 09/12): el navegador no consulta
-- ninguna tabla; en el servidor, todas las lecturas y escrituras de estas ocho
-- tablas van con createServiceClient(), y el worker usa la clave de servicio.
-- La service role se salta RLS.
--
-- UN SOLO BLOQUE: si algo falla, no cambia nada.
--   · ALTER POLICY falla si el nombre o la tabla no existen.
--   · Las cinco de user_metadata se quitan con IF EXISTS, para que la segunda
--     ejecución no falle; y para que un nombre equivocado no pase en silencio,
--     al final el bloque comprueba que en documents, analysis_results y
--     chat_queries no queda ninguna política que mire user_metadata, y que en
--     las cinco tablas abiertas no queda ninguna con true para public, anon o
--     authenticated. Si queda, falla entero.
-- SE PUEDE EJECUTAR DOS VECES.
--
-- Probado en PGlite (scratchpad, 09/12) con las políticas copiadas de los
-- ficheros del repo y roles anon, authenticated y service_role: control antes
-- (anon lee drive_connections y document_chunks e inserta en usage_logs; un
-- usuario con sesión y user_metadata.org_id de otra organización lee sus
-- documentos, análisis y preguntas, e inserta y borra documentos), dos
-- ejecuciones, y después sólo service_role; y con un nombre cambiado en la base,
-- en cualquiera de los dos grupos, el bloque falla y no cambia nada.
--
-- VUELTA ATRÁS (deja las diez como estaban en el repo):
--   ALTER POLICY "Service can manage drive connections"   ON public.drive_connections   TO public;
--   ALTER POLICY "Service can manage document chunks"     ON public.document_chunks     TO public;
--   ALTER POLICY "Service can manage document staged"     ON public.document_staged     TO public;
--   ALTER POLICY "Service can manage document tombstones" ON public.document_tombstones TO public;
--   ALTER POLICY "Service role can insert usage logs"     ON public.usage_logs          TO public;
--   CREATE POLICY "Users can view org analysis_results" ON public.analysis_results
--     FOR SELECT USING (
--       org_id = (SELECT COALESCE(((auth.jwt() -> 'user_metadata'::text) ->> 'org_id'::text), (auth.uid())::text))
--     );
--   CREATE POLICY "Users can view org chat_queries" ON public.chat_queries
--     FOR SELECT USING (
--       org_id = (SELECT COALESCE(((auth.jwt() -> 'user_metadata'::text) ->> 'org_id'::text), (auth.uid())::text))
--     );
--   CREATE POLICY "Users can delete org documents" ON public.documents
--     FOR DELETE USING (
--       org_id = (SELECT COALESCE(
--         ((auth.jwt() -> 'user_metadata'::text) ->> 'org_id'::text),
--         (auth.uid())::text
--       ))
--     );
--   CREATE POLICY "Users can insert org documents" ON public.documents
--     FOR INSERT WITH CHECK (
--       org_id = (SELECT COALESCE(((auth.jwt() -> 'user_metadata'::text) ->> 'org_id'::text), (auth.uid())::text))
--     );
--   CREATE POLICY "Users can view org documents" ON public.documents
--     FOR SELECT USING (
--       org_id = (SELECT COALESCE(((auth.jwt() -> 'user_metadata'::text) ->> 'org_id'::text), (auth.uid())::text))
--     );
-- ============================================================================

DO $cierre$
BEGIN
  -- 1. Las cinco abiertas, sólo para service_role.
  ALTER POLICY "Service can manage drive connections"   ON public.drive_connections   TO service_role;
  ALTER POLICY "Service can manage document chunks"     ON public.document_chunks     TO service_role;
  ALTER POLICY "Service can manage document staged"     ON public.document_staged     TO service_role;
  ALTER POLICY "Service can manage document tombstones" ON public.document_tombstones TO service_role;
  ALTER POLICY "Service role can insert usage logs"     ON public.usage_logs          TO service_role;

  -- 2. Las cinco de user_metadata, fuera.
  DROP POLICY IF EXISTS "Users can view org documents"        ON public.documents;
  DROP POLICY IF EXISTS "Users can insert org documents"      ON public.documents;
  DROP POLICY IF EXISTS "Users can delete org documents"      ON public.documents;
  DROP POLICY IF EXISTS "Users can view org analysis_results" ON public.analysis_results;
  DROP POLICY IF EXISTS "Users can view org chat_queries"     ON public.chat_queries;

  -- 3. Que no quede ninguna con otro nombre: si queda, el bloque entero se deshace.
  IF EXISTS (
    SELECT 1 FROM pg_policies p
    WHERE p.schemaname = 'public'
      AND p.tablename IN ('documents', 'analysis_results', 'chat_queries')
      AND (p.qual ILIKE '%user_metadata%' OR p.with_check ILIKE '%user_metadata%')
  ) THEN
    RAISE EXCEPTION 'Queda una política con user_metadata en documents, analysis_results o chat_queries con un nombre que este fichero no conoce. No se ha cambiado nada.';
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_policies p
    WHERE p.schemaname = 'public'
      AND p.tablename IN ('drive_connections', 'document_chunks', 'document_staged', 'document_tombstones', 'usage_logs')
      AND (p.qual = 'true' OR p.with_check = 'true')
      AND p.roles && ARRAY['public', 'anon', 'authenticated']::name[]
  ) THEN
    RAISE EXCEPTION 'Queda una política abierta (true) para public, anon o authenticated en una de las cinco tablas, con un nombre que este fichero no conoce. No se ha cambiado nada.';
  END IF;
END
$cierre$;

-- ----------------------------------------------------------------------------
-- CÓMO QUEDAN. Esperado:
--   · drive_connections, document_chunks, document_staged, document_tombstones:
--     rls=true y su política «Service can manage …» con roles={service_role}.
--   · usage_logs: rls=true; «Service role can insert usage logs» con
--     roles={service_role}, y «Users can view own usage logs» como estaba.
--   · documents, analysis_results, chat_queries: rls=true y «(sin políticas)».
-- ----------------------------------------------------------------------------
SELECT c.relname::text AS tabla,
       c.relrowsecurity AS rls,
       coalesce(p.policyname::text, '(sin políticas)') AS politica,
       p.cmd,
       p.roles::text AS roles
FROM pg_class c
LEFT JOIN pg_policies p ON p.schemaname = 'public' AND p.tablename = c.relname
WHERE c.relnamespace = 'public'::regnamespace
  AND c.relname IN ('drive_connections', 'document_chunks', 'document_staged', 'document_tombstones',
                    'usage_logs', 'documents', 'analysis_results', 'chat_queries')
ORDER BY c.relname, p.policyname;
