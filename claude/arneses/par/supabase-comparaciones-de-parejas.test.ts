import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * EL ARNÉS DE supabase-comparaciones-de-parejas.sql (17/12/2026, fase 1, commit 2a; atada al análisis el 18/12), en PGlite. Una base con los roles
 * de Supabase (service_role salta RLS) y sus privilegios por defecto sobre las tablas nuevas de public. Escenas:
 *   · se ejecuta dos veces y dice lo esperado; anon y authenticated no leen ni escriben; service_role sí;
 *   · las restricciones: huellas con forma, régimen y estado de su lista, hallazgos no negativos y 0 si falló;
 *   · borrar el candidato se lleva la fila (y la purga, que borra los documentos); borrar el analizado la deja con null;
 *   · la fila nace atada: sin análisis, o con uno que no existe, no entra; borrar el análisis se la lleva;
 *   · la del 17/12 (sin el id del análisis) se rehace y la salida dice cuántas filas tenía; la nueva no se toca;
 *   · EL CONTROL: con una concesión a PUBLIC, con una política o sin la cascada del análisis, falla entero y no cambia nada.
 */
const SQL = readFileSync('supabase-comparaciones-de-parejas.sql', 'utf8');
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const N11 = '00000011-0000-0000-0000-000000000000', C13 = '00000013-0000-0000-0000-000000000000';
const C12 = '00000012-0000-0000-0000-000000000000';
const H64 = 'a'.repeat(64), H64B = 'b'.repeat(64), H16 = '0123456789abcdef';
const AN1 = 'a0000001-0000-0000-0000-000000000000', AN2 = 'a0000002-0000-0000-0000-000000000000';
const ESPERADO = 'comparaciones_de_parejas: 0 filas · atada al análisis: obligatoria, se borra con él · RLS activada · 0 políticas · anon: ninguno · authenticated: ninguno · service_role: SELECT, INSERT, UPDATE, DELETE';

let db: PGlite;

async function montar() {
  await db.exec(`
    DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon; END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated; END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN CREATE ROLE service_role BYPASSRLS; END IF;
    END $$;
    GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
    CREATE TABLE public.documents (id uuid PRIMARY KEY, org_id text, name text);
    INSERT INTO public.documents VALUES ('${N11}', '${ORG}', 'NOR-11.docx'), ('${C13}', '${ORG}', 'CLI-13.docx'),
                                        ('${C12}', '${ORG}', 'CLI-12.docx');
    CREATE TABLE public.analysis_results (id uuid PRIMARY KEY, org_id text);
    INSERT INTO public.analysis_results VALUES ('${AN1}', '${ORG}'), ('${AN2}', '${ORG}');
  `);
}

/** Ejecuta el fichero entero; devuelve la última fila o el error. Tras un error deja la conexión limpia. */
async function ejecutar(): Promise<{ resultado?: string; error?: string }> {
  try {
    const r = await db.exec(SQL);
    const ultima = r[r.length - 1].rows[0] as { resultado: string };
    return { resultado: ultima.resultado };
  } catch (e) {
    await db.exec('ROLLBACK;').catch(() => {});
    return { error: (e as Error).message };
  }
}

async function puede(rol: string, sql: string): Promise<boolean> {
  try {
    await db.exec(`SET ROLE ${rol}; ${sql}; RESET ROLE;`);
    return true;
  } catch {
    await db.exec('RESET ROLE;');
    return false;
  }
}

const fila = (o: Record<string, string | number | null> = {}) => {
  const v = {
    analysis_result_id: AN1, org_id: ORG, analizado_hash: H64, analizado_document_id: N11, candidato_document_id: C13, candidato_hash: H64B,
    lectura: 'pareja_entera', estado: 'leida', modelo_del_juez: 'claude-haiku-4-5-20251001', huella_del_prompt: H16,
    hallazgos: 2, ...o,
  };
  const lit = (x: string | number | null) => (x === null ? 'NULL' : typeof x === 'number' ? String(x) : `'${x}'`);
  return `INSERT INTO public.comparaciones_de_parejas (${Object.keys(v).join(', ')}) VALUES (${Object.values(v).map(lit).join(', ')})`;
};
const insertar = async (o: Record<string, string | number | null> = {}) => {
  try { await db.exec(`${fila(o)};`); return true; } catch { return false; }
};

beforeAll(async () => { db = new PGlite(); }, 120_000);
afterAll(async () => { await db.close(); });

