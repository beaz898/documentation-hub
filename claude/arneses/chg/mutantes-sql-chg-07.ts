import type { Definicion } from '../../herramientas/mutar';

// Los mutantes de SQL_CHG_07. Se lanzan con: node claude/herramientas/mutar-cli.mts claude/arneses/chg/mutantes-sql-chg-07.ts
export const definicion: Definicion = {
  fichero: 'SQL_CHG_07_identidad_por_tramo.sql',
  arnes: 'claude/arneses/chg/sql-chg-07-tramo.test.ts',
  proyecto: 'arneses',
  tests: 8,
  mutantes: [
    // lo que se lee
    { nombre: 'la resolución no exige UNA pertenencia', ancla: '         CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org', cambio: '         min(m.org_id::text) AS org' },
    { nombre: 'pasadas de otra organización', ancla: "  WHERE ar.org_id::text = p.org AND ar.analysis_type = 'quick'", cambio: "  WHERE ar.analysis_type = 'quick'" },
    { nombre: 'el exhaustivo entra', ancla: " AND ar.analysis_type = 'quick'", cambio: '' },
    { nombre: 'cualquier huella del prompt', ancla: "jsonb_build_object('documentId', c.id, 'huellaDelPrompt', p.huella)", cambio: "jsonb_build_object('documentId', c.id)" },
    { nombre: 'el esfuerzo no filtra', ancla: '  WHERE h.esfuerzo = p.esfuerzo', cambio: '  WHERE true' },
    { nombre: 'los trozos de cualquier generación', ancla: 'ON ch.document_id = d.id AND ch.generation = d.active_generation', cambio: 'ON ch.document_id = d.id' },
    { nombre: 'la tarjeta sin puntos entra', ancla: '  WHERE NOT cr.sin_puntos', cambio: '  WHERE true' },
    { nombre: 'los trozos sin quitar las tildes', ancla: "  SELECT d.id::text AS doc, ch.chunk_index,\n         translate(lower(regexp_replace(replace(coalesce(ch.text, ''), chr(160), ' '), '\\s+', ' ', 'g')), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun') AS t",
      cambio: "  SELECT d.id::text AS doc, ch.chunk_index,\n         lower(regexp_replace(replace(coalesce(ch.text, ''), chr(160), ' '), '\\s+', ' ', 'g')) AS t" },
    // las posiciones
    { nombre: 'sólo la primera aparición en cada trozo', ancla: 'CROSS JOIN LATERAL generate_series(strpos(t.t, l.q), length(t.t) - length(l.q) + 1) s(ini)', cambio: 'CROSS JOIN LATERAL (SELECT strpos(t.t, l.q) AS ini) s' },
    { nombre: 'sólo el trozo menor (sin la precisión 1)', ancla: "AND strpos(t.t, l.q) > 0\n  CROSS JOIN LATERAL generate_series",
      cambio: "AND strpos(t.t, l.q) > 0\n    AND t.chunk_index = (SELECT min(t2.chunk_index) FROM trozos t2 WHERE t2.doc = l.doc AND strpos(t2.t, l.q) > 0)\n  CROSS JOIN LATERAL generate_series" },
    { nombre: 'el sitio de SQL_CHG_03 con el trozo mayor', ancla: "CROSS JOIN LATERAL (SELECT min(a.trozo) AS trozo FROM apariciones a WHERE a.id = c.id AND a.lado = 'n') un", cambio: "CROSS JOIN LATERAL (SELECT max(a.trozo) AS trozo FROM apariciones a WHERE a.id = c.id AND a.lado = 'n') un" },
    // la regla
    { nombre: 'pisarse sin exigir el mismo trozo', ancla: "AND y.trozo = x.trozo\n                                                            AND x.ini <= y.fin AND y.ini <= x.fin\n                 WHERE x.id = a.id AND x.lado = 'n'",
      cambio: "\n                                                            AND x.ini <= y.fin AND y.ini <= x.fin\n                 WHERE x.id = a.id AND x.lado = 'n'" },
    { nombre: 'compartir un carácter no es pisarse', ancla: "AND x.ini <= y.fin AND y.ini <= x.fin\n                 WHERE x.id = a.id AND x.lado = 'n'", cambio: "AND x.ini < y.fin AND y.ini < x.fin\n                 WHERE x.id = a.id AND x.lado = 'n'" },
    { nombre: 'el lado del candidato mira el del analizado', ancla: "                 WHERE x.id = a.id AND x.lado = 'e') AS pisa_e,", cambio: "                 WHERE x.id = a.id AND x.lado = 'n') AS pisa_e," },
    { nombre: 'basta con pisarse en un lado', ancla: '  SELECT a, b FROM pares WHERE (pisa_n AND pisa_e) OR exacta\n  UNION ALL\n  SELECT b, a FROM pares WHERE (pisa_n AND pisa_e) OR exacta',
      cambio: '  SELECT a, b FROM pares WHERE pisa_n OR pisa_e OR exacta\n  UNION ALL\n  SELECT b, a FROM pares WHERE pisa_n OR pisa_e OR exacta' },
    { nombre: 'la cita exacta no une', ancla: '         a.clave_a = b.clave_a AS exacta', cambio: '         false AS exacta' },
    { nombre: 'sin cierre transitivo: sólo los vecinos', ancla: '  SELECT al.id, e.b FROM alcance al JOIN enlaces e ON e.a = al.otro', cambio: '  SELECT e.a, e.b FROM enlaces e' },
    { nombre: 'contradicciones y solapamientos mezclados', ancla: '  FROM citas a JOIN citas b ON b.tipo = a.tipo AND b.id > a.id', cambio: '  FROM citas a JOIN citas b ON b.id > a.id' },
    // las repeticiones y los casos difíciles
    { nombre: 'la misma cita se lee como el mismo tramo', ancla: "         CASE WHEN p.exacta THEN 'LA MISMA CITA dos veces'\n", cambio: '         CASE\n' },
    { nombre: 'un solo lado cuenta los pares exactos', ancla: '  WHERE p.pisa_n <> p.pisa_e AND NOT p.exacta', cambio: '  WHERE p.pisa_n <> p.pisa_e' },
    { nombre: 'las cadenas sin la Y común', ancla: 'JOIN enlaces e2 ON e2.a = nd.b AND e2.b = e1.b', cambio: 'JOIN enlaces e2 ON e2.a = nd.b' },
    { nombre: 'los no directos con la exacta como no unida', ancla: '  WHERE x.ident = y.ident AND NOT ((p.pisa_n AND p.pisa_e) OR p.exacta)', cambio: '  WHERE x.ident = y.ident AND NOT (p.pisa_n AND p.pisa_e)' },
    { nombre: 'las raras sólo las que no están', ancla: '  WHERE d.veces <> 1', cambio: '  WHERE d.veces = 0' },
    // la predicción
    { nombre: 'P1 con el par de trozos', ancla: "WHEN (SELECT por_tramo FROM cuentas WHERE tipo = 'contradiccion') = pr.p1_identidades THEN", cambio: "WHEN (SELECT por_trozos FROM cuentas WHERE tipo = 'contradiccion') = pr.p1_identidades THEN" },
    { nombre: 'P2 con dos o más repeticiones', ancla: 'r.n = pr.p2_pasada) <> pr.p2_repeticiones THEN', cambio: 'r.n = pr.p2_pasada) < pr.p2_repeticiones THEN' },
    { nombre: 'P2 con pisarse en un lado', ancla: '                      AND NOT ((rp.pisa_n AND rp.pisa_e) OR rp.exacta)) THEN', cambio: '                      AND NOT (rp.pisa_n OR rp.pisa_e OR rp.exacta)) THEN' },
    // los controles
    { nombre: 'el control 5 sin las exactas de contradicciones', ancla: '         c.exactas = p.ref_c_exactas AND c.por_trozos', cambio: '         c.por_trozos' },
    { nombre: 'el control 5 sin los trozos de contradicciones', ancla: 'AND c.por_trozos = p.ref_c_trozos AND', cambio: 'AND' },
    { nombre: 'el control 5 sin las exactas de solapamientos', ancla: 'AND s.exactas = p.ref_s_exactas AND', cambio: 'AND' },
    { nombre: 'el control 5 sin los trozos de solapamientos', ancla: ' AND s.por_trozos = p.ref_s_trozos\n', cambio: '\n' },
    { nombre: 'un control que falla no se grita en el titular', ancla: "CASE WHEN f.alguna THEN '⚠️⚠️ UN CONTROL FALLA (bloque 4): LO QUE SIGUE NO ES UN RESULTADO · ' ELSE '' END", cambio: "''" },
  ],
};
