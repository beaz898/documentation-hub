# Incidente de seguridad del 09/12/2026: tablas, funciones y bucket abiertos a la clave anónima

Archivado por Code el 09/12/2026 a petición del arquitecto. Cada salida está leída por Code en la conversación; las horas que no se registraron lo dicen.

## 1. Cómo empezó

El Security Advisor de Supabase dio errores el 09/12:
- `rls_disabled_in_public` en `feedback` y `llm_rate_limit_windows`;
- cinco políticas que deciden la organización por `user_metadata`.

La clave anónima viaja en el navegador: cualquiera la tiene. Con ella se puede llamar a la API REST de Supabase (`/rest/v1/…`), a las funciones (`/rest/v1/rpc/…`) y a Storage (`/storage/v1/…`).

## 2. Qué estaba abierto

| Qué | Cómo estaba | Qué permitía con la clave anónima |
|---|---|---|
| `feedback`, `llm_rate_limit_windows` | sin RLS | leer y escribir: los mensajes de feedback de todos y las ventanas del limitador |
| `try_acquire_rate_limit`, `adjust_rate_limit_window` | EXECUTE para PUBLIC, anon y authenticated | llamarlas por RPC y mover las ventanas del limitador |
| `drive_connections`, `document_chunks`, `document_staged`, `document_tombstones` | política `USING (true)` sin `TO` (para `public`) | leer y escribir: las conexiones de Drive (tokens **cifrados**, `lib/crypto.ts`), los trozos de todos los documentos, las versiones pendientes y las lápidas |
| `usage_logs` (insertar) | `WITH CHECK (true)` sin `TO` | insertar filas, que el limitador cuenta como uso |
| `documents` (ver, insertar, borrar), `analysis_results`, `chat_queries` (ver) | la organización salía de `user_metadata.org_id`, que el propio usuario puede cambiar | sin sesión, nada. Con sesión, apuntar a otra organización y ver sus documentos, análisis y preguntas del chat, e insertar y borrar sus documentos |
| bucket `documents` | privado, pero con tres políticas para `public` que sólo miraban `bucket_id` | listar, descargar, subir y borrar los ficheros originales de todas las organizaciones. Sobrescribir no: no había política de UPDATE |

Ninguna de estas aperturas la usaba la aplicación. El navegador no consulta ninguna tabla ni llama a ninguna función: censo con grep de `.from(` y `.rpc(` en `app/(authenticated)`, `app/page.tsx`, `app/invite`, `app/login`, `components` y `hooks`. Todo lo del servidor va con `createServiceClient()`, que se salta RLS. El navegador sólo toca Storage para subir y borrar sus propias subidas (`hooks/chat/useDocuments.ts`).

## 3. Lo que se ejecutó, en orden

Todos los SQL se ejecutaron desde el editor SQL de Supabase. En los cambios, un bloque `DO`, que falla entero si algo no cuadra, se puede ejecutar dos veces y lleva la vuelta atrás en la cabecera. Todos se probaron en PGlite antes de entregarlos.

1. **Comprobación ANTES** (`supabase-seguridad-comprobacion.sql`, 15:30). Salida:
   - Las cinco políticas abiertas, con `{public}`.
   - B-1: 5 miembros. A 1 le coincide el `org_id` de los metadatos con su organización real, 3 lo tienen distinto y 1 no tiene. B-2: 0 usuarios apuntan a una organización ajena.
   - Las dos funciones del limitador, ejecutables por public, anon y authenticated.
   - Ninguna otra tabla de `public` sin RLS ni otra política abierta.
   - Storage: las tres políticas del bucket con `{public}`.
2. **Parte A** (`supabase-rls-feedback-y-ventanas.sql`). RLS en las dos tablas, sin políticas; las dos funciones, sólo para `service_role`. Salida: las cuatro filas esperadas.
3. **Cierre de la parte B** (`supabase-seguridad-cierre-politicas.sql`). Las cinco políticas abiertas pasan a `TO service_role`; las cinco de `user_metadata`, fuera, sin sustituto. Salida: las nueve filas esperadas.
4. **Comprobación DESPUÉS.** Las cinco con `{service_role}`, ninguna política con `user_metadata`, las diez tablas vigiladas con RLS, y las funciones sólo con `service_role`. Storage, sin cambios.
5. **Comprobación con Storage**, tras ampliarla. El bucket `documents` es privado y tiene 8 objetos, los 8 en la carpeta de un usuario miembro.
6. **Storage con sesión** (`supabase-seguridad-storage-con-sesion.sql`). Las tres políticas pasan a `authenticated`. Salida: las tres con `{authenticated}`. El editor SQL pudo cambiarlas, sin pasar por el panel.
7. **Comprobación**, de nuevo:
   - los 8 objetos, en la carpeta de su propietario;
   - Drive: 4 conexiones, y en las 4 los dos tokens tienen la forma cifrada;
   - 15 documentos de Google Drive y 119 de OneDrive.