describe('supabase-comparaciones-de-parejas.sql', () => {
  it('se ejecuta dos veces y dice lo esperado', async () => {
    await montar();
    expect(await ejecutar()).toEqual({ resultado: ESPERADO });
    expect(await ejecutar()).toEqual({ resultado: ESPERADO });
  });

  it('anon y authenticated no leen ni escriben; service_role sí, aunque no haya políticas', async () => {
    await montar();
    await ejecutar();
    for (const rol of ['anon', 'authenticated']) {
      expect(await puede(rol, 'SELECT * FROM public.comparaciones_de_parejas')).toBe(false);
      expect(await puede(rol, fila())).toBe(false);
    }
    expect(await puede('service_role', fila())).toBe(true);
    expect(await puede('service_role', 'SELECT * FROM public.comparaciones_de_parejas')).toBe(true);
    const n = await db.query<{ n: number }>('SELECT count(*)::int AS n FROM public.comparaciones_de_parejas');
    expect(n.rows[0].n).toBe(1);
  });

  it('las restricciones: cada una rechaza su caso y deja pasar el bueno', async () => {
    await montar();
    await ejecutar();
    expect(await insertar()).toBe(true);
    expect(await insertar({ analizado_document_id: null, candidato_hash: null })).toBe(true);   // subida del chat; candidato viejo
    expect(await insertar({ estado: 'fallida', hallazgos: 0 })).toBe(true);
    for (const l of ['tijera_vieja', 'corte_honesto', 'sin_fuente_comun']) expect(await insertar({ lectura: l })).toBe(true);
    expect(await insertar({ estado: 'cortada' })).toBe(true);

    expect(await insertar({ analizado_hash: 'A'.repeat(64) })).toBe(false);       // mayúsculas
    expect(await insertar({ analizado_hash: 'a'.repeat(63) })).toBe(false);
    expect(await insertar({ candidato_hash: 'xyz' })).toBe(false);
    expect(await insertar({ huella_del_prompt: 'a'.repeat(15) })).toBe(false);
    expect(await insertar({ lectura: 'tijera' })).toBe(false);
    expect(await insertar({ estado: 'leída' })).toBe(false);
    expect(await insertar({ hallazgos: -1 })).toBe(false);
    expect(await insertar({ estado: 'fallida', hallazgos: 1 })).toBe(false);
    expect(await insertar({ modelo_del_juez: null })).toBe(false);
    expect(await insertar({ candidato_document_id: '00000099-0000-0000-0000-000000000000' })).toBe(false); // no existe
  });

  it('borrar el candidato se lleva sus filas; borrar el analizado las deja con null; la purga se lleva todas', async () => {
    await montar();
    await ejecutar();
    await insertar();                                                  // N11 → C13
    await insertar({ candidato_document_id: C12 });                    // N11 → C12
    await insertar({ analizado_document_id: C13, candidato_document_id: C12 });
    await db.exec(`DELETE FROM public.documents WHERE id = '${C13}'`);
    const tras = await db.query<{ a: string | null; c: string }>(
      'SELECT analizado_document_id AS a, candidato_document_id AS c FROM public.comparaciones_de_parejas ORDER BY a NULLS FIRST');
    expect(tras.rows).toEqual([{ a: null, c: C12 }, { a: N11, c: C12 }]);
    await db.exec(`DELETE FROM public.documents WHERE org_id = '${ORG}'`);   // lo que hace purge-org.ts
    const n = await db.query<{ n: number }>('SELECT count(*)::int AS n FROM public.comparaciones_de_parejas');
    expect(n.rows[0].n).toBe(0);
  });

  it('EL CONTROL: una concesión a PUBLIC hace fallar la segunda ejecución entera, y no cambia nada', async () => {
    await montar();
    await ejecutar();
    await db.exec('GRANT SELECT ON public.comparaciones_de_parejas TO PUBLIC;');
    const r = await ejecutar();
    expect(r.error).toMatch(/anon, authenticated, public conserva algún privilegio/);
    // Sigue como estaba: la concesión a PUBLIC no la ha quitado nadie (el fichero no la toca: la denuncia).
    expect(await puede('anon', 'SELECT * FROM public.comparaciones_de_parejas')).toBe(true);
  });

  it('EL CONTROL: con una política, falla entero', async () => {
    await montar();
    await ejecutar();
    await db.exec('CREATE POLICY abierta ON public.comparaciones_de_parejas FOR SELECT USING (true);');
    expect((await ejecutar()).error).toMatch(/tiene 1 políticas y no debe tener ninguna/);
  });

  it('EL CONTROL: sin el REVOKE, la comprobación lo caza (las tablas nuevas nacen con todo para anon)', async () => {
    await montar();
    const sinRevoke = SQL.replace('REVOKE ALL ON public.comparaciones_de_parejas FROM anon, authenticated;', '');
    expect(sinRevoke).not.toBe(SQL);
    let error = '';
    try { await db.exec(sinRevoke); } catch (e) { error = (e as Error).message; await db.exec('ROLLBACK;').catch(() => {}); }
    expect(error).toMatch(/anon, authenticated conserva algún privilegio/);
    // Y como iba en una transacción, la tabla no existe.
    const t = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM pg_class WHERE relname = 'comparaciones_de_parejas'");
    expect(t.rows[0].n).toBe(0);
  });

  it('la fila nace atada: sin análisis, o con uno que no existe, no entra; borrar el análisis se lleva sus filas', async () => {
    await montar();
    await ejecutar();
    expect(await insertar({ analysis_result_id: null })).toBe(false);
    expect(await insertar({ analysis_result_id: '00000099-0000-0000-0000-000000000000' })).toBe(false);
    expect(await insertar()).toBe(true);                                   // del análisis 1
    expect(await insertar({ candidato_document_id: C12 })).toBe(true);     // del análisis 1
    expect(await insertar({ analysis_result_id: AN2 })).toBe(true);
    await db.exec(`DELETE FROM public.analysis_results WHERE id = '${AN1}'`);
    const tras = await db.query<{ a: string }>('SELECT analysis_result_id AS a FROM public.comparaciones_de_parejas');
    expect(tras.rows).toEqual([{ a: AN2 }]);
  });

  it('la del 17/12, sin el id del análisis, se rehace y dice cuántas filas tenía; la nueva, con filas, no se toca', async () => {
    await montar();
    await db.exec(`
      CREATE TABLE public.comparaciones_de_parejas (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), org_id uuid NOT NULL, analizado_hash text NOT NULL);
      CREATE INDEX idx_comparaciones_de_parejas_candidato ON public.comparaciones_de_parejas (org_id);
      INSERT INTO public.comparaciones_de_parejas (org_id, analizado_hash) VALUES ('${ORG}', '${H64}'), ('${ORG}', '${H64}'), ('${ORG}', '${H64}');
    `);
    expect(await ejecutar()).toEqual({ resultado: `${ESPERADO} · REHECHA: la del 17/12 tenía 3 filas, borradas` });
    expect(await insertar()).toBe(true);
    expect(await insertar({ analysis_result_id: null })).toBe(false);
    // El índice del candidato es el de la nueva, no el de la vieja con el mismo nombre.
    const ix = await db.query<{ d: string }>("SELECT indexdef AS d FROM pg_indexes WHERE indexname = 'idx_comparaciones_de_parejas_candidato'");
    expect(ix.rows[0].d).toContain('(candidato_document_id)');
    expect(await ejecutar()).toEqual({ resultado: ESPERADO.replace('0 filas', '1 filas') });
  });

  it('EL CONTROL: sin la cascada del análisis, la comprobación lo caza y la tabla no se crea', async () => {
    await montar();
    const sinCascada = SQL.replace('REFERENCES public.analysis_results(id) ON DELETE CASCADE,', 'REFERENCES public.analysis_results(id),');
    expect(sinCascada).not.toBe(SQL);
    let error = '';
    try { await db.exec(sinCascada); } catch (e) { error = (e as Error).message; await db.exec('ROLLBACK;').catch(() => {}); }
    expect(error).toMatch(/analysis_result_id no es obligatoria o no se borra con el análisis/);
    const t = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM pg_class WHERE relname = 'comparaciones_de_parejas'");
    expect(t.rows[0].n).toBe(0);
  });

  it('EL CONTROL: con el id del análisis opcional, la comprobación lo caza', async () => {
    await montar();
    const opcional = SQL.replace('  analysis_result_id     uuid        NOT NULL REFERENCES', '  analysis_result_id     uuid        REFERENCES');
    expect(opcional).not.toBe(SQL);
    let error = '';
    try { await db.exec(opcional); } catch (e) { error = (e as Error).message; await db.exec('ROLLBACK;').catch(() => {}); }
    expect(error).toMatch(/analysis_result_id no es obligatoria o no se borra con el análisis/);
  });

  it('EL CONTROL: si la comprobación falla tras borrar la del 17/12, la vieja sigue con sus filas y no dice REHECHA', async () => {
    await montar();
    await db.exec(`
      CREATE TABLE public.comparaciones_de_parejas (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), org_id uuid NOT NULL);
      INSERT INTO public.comparaciones_de_parejas (org_id) VALUES ('${ORG}'), ('${ORG}');
    `);
    const sinCascada = SQL.replace('REFERENCES public.analysis_results(id) ON DELETE CASCADE,', 'REFERENCES public.analysis_results(id),');
    let error = '';
    try { await db.exec(sinCascada); } catch (e) { error = (e as Error).message; await db.exec('ROLLBACK;').catch(() => {}); }
    expect(error).toMatch(/no se borra con el análisis/);
    const n = await db.query<{ n: number }>('SELECT count(*)::int AS n FROM public.comparaciones_de_parejas');
    expect(n.rows[0].n).toBe(2);
    const marca = await db.query<{ m: string | null }>("SELECT current_setting('comparaciones_de_parejas.rehecha', true) AS m");
    expect(marca.rows[0].m ?? '').toBe('');
  });
});
