import type { Definicion } from '../../herramientas/mutar';

// Los mutantes de SQL_CHG_05. Se lanzan con: node claude/herramientas/mutar-cli.mts claude/arneses/chg/mutantes-sql-chg-05.ts
export const definicion: Definicion = {
  fichero: 'SQL_CHG_05_por_sitio_voto_y_curva.sql',
  arnes: 'claude/arneses/chg/sql-chg-05-sitio.test.ts',
  proyecto: 'arneses',
  tests: 10,
  mutantes: [
    { nombre: 'la resolución no exige UNA pertenencia', ancla: '         CASE WHEN count(m.org_id) = 1 THEN min(m.org_id::text) END AS org', cambio: '         min(m.org_id::text) AS org' },
    { nombre: 'pasadas de otra organización', ancla: "  WHERE ar.org_id::text = p.org AND ar.analysis_type = 'quick'", cambio: "  WHERE ar.analysis_type = 'quick'" },
    { nombre: 'el exhaustivo entra', ancla: " AND ar.analysis_type = 'quick'", cambio: '' },
    { nombre: 'el analizado sin la guarda del dígito', ancla: "ar.document_name ~ ('^' || p.analizado || '([^0-9]|$)')", cambio: "ar.document_name ~ ('^' || p.analizado)" },
    { nombre: 'cualquier huella del prompt', ancla: "jsonb_build_object('documentId', c.id, 'huellaDelPrompt', p.huella)", cambio: "jsonb_build_object('documentId', c.id)" },
    { nombre: 'la huella en la pareja con cualquier candidato', ancla: "jsonb_build_object('documentId', c.id, 'huellaDelPrompt', p.huella)", cambio: "jsonb_build_object('huellaDelPrompt', p.huella)" },
    { nombre: 'los trozos de cualquier generación', ancla: 'ON ch.document_id = d.id AND ch.generation = d.active_generation', cambio: 'ON ch.document_id = d.id' },
    { nombre: 'el sitio mira sólo el lado del analizado', ancla: "THEN 'trozos ' || h.trozo_n || ' ↔ ' || h.trozo_e", cambio: "THEN 'trozos ' || h.trozo_n" },
    // colapsar
    { nombre: 'sin colapsar: cada cita es un sitio', ancla: 'sitios AS (SELECT DISTINCT n, tipo, sitio FROM con_claves)', cambio: 'sitios AS (SELECT n, tipo, sitio FROM con_claves)' },
    // la precedencia
    { nombre: 'sin precedencia', ancla: "     OR NOT EXISTS (SELECT 1 FROM sitios c WHERE c.n = s.n AND c.tipo = 'contradiccion' AND c.sitio = s.sitio)", cambio: '     OR true' },
    { nombre: 'la precedencia mira cualquier pasada', ancla: "SELECT 1 FROM sitios c WHERE c.n = s.n AND c.tipo = 'contradiccion'", cambio: "SELECT 1 FROM sitios c WHERE c.tipo = 'contradiccion'" },
    // las calificaciones
    { nombre: 'P-C3 con el recorrido de antes de colapsar', ancla: '         WHEN r.c_despues <= pr.pc3_recorrido_max THEN', cambio: '         WHEN r.c_antes <= pr.pc3_recorrido_max THEN' },
    { nombre: 'P-C3 con «menos de 2»', ancla: '         WHEN r.c_despues <= pr.pc3_recorrido_max THEN', cambio: '         WHEN r.c_despues < pr.pc3_recorrido_max THEN' },
    { nombre: 'la del arquitecto sin su mínimo', ancla: 'WHEN r.c_despues BETWEEN pr.arq_recorrido_min AND pr.arq_recorrido_max THEN', cambio: 'WHEN r.c_despues <= pr.arq_recorrido_max THEN' },
    { nombre: 'la del arquitecto sin su máximo', ancla: 'WHEN r.c_despues BETWEEN pr.arq_recorrido_min AND pr.arq_recorrido_max THEN', cambio: 'WHEN r.c_despues >= pr.arq_recorrido_min THEN' },
    { nombre: 'P-C1 sin mirar A, B y C', ancla: '         WHEN (SELECT bool_and(ternas = (SELECT k FROM nternas)) FROM caso_terna)\n          AND NOT EXISTS', cambio: '         WHEN NOT EXISTS' },
    { nombre: 'P-C1 sin mirar el borde', ancla: '          AND NOT EXISTS (SELECT 1 FROM sitio_voto WHERE en <= 2 AND 100.0 * pasa / (SELECT k FROM nternas) >= pr.pc1_borde_pct)', cambio: '' },
    { nombre: 'el borde incluye lo que sale en 3', ancla: 'FROM sitio_voto WHERE en <= 2 AND 100.0', cambio: 'FROM sitio_voto WHERE en <= 3 AND 100.0' },
    { nombre: 'el borde es sólo lo que sale en 1', ancla: 'FROM sitio_voto WHERE en <= 2 AND 100.0', cambio: 'FROM sitio_voto WHERE en <= 1 AND 100.0' },
    { nombre: 'el umbral de P-C1 en el 8 %', ancla: '10 AS pc1_borde_pct', cambio: '8 AS pc1_borde_pct' },
    { nombre: 'una cita dudosa da caso al sitio', ancla: "AND (SELECT count(*) FROM toques t2 WHERE t2.n = h.n AND t2.i = h.i) = 1", cambio: '' },
    { nombre: 'el voto con una basta', ancla: "count(v.sitio) FILTER (WHERE v.tipo = 'contradiccion' AND v.veces >= 2) AS c_pasan", cambio: "count(v.sitio) FILTER (WHERE v.tipo = 'contradiccion' AND v.veces >= 1) AS c_pasan" },
    { nombre: 'el voto pide las tres', ancla: "count(v.sitio) FILTER (WHERE v.tipo = 'contradiccion' AND v.veces >= 2) AS c_pasan", cambio: "count(v.sitio) FILTER (WHERE v.tipo = 'contradiccion' AND v.veces >= 3) AS c_pasan" },
    { nombre: 'las ternas con pasadas repetidas', ancla: 'FROM pasadas a JOIN pasadas b ON b.n > a.n JOIN pasadas c ON c.n > b.n', cambio: 'FROM pasadas a JOIN pasadas b ON b.n >= a.n JOIN pasadas c ON c.n > b.n' },
    { nombre: 'la del arquitecto sin el 17 % del 5', ancla: '\n          AND (SELECT round(100.0 * ternas / (SELECT k FROM nternas)) FROM reparto_voto WHERE c_pasan = pr.arq_alto) = pr.arq_alto_pct', cambio: '' },
    { nombre: 'P-C2 con la curva de antes de la precedencia', ancla: "FROM curva c, total t WHERE c.fase = 'despues' AND c.n > t.n - 3", cambio: "FROM curva c, total t WHERE c.fase = 'antes' AND c.n > t.n - 3" },
    { nombre: 'P-C2 mira las dos últimas', ancla: "FROM curva c, total t WHERE c.fase = 'despues' AND c.n > t.n - 3", cambio: "FROM curva c, total t WHERE c.fase = 'despues' AND c.n > t.n - 2" },
    { nombre: 'P-C2 mira las cuatro últimas', ancla: "FROM curva c, total t WHERE c.fase = 'despues' AND c.n > t.n - 3", cambio: "FROM curva c, total t WHERE c.fase = 'despues' AND c.n > t.n - 4" },
    { nombre: 'la esperada suma la fila nula', ancla: ' FILTER (WHERE q.sitio IS NOT NULL), 0) AS e', cambio: ', 0) AS e' },
    { nombre: 'la esperada con m mal contado', ancla: 'SELECT fase, sitio, min(n) AS primera, count(DISTINCT n) AS m FROM sol_fase', cambio: 'SELECT fase, sitio, min(n) AS primera, 1 AS m FROM sol_fase' },
    // la latencia
    { nombre: 'la latencia del juez con todas las parejas', ancla: "SELECT sum(lat) FROM peticiones pe WHERE pe.n = pa.n AND pe.etapa = 'juez' AND pe.pareja = (SELECT id FROM cand)", cambio: "SELECT sum(lat) FROM peticiones pe WHERE pe.n = pa.n AND pe.etapa = 'juez'" },
    { nombre: 'el tramo sin las esperas', ancla: 'SELECT max(comienzo + espera + lat) - min(comienzo)', cambio: 'SELECT max(comienzo + lat) - min(comienzo)' },
    { nombre: 'el tramo desde cero y no desde la primera', ancla: 'SELECT max(comienzo + espera + lat) - min(comienzo)', cambio: 'SELECT max(comienzo + espera + lat)' },
    // los controles
    { nombre: 'una pasada sin registro no hace fallar', ancla: 'count(*) FILTER (WHERE juez_pet = 0 OR con_fuera) = 0', cambio: 'count(*) FILTER (WHERE con_fuera) = 0' },
    { nombre: 'lo fuera del detalle no hace fallar', ancla: 'count(*) FILTER (WHERE juez_pet = 0 OR con_fuera) = 0', cambio: 'count(*) FILTER (WHERE juez_pet = 0) = 0' },
    { nombre: 'un control que falla no se grita en el titular', ancla: "CASE WHEN f.alguna THEN '⚠️⚠️ UN CONTROL FALLA (bloque 5): LO QUE SIGUE NO ES UN RESULTADO · ' ELSE '' END", cambio: "''" },
    { nombre: 'sin pasadas, P-C3 acierta', ancla: "    CASE WHEN (SELECT n FROM total) < 2 THEN 'SIN LECTURA'\n         WHEN r.c_despues <= pr.pc3_recorrido_max", cambio: "    CASE WHEN false THEN 'SIN LECTURA'\n         WHEN r.c_despues <= pr.pc3_recorrido_max" },
    // 04/12, el esfuerzo
    { nombre: 'el esfuerzo no filtra', ancla: '  WHERE h.esfuerzo = p.esfuerzo', cambio: '  WHERE true' },
    { nombre: 'el esfuerzo de cualquier etapa', ancla: "          WHERE x.r->>'etapa' = 'juez') AS esfuerzo", cambio: '          ) AS esfuerzo' },
    { nombre: 'las fechas y la cuenta de todas las de la huella', ancla: 'FROM parametros p LEFT JOIN pasadas pa ON true', cambio: 'FROM parametros p LEFT JOIN con_huella pa ON true' },
    { nombre: 'la sin registro cuenta como de otro esfuerzo', ancla: "WHERE h.esfuerzo <> p.esfuerzo) || ' de otro esfuerzo'", cambio: "WHERE h.esfuerzo IS DISTINCT FROM p.esfuerzo) || ' de otro esfuerzo'" },
    { nombre: 'el titular no dice lo que lee', ancla: "(SELECT linea FROM organizacion_leida) || ' · ' || (SELECT linea FROM lo_que_se_lee) AS texto", cambio: '(SELECT linea FROM organizacion_leida) AS texto' },
    // 04/12, cero ternas
    { nombre: 'con cero ternas la línea del sitio sale vacía', ancla: "|| ' ternas (' || coalesce(round(100.0 * sv.pasa / nullif((SELECT k FROM nternas), 0))::text, '—') || ' %)'", cambio: "|| ' ternas (' || round(100.0 * sv.pasa / nullif((SELECT k FROM nternas), 0)) || ' %)'" },
    { nombre: 'con cero ternas el borde dice «ningún sitio»', ancla: "|| coalesce(round(100.0 * pasa / nullif((SELECT k FROM nternas), 0))::text, '—') || ' %)', ' · ' ORDER BY sitio)", cambio: "|| round(100.0 * pasa / nullif((SELECT k FROM nternas), 0)) || ' %)', ' · ' ORDER BY sitio)" },
  ],
};
