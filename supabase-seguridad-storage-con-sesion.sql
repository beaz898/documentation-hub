-- ============================================================================
-- supabase-seguridad-storage-con-sesion.sql — el bucket `documents`, al menos
-- con sesión
-- ----------------------------------------------------------------------------
-- ESTADO: EJECUTADO por el director el 09/12/2026, desde el editor SQL (no hizo
-- falta el panel). Salida leída por Code: las tres políticas con
-- {authenticated} y la misma condición. La comprobación de antes dio el bucket
-- `documents` privado (public=false), 8 objetos, los 8 bajo la carpeta de un
-- usuario miembro; la de después, las tres con {authenticated} y lo demás igual.
--
-- POR QUÉ (comprobación del 09/12/2026, 15:30): las tres políticas del bucket
-- `documents` en storage.objects son para `public` —es decir, también para
-- anon— y sólo miran `bucket_id = 'documents'`:
--   «Service can read documents»    SELECT
--   «Service can delete documents»  DELETE
--   «Users can upload documents»    INSERT
-- Con la clave anónima, que viaja en el navegador, cualquiera puede listar,
-- descargar, subir y borrar los ficheros originales de todas las
-- organizaciones. Estas políticas no están en el repo: se leyeron de la base.
--
-- QUÉ HACE: las tres pasan de `public` a `authenticated`. Es un cierre
-- INMEDIATO, no el arreglo: un usuario con sesión —y el registro está abierto—
-- sigue alcanzando los ficheros de todos. El arreglo de verdad (cada usuario,
-- sólo su carpeta) va aparte.
--
-- POR QUÉ NO ROMPE NADA (censo con grep del 09/12 de `.storage`):
--   · el NAVEGADOR (hooks/chat/useDocuments.ts) sube (:142) y borra (:71, :81,
--     :265, :452) con el cliente de la sesión, que entra como `authenticated`;
--     no descarga ni lista. Borrar pide en Storage las políticas de SELECT y de
--     DELETE, y las dos siguen para `authenticated`. La subida va precedida de
--     /api/subidas/autorizar, que ya exige sesión.
--   · el SERVIDOR (analyze-v2 :347 y :369, extract-text :53, index-text :297 y
--     :504, ingest :185, :196, :227 y :418, y la purga, lib/purge-org.ts :90 y
--     :93) va con createServiceClient(), que se salta las políticas.
--
-- UN SOLO BLOQUE: si algo falla, no cambia nada. ALTER POLICY falla si el
-- nombre no existe; y al final se comprueba que no queda ninguna política del
-- bucket `documents` para public o anon con otro nombre.
-- SE PUEDE EJECUTAR DOS VECES.
--
-- ⚠️ SIN VERIFICAR: si el editor SQL de Supabase puede cambiar políticas de
-- storage.objects. Si falla con «must be owner of table objects», no ha
-- cambiado nada, y se hace desde el panel: Storage → Policies → bucket
-- `documents` → cada una de las tres → «Target roles»: authenticated.
--
-- Probado en PGlite (scratchpad, 09/12) con las tres políticas tal como las
-- enseñó la comprobación y roles anon, authenticated y service_role: control
-- antes (anon lista, sube y borra), dos ejecuciones, y después anon no ve,
-- no sube y no borra, y authenticated y service_role sí; con un nombre
-- cambiado, falla y no cambia nada.
--
-- VUELTA ATRÁS:
--   ALTER POLICY "Service can read documents"   ON storage.objects TO public;
--   ALTER POLICY "Service can delete documents" ON storage.objects TO public;
--   ALTER POLICY "Users can upload documents"   ON storage.objects TO public;
-- ============================================================================

DO $storage$
BEGIN
  ALTER POLICY "Service can read documents"   ON storage.objects TO authenticated;
  ALTER POLICY "Service can delete documents" ON storage.objects TO authenticated;
  ALTER POLICY "Users can upload documents"   ON storage.objects TO authenticated;

  IF EXISTS (
    SELECT 1 FROM pg_policies p
    WHERE p.schemaname = 'storage' AND p.tablename = 'objects'
      AND p.roles && ARRAY['public', 'anon']::name[]
      AND (coalesce(p.qual, '') || coalesce(p.with_check, '')) ILIKE '%documents%'
  ) THEN
    RAISE EXCEPTION 'Queda una política del bucket documents para public o anon con un nombre que este fichero no conoce. No se ha cambiado nada.';
  END IF;
END
$storage$;

-- ----------------------------------------------------------------------------
-- CÓMO QUEDAN. Esperado: las tres con roles={authenticated}, y ninguna otra de
-- storage.objects para public o anon.
-- ----------------------------------------------------------------------------
SELECT p.policyname::text AS politica, p.cmd, p.roles::text AS roles,
       coalesce(p.qual, '-') AS condicion_using, coalesce(p.with_check, '-') AS condicion_check
FROM pg_policies p
WHERE p.schemaname = 'storage' AND p.tablename = 'objects'
ORDER BY p.policyname;
