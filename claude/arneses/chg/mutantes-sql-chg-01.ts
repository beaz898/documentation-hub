import type { Definicion } from '../../herramientas/mutar';

// Los mutantes de SQL_CHG_01. Se lanzan con: node claude/herramientas/mutar-cli.mts claude/arneses/chg/mutantes-sql-chg-01.ts
export const definicion: Definicion = {
  fichero: 'SQL_CHG_01_inventario_de_la_siembra.sql',
  arnes: 'claude/arneses/chg/sql-chg-01-inventario-de-la-siembra.test.ts',
  proyecto: 'arneses',
  tests: 5,
  mutantes: [
    { nombre: 'la resolución no exige UNA pertenencia', ancla: '         CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org', cambio: '         min(m.org_id::text) AS org' },
    { nombre: 'la organización leída deja de ir primera', ancla: "ORDER BY (bloque <> '0 · cuenta'), bloque, n;", cambio: 'ORDER BY bloque, n;' },
    { nombre: 'documentos de otra organización', ancla: 'FROM public.documents d, p WHERE d.org_id::text = p.org', cambio: 'FROM public.documents d, p WHERE true' },
    { nombre: 'análisis de otra organización', ancla: 'FROM public.analysis_results ar, p WHERE ar.org_id::text = p.org', cambio: 'FROM public.analysis_results ar, p' },
    { nombre: 'trozos de cualquier generación', ancla: 'ON c.document_id = dc.id AND c.generation = dc.active_generation', cambio: 'ON c.document_id = dc.id' },
    { nombre: 'el texto completo sin pasar a minúsculas', ancla: "translate(lower(regexp_replace(replace(coalesce(d.full_text, '')", cambio: "translate((regexp_replace(replace(coalesce(d.full_text, '')" },
    { nombre: 'el texto completo sin colapsar los espacios', ancla: "regexp_replace(replace(coalesce(d.full_text, ''), chr(160), ' '), '\\s+', ' ', 'g')", cambio: "coalesce(d.full_text, '')" },
    { nombre: 'el código casa sin la guarda del dígito', ancla: "LEFT JOIN docs d ON d.name ~ ('^' || l.codigo || '([^0-9]|$)')", cambio: "LEFT JOIN docs d ON d.name ~ ('^' || l.codigo)" },
    { nombre: '«en un trozo» mira el texto completo', ancla: 'EXISTS (SELECT 1 FROM trozos t WHERE t.doc = d.id AND strpos(t.t, l.frase) > 0)) AS en_trozo', cambio: 'strpos(d.t, l.frase) > 0) AS en_trozo' },
    { nombre: 'la frase en un trozo no cuenta como presente', ancla: "WHEN b.en_texto > 0 OR b.en_trozo > 0 THEN 'está'", cambio: "WHEN b.en_texto > 0 THEN 'está'" },
    { nombre: 'el ancla no se mira', ancla: 'WHEN b.con_ancla > 0 THEN', cambio: 'WHEN false THEN' },
    { nombre: 'la frase partida no se avisa', ancla: '(a.en_texto > a.en_trozo OR b.en_texto > b.en_trozo) AS partida', cambio: 'false AS partida' },
    { nombre: 'un candidato cuenta dos veces en el mismo análisis', ancla: '    UNION\n    SELECT d->>', cambio: '    UNION ALL\n    SELECT d->>' },
    { nombre: 'lo publicado no cuenta como candidato', ancla: "    SELECT d->>'existingDocumentId'", cambio: '    SELECT NULL::text' },
    { nombre: 'el control de códigos repetidos exige tres', ancla: 'NOT EXISTS (SELECT 1 FROM busqueda WHERE docs > 1)', cambio: 'NOT EXISTS (SELECT 1 FROM busqueda WHERE docs > 2)' },
    { nombre: '«en ningún análisis» olvida el papel de candidato', ancla: 'WHEN sum(d.como_analizado + d.como_cand) = 0', cambio: 'WHEN sum(d.como_analizado) = 0' },
  ],
};
