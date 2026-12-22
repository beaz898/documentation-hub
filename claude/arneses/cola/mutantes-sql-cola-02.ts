import type { Definicion } from '../../herramientas/mutar';

// Los mutantes de SQL_COLA_02_la_busqueda_honda.sql (22/12/2026).
// Se lanzan con: node claude/herramientas/mutar-cli.mts claude/arneses/cola/mutantes-sql-cola-02.ts
export const definicion: Definicion = {
  fichero: 'SQL_COLA_02_la_busqueda_honda.sql',
  arnes: 'claude/arneses/cola/sql-cola-02',
  proyecto: 'arneses',
  tests: 8,
  mutantes: [
    { nombre: 'la predicción de NOR-11 con 50 cambia', ancla: '(1, 25, 10), (1, 50, 13), (1, 100, 13),', cambio: '(1, 25, 10), (1, 50, 12), (1, 100, 13),' },
    { nombre: 'la predicción de NOR-10 con 100 cambia', ancla: '(2, 25, 13), (2, 50, 14), (2, 100, 15)', cambio: '(2, 25, 13), (2, 50, 14), (2, 100, 14)' },
    { nombre: 'la ventana del uso pasa de 60 s a 62', ancla: "interval '60 seconds'", cambio: "interval '62 seconds'" },
    { nombre: 'el uso no mira el nombre del análisis', ancla: "      AND ul.user_query = m.document_name || ' (rápido)'", cambio: "      AND ul.user_query LIKE '% (rápido)'" },
    { nombre: 'el uso toma la PRIMERA fila de la ventana', ancla: 'ORDER BY ul.created_at DESC LIMIT 1', cambio: 'ORDER BY ul.created_at LIMIT 1' },
    { nombre: 'el uso no mira la organización', ancla: "    WHERE ul.org_id::text = (SELECT org FROM resolucion) AND ul.endpoint = '/api/analyze-v2'", cambio: "    WHERE ul.endpoint = '/api/analyze-v2'" },
    { nombre: 'el uso no mira la ruta', ancla: "(SELECT org FROM resolucion) AND ul.endpoint = '/api/analyze-v2'", cambio: '(SELECT org FROM resolucion)' },
    { nombre: 'el aviso de propios salta también con cero', ancla: 'AND coalesce(m.propios, 0) > 0 THEN', cambio: 'AND coalesce(m.propios, 0) >= 0 THEN' },
    { nombre: 'el aviso de propios sólo con 50', ancla: "WHEN m.topk IN (50, 100) AND coalesce", cambio: "WHEN m.topk IN (50) AND coalesce" },
    { nombre: 'el duplicado no se reconoce', ancla: 'WHEN m.duplicado THEN', cambio: 'WHEN false THEN' },
    { nombre: 'M casa siempre con la predicha', ancla: 'WHEN m.m = p.m THEN', cambio: 'WHEN m.m IS NOT NULL THEN' },
    { nombre: 'los rápidos con documento entran', ancla: "ar.document_id IS NULL AND ar.analysis_type = 'quick'\n   AND ar.analysis->>'huellaDelAnalizado' = dd.hash", cambio: "ar.analysis_type = 'quick'\n   AND ar.analysis->>'huellaDelAnalizado' = dd.hash" },
    { nombre: 'los exhaustivos entran', ancla: "ar.document_id IS NULL AND ar.analysis_type = 'quick'\n", cambio: "ar.document_id IS NULL\n" },
    { nombre: 'otro texto entra', ancla: "\n   AND ar.analysis->>'huellaDelAnalizado' = dd.hash", cambio: '' },
    { nombre: 'la guarda del dígito se pierde', ancla: "d.name ~ ('^' || a.analizado || '([^0-9]|$)')", cambio: "d.name ~ ('^' || a.analizado)" },
    { nombre: 'los 16 pasan a ser 15', ancla: '= 16 THEN', cambio: '= 15 THEN' },
    { nombre: '4c cuenta también los de cero', ancla: '(SELECT count(*) FROM con_cola WHERE x > 0)', cambio: '(SELECT count(*) FROM con_cola WHERE x >= 0)' },
    { nombre: '4c no mira la organización', ancla: "  WHERE ar.org_id::text = (SELECT org FROM resolucion) AND ar.analysis_type = 'quick'\n    AND jsonb_typeof", cambio: "  WHERE ar.analysis_type = 'quick'\n    AND jsonb_typeof" },
    { nombre: '4c cuenta los exhaustivos', ancla: "AND ar.analysis_type = 'quick'\n    AND jsonb_typeof", cambio: "\n    AND jsonb_typeof" },
    { nombre: 'la salida se paga a precio de entrada', ancla: 'q.ts * pr.salida', cambio: 'q.ts * pr.entrada' },
    { nombre: 'la escritura de caché a precio de entrada', ancla: 'q.tw * pr.escritura', cambio: 'q.tw * pr.entrada' },
    { nombre: 'la lectura de caché a precio de entrada', ancla: 'q.tr * pr.lectura', cambio: 'q.tr * pr.entrada' },
    { nombre: 'el aviso de fuera del detalle no salta', ancla: 'WHEN c.fuera > 0', cambio: 'WHEN c.fuera > 9' },
    { nombre: 'el aviso de sin precio no salta', ancla: 'WHEN c.sin_precio > 0', cambio: 'WHEN c.sin_precio > 1' },
    { nombre: 'con dos pertenencias se lee todo', ancla: 'WHERE (n = 0 AND orden = 0) OR (SELECT pertenencias FROM resolucion) = 1', cambio: 'WHERE true' },
    { nombre: 'la hora en UTC', ancla: "to_char(m.created_at AT TIME ZONE 'Europe/Madrid'", cambio: "to_char(m.created_at AT TIME ZONE 'UTC'" },
  ],
};
