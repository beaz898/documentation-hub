-- ============================================================================
-- supabase-seguridad-anon-comprobacion.sql — SÓLO LECTURA: qué privilegios tienen anon y authenticated sobre cada
-- tabla, vista y secuencia de public, y los privilegios por defecto de las que nazcan
-- ----------------------------------------------------------------------------
-- ESTADO: ✅ EJECUTADA por el director el 17/12/2026, antes y después de supabase-seguridad-anon-tablas.sql (después del
-- push 910eaf4). Salidas leídas por Code. ANTES: 24 tablas, 0 vistas, 0 secuencias, 0 de extensiones, las 24 con RLS;
-- anon y authenticated con los siete privilegios en las 24. DESPUÉS: anon «ninguno»; authenticated, las 24 igual.
-- El bloque 3, igual las dos veces: postgres y supabase_admin dan por defecto a anon y a authenticated todo sobre
-- tablas y secuencias nuevas (también MAINTAIN, que esta comprobación no mira) y EXECUTE sobre funciones nuevas.
-- Se puede volver a ejecutar cuando haga falta: es sólo lectura.
-- Sólo SELECT: no escribe, no borra, no cambia nada.
--
-- POR QUÉ (arquitecto, 17/12/2026, 08:50; abierto desde el incidente del 09/12, claude/Incidente_Seguridad_09-12-2026.md
-- §5): la clave anónima viaja en el navegador, y las tablas de public conservan los privilegios que Supabase da a anon
-- por defecto. Hoy sólo las frena RLS. La aplicación no las usa con esa clave: el navegador no consulta ninguna tabla
-- (censo del 17/12: ningún `.from(` ni `.rpc(` fuera de Storage en app/(authenticated), app/page.tsx, app/invite,
-- app/login, app/legal, components, contexts y hooks) y todo el servidor va con createServiceClient() (service_role);
-- el worker, también.
--
-- QUÉ ENSEÑA (columnas: bloque, o1, texto):
--   0 · titular       cuántos objetos hay en public y cuántos tienen algún privilegio para anon y para authenticated;
--   1 · anon          una fila por objeto con algún privilegio de anon: clase, nombre, RLS y la lista de privilegios;
--   2 · authenticated lo mismo para authenticated (sólo informe: no lo toca el cambio);
--   3 · por defecto   los privilegios que recibirán anon y authenticated en lo que se cree en public (pg_default_acl),
--                     por rol creador y clase;
--   4 · extensiones   objetos de public que son de una extensión (el cambio no los toca; se dicen aparte).
-- Los privilegios son los EFECTIVOS (has_table_privilege / has_sequence_privilege): cuentan también los concedidos a
-- PUBLIC.
--
-- Probado en PGlite (claude/arneses/seg/supabase-seguridad-anon.test.ts): antes, con los privilegios por defecto de
-- Supabase; después del cambio, anon a cero y authenticated igual; y una concesión a PUBLIC, que se ve.
-- ============================================================================
WITH objetos AS (
  SELECT c.oid, c.relname,
         CASE c.relkind WHEN 'r' THEN 'tabla' WHEN 'p' THEN 'tabla' WHEN 'v' THEN 'vista'
                        WHEN 'm' THEN 'vista materializada' WHEN 'f' THEN 'tabla foránea' ELSE 'secuencia' END AS clase,
         c.relrowsecurity AS rls,
         EXISTS (SELECT 1 FROM pg_depend d WHERE d.classid = 'pg_class'::regclass AND d.objid = c.oid AND d.deptype = 'e') AS de_extension
  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p', 'v', 'm', 'f', 'S')
),
roles(rol) AS (VALUES ('anon'), ('authenticated')),
privs AS (
  SELECT o.*, r.rol,
         CASE WHEN o.clase = 'secuencia' THEN concat_ws(',',
                CASE WHEN has_sequence_privilege(r.rol, o.oid, 'USAGE')  THEN 'USAGE'  END,
                CASE WHEN has_sequence_privilege(r.rol, o.oid, 'SELECT') THEN 'SELECT' END,
                CASE WHEN has_sequence_privilege(r.rol, o.oid, 'UPDATE') THEN 'UPDATE' END)
              ELSE concat_ws(',',
                CASE WHEN has_table_privilege(r.rol, o.oid, 'SELECT')     THEN 'SELECT'     END,
                CASE WHEN has_table_privilege(r.rol, o.oid, 'INSERT')     THEN 'INSERT'     END,
                CASE WHEN has_table_privilege(r.rol, o.oid, 'UPDATE')     THEN 'UPDATE'     END,
                CASE WHEN has_table_privilege(r.rol, o.oid, 'DELETE')     THEN 'DELETE'     END,
                CASE WHEN has_table_privilege(r.rol, o.oid, 'TRUNCATE')   THEN 'TRUNCATE'   END,
                CASE WHEN has_table_privilege(r.rol, o.oid, 'REFERENCES') THEN 'REFERENCES' END,
                CASE WHEN has_table_privilege(r.rol, o.oid, 'TRIGGER')    THEN 'TRIGGER'    END)
         END AS lista
  FROM objetos o CROSS JOIN roles r
),
por_defecto AS (
  SELECT pg_get_userbyid(d.defaclrole) AS creador,
         CASE d.defaclobjtype WHEN 'r' THEN 'tablas' WHEN 'S' THEN 'secuencias' WHEN 'f' THEN 'funciones' WHEN 'T' THEN 'tipos' ELSE d.defaclobjtype::text END AS clase,
         CASE WHEN a.grantee = 0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END AS a_quien,
         string_agg(a.privilege_type, ',' ORDER BY a.privilege_type) AS lista
  FROM pg_default_acl d
  LEFT JOIN pg_namespace n ON n.oid = d.defaclnamespace
  CROSS JOIN LATERAL aclexplode(d.defaclacl) a
  WHERE (n.nspname = 'public' OR d.defaclnamespace = 0)
    AND (a.grantee = 0 OR pg_get_userbyid(a.grantee) IN ('anon', 'authenticated'))
  GROUP BY 1, 2, 3
)
SELECT '0 · titular' AS bloque, 0 AS o1,
       format('objetos en public: %s (%s tablas, %s vistas, %s secuencias; %s de extensiones) · con algún privilegio de anon: %s · de authenticated: %s · tablas sin RLS: %s',
         (SELECT count(*) FROM objetos),
         (SELECT count(*) FROM objetos WHERE clase = 'tabla'),
         (SELECT count(*) FROM objetos WHERE clase LIKE 'vista%'),
         (SELECT count(*) FROM objetos WHERE clase = 'secuencia'),
         (SELECT count(*) FROM objetos WHERE de_extension),
         (SELECT count(*) FROM privs WHERE rol = 'anon' AND lista <> '' AND NOT de_extension),
         (SELECT count(*) FROM privs WHERE rol = 'authenticated' AND lista <> '' AND NOT de_extension),
         (SELECT count(*) FROM objetos WHERE clase = 'tabla' AND NOT rls AND NOT de_extension)) AS texto
