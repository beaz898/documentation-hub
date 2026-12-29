import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * EL ARNÉS DE supabase-huella-de-lo-descartado.sql (29/12/2026), en PGlite, sobre una `documents` con filas de antes y el
 * disparador que pone `updated_at` en cada cambio de fila. Hay otro esquema y otra tabla con una columna del mismo
 * nombre: no cuentan.
 */
const SQL = readFileSync('supabase-huella-de-lo-descartado.sql', 'utf8');
const BIEN = 'BIEN: documents.discarded_content_hash existe (text, admite nulo, sin valor por defecto) · documentos con huella: ';
let db: PGlite;

async function ejecutar(): Promise<string[]> {
  const r = await db.exec(SQL);
  return (r[r.length - 1].rows as Array<{ resultado: string }>).map(f => f.resultado);
}

// El motor arranca AQUÍ, que tiene tiempo: si no, lo paga el primer beforeEach, que sólo tiene 10 s.
beforeAll(async () => { db = new PGlite(); await db.waitReady; }, 120_000);
afterAll(async () => { await db.close(); });
beforeEach(async () => {
  await db.exec(`
    DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;
    DROP SCHEMA IF EXISTS otro CASCADE; CREATE SCHEMA otro;
    CREATE TABLE otro.documents (discarded_content_hash integer NOT NULL DEFAULT 0);
    CREATE TABLE public.documents (id int PRIMARY KEY, content_hash text, updated_at timestamptz);
    CREATE TABLE public.document_staged (discarded_content_hash integer);
    INSERT INTO public.documents VALUES (1, 'aaa', '2026-01-01Z'), (2, NULL, '2026-01-01Z'), (3, 'ccc', '2026-01-01Z');
    CREATE FUNCTION public.poner_hora() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END $$;
    CREATE TRIGGER documents_updated_at BEFORE UPDATE ON public.documents FOR EACH ROW EXECUTE FUNCTION public.poner_hora();
  `);
});

describe('supabase-huella-de-lo-descartado.sql', () => {
  it('añade la columna vacía, sin tocar ninguna fila, y se puede ejecutar dos veces', async () => {
    expect(await ejecutar()).toEqual([`${BIEN}0`]);
    expect(await ejecutar()).toEqual([`${BIEN}0`]);
    const { rows } = await db.query(`SELECT content_hash AS c, discarded_content_hash AS d, updated_at = '2026-01-01Z' AS intacta
      FROM public.documents ORDER BY id`);
    expect(rows).toEqual([
      { c: 'aaa', d: null, intacta: true }, { c: null, d: null, intacta: true }, { c: 'ccc', d: null, intacta: true },
    ]);
  });
  it('la cuenta sabe subir, y repetirlo no borra lo guardado', async () => {
    await ejecutar();
    await db.exec(`UPDATE public.documents SET discarded_content_hash = 'bbb' WHERE id = 1;`);
    expect(await ejecutar()).toEqual([`${BIEN}1`]);
  });
  it.each([
    ['otro tipo', 'integer', '(integer, admite nulo, sin valor por defecto)'],
    ['no admite nulo', "text NOT NULL DEFAULT ''", '(text, NO admite nulo, CON valor por defecto)'],
    ['con valor por defecto', "text DEFAULT 'x'", '(text, admite nulo, CON valor por defecto)'],
  ])('EL CONTROL: si ya existía y no es la esperada, lo dice con ⚠️: %s', async (_n, tipo, dice) => {
    await db.exec(`ALTER TABLE public.documents ADD COLUMN discarded_content_hash ${tipo};`);
    const [linea] = await ejecutar();
    expect(linea).toMatch(/^⚠️ NO ES LO ESPERADO: /);
    expect(linea).toContain(dice);
  });
  it('EL CONTROL: no admite nulo, sin valor por defecto', async () => {
    await db.exec(`DELETE FROM public.documents; ALTER TABLE public.documents ADD COLUMN discarded_content_hash text NOT NULL;`);
    expect((await ejecutar())[0]).toMatch(/^⚠️ NO ES LO ESPERADO: .*\(text, NO admite nulo, sin valor por defecto\)/);
  });
});
