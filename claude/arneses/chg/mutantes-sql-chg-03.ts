import type { Definicion } from '../../herramientas/mutar';

// Los mutantes de SQL_CHG_03. Se lanzan con: node claude/herramientas/mutar-cli.mts claude/arneses/chg/mutantes-sql-chg-03.ts
export const definicion: Definicion = {
  fichero: 'SQL_CHG_03_cuales_entre_pasadas.sql',
  arnes: 'claude/arneses/chg/sql-chg-03-cuales.test.ts',
  proyecto: 'arneses',
  tests: 6,
  mutantes: [
    { nombre: 'la resolución no exige UNA pertenencia', ancla: '         CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org', cambio: '         min(m.org_id::text) AS org' },
    { nombre: 'pasadas de otra organización', ancla: "  WHERE ar.org_id::text = p.org AND ar.analysis_type = 'quick'", cambio: "  WHERE ar.analysis_type = 'quick'" },
    { nombre: 'el exhaustivo entra', ancla: " AND ar.analysis_type = 'quick'", cambio: '' },
    { nombre: 'el analizado sin la guarda del dígito', ancla: "ar.document_name ~ ('^' || p.analizado || '([^0-9]|$)')", cambio: "ar.document_name ~ ('^' || p.analizado)" },
    { nombre: 'el candidato sin la guarda del dígito', ancla: "d.name ~ ('^' || p.candidato || '([^0-9]|$)')", cambio: "d.name ~ ('^' || p.candidato)" },
    { nombre: 'cualquier huella del prompt', ancla: "jsonb_build_object('documentId', c.id, 'huellaDelPrompt', p.huella)", cambio: "jsonb_build_object('documentId', c.id)" },
    { nombre: 'la huella en la pareja con cualquier candidato', ancla: "jsonb_build_object('documentId', c.id, 'huellaDelPrompt', p.huella)", cambio: "jsonb_build_object('huellaDelPrompt', p.huella)" },
    { nombre: 'contradicciones contra cualquier candidato', ancla: "  WHERE x.d->>'existingDocumentId' = c.id", cambio: '  WHERE true' },
    { nombre: 'solapamientos contra cualquier candidato', ancla: "  WHERE o.t->>'existingDocumentId' = c.id AND", cambio: '  WHERE' },
    { nombre: 'los trozos de cualquier generación', ancla: 'ON ch.document_id = d.id AND ch.generation = d.active_generation', cambio: 'ON ch.document_id = d.id' },
    { nombre: 'los trozos sin quitar las tildes', ancla: "translate(lower(regexp_replace(replace(coalesce(ch.text, ''), chr(160), ' '), '\\s+', ' ', 'g')), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun')", cambio: "lower(regexp_replace(replace(coalesce(ch.text, ''), chr(160), ' '), '\\s+', ' ', 'g'))" },
    { nombre: 'la identidad exacta no perdona los espacios', ancla: "jsonb_build_array(btrim(regexp_replace(replace(coalesce(cr.cita_n, ''), chr(160), ' '), '\\s+', ' ', 'g')),", cambio: "jsonb_build_array(coalesce(cr.cita_n, '')," },
    { nombre: 'la ubicación mira sólo el lado del analizado', ancla: "THEN 'trozos ' || h.trozo_n || ' ↔ ' || h.trozo_e", cambio: "THEN 'trozos ' || h.trozo_n" },
    { nombre: 'todo lo sin ubicar es UNA identidad', ancla: "ELSE 'sin ubicar · ' || h.clave_a END AS clave_b", cambio: "ELSE 'sin ubicar' END AS clave_b" },
    { nombre: 'en el solape, el último trozo y no el primero', ancla: "SELECT min(t.chunk_index) AS trozo, count(*) AS veces FROM trozos t\n                      WHERE t.doc = cr.doc", cambio: "SELECT max(t.chunk_index) AS trozo, count(*) AS veces FROM trozos t\n                      WHERE t.doc = cr.doc" },
    { nombre: 'una cita de menos de 20 cuenta como caso', ancla: '    ON length(cn.nn) >= 20 AND position(cn.nn IN c.p) > 0', cambio: '    ON position(cn.nn IN c.p) > 0' },
    { nombre: 'la cita no tiene que tocar la frase, basta el párrafo', ancla: '   AND position(cn.nn IN c.p) <= c.fin AND position(cn.nn IN c.p) + length(cn.nn) - 1 >= c.ini', cambio: '' },
    { nombre: 'nada es dudoso', ancla: 'WHERE t2.n = t.n AND t2.i = t.i) > 1 AS dudoso', cambio: 'WHERE t2.n = t.n AND t2.i = t.i) > 2 AS dudoso' },
    { nombre: 'la dudosa cuenta como sí', ancla: "AND e.caso = c.caso AND NOT e.dudoso) THEN 'sí'", cambio: "AND e.caso = c.caso) THEN 'sí'" },
    { nombre: '«en todas» con dos basta', ancla: '         count(i.clave) FILTER (WHERE i.en = t.n) AS en_todas,', cambio: '         count(i.clave) FILTER (WHERE i.en >= 2) AS en_todas,' },
    { nombre: 'lo publicado en todas, mal sumado', ancla: 'coalesce(sum(i.publicados) FILTER (WHERE i.en = t.n), 0) AS pub_en_todas', cambio: 'coalesce(sum(i.en) FILTER (WHERE i.en = t.n), 0) AS pub_en_todas' },
    { nombre: 'una D que falta tumba el veredicto', ancla: "SELECT 1 FROM fila_caso WHERE caso IN ('A', 'B', 'C') AND no > 0)", cambio: 'SELECT 1 FROM fila_caso WHERE no > 0)' },
    { nombre: 'una D dudosa deja sin contestar', ancla: "SELECT 1 FROM fila_caso WHERE caso IN ('A', 'B', 'C') AND dudosas > 0)", cambio: 'SELECT 1 FROM fila_caso WHERE dudosas > 0)' },
    { nombre: 'con A dudosa el veredicto dice SÍ', ancla: "WHEN EXISTS (SELECT 1 FROM fila_caso WHERE caso IN ('A', 'B', 'C') AND dudosas > 0)", cambio: 'WHEN false' },
    { nombre: 'lo que encuentra y cómo lo cita, al revés', ancla: "WHEN pt.encuentra > pt.citado THEN", cambio: "WHEN pt.encuentra < pt.citado THEN" },
    { nombre: 'sin la rama de a partes iguales', ancla: "WHEN pt.citado > pt.encuentra THEN", cambio: "WHEN pt.citado >= pt.encuentra THEN" },
    { nombre: '«no varía» aunque varíe la cita', ancla: 'WHEN pt.citado = 0 AND pt.encuentra = 0 THEN', cambio: 'WHEN pt.encuentra = 0 THEN' },
    { nombre: 'citado distinto sin restar lo igual', ancla: 'b.pub_en_todas - a.pub_en_todas AS citado', cambio: 'b.pub_en_todas AS citado' },
    { nombre: 'el ruido cuenta también lo que sale en tres', ancla: 'FILTER (WHERE r.en <= 2)', cambio: 'FILTER (WHERE r.en <= 3)' },
    { nombre: 'el ruido por identidad exacta', ancla: "FROM identidades WHERE nivel = 'b' GROUP BY tipo, en", cambio: "FROM identidades WHERE nivel = 'a' GROUP BY tipo, en" },
    { nombre: 'publicados por fila de la unión, no por hallazgo', ancla: 'count(DISTINCT (h.n, h.i)) AS publicados', cambio: 'count(*) AS publicados' },
    { nombre: 'la tarjeta sin puntos entra en la cuenta', ancla: '  WHERE NOT cr.sin_puntos', cambio: '  WHERE true' },
    // (el de cambiar la marca de sin_puntos por «pu.p IS NULL» es EQUIVALENTE: el WHERE ya deja fuera la fila nula de unos
    // puntos vacíos. Lo que sí decide es esa cláusula del WHERE.)
    { nombre: 'unos puntos vacíos dejan pasar una fila sin citas', ancla: " AND (pu.p IS NOT NULL OR jsonb_typeof(o.t->'puntos') IS DISTINCT FROM 'array')", cambio: '' },
    { nombre: 'un control que falla no se grita en el titular', ancla: "CASE WHEN f.alguna THEN '⚠️⚠️ UN CONTROL FALLA (bloque 4): LO QUE SIGUE NO ES UN RESULTADO · ' ELSE '' END", cambio: "''" },
    // sin pasadas no hay casos, y el veredicto cae solo en «SÍ»: la rama de cero es la que lo impide
    { nombre: 'sin pasadas, el titular dice SÍ', ancla: "CASE WHEN t.n = 0 THEN '⚠️ NINGUNA PASADA: no hay nada que contestar'", cambio: "CASE WHEN false THEN ''" },
  ],
};
