import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * EL ARNÉS DE supabase-comparaciones-de-parejas.sql (17/12/2026, fase 1, commit 2a), en PGlite. Una base con los roles
 * de Supabase (service_role salta RLS) y sus privilegios por defecto sobre las tablas nuevas de public. Escenas:
 *   · se ejecuta dos veces y dice lo esperado; anon y authenticated no leen ni escriben; service_role sí;
 *   · las restricciones: huellas con forma, régimen y estado de su lista, hallazgos no negativos y 0 si falló;
 *   · borrar el candidato se lleva la fila (y la purga, que borra los documentos); borrar el analizado la deja con null;
 *   · EL CONTROL: con una concesión a PUBLIC, o con una política, falla entero y no cambia nada.
 */
const SQL = readFileSync('supabase-comparaciones-de-parejas.sql', 'utf8');
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const N11 = '00000011-0000-0000-0000-000000000000', C13 = '00000013-0000-0000-0000-000000000000';
const C12 = '00000012-0000-0000-0000-000000000000';
const H64 = 'a'.repeat(64), H64B = 'b'.repeat(64), H16 = '0123456789abcdef';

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
    org_id: ORG, analizado_hash: H64, analizado_document_id: N11, candidato_document_id: C13, candidato_hash: H64B,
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
    const esperado = 'comparaciones_de_parejas: 0 filas · RLS activada · 0 políticas · anon: ninguno · authenticated: ninguno · service_role: SELECT, INSERT, UPDATE, DELETE';
    expect(await ejecutar()).toEqual({ resultado: esperado });
    expect(await ejecutar()).toEqual({ resultado: esperado });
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
});
