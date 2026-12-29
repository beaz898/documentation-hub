-- ============================================================================
-- supabase-huella-de-lo-descartado.sql — una columna nueva en `documents`: la huella del texto de la última versión que el
-- usuario descartó (arquitecto, 29/12/2026, 16:14)
-- ----------------------------------------------------------------------------
-- ESTADO: ✅ EJECUTADO por el director el 29/12/2026, después de las 16:58 y antes de subir el código que usa la columna. Salida: la esperada, «BIEN», con 0 huellas.
-- Se ejecuta TAL CUAL, entero. SE PUEDE EJECUTAR DOS VECES.
--
-- POR QUÉ. Una versión descartada volvió a salir como nueva en la siguiente sincronización (geranios del ensayo, 29/12):
-- el descarte guarda la FECHA de la versión, y Google puede dar primero una fecha atrasada y después la buena
-- (`SQL_COLA_05`, caso B). Con la huella, la sincronización compara el TEXTO: igual al descartado, no es una versión nueva.
--
-- QUÉ AÑADE: `documents.discarded_content_hash`, de texto, que admite nulo y sin valor por defecto. ⚠️ NO es la
-- de `content_hash`: distingue las mayúsculas (`huellaDeLaVersion`, lib/drive/huellas-de-las-versiones.ts). Nulo quiere decir «no se ha descartado ninguna versión, o no consta»: los documentos de hoy se quedan
-- así. Ningún texto del documento: sólo la huella.
-- No cambia ninguna fila (tampoco su `updated_at`) ni la seguridad de la tabla.
--
-- SALIDA ESPERADA: una fila, «BIEN: documents.discarded_content_hash existe (text, admite nulo, sin valor por defecto) ·
-- documentos con huella: 0». Si algo no cuadra, la línea empieza por ⚠️ y dice qué ha encontrado.
--
-- Probado en PGlite (claude/arneses/par/supabase-huella-de-lo-descartado.test.ts), con mutantes.
--
-- VUELTA ATRÁS (sólo mientras el código no la use): ALTER TABLE public.documents DROP COLUMN discarded_content_hash;
-- ============================================================================
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS discarded_content_hash text;

SELECT CASE WHEN c.data_type = 'text' AND c.is_nullable = 'YES' AND c.column_default IS NULL THEN 'BIEN' ELSE '⚠️ NO ES LO ESPERADO' END
  || format(': documents.discarded_content_hash existe (%s, %s, %s) · documentos con huella: %s',
       c.data_type,
       CASE WHEN c.is_nullable = 'YES' THEN 'admite nulo' ELSE 'NO admite nulo' END,
       CASE WHEN c.column_default IS NULL THEN 'sin valor por defecto' ELSE 'CON valor por defecto' END,
       (SELECT count(discarded_content_hash) FROM public.documents)) AS resultado
FROM information_schema.columns c
WHERE c.table_schema = 'public' AND c.table_name = 'documents' AND c.column_name = 'discarded_content_hash';
