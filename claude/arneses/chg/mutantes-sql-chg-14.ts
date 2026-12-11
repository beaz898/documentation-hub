import type { Definicion } from '../../herramientas/mutar';

// Los mutantes de SQL_CHG_14 (el fichero de NOR-11; el de NOR-10 es su gemelo, y eso lo vigila sql-chg-14-gemelos.test.ts).
// Se lanzan con: node claude/herramientas/mutar-cli.mts claude/arneses/chg/mutantes-sql-chg-14.ts
export const definicion: Definicion = {
  fichero: 'SQL_CHG_14_la_opcion_C_NOR-11.sql',
  arnes: 'claude/arneses/chg/sql-chg-14-la-opcion-c.test.ts',
  proyecto: 'arneses',
  tests: 11,
  mutantes: [
    // lo que se lee
    { nombre: 'la resolución no exige UNA pertenencia', ancla: '         CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org', cambio: '         min(m.org_id::text) AS org' },
    { nombre: 'el exhaustivo entra', ancla: "AND ar.analysis_type = 'quick' AND ar.document_id::text = (SELECT id FROM ana)\n  ORDER BY", cambio: 'AND ar.document_id::text = (SELECT id FROM ana)\n  ORDER BY' },
    { nombre: 'cualquier organización', ancla: "  WHERE ar.org_id::text = p.org AND ar.analysis_type = 'quick' AND ar.document_id::text = (SELECT id FROM ana)\n  ORDER BY",
      cambio: "  WHERE ar.analysis_type = 'quick' AND ar.document_id::text = (SELECT id FROM ana)\n  ORDER BY" },
    { nombre: 'la pasada más antigua, no la última', ancla: '  ORDER BY ar.created_at DESC, ar.id DESC LIMIT 1', cambio: '  ORDER BY ar.created_at, ar.id LIMIT 1' },
    { nombre: 'la fila de tabla cuenta', ancla: "  WHERE x.d->>'origen' IS DISTINCT FROM 'diff_tabular'", cambio: '  WHERE true' },
    { nombre: 'la lista al revés', ancla: '  SELECT row_number() OVER (ORDER BY c.i)::int AS t, c.i,', cambio: '  SELECT row_number() OVER (ORDER BY c.i DESC)::int AS t, c.i,' },
    // las reglas
    { nombre: 'iguales por longitud, sin mirar el sitio', ancla: '         l.la = l.lb AND EXISTS (SELECT 1 FROM apariciones p JOIN apariciones q ON q.lado = p.lado AND q.ini = p.ini\n                                 WHERE p.i = x.i AND q.i = y.i AND p.lado = l.lado) AS igual',
      cambio: '         l.la = l.lb AS igual' },
    { nombre: 'las huellas no se miran', ancla: ' AND x.hn = y.hn AND x.he = y.he', cambio: '' },
    { nombre: 'hoy, con el mínimo de 20', ancla: '  SELECT l.*, l.corta >= p.minima AND 100 * l.k >= p.pct * l.corta AS hoy,', cambio: '  SELECT l.*, l.corta >= p.minima_c AND 100 * l.k >= p.pct * l.corta AS hoy,' },
    { nombre: 'C sin el suelo de 20', ancla: 'OR (l.corta >= p.minima_c AND l.k >= l.corta) AS c', cambio: 'OR (l.k >= l.corta) AS c' },
    { nombre: 'C con el 40 % en vez de «entera dentro»', ancla: 'OR (l.corta >= p.minima_c AND l.k >= l.corta) AS c', cambio: 'OR (l.corta >= p.minima_c AND 100 * l.k >= p.pct * l.corta) AS c' },
    { nombre: 'hoy con un lado', ancla: '(n.hoy AND e.hoy) AS mismo_hoy', cambio: '(n.hoy OR e.hoy) AS mismo_hoy' },
    { nombre: 'iguales en un solo lado', ancla: '         (n.igual AND e.igual) OR (n.hoy AND e.hoy) AS mismo_hoy,', cambio: '         n.igual OR (n.hoy AND e.hoy) AS mismo_hoy,' },
    { nombre: 'C con un lado', ancla: '(n.c AND e.c) AS mismo_c', cambio: '(n.c OR e.c) AS mismo_c' },
    { nombre: 'los grupos con la regla de hoy (sin B)', ancla: '         (n.c OR e.c) AND least(ta.ln, ta.le, tb.ln, tb.le) >= p.minima_c AS une', cambio: '         (n.hoy OR e.hoy) AND least(ta.ln, ta.le, tb.ln, tb.le) >= p.minima_c AS une' },
    { nombre: 'los grupos sin el suelo de 20 en las cuatro citas', ancla: ' AND least(ta.ln, ta.le, tb.ln, tb.le) >= p.minima_c AS une', cambio: ' AS une' },
    // la memoria y los grupos
    { nombre: 'la memoria compara con todas, no con las que se quedaron', ancla: 'WHERE p.b = s.paso + 1 AND p.a = ANY (s.quedan)', cambio: 'WHERE p.b = s.paso + 1 AND p.a < s.paso + 1' },
    { nombre: 'lo que no se puede recordar se queda', ancla: '         CASE WHEN NOT (SELECT t.recordable AND t.ln IS NOT NULL', cambio: '         CASE WHEN NOT (SELECT t.ln IS NOT NULL' },
    { nombre: 'se funde con la última que casa, no con la primera', ancla: "ELSE 'se funde con T' || (SELECT min(p.a) FROM pares p", cambio: "ELSE 'se funde con T' || (SELECT max(p.a) FROM pares p" },
    { nombre: 'el cierre de C, con la regla de hoy', ancla: 'JOIN pares p ON (p.a = al.otro OR p.b = al.otro) AND p.mismo_c', cambio: 'JOIN pares p ON (p.a = al.otro OR p.b = al.otro) AND p.mismo_hoy' },
    { nombre: 'los grupos con C, sobre todas', ancla: "  WHERE r.regla = 'hoy' OR t.t = ANY ((SELECT quedan FROM quedan WHERE regla = 'C')::int[])", cambio: '  WHERE true' },
    // los controles y los descartes
    { nombre: 'el desacuerdo de los grupos no se avisa', ancla: '            (SELECT n FROM desacuerdos) = 0 AND NOT EXISTS', cambio: '            NOT EXISTS' },
    { nombre: 'los descartes de otra organización', ancla: "  SELECT (SELECT count(*) FROM public.finding_dismissals f WHERE f.org_id::text = p.org AND f.kind = 'prosa' AND f.doc_a IS NOT NULL",
      cambio: "  SELECT (SELECT count(*) FROM public.finding_dismissals f WHERE f.kind = 'prosa' AND f.doc_a IS NOT NULL" },
    { nombre: 'sin citas cuenta los tabulares', ancla: "f.kind = 'prosa' AND f.doc_a IS NULL) AS sin_citas", cambio: 'f.doc_a IS NULL) AS sin_citas' },
  ],
};
