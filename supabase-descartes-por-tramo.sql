-- ════════════════════════════════════════════════════════════════════════════
-- PASO 3 DE LOS DESCARTES POR TRAMO — LAS CITAS Y LOS DOCUMENTOS DE CADA DESCARTE
--
-- ✅ ESTADO: EJECUTADO (director; lo confirma la salida de SQL_CHG_10, recibida por Code el 07/12/2026, 08:48: las
-- cuatro columnas y las seis reglas están). Escrito el 06/12/2026 (director: «Deja ESCRITO, sin ejecutar, el SQL que
-- añade a `finding_dismissals` lo que necesite el descarte por tramo. Lo ejecuta el director desde GitHub»).
-- ════════════════════════════════════════════════════════════════════════════
--
-- QUÉ AÑADE. Cuatro columnas, todas NULL por defecto: los ids de los dos documentos del hallazgo descartado y la
-- cita de cada uno, EN CRUDO (sin normalizar ni recortar, como `LadoDeProsa.textoCitado`).
--   · `doc_a`, `cita_a` · `doc_b`, `cita_b`, en el ORDEN CANÓNICO de `huellaDeProsa` (`huella-hallazgo.ts`): el id
--     menor es `a`. Así una fila no depende de qué lado era el analizado, igual que la huella.
-- Con ellas, el paso 6 reconoce un descarte por el SOLAPE de las citas, buscándolas cada vez en el texto ACTUAL de
-- cada documento (`ubicarCita`). Por eso NO se guardan posiciones: las de cada hallazgo publicado viajan en
-- `analysis_results.analysis` desde el paso 2, y valen sólo para el texto de su huella.
--
-- QUÉ NO CAMBIA. Nada lee ni escribe estas columnas todavía. Escribirlas es el paso 5 (`findings/dismiss` e
-- `index-text`, en el mismo insert que la huella) y leerlas, el 6. Los dos cambian lo que ve el usuario y los
-- aprueba el director. La huella sigue siendo la identidad (`finding_dismissals_org_fingerprint_key`): estas
-- columnas no entran en ninguna restricción de unicidad.
--
-- ⚠️ CAMBIA UN CONTRATO ESCRITO: la cabecera de `supabase-f86-finding-dismissals.sql` dice «No se guarda NADA del
-- texto del hallazgo». Desde aquí, el de prosa sí. Aquel fichero es el registro literal de lo ejecutado el 29/08 y
-- no se toca; la regla de datos del cliente («se persisten donde se MUESTRAN… ninguna copia sin lector») la cumple
-- el paso 6, que es su lector. La política de lectura por organización (`finding_dismissals_select_own_org`) ya las
-- cubre, y las escrituras siguen siendo de servidor.
--
-- LO QUE LA BASE HACE IMPOSIBLE (el estado ilegal, irrepresentable):
--   · las cuatro van juntas: o están todas o no está ninguna (un descarte con una sola cita no se puede comparar);
--   · sólo en los descartes de prosa: los tabulares tienen su propia identidad, por clave de fila (F-94);
--   · el orden canónico por id: `doc_a <= doc_b`. Con el mismo documento a los dos lados, `huellaDeProsa` desempata
--     por la cita, y eso no se comprueba aquí: la base compara texto con su intercalación y JavaScript por unidades
--     UTF-16, y para algún carácter no coinciden. Con uuid, sí: la base los compara byte a byte, como el hex.
--   · ninguna cita vacía.
--
-- ⚠️ SE VAN CON SU DOCUMENTO (arquitecto, 06/12, pregunta a; cambiado antes de ejecutarlo). `doc_a` y `doc_b` son
-- claves ajenas a `documents(id)` con ON DELETE CASCADE, como `document_chunks` (`supabase-f20-…`): borrar o purgar
-- un documento borra los descartes que lo nombran, y con ellos el texto citado. Sin esto se quedarían: ni
-- `deleteDocument` (`lib/delete-document.ts`) ni `purgeOrganization` (`lib/purge-org.ts`) tocan `finding_dismissals`,
-- y el texto del cliente sobreviviría a su borrado. No se pierde nada que valga: la huella lleva los dos ids
-- (`huellaDeProsa`), así que un descarte con un documento borrado no vuelve a reconocer nada. Las filas sin citas
-- (la huella sola, las de hoy y las tabulares) no cuelgan de nada y siguen como hoy.
-- Y una quinta razón para que la base rechace un descarte: que uno de sus documentos ya no exista.
--
-- Los descartes de hoy (0 en la organización del piloto, `SQL_CHG_08`, 06/12) y los que se escriban antes del paso
-- 5 quedan con las cuatro a NULL, y se siguen reconociendo por la huella.
--
-- PROBADO EN PGLITE antes de entregarlo (`claude/arneses/chg/supabase-descartes-por-tramo.test.ts`): sobre el DDL
-- de `supabase-f86-finding-dismissals.sql` tal cual, con una fila vieja dentro; cada restricción con su caso que la
-- rompe.
--
-- UNA SOLA TRANSACCIÓN: si algo falla, no queda nada a medias.

BEGIN;

ALTER TABLE public.finding_dismissals
  ADD COLUMN doc_a  uuid,
  ADD COLUMN cita_a text,
  ADD COLUMN doc_b  uuid,
  ADD COLUMN cita_b text,
  ADD CONSTRAINT finding_dismissals_doc_a_fkey FOREIGN KEY (doc_a) REFERENCES public.documents(id) ON DELETE CASCADE,
  ADD CONSTRAINT finding_dismissals_doc_b_fkey FOREIGN KEY (doc_b) REFERENCES public.documents(id) ON DELETE CASCADE;

ALTER TABLE public.finding_dismissals
  ADD CONSTRAINT finding_dismissals_citas_completas CHECK (
    (doc_a IS NULL AND cita_a IS NULL AND doc_b IS NULL AND cita_b IS NULL)
    OR (doc_a IS NOT NULL AND cita_a IS NOT NULL AND doc_b IS NOT NULL AND cita_b IS NOT NULL)
  ),
  ADD CONSTRAINT finding_dismissals_citas_solo_en_prosa CHECK (doc_a IS NULL OR kind = 'prosa'),
  ADD CONSTRAINT finding_dismissals_citas_en_orden_canonico CHECK (doc_a IS NULL OR doc_a <= doc_b),
  ADD CONSTRAINT finding_dismissals_citas_no_vacias CHECK (doc_a IS NULL OR (cita_a <> '' AND cita_b <> ''));

COMMIT;

-- Comprobación, después de ejecutarlo: `SQL_CHG_10_comprobacion_pasos_2_y_3.sql` (sólo lectura).
