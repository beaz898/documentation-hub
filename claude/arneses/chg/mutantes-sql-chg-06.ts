import type { Definicion } from '../../herramientas/mutar';

// Los mutantes de SQL_CHG_06. Se lanzan con: node claude/herramientas/mutar-cli.mts claude/arneses/chg/mutantes-sql-chg-06.ts
export const definicion: Definicion = {
  fichero: 'SQL_CHG_06_el_corte_del_juez.sql',
  arnes: 'claude/arneses/chg/sql-chg-06-corte.test.ts',
  proyecto: 'arneses',
  tests: 7,
  mutantes: [
    { nombre: 'la resolución no exige UNA pertenencia', ancla: '         CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org', cambio: '         min(m.org_id::text) AS org' },
    { nombre: 'análisis de otra organización', ancla: '  WHERE ar.org_id::text = p.org', cambio: '  WHERE true' },
    { nombre: 'documentos de otra organización', ancla: '  FROM public.documents d, parametros p\n  WHERE d.org_id::text = p.org', cambio: '  FROM public.documents d, parametros p\n  WHERE true' },
    { nombre: 'los trozos de cualquier generación', ancla: ' AND ch.generation = d.active_generation', cambio: '' },
    { nombre: 'peticiones de cualquier etapa', ancla: "  WHERE x.r->>'etapa' = 'juez'", cambio: '  WHERE true' },
    { nombre: 'la lectura de la primera pareja, no de la suya', ancla: "          WHERE l->>'documentId' = x.r->>'pareja' LIMIT 1) AS lectura", cambio: '          LIMIT 1) AS lectura' },
    { nombre: 'las fallidas cuentan como respuestas', ancla: "  FROM peticiones pe WHERE pe.resultado = 'ok'", cambio: '  FROM peticiones pe' },
    { nombre: 'el corte sólo por el motivo guardado', ancla: 'coalesce(pe.parada = \'max_tokens\', pe.max_tokens IS NOT NULL AND pe.salida >= pe.max_tokens)', cambio: "coalesce(pe.parada = 'max_tokens', false)" },
    { nombre: 'la pasada del corte con cualquier esfuerzo', ancla: 'WHERE EXISTS (SELECT 1 FROM peticiones pe WHERE pe.id = an.id AND pe.esfuerzo = p.esfuerzo_del_corte)', cambio: 'WHERE EXISTS (SELECT 1 FROM peticiones pe WHERE pe.id = an.id)' },
    { nombre: 'la lectura cuenta las parejas sin tokens', ancla: "  WHERE l ? 'tokensDeSalida'", cambio: '' },
    { nombre: 'la recta con Haiku 4.5', ancla: "FROM ok o WHERE o.modelo = 'claude-haiku-5-5' AND o.vuelta = 1", cambio: 'FROM ok o WHERE o.vuelta = 1' },
    { nombre: 'la recta con la vuelta 2', ancla: "FROM ok o WHERE o.modelo = 'claude-haiku-5-5' AND o.vuelta = 1", cambio: "FROM ok o WHERE o.modelo = 'claude-haiku-5-5'" },
    { nombre: 'el candidato también de la bandeja', ancla: " AND c.estado = 'analizado'", cambio: '' },
    { nombre: 'la estimación sin la ventana', ancla: 'least((SELECT suma FROM mayor), p.ventana)', cambio: '(SELECT suma FROM mayor)' },
    { nombre: 'la referencia con la PRIMERA lectura entera', ancla: '          ORDER BY o.created_at DESC LIMIT 1) AS montados', cambio: '          ORDER BY o.created_at LIMIT 1) AS montados' },
    { nombre: 'sin la pasada del corte, el control da OK', ancla: "CASE WHEN (SELECT count(*) FROM del_corte) > 0 THEN ' · OK'", cambio: "CASE WHEN true THEN ' · OK'" },
    { nombre: 'la recta con cualquier número de puntos', ancla: 'CASE WHEN r.n >= 3 THEN', cambio: 'CASE WHEN r.n >= 0 THEN' },
    { nombre: 'el umbral con «al menos»', ancla: "|| ' · de más de ' || p.umbral || ': ' || (SELECT count(*) FROM ok WHERE salida > p.umbral)", cambio: "|| ' · de más de ' || p.umbral || ': ' || (SELECT count(*) FROM ok WHERE salida >= 6000)" },
  ],
};
