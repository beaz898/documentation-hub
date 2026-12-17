-- ============================================================================
-- supabase-seguridad-anon-tablas.sql — anon, sin ningún privilegio sobre las tablas, vistas y secuencias de public
-- ----------------------------------------------------------------------------
-- ESTADO: ✅ EJECUTADO por el director el 17/12/2026, después del push 910eaf4 y de la comprobación de antes.
-- Salida leída por Code: «anon: 0 tablas o vistas con algún privilegio, de 24 en public · authenticated: 24, sin tocar».
-- La comprobación de después lo confirma. El director, después: «parece que doclity sigue funcionando bien».
--
-- POR QUÉ (arquitecto, 17/12/2026, 08:50; abierto desde el 09/12): la clave anónima viaja en el navegador y las tablas
-- de public conservan los privilegios que Supabase da a anon por defecto; hoy sólo las frena RLS. Nadie las usa con
-- esa clave (censo del 17/12, en la cabecera de la comprobación): el navegador sólo toca Auth y Storage, y el servidor
-- y el worker van con service_role. Las funciones se cerraron el 09/12 (supabase-seguridad-funciones.sql).
--
-- QUÉ HACE, en un solo bloque (si algo falla, no cambia nada):
--   1. Quita a anon TODOS los privilegios sobre todas las tablas, vistas y secuencias de public.
--   2. Comprueba al final, sobre cada objeto de public que no es de una extensión, que anon no tiene NINGÚN privilegio
--      efectivo. Si queda alguno (por ejemplo, uno concedido a PUBLIC, que el REVOKE a anon no quita, o un objeto cuyo
--      dueño no es quien ejecuta), falla entero y no cambia nada: se mira antes de tocarlo.
-- NO TOCA: authenticated, service_role, el esquema, las funciones, Storage, RLS ni las políticas. Tampoco los
-- privilegios por defecto de lo que se cree después (ver la propuesta en el informe del 17/12).
-- SE PUEDE EJECUTAR DOS VECES.
--
-- SALIDA ESPERADA: una fila, «anon: 0 tablas o vistas con algún privilegio, de N en public · authenticated: M, sin tocar».
--
-- Probado en PGlite (claude/arneses/seg/supabase-seguridad-anon.test.ts): con los privilegios por defecto de Supabase,
-- dos ejecuciones; después anon no lee ni escribe ninguna tabla ni usa ninguna secuencia, authenticated y service_role
-- siguen igual; con una concesión a PUBLIC, falla y no cambia nada.
--
-- VUELTA ATRÁS (deja a anon como lo deja Supabase por defecto; es exacta si la comprobación de ANTES dio todos los
-- objetos con todos sus privilegios para anon):
--   GRANT ALL ON ALL TABLES IN SCHEMA public TO anon;
--   GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon;
-- ============================================================================
DO $$
DECLARE
  quedan text;
BEGIN
  REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
  REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;

  SELECT string_agg(c.relname, ', ' ORDER BY c.relname) INTO quedan
  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p', 'v', 'm', 'f', 'S')
    AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.classid = 'pg_class'::regclass AND d.objid = c.oid AND d.deptype = 'e')
    AND CASE WHEN c.relkind = 'S' THEN
          has_sequence_privilege('anon', c.oid, 'USAGE') OR has_sequence_privilege('anon', c.oid, 'SELECT')
          OR has_sequence_privilege('anon', c.oid, 'UPDATE')
        ELSE
          has_table_privilege('anon', c.oid, 'SELECT') OR has_table_privilege('anon', c.oid, 'INSERT')
          OR has_table_privilege('anon', c.oid, 'UPDATE') OR has_table_privilege('anon', c.oid, 'DELETE')
          OR has_table_privilege('anon', c.oid, 'TRUNCATE') OR has_table_privilege('anon', c.oid, 'REFERENCES')
          OR has_table_privilege('anon', c.oid, 'TRIGGER')
        END;

  IF quedan IS NOT NULL THEN
    RAISE EXCEPTION 'anon conserva privilegios en: % (¿concedidos a PUBLIC, o de otro dueño?). No se ha cambiado nada.', quedan;
  END IF;
END $$;

SELECT format('anon: %s tablas o vistas con algún privilegio, de %s en public · authenticated: %s, sin tocar',
  count(*) FILTER (WHERE has_table_privilege('anon', c.oid, 'SELECT') OR has_table_privilege('anon', c.oid, 'INSERT')
                      OR has_table_privilege('anon', c.oid, 'UPDATE') OR has_table_privilege('anon', c.oid, 'DELETE')),
  count(*),
  count(*) FILTER (WHERE has_table_privilege('authenticated', c.oid, 'SELECT') OR has_table_privilege('authenticated', c.oid, 'INSERT')
                      OR has_table_privilege('authenticated', c.oid, 'UPDATE') OR has_table_privilege('authenticated', c.oid, 'DELETE'))
) AS resultado
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p', 'v', 'm', 'f')
  AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.classid = 'pg_class'::regclass AND d.objid = c.oid AND d.deptype = 'e');
