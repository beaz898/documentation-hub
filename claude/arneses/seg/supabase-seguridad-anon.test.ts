import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * EL ARNÉS DE supabase-seguridad-anon-comprobacion.sql Y supabase-seguridad-anon-tablas.sql (17/12/2026), en PGlite.
 * Una base con los roles de Supabase y sus privilegios por defecto (GRANT ALL a anon, authenticated y service_role sobre
 * tablas y secuencias de public), dos tablas (una sin RLS), una vista y una secuencia. Escenas:
 *   · ANTES: la comprobación ve a anon y a authenticated con todo, y los privilegios por defecto;
 *   · EL CAMBIO, dos veces: anon a cero (no lee, no escribe, no usa la secuencia); authenticated y service_role, igual;
 *   · DESPUÉS: la comprobación dice «ninguno» para anon y lo mismo de antes para authenticated;
 *   · EL CONTROL: con una concesión a PUBLIC sobre una tabla, el cambio falla entero y anon sigue como estaba.
 */
const COMPROBACION = readFileSync('supabase-seguridad-anon-comprobacion.sql', 'utf8');
const CAMBIO = readFileSync('supabase-seguridad-anon-tablas.sql', 'utf8');

let db: PGlite;
type Fila = { bloque: string; o1: number; texto: string };

async function montar(conPublic = false) {
  await db.exec(`
    DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon; END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated; END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN CREATE ROLE service_role; END IF;
    END $$;
    GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
    CREATE TABLE public.documents (id serial PRIMARY KEY, org_id text, name text);
    ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
    CREATE TABLE public.feedback (id serial PRIMARY KEY, message text);
    CREATE VIEW public.vista_documentos AS SELECT id, org_id FROM public.documents;
    CREATE SEQUENCE public.contador;
    GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
    GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
  `);
  if (conPublic) await db.exec('GRANT SELECT ON public.feedback TO PUBLIC;');
}

const comprobar = async () => (await db.query<Fila>(COMPROBACION)).rows;
const bloque = (filas: Fila[], b: string) => filas.filter(f => f.bloque === b).map(f => f.texto);

/** ¿Puede el rol hacer esto? Se prueba de verdad, con SET ROLE. */
async function puede(rol: string, sql: string): Promise<boolean> {
  try {
    await db.exec(`SET ROLE ${rol}; ${sql}; RESET ROLE;`);
    return true;
  } catch {
    await db.exec('RESET ROLE;');
    return false;
  }
}

beforeAll(async () => { db = new PGlite(); }, 120_000);
afterAll(async () => { await db.close(); });

describe('ANTES: los privilegios por defecto de Supabase', () => {
  it('la comprobación ve a anon y a authenticated con todo, y lo que recibirán las tablas nuevas', async () => {
    await montar();
    const f = await comprobar();
    expect(bloque(f, '0 · titular')[0]).toBe(
      'objetos en public: 6 (2 tablas, 1 vistas, 3 secuencias; 0 de extensiones) · con algún privilegio de anon: 6 · de authenticated: 6 · tablas sin RLS: 1');
    expect(bloque(f, '1 · anon')).toContain('tabla feedback · RLS no · SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER');
    expect(bloque(f, '1 · anon')).toContain('secuencia contador · RLS no · USAGE,SELECT,UPDATE');
    expect(bloque(f, '3 · por defecto').some(t => /tablas · para anon: .*SELECT/.test(t))).toBe(true);
    expect(bloque(f, '4 · extensiones')).toEqual(['ninguno']);
    expect(await puede('anon', 'SELECT * FROM public.feedback')).toBe(true);   // el control: anon SÍ podía
  });
});

describe('EL CAMBIO', () => {
  it('dos veces: anon a cero; authenticated y service_role, igual', async () => {
    await montar();
    const r1 = await db.exec(CAMBIO);
    const r2 = await db.exec(CAMBIO);
    for (const r of [r1, r2]) {
      expect(r.at(-1)?.rows[0]).toEqual({ resultado: 'anon: 0 tablas o vistas con algún privilegio, de 3 en public · authenticated: 3, sin tocar' });
    }
    expect(await puede('anon', 'SELECT * FROM public.feedback')).toBe(false);
    expect(await puede('anon', "INSERT INTO public.feedback (message) VALUES ('x')")).toBe(false);
    expect(await puede('anon', 'SELECT * FROM public.vista_documentos')).toBe(false);
    expect(await puede('anon', "SELECT nextval('public.contador')")).toBe(false);
    expect(await puede('authenticated', 'SELECT * FROM public.feedback')).toBe(true);
    expect(await puede('service_role', "INSERT INTO public.feedback (message) VALUES ('x')")).toBe(true);
    expect(await puede('service_role', "SELECT nextval('public.contador')")).toBe(true);
  });

  it('DESPUÉS: la comprobación dice «ninguno» para anon, y authenticated sigue con todo', async () => {
    const f = await comprobar();
    expect(bloque(f, '1 · anon')).toEqual(['ninguno']);
    expect(bloque(f, '2 · authenticated')).toHaveLength(6);
    expect(bloque(f, '0 · titular')[0]).toContain('con algún privilegio de anon: 0 · de authenticated: 6');
  });
});

describe('EL CONTROL: lo que el REVOKE a anon no quita', () => {
  it('con una concesión a PUBLIC, el cambio falla entero y anon sigue como estaba', async () => {
    await montar(true);
    await expect(db.exec(CAMBIO)).rejects.toThrow(/anon conserva privilegios en: feedback/);
    expect(await puede('anon', 'SELECT * FROM public.documents')).toBe(true);   // nada cambió
    const f = await comprobar();
    expect(bloque(f, '0 · titular')[0]).toContain('con algún privilegio de anon: 6');
  });
});
