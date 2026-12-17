-- ============================================================================
-- supabase-comparaciones-de-parejas.sql — la tabla de las parejas comparadas (fase 1, commit 2a)
-- ----------------------------------------------------------------------------
-- ESTADO: ⏳ PENDIENTE DE EJECUTAR. Va en el push ANTES que el código que escribe en ella (commit 2b); el director la
-- ejecuta después, desde GitHub. Mientras no exista, el código que escribe sube `parejas.fallo_al_escribir` y el
-- análisis sale igual.
--
-- QUÉ ES (arquitecto, 17/12/2026, 16:35): una fila por cada pareja que el juez comparó en un rápido con la criba en
-- sombra encendida (ANALYSIS_CRIBA_SOMBRA=1). La versión de cada lado es la HUELLA DE SU TEXTO (`content_hash`,
-- `generateContentHash(stripSegmentationMarkers(texto))`, la misma en todos los caminos: comprobado el 17/12). Cada
-- fila guarda el modelo del juez y la huella del prompt: cambiar de juez no devuelve las parejas a la cola, pero
-- queda dicho con qué juez se comparó cada una. HOY NADIE LA LEE: el commit 3 la leerá como memoria (por la huella
-- del analizado) para no perder líneas de la lista entre una tanda y la siguiente.
--
-- LAS COLUMNAS:
--   · org_id: la organización (cada fila es de una; el servidor la pone desde resolveOrg).
--   · analizado_hash: la huella del texto analizado (64 hex). Es la identidad del analizado: la subida del chat no
--     tiene documento y la tiene igual.
--   · analizado_document_id: el documento del analizado si lo hay (bandeja); null en la subida del chat. Si se borra el
--     documento, se queda en null y la fila sigue: la huella basta.
--   · candidato_document_id: el candidato. Si se borra, la fila se va (y así la purga de una organización, que borra
--     sus documentos, se lleva todas sus filas sin tocar purge-org.ts).
--   · candidato_hash: la huella del texto del candidato en ese momento (`documents.content_hash`); null si el
--     documento es anterior a la columna.
--   · lectura: el régimen con el que el juez leyó la pareja (`RegimenDeLectura`, lib/analysis/types.ts).
--   · estado: 'leida' (el juez respondió y leyó los dos lados enteros), 'cortada' (respondió, pero algo de un lado se
--     quedó fuera) o 'fallida' (no respondió).
--   · modelo_del_juez, huella_del_prompt (16 hex, la de `LecturaDeLaPareja.huellaDelPrompt`).
--   · hallazgos: contradicciones + solapamientos del juicio de la pareja tras la puerta de citas (antes del
--     verificador). 0 si falló.
-- NO LLEVA el id del análisis: la pareja se escribe en el pipeline, justo después del juez, para que el contador de
-- fallo entre en `pipeline_counters` con lo demás, y en ese momento la fila del análisis aún no existe (ver el informe
-- del 17/12). Ningún texto del documento: huellas, ids, nombres de régimen y números.
--
-- SEGURIDAD: RLS activada y NINGUNA política: sólo el servidor (service_role, que salta RLS) lee y escribe. Además se
-- le quitan a anon y a authenticated todos los privilegios sobre la tabla (Supabase se los da por defecto a las
-- tablas nuevas). Al final comprueba que ni anon, ni authenticated, ni PUBLIC tienen ninguno; si queda alguno, falla
-- entero y no cambia nada.
-- SE PUEDE EJECUTAR DOS VECES.
--
-- SALIDA ESPERADA: una fila, «comparaciones_de_parejas: 0 filas · RLS activada · 0 políticas · anon: ninguno ·
-- authenticated: ninguno · service_role: SELECT, INSERT, UPDATE, DELETE».
--
-- Probado en PGlite (claude/arneses/par/supabase-comparaciones-de-parejas.test.ts), con 12 mutantes; 11 en rojo. El que
-- queda en verde quita el BEGIN: el arnés manda el fichero en un solo mensaje y Postgres ya lo ejecuta en una
-- transacción implícita. El BEGIN va por el cliente que manda las sentencias una a una (psql -f).
--
-- VUELTA ATRÁS (sólo mientras nadie la lea; hoy nadie): DROP TABLE public.comparaciones_de_parejas;
-- ============================================================================
BEGIN;

