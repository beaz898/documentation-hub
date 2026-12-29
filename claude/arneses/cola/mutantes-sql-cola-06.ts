import type { Definicion } from '../../herramientas/mutar';

// Los mutantes de SQL_COLA_06_los_trozos_que_sobran.sql (29/12/2026).
// Se lanzan con: node claude/herramientas/mutar-cli.mts claude/arneses/cola/mutantes-sql-cola-06.ts
export const definicion: Definicion = {
  fichero: 'SQL_COLA_06_los_trozos_que_sobran.sql',
  arnes: 'claude/arneses/cola/sql-cola-06',
  proyecto: 'arneses',
  tests: 8,
  mutantes: [
    { nombre: 'una orden que borra, detrás', ancla: ') x ORDER BY n, k;', cambio: ') x ORDER BY n, k ; DELETE FROM public.document_chunks WHERE false;' },
    { nombre: 'una orden que escribe, dentro', ancla: 'WITH orgs(org, nombre) AS (', cambio: 'WITH nada AS (UPDATE public.documents SET chunk_count = 1 WHERE false RETURNING 1), orgs(org, nombre) AS (' },
    { nombre: 'la que espera también sobra', ancla: ' AND c.generation IS DISTINCT FROM d.espera AS sobra', cambio: ' AS sobra' },
    { nombre: 'sin versión en espera, nada sobra', ancla: 'c.generation IS DISTINCT FROM d.espera', cambio: 'c.generation <> d.espera' },
    { nombre: 'la activa nula no es la 1', ancla: 'coalesce(d.active_generation, 1)', cambio: 'coalesce(d.active_generation, 0)' },
    { nombre: 'los espacios del trozo cuentan', ancla: "regexp_replace(split_part(c.text, E'\\n\\n', 1), '\\s+', '', 'g')", cambio: "split_part(c.text, E'\\n\\n', 1)" },
    { nombre: 'el título no se mira', ancla: "strpos(d.texto, regexp_replace(split_part(c.text, E'\\n\\n', 1), '\\s+', '', 'g')) = 0\n           OR ", cambio: '' },
    { nombre: 'el resto no se mira', ancla: "OR strpos(d.texto, regexp_replace(substr(", cambio: "OR false AND strpos(d.texto, regexp_replace(substr(" },
    { nombre: 'no se mira si el trozo está en el texto', ancla: '(fuera > 0 OR de_la_activa', cambio: '(de_la_activa' },
    { nombre: 'no se miran las cuentas', ancla: '(fuera > 0 OR de_la_activa IS DISTINCT FROM dichos)', cambio: '(fuera > 0)' },
    { nombre: 'sin cuenta escrita, cuadra', ancla: 'de_la_activa IS DISTINCT FROM dichos', cambio: 'de_la_activa <> dichos' },
    { nombre: 'sin texto cuenta como fallo', ancla: 'SELECT p.*, de_la_activa > 0 AND NOT sin_texto AND', cambio: 'SELECT p.*, de_la_activa > 0 AND' },
    { nombre: 'los de fuera, de cualquier generación', ancla: 'FILTER (WHERE t.es_activa AND t.fuera)', cambio: 'FILTER (WHERE t.fuera)' },
    { nombre: 'falta la del ensayo', ancla: "('1e29fc25-21fb-42d7-82a4-605374fa4003', 'ensayo')", cambio: "('1e29fc25-21fb-42d7-82a4-605374fa4000', 'ensayo')" },
  ],
};
