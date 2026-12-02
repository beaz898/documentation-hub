import type { Definicion } from '../../herramientas/mutar';

// Los mutantes de SQL_CHG_01. Se lanzan con: node claude/herramientas/mutar-cli.mts claude/arneses/chg/mutantes-sql-chg-01.ts
export const definicion: Definicion = {
  fichero: 'SQL_CHG_01_inventario_de_la_siembra.sql',
  arnes: 'claude/arneses/chg/sql-chg-01-inventario-de-la-siembra.test.ts',
  proyecto: 'arneses',
  tests: 6,
  mutantes: [
    { nombre: 'la resolución no exige UNA pertenencia', ancla: '         CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org', cambio: '         min(m.org_id::text) AS org' },
    { nombre: 'la organización leída deja de ir primera', ancla: "ORDER BY (bloque <> '0 · cuenta'), bloque, n;", cambio: 'ORDER BY bloque, n;' },
    { nombre: 'documentos de otra organización', ancla: 'FROM public.documents d, p WHERE d.org_id::text = p.org', cambio: 'FROM public.documents d, p WHERE true' },
    { nombre: 'análisis de otra organización', ancla: 'FROM public.analysis_results ar, p WHERE ar.org_id::text = p.org', cambio: 'FROM public.analysis_results ar, p' },
    { nombre: 'trozos de cualquier generación', ancla: 'ON c.document_id = dc.id AND c.generation = dc.active_generation', cambio: 'ON c.document_id = dc.id' },
    { nombre: 'el texto completo sin pasar a minúsculas', ancla: "translate(lower(regexp_replace(replace(coalesce(d.full_text, '')", cambio: "translate((regexp_replace(replace(coalesce(d.full_text, '')" },
    { nombre: 'el texto completo sin colapsar los espacios', ancla: "regexp_replace(replace(coalesce(d.full_text, ''), chr(160), ' '), '\\s+', ' ', 'g')", cambio: "coalesce(d.full_text, '')" },
    { nombre: 'ROTO sin mirar el estado: la bandeja sin indexar sale rota', ancla: "WHEN du.analysis_status IS DISTINCT FROM 'en_revision' AND du.n_trozos = 0 THEN 'roto'", cambio: "WHEN du.n_trozos = 0 THEN 'roto'" },
    { nombre: 'el corpus como lista de exclusiones', ancla: "WHEN du.analysis_status = 'analizado' THEN 'corpus'", cambio: "WHEN du.analysis_status <> 'en_revision' THEN 'corpus'" },
    { nombre: '«antes indexado» no mira la otra generación', ancla: 'AND c.generation IS DISTINCT FROM dc.active_generation) AS trozos_otras', cambio: 'AND false) AS trozos_otras' },
    { nombre: 'la versión nueva esperando no se mira', ancla: 'EXISTS (SELECT 1 FROM public.document_staged s WHERE s.document_id = dc.id) AS version_nueva', cambio: 'false AS version_nueva' },
    { nombre: 'el código casa sin la guarda del dígito', ancla: "LEFT JOIN docs_estado d ON d.name ~ ('^' || l.codigo || '([^0-9]|$)')", cambio: "LEFT JOIN docs_estado d ON d.name ~ ('^' || l.codigo)" },
    { nombre: '«en un trozo» mira el texto completo', ancla: 'EXISTS (SELECT 1 FROM trozos t WHERE t.doc = d.id AND strpos(t.t, l.frase) > 0)) AS en_trozo', cambio: 'strpos(d.t, l.frase) > 0) AS en_trozo' },
    { nombre: 'el ancla no se mira', ancla: "WHEN b.con_ancla > 0 THEN 'ES OTRA", cambio: "WHEN false THEN 'ES OTRA" },
    { nombre: 'la frase partida no se avisa', ancla: '(a.partidas > 0 OR b.partidas > 0) AS partida', cambio: 'false AS partida' },
    { nombre: 'la frase partida se avisa en un documento sin trozos', ancla: 'WHERE d.n_trozos > 0 AND strpos(d.t, l.frase) > 0', cambio: 'WHERE strpos(d.t, l.frase) > 0' },
    { nombre: 'los dos en la bandeja no salen pendientes', ancla: "WHEN a.donde = 'bandeja' AND b.donde = 'bandeja' THEN 'pendiente'", cambio: "WHEN false THEN 'pendiente'" },
    { nombre: 'un lado roto cuenta como detectable', ancla: "CASE WHEN a.donde IN ('falta', 'sin_frase', 'roto') OR b.donde IN ('falta', 'sin_frase', 'roto') THEN 'no_detectable'", cambio: "CASE WHEN a.donde IN ('falta', 'sin_frase') OR b.donde IN ('falta', 'sin_frase') THEN 'no_detectable'" },
    { nombre: 'un candidato cuenta dos veces en el mismo análisis', ancla: '    UNION\n    SELECT d->>', cambio: '    UNION ALL\n    SELECT d->>' },
    { nombre: 'lo publicado no cuenta como candidato', ancla: "    SELECT d->>'existingDocumentId'", cambio: '    SELECT NULL::text' },
    { nombre: 'el control de códigos repetidos exige tres', ancla: 'NOT EXISTS (SELECT 1 FROM busqueda WHERE docs > 1)', cambio: 'NOT EXISTS (SELECT 1 FROM busqueda WHERE docs > 2)' },
  ],
};
