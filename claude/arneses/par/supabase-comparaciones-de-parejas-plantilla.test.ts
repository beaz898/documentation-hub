import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * EL ARNÉS DE supabase-comparaciones-de-parejas-plantilla.sql (21/12/2026, commit 3a), en PGlite. Sobre la tabla tal
 * como la deja `supabase-comparaciones-de-parejas.sql` (ejecutado el 18/12), con una fila de antes. Escenas:
 *   · se ejecuta dos veces y dice lo esperado; la fila de antes queda con las dos columnas en null;
 *   · las restricciones: la huella de 16 hex o null; la generación 1 o más, o null;
 *   · EL CONTROL: sin la restricción, la línea lo dice con ⚠️.
 */
const BASE = readFileSync('supabase-comparaciones-de-parejas.sql', 'utf8');
const SQL = readFileSync('supabase-comparaciones-de-parejas-plantilla.sql', 'utf8');
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const N11 = '00000011-0000-0000-0000-000000000000', C13 = '00000013-0000-0000-0000-000000000000';
const AN1 = 'a0000001-0000-0000-0000-000000000000';
const H64 = 'a'.repeat(64), H16 = '0123456789abcdef';
const BIEN = ' · huella_de_la_plantilla: text, admite nulo, 16 hex · candidato_generacion: integer, admite nulo, 1 o más';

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
    INSERT INTO public.documents VALUES ('${N11}', '${ORG}', 'NOR-11.docx'), ('${C13}', '${ORG}', 'CLI-13.docx');
    CREATE TABLE public.analysis_results (id uuid PRIMARY KEY, org_id text);
    INSERT INTO public.analysis_results VALUES ('${AN1}', '${ORG}');
  `);
  await db.exec(BASE);
  await db.exec(insercion());
}

function insercion(o: Record<string, string | number | null> = {}): string {
  const v = {
    analysis_result_id: AN1, org_id: ORG, analizado_hash: H64, analizado_document_id: N11, candidato_document_id: C13,
    candidato_hash: null, lectura: 'pareja_entera', estado: 'leida', modelo_del_juez: 'claude-haiku-5-5', huella_del_prompt: H16,
    hallazgos: 0, ...o,
  };
  const lit = (x: string | number | null) => (x === null ? 'NULL' : typeof x === 'number' ? String(x) : `'${x}'`);
  return `INSERT INTO public.comparaciones_de_parejas (${Object.keys(v).join(', ')}) VALUES (${Object.values(v).map(lit).join(', ')});`;
}
const entra = async (o: Record<string, string | number | null>) => {
  try { await db.exec(insercion(o)); return true; } catch { return false; }
};
async function ejecutar(sql = SQL): Promise<string> {
  const r = await db.exec(sql);
  return (r[r.length - 1].rows[0] as { resultado: string }).resultado;
}

beforeAll(async () => { db = new PGlite(); }, 120_000);
afterAll(async () => { await db.close(); });

describe('supabase-comparaciones-de-parejas-plantilla.sql', () => {
  it('se ejecuta dos veces y dice lo esperado; la fila de antes queda con null en las dos', async () => {
    await montar();
    expect(await ejecutar()).toBe(`comparaciones_de_parejas: 1 filas (0 con la huella de la plantilla, 0 con la generación del candidato)${BIEN}`);
    expect(await ejecutar()).toBe(`comparaciones_de_parejas: 1 filas (0 con la huella de la plantilla, 0 con la generación del candidato)${BIEN}`);
    const f = await db.query<{ h: string | null; g: number | null }>('SELECT huella_de_la_plantilla AS h, candidato_generacion AS g FROM public.comparaciones_de_parejas');
    expect(f.rows).toEqual([{ h: null, g: null }]);
  });
  it('las restricciones: cada una rechaza su caso y deja pasar el bueno; la cuenta las ve', async () => {
    await montar();
    await ejecutar();
    expect(await entra({ huella_de_la_plantilla: 'fedcba9876543210', candidato_generacion: 2 })).toBe(true);
    expect(await entra({ huella_de_la_plantilla: 'fedcba9876543210' })).toBe(true);
    expect(await entra({ huella_de_la_plantilla: 'FEDCBA9876543210' })).toBe(false);
    expect(await entra({ huella_de_la_plantilla: 'a'.repeat(15) })).toBe(false);
    expect(await entra({ candidato_generacion: 0 })).toBe(false);
    expect(await entra({ candidato_generacion: 1 })).toBe(true);
    expect(await ejecutar()).toBe(`comparaciones_de_parejas: 4 filas (2 con la huella de la plantilla, 2 con la generación del candidato)${BIEN}`);
  });
  it('EL CONTROL: sin una restricción, o con una columna que no admite nulo, la línea lo dice con ⚠️', async () => {
    await montar();
    await ejecutar();
    const soloLaSalida = SQL.slice(SQL.indexOf('WITH columna AS'));
    await db.exec('ALTER TABLE public.comparaciones_de_parejas DROP CONSTRAINT comparaciones_de_parejas_candidato_generacion;');
    expect(await ejecutar(soloLaSalida)).toContain('candidato_generacion: integer, admite nulo, ⚠️ SIN LA RESTRICCIÓN');
    await db.exec(`DELETE FROM public.comparaciones_de_parejas; ALTER TABLE public.comparaciones_de_parejas ALTER COLUMN huella_de_la_plantilla SET NOT NULL;`);
    expect(await ejecutar(soloLaSalida)).toContain('huella_de_la_plantilla: text, ⚠️ NO ADMITE NULO, 16 hex');
    await db.exec('ALTER TABLE public.comparaciones_de_parejas DROP CONSTRAINT comparaciones_de_parejas_huella_de_la_plantilla;');
    expect(await ejecutar(soloLaSalida)).toContain('huella_de_la_plantilla: text, ⚠️ NO ADMITE NULO, ⚠️ SIN LA RESTRICCIÓN');
  });
});