UNION ALL
SELECT '1 · anon', (row_number() OVER (ORDER BY clase, relname))::int,
       format('%s %s · RLS %s · %s', clase, relname, CASE WHEN rls THEN 'sí' ELSE 'no' END, lista)
FROM privs WHERE rol = 'anon' AND lista <> '' AND NOT de_extension
UNION ALL
SELECT '1 · anon', 0, 'ninguno'
WHERE NOT EXISTS (SELECT 1 FROM privs WHERE rol = 'anon' AND lista <> '' AND NOT de_extension)
UNION ALL
SELECT '2 · authenticated', (row_number() OVER (ORDER BY clase, relname))::int,
       format('%s %s · RLS %s · %s', clase, relname, CASE WHEN rls THEN 'sí' ELSE 'no' END, lista)
FROM privs WHERE rol = 'authenticated' AND lista <> '' AND NOT de_extension
UNION ALL
SELECT '2 · authenticated', 0, 'ninguno'
WHERE NOT EXISTS (SELECT 1 FROM privs WHERE rol = 'authenticated' AND lista <> '' AND NOT de_extension)
UNION ALL
SELECT '3 · por defecto', (row_number() OVER (ORDER BY creador, clase, a_quien))::int,
       format('lo que cree %s · %s · para %s: %s', creador, clase, a_quien, lista)
FROM por_defecto
UNION ALL
SELECT '3 · por defecto', 0, 'ninguno'
WHERE NOT EXISTS (SELECT 1 FROM por_defecto)
UNION ALL
SELECT '4 · extensiones', (row_number() OVER (ORDER BY clase, relname))::int,
       format('%s %s · anon: %s', clase, relname, CASE WHEN lista = '' THEN 'nada' ELSE lista END)
FROM privs WHERE rol = 'anon' AND de_extension
UNION ALL
SELECT '4 · extensiones', 0, 'ninguno'
WHERE NOT EXISTS (SELECT 1 FROM objetos WHERE de_extension)
ORDER BY 1, 2;
