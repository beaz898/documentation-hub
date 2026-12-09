-- ============================================================================
-- supabase-seguridad-storage-carpeta-propia.sql — el bucket `documents`, cada
-- usuario sólo en su carpeta
-- ----------------------------------------------------------------------------
-- ESTADO: EJECUTADO por el director el 09/12/2026. Lo que lo acredita es la
-- comprobación de después, leída por Code (la salida de este fichero no se
-- pegó): las tres políticas con {authenticated} y la condición
-- ((bucket_id = 'documents'::text) AND ((storage.foldername(name))[1] =
-- (auth.uid())::text)). La de antes dio 8 objetos, los 8 en la carpeta de su
-- propietario.
--
-- POR QUÉ (arquitecto, 09/12/2026): tras supabase-seguridad-storage-con-sesion.sql
-- las tres políticas del bucket `documents` son para `authenticated`, pero sólo
-- miran `bucket_id = 'documents'`. El registro está abierto: cualquiera que se
-- dé de alta lista, descarga y borra los ficheros originales de todas las
-- organizaciones. Este fichero es el arreglo: cada usuario, sólo su carpeta.
--
-- QUÉ HACE: las tres políticas siguen para `authenticated` y su condición pasa a
--   bucket_id = 'documents' AND (storage.foldername(name))[1] = auth.uid()::text
-- (USING en leer y borrar, WITH CHECK en subir). Los nombres no cambian aunque
-- dos digan «Service can …»: renombrarlas está en la deuda.
--
-- POR QUÉ NO ROMPE NADA (lectura del código del 09/12):
--   · el navegador (hooks/chat/useDocuments.ts) sube en :142 a la ruta que
--     devuelve /api/subidas/autorizar, que la compone el servidor como
--     `${userId}/${marca}-${uuid}` con el usuario de la sesión
--     (lib/subida/referencia.ts:115). Borra en :71, :81, :265 y :452, y las
--     cuatro veces esa misma ruta, la del fichero que acaba de subir esa sesión:
--     ninguna borra un fichero de otro usuario, tampoco al reemplazar (el
--     documento viejo lo borra el servidor).
--   · el servidor va con createServiceClient(), que se salta las políticas.
--   · la comprobación del 09/12 dio 8 objetos en el bucket, los 8 en la carpeta
--     de un usuario miembro. La fila `bucket_propietario` dice además si cada
--     uno está en la carpeta de quien lo subió.
--
-- UN SOLO BLOQUE: si algo falla, no cambia nada. ALTER POLICY falla si el
-- nombre no existe; y al final se comprueba que ninguna política de
-- storage.objects que mire el bucket `documents` queda para public o anon, ni
-- para authenticated sin la condición de la carpeta propia.
-- SE PUEDE EJECUTAR DOS VECES.
--
-- Probado en PGlite (scratchpad, 09/12) con storage.foldername y auth.uid()
-- copiados en su forma y roles anon, authenticated (dos usuarios) y
-- service_role: control antes (cada usuario ve y borra los ficheros del otro),
-- dos ejecuciones, y después cada usuario sube, ve y borra sólo en su carpeta,
-- no ve ni borra la del otro ni sube en ella, anon nada y service_role todo;
-- con un nombre cambiado, falla y no cambia nada.
--
-- VUELTA ATRÁS (deja el cierre del 09/12: sólo con sesión, todo el bucket):
--   ALTER POLICY "Service can read documents"   ON storage.objects TO authenticated USING ((bucket_id = 'documents'::text));
--   ALTER POLICY "Service can delete documents" ON storage.objects TO authenticated USING ((bucket_id = 'documents'::text));
--   ALTER POLICY "Users can upload documents"   ON storage.objects TO authenticated WITH CHECK ((bucket_id = 'documents'::text));
-- ============================================================================

DO $carpeta$
BEGIN
  ALTER POLICY "Service can read documents" ON storage.objects TO authenticated
    USING (bucket_id = 'documents' AND (storage.foldername(name))[1] = auth.uid()::text);
  ALTER POLICY "Service can delete documents" ON storage.objects TO authenticated
    USING (bucket_id = 'documents' AND (storage.foldername(name))[1] = auth.uid()::text);
  ALTER POLICY "Users can upload documents" ON storage.objects TO authenticated
    WITH CHECK (bucket_id = 'documents' AND (storage.foldername(name))[1] = auth.uid()::text);

  IF EXISTS (
    SELECT 1 FROM pg_policies p
    WHERE p.schemaname = 'storage' AND p.tablename = 'objects'
      AND (coalesce(p.qual, '') || coalesce(p.with_check, '')) ILIKE '%documents%'
      AND (
        p.roles && ARRAY['public', 'anon']::name[]
        OR (coalesce(p.qual, '') || coalesce(p.with_check, '')) NOT ILIKE '%foldername(name)%auth.uid()%'
      )
  ) THEN
    RAISE EXCEPTION 'Queda una política del bucket documents para public o anon, o sin la condición de la carpeta propia, con un nombre que este fichero no conoce. No se ha cambiado nada.';
  END IF;
END
$carpeta$;

-- ----------------------------------------------------------------------------
-- CÓMO QUEDAN. Esperado: las tres con roles={authenticated} y la condición
-- de la carpeta propia (en leer y borrar en USING; en subir, en WITH CHECK).
-- ----------------------------------------------------------------------------
SELECT p.policyname::text AS politica, p.cmd, p.roles::text AS roles,
       coalesce(p.qual, '-') AS condicion_using, coalesce(p.with_check, '-') AS condicion_check
FROM pg_policies p
WHERE p.schemaname = 'storage' AND p.tablename = 'objects'
ORDER BY p.policyname;
