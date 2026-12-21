-- ============================================================================
-- supabase-comparaciones-de-parejas-plantilla.sql — dos columnas nuevas en `comparaciones_de_parejas` para la cola del
-- commit 3 (arquitecto, 21/12/2026, 09:20, punto 4, b1 y b3)
-- ----------------------------------------------------------------------------
-- ESTADO: ✅ EJECUTADO por el director el 21/12/2026, antes de subir el código que escribe estas columnas. Salida:
-- «comparaciones_de_parejas: 25 filas (0 con la huella de la plantilla, 0 con la generación del candidato) ·
-- huella_de_la_plantilla: text, admite nulo, 16 hex · candidato_generacion: integer, admite nulo, 1 o más».
--
-- QUÉ AÑADE:
--   · huella_de_la_plantilla (b1): la huella de la PLANTILLA del prompt del juez (16 hex; `promptDelJuez` con marcas en
--     lugar de los nombres y los textos, `lib/analysis/judge.ts`). La columna `huella_del_prompt` no sirve para decir
--     «el mismo juez»: es la huella del prompt ENTERO, con los textos dentro, y cambia con cada pareja. Con el modelo
--     (`modelo_del_juez`), esta columna dice si una pareja ya comparada se comparó con el juez de hoy.
--   · candidato_generacion (b3): la generación activa del candidato cuando se comparó. Para un candidato sin
--     `content_hash`, la identidad de su texto es su id con su generación activa.
-- Las dos admiten nulo: las filas de antes de hoy no las tienen, y la cola las vuelve a comparar una vez.
-- Ningún texto del documento: una huella y un número.
--
-- No toca la seguridad de la tabla (RLS, sin políticas, sólo service_role): una columna nueva hereda los privilegios de
-- la tabla, y la comprobación final de `supabase-comparaciones-de-parejas.sql` sigue valiendo.
-- SE PUEDE EJECUTAR DOS VECES.
--
-- SALIDA ESPERADA: una fila, «comparaciones_de_parejas: N filas (0 con la huella de la plantilla, 0 con la generación del
-- candidato) · huella_de_la_plantilla: text, admite nulo, 16 hex · candidato_generacion: integer, admite nulo, 1 o más».
-- Si una columna no admite nulo o le falta su restricción, la línea lo dice con ⚠️ (si faltara una columna, la cuenta
-- de la salida falla con un error, que también se ve).
--
-- Probado en PGlite (claude/arneses/par/supabase-comparaciones-de-parejas-plantilla.test.ts).
--
-- VUELTA ATRÁS (sólo mientras nadie las lea): ALTER TABLE public.comparaciones_de_parejas
--   DROP COLUMN huella_de_la_plantilla, DROP COLUMN candidato_generacion;
-- ============================================================================
BEGIN;

ALTER TABLE public.comparaciones_de_parejas ADD COLUMN IF NOT EXISTS huella_de_la_plantilla text;
ALTER TABLE public.comparaciones_de_parejas ADD COLUMN IF NOT EXISTS candidato_generacion integer;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.comparaciones_de_parejas'::regclass
                 AND conname = 'comparaciones_de_parejas_huella_de_la_plantilla') THEN
    ALTER TABLE public.comparaciones_de_parejas ADD CONSTRAINT comparaciones_de_parejas_huella_de_la_plantilla
      CHECK (huella_de_la_plantilla IS NULL OR huella_de_la_plantilla ~ '^[0-9a-f]{16}$');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.comparaciones_de_parejas'::regclass
                 AND conname = 'comparaciones_de_parejas_candidato_generacion') THEN
    ALTER TABLE public.comparaciones_de_parejas ADD CONSTRAINT comparaciones_de_parejas_candidato_generacion
      CHECK (candidato_generacion IS NULL OR candidato_generacion >= 1);
  END IF;
END $$;

COMMIT;

WITH columna AS (
  SELECT c.column_name AS nombre, c.data_type AS tipo, c.is_nullable = 'YES' AS nula
  FROM information_schema.columns c
  WHERE c.table_schema = 'public' AND c.table_name = 'comparaciones_de_parejas'
    AND c.column_name IN ('huella_de_la_plantilla', 'candidato_generacion')
),
restriccion AS (
  SELECT conname FROM pg_constraint WHERE conrelid = 'public.comparaciones_de_parejas'::regclass
)
SELECT format('comparaciones_de_parejas: %s filas (%s con la huella de la plantilla, %s con la generación del candidato) · huella_de_la_plantilla: %s · candidato_generacion: %s',
  (SELECT count(*) FROM public.comparaciones_de_parejas),
  (SELECT count(huella_de_la_plantilla) FROM public.comparaciones_de_parejas),
  (SELECT count(candidato_generacion) FROM public.comparaciones_de_parejas),
  (SELECT tipo || CASE WHEN nula THEN ', admite nulo' ELSE ', ⚠️ NO ADMITE NULO' END
       || CASE WHEN EXISTS (SELECT 1 FROM restriccion WHERE conname = 'comparaciones_de_parejas_huella_de_la_plantilla')
               THEN ', 16 hex' ELSE ', ⚠️ SIN LA RESTRICCIÓN' END
   FROM columna WHERE nombre = 'huella_de_la_plantilla'),
  (SELECT tipo || CASE WHEN nula THEN ', admite nulo' ELSE ', ⚠️ NO ADMITE NULO' END
       || CASE WHEN EXISTS (SELECT 1 FROM restriccion WHERE conname = 'comparaciones_de_parejas_candidato_generacion')
               THEN ', 1 o más' ELSE ', ⚠️ SIN LA RESTRICCIÓN' END
   FROM columna WHERE nombre = 'candidato_generacion')
) AS resultado;