8. **Storage por carpeta propia** (`supabase-seguridad-storage-carpeta-propia.sql`). La condición de las tres políticas pasa a `bucket_id = 'documents' AND (storage.foldername(name))[1] = auth.uid()::text`. No se pegó la salida del propio fichero; lo acredita la comprobación de después, con las tres políticas con esa condición.
9. **Prueba en la aplicación.** El director subió desde el chat una copia de CLI-20 con otro nombre. Salió la ventana que la daba por idéntica a CLI-20; pulsó «Descartar» y no se añadió al corpus.
10. **Comprobación de las 17:17**, posterior a la prueba. `objetos=8`: el navegador pudo borrar su temporal con la política nueva.

11. **Funciones** (`supabase-seguridad-funciones.sql`), tras los avisos `function_search_path_mutable`.
    - La comprobación de antes dio exactamente las nueve funciones del repo en `public`, con `consume_credits`, `transfer_owner` y `append_step_to_message` ejecutables por `anon` y `authenticated`.
    - El fichero fijó `search_path = public, pg_temp` en las nueve y dejó esas tres solo para `service_role`. Salida: las nueve filas esperadas.
    - La comprobación de después lo confirma.

Las horas de los pasos 2 a 9 y 11 no se registraron.

## 4. Decisiones

- **Las cinco de `user_metadata` se quitan sin sustituto.** Una política por pertenencia dejaría a cualquier miembro leer por la API las preguntas del chat de sus compañeros, y la aplicación no lee esas tablas desde el navegador.
- **Drive.** Si los dos tokens de cada conexión salen cifrados, no se revoca ni se toca la conexión. Salieron cifrados los ocho. Lo que se pudo leer sin sesión era texto cifrado; la clave sólo está en Vercel (`DRIVE_ENCRYPTION_KEY`).
- **Storage.** Primero el cierre inmediato (sólo con sesión), después el arreglo (cada usuario, su carpeta). Se descartó que las subidas y los borrados pasaran por el servidor: es más código y no hacía falta.

## 5. Lo que queda abierto

**Después del paso 11:**
- El Advisor ya solo da el aviso de contraseñas filtradas.
- En los registros de Vercel de 17:50 a 18:05, dos preguntas en el chat y un análisis rápido de NOR-10 terminan bien, y no aparece ninguna línea `[credits] RPC error`.
- Como el cobro deja pasar si falla, lo que acredita que `consume_credits` sigue funcionando desde el servidor es la ausencia de esa línea, no que la aplicación respondiera.

**Sin mirar todavía:** si alguien usó estas aperturas. Los registros de Supabase sólo cubren los días que guarda el plan, y las aperturas venían de antes.

**A la deuda** (`claude/Estado_Y_Pendientes_14-10-2026.md`):
- los nombres de las políticas del bucket;
- el limitador deja pasar si falla;
- el cobro de créditos deja pasar si falla;
- OneDrive;
- los privilegios de tabla de `anon`;
- la protección de contraseñas filtradas;
- `supabase-setup.sql` no se ejecuta entero;
- la política recursiva de `memberships`.

## 6. Ficheros

| Fichero | Qué es | Estado |
|---|---|---|
| `supabase-seguridad-comprobacion.sql` | sólo lectura: políticas, RLS, funciones, Storage y Drive (recuentos, sin tokens ni nombres de fichero) | se ejecuta cuando haga falta |
| `supabase-rls-feedback-y-ventanas.sql` | parte A | EJECUTADO |
| `supabase-seguridad-cierre-politicas.sql` | cierre de la parte B | EJECUTADO |
| `supabase-seguridad-storage-con-sesion.sql` | Storage, sólo con sesión | EJECUTADO |
| `supabase-seguridad-storage-carpeta-propia.sql` | Storage, cada usuario su carpeta | EJECUTADO |
| `supabase-seguridad-funciones.sql` | funciones: search_path y permisos | EJECUTADO |

`supabase-setup.sql`, `supabase-transfer-owner-rpc.sql` y los ficheros de `document_chunks`, `document_staged` y `document_tombstones` dicen, desde el 09/12, lo que hay en la base. La guarda `claude/arneses/sql-rls-y-to.test.ts` falla si un SQL del repo crea una tabla de `public` sin activar RLS, o una política sin `TO` fuera de la lista de las 21 que había ese día.
