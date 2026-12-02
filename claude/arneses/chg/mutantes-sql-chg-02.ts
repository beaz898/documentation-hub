import type { Definicion } from '../../herramientas/mutar';

// Los mutantes de SQL_CHG_02. Se lanzan con: node claude/herramientas/mutar-cli.mts claude/arneses/chg/mutantes-sql-chg-02.ts
export const definicion: Definicion = {
  fichero: 'SQL_CHG_02_consistencia_entre_analisis.sql',
  arnes: 'claude/arneses/chg/sql-chg-02-consistencia.test.ts',
  proyecto: 'arneses',
  tests: 5,
  mutantes: [
    { nombre: 'la resolución no exige UNA pertenencia', ancla: '         CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org', cambio: '         min(m.org_id::text) AS org' },
    { nombre: 'análisis de otra organización', ancla: "WHERE ar.org_id::text = p.org AND ar.analysis_type IN ('quick', 'exhaustive')", cambio: "WHERE ar.analysis_type IN ('quick', 'exhaustive')" },
    { nombre: 'los análisis de estilo entran', ancla: " AND ar.analysis_type IN ('quick', 'exhaustive')", cambio: '' },
    { nombre: 'rápido y exhaustivo en el mismo grupo', ancla: 'ar.analysis_type AS modo', cambio: "'quick'::text AS modo" },
    { nombre: 'entran los pares con un solo análisis', ancla: '  HAVING count(*) > 1', cambio: '  HAVING count(*) > 0' },
    { nombre: 'las contradicciones de todos los candidatos', ancla: "(SELECT count(*) FROM jsonb_array_elements(l.contra) d WHERE d->>'existingDocumentId' = c.cand) AS contradicciones", cambio: '(SELECT count(*) FROM jsonb_array_elements(l.contra) d) AS contradicciones' },
    { nombre: 'las menores de todos los candidatos', ancla: "(SELECT count(*) FROM jsonb_array_elements(l.menores) d WHERE d->>'existingDocumentId' = c.cand) AS menores", cambio: '(SELECT count(*) FROM jsonb_array_elements(l.menores) d) AS menores' },
    { nombre: 'una tarjeta cuenta 1 aunque tenga puntos', ancla: "THEN jsonb_array_length(o->'puntos') ELSE 1 END", cambio: 'THEN 1 ELSE 1 END' },
    { nombre: 'una tarjeta sin puntos cuenta 0', ancla: "jsonb_array_length(o->'puntos') ELSE 1 END), 0)", cambio: "jsonb_array_length(o->'puntos') ELSE 0 END), 0)" },
    { nombre: 'lo publicado no hace candidato', ancla: "    UNION ALL SELECT d->>'existingDocumentId', d->>'existingDocument' FROM jsonb_array_elements(l.contra) d", cambio: '    UNION ALL SELECT NULL, NULL FROM jsonb_array_elements(l.contra) d' },
    { nombre: 'la numeración y el anterior cruzan grupos', ancla: 'WINDOW w AS (PARTITION BY pp.analizado, pp.candidato, pp.modo ORDER BY pp.created_at, pp.id)', cambio: 'WINDOW w AS (ORDER BY pp.created_at, pp.id)' },
    { nombre: 'descartes de otra organización', ancla: 'WHERE fd.org_id::text = p.org AND fd.created_at > nu.anterior', cambio: 'WHERE fd.created_at > nu.anterior' },
    { nombre: 'descartes desde siempre, no desde el anterior', ancla: 'AND fd.created_at > nu.anterior AND fd.created_at <= nu.created_at', cambio: 'AND fd.created_at <= nu.created_at' },
    { nombre: 'el rápido enseña descartes como si confundieran', ancla: "|| ' · DESCARTES: ' || CASE WHEN g.modo = 'exhaustive'", cambio: "|| ' · DESCARTES: ' || CASE WHEN g.modo IS NOT NULL" },
    { nombre: 'el contador del exhaustivo con otro nombre', ancla: "->>'exhaustivo.huella_ya_descartada')::int", cambio: "->>'exhaustivo.sin_destino')::int" },
    { nombre: '«la misma entrada» con varias huellas', ancla: "WHEN g.huellas = 1 THEN 'la MISMA", cambio: "WHEN g.huellas >= 1 THEN 'la MISMA" },
    { nombre: 'el prefijo sin la guarda del dígito', ancla: "g.analizado ~ ('^' || p.analizado || '([^0-9]|$)')", cambio: "g.analizado ~ ('^' || p.analizado)" },
    { nombre: 'un juicio sin la lista se lee como sin juicio', ancla: "CASE WHEN g.sin_juicio = g.k THEN 'sin juicio' ELSE 'sin la lista' END", cambio: "'sin juicio'" },
  ],
};