CREATE TABLE IF NOT EXISTS public.comparaciones_de_parejas (
  id                     uuid        NOT NULL DEFAULT gen_random_uuid(),
  created_at             timestamptz NOT NULL DEFAULT now(),
  org_id                 uuid        NOT NULL,
  analizado_hash         text        NOT NULL,
  analizado_document_id  uuid        REFERENCES public.documents(id) ON DELETE SET NULL,
  candidato_document_id  uuid        NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  candidato_hash         text,
  lectura                text        NOT NULL,
  estado                 text        NOT NULL,
  modelo_del_juez        text        NOT NULL,
  huella_del_prompt      text        NOT NULL,
  hallazgos              integer     NOT NULL DEFAULT 0,
  CONSTRAINT comparaciones_de_parejas_pkey PRIMARY KEY (id),
  CONSTRAINT comparaciones_de_parejas_analizado_hash CHECK (analizado_hash ~ '^[0-9a-f]{64}$'),
  CONSTRAINT comparaciones_de_parejas_candidato_hash CHECK (candidato_hash IS NULL OR candidato_hash ~ '^[0-9a-f]{64}$'),
  CONSTRAINT comparaciones_de_parejas_lectura CHECK (lectura IN ('tijera_vieja', 'pareja_entera', 'corte_honesto', 'sin_fuente_comun')),
  CONSTRAINT comparaciones_de_parejas_estado CHECK (estado IN ('leida', 'cortada', 'fallida')),
  CONSTRAINT comparaciones_de_parejas_huella_del_prompt CHECK (huella_del_prompt ~ '^[0-9a-f]{16}$'),
  CONSTRAINT comparaciones_de_parejas_hallazgos CHECK (hallazgos >= 0),
  CONSTRAINT comparaciones_de_parejas_fallida_sin_hallazgos CHECK (estado <> 'fallida' OR hallazgos = 0)
);

-- La memoria del commit 3 se pregunta por la huella del analizado, dentro de la organización.
CREATE INDEX IF NOT EXISTS idx_comparaciones_de_parejas_org_analizado
  ON public.comparaciones_de_parejas USING btree (org_id, analizado_hash, created_at DESC);
-- Para que borrar un documento (y la purga) no recorra la tabla entera.
CREATE INDEX IF NOT EXISTS idx_comparaciones_de_parejas_candidato
  ON public.comparaciones_de_parejas USING btree (candidato_document_id);
CREATE INDEX IF NOT EXISTS idx_comparaciones_de_parejas_analizado_doc
  ON public.comparaciones_de_parejas USING btree (analizado_document_id);

ALTER TABLE public.comparaciones_de_parejas ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.comparaciones_de_parejas FROM anon, authenticated;

DO $$
DECLARE
  quedan text;
  politicas int;
BEGIN
  SELECT string_agg(r, ', ' ORDER BY r) INTO quedan
  FROM unnest(ARRAY['anon', 'authenticated', 'public']) r
  WHERE (r = 'public' AND EXISTS (
           SELECT 1 FROM pg_class c, aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) a
           WHERE c.oid = 'public.comparaciones_de_parejas'::regclass AND a.grantee = 0))
     OR (r <> 'public' AND (
           has_table_privilege(r, 'public.comparaciones_de_parejas', 'SELECT')
           OR has_table_privilege(r, 'public.comparaciones_de_parejas', 'INSERT')
           OR has_table_privilege(r, 'public.comparaciones_de_parejas', 'UPDATE')
           OR has_table_privilege(r, 'public.comparaciones_de_parejas', 'DELETE')
           OR has_table_privilege(r, 'public.comparaciones_de_parejas', 'TRUNCATE')
           OR has_table_privilege(r, 'public.comparaciones_de_parejas', 'REFERENCES')
           OR has_table_privilege(r, 'public.comparaciones_de_parejas', 'TRIGGER')));
  IF quedan IS NOT NULL THEN
    RAISE EXCEPTION 'comparaciones_de_parejas: % conserva algún privilegio. No se ha cambiado nada.', quedan;
  END IF;

  SELECT count(*) INTO politicas FROM pg_policies WHERE schemaname = 'public' AND tablename = 'comparaciones_de_parejas';
  IF politicas <> 0 THEN
    RAISE EXCEPTION 'comparaciones_de_parejas tiene % políticas y no debe tener ninguna. No se ha cambiado nada.', politicas;
  END IF;
END $$;

COMMIT;

SELECT format('comparaciones_de_parejas: %s filas · RLS %s · %s políticas · anon: %s · authenticated: %s · service_role: %s',
  (SELECT count(*) FROM public.comparaciones_de_parejas),
  CASE WHEN c.relrowsecurity THEN 'activada' ELSE '⚠️ DESACTIVADA' END,
  (SELECT count(*) FROM pg_policies WHERE schemaname = 'public' AND tablename = 'comparaciones_de_parejas'),
  coalesce(nullif(concat_ws(', ',
    CASE WHEN has_table_privilege('anon', c.oid, 'SELECT') THEN 'SELECT' END,
    CASE WHEN has_table_privilege('anon', c.oid, 'INSERT') THEN 'INSERT' END), ''), 'ninguno'),
  coalesce(nullif(concat_ws(', ',
    CASE WHEN has_table_privilege('authenticated', c.oid, 'SELECT') THEN 'SELECT' END,
    CASE WHEN has_table_privilege('authenticated', c.oid, 'INSERT') THEN 'INSERT' END), ''), 'ninguno'),
  coalesce(nullif(concat_ws(', ',
    CASE WHEN has_table_privilege('service_role', c.oid, 'SELECT') THEN 'SELECT' END,
    CASE WHEN has_table_privilege('service_role', c.oid, 'INSERT') THEN 'INSERT' END,
    CASE WHEN has_table_privilege('service_role', c.oid, 'UPDATE') THEN 'UPDATE' END,
    CASE WHEN has_table_privilege('service_role', c.oid, 'DELETE') THEN 'DELETE' END), ''), '⚠️ ninguno')
) AS resultado
FROM pg_class c WHERE c.oid = 'public.comparaciones_de_parejas'::regclass;
