import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * EL ARNÉS DE supabase-descartes-por-tramo.sql (paso 3 de los descartes por tramo, 06/12/2026), en PGlite. Se monta
 * la tabla con el DDL YA EJECUTADO de `supabase-f86-finding-dismissals.sql`, tal cual (con lo justo de `auth` y
 * `memberships` para que su política compile), se mete una fila vieja, y se ejecuta el fichero nuevo encima.
 * Cada restricción tiene su caso que la rompe; cada caso, lo que lo tumbaría si faltara.
 */
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const MENOR = '00000001-0000-0000-0000-000000000000';
const MAYOR = 'f0000000-0000-0000-0000-000000000000';
const BORRABLE = '0000000b-0000-0000-0000-000000000000';
const NO_EXISTE = '0000000e-0000-0000-0000-000000000000';
const huella = (c: string) => c.repeat(64);

let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`CREATE SCHEMA auth;
    CREATE TABLE auth.users (id uuid PRIMARY KEY);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS 'SELECT NULL::uuid';
    CREATE TABLE public.memberships (user_id uuid, org_id uuid);
    CREATE TABLE public.documents (id uuid PRIMARY KEY);
    INSERT INTO public.documents VALUES ('${MENOR}'), ('${MAYOR}'), ('${BORRABLE}');`);
  await db.exec(readFileSync('supabase-f86-finding-dismissals.sql', 'utf8'));
  await db.query(`INSERT INTO finding_dismissals (org_id, fingerprint, kind) VALUES ($1, $2, 'prosa')`, [ORG, huella('a')]);
  await db.exec(readFileSync('supabase-descartes-por-tramo.sql', 'utf8'));
}, 120_000);
afterAll(async () => { await db.close(); });

/** Inserta y devuelve null si entra, o el nombre de la restricción que lo rechaza. */
async function insertar(f: { kind?: string; doc_a?: string | null; cita_a?: string | null; doc_b?: string | null; cita_b?: string | null }, h: string): Promise<string | null> {
  try {
    await db.query(
      `INSERT INTO finding_dismissals (org_id, fingerprint, kind, doc_a, cita_a, doc_b, cita_b) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [ORG, h, f.kind ?? 'prosa', f.doc_a ?? null, f.cita_a ?? null, f.doc_b ?? null, f.cita_b ?? null],
    );
    return null;
  } catch (e) {
    const m = /constraint "([^"]+)"/.exec(String((e as Error).message));
    return m ? m[1] : String((e as Error).message);
  }
}
const COMPLETA = { doc_a: MENOR, cita_a: 'El Director Clínico firma.', doc_b: MAYOR, cita_b: 'La Dirección de Calidad firma.' };

describe('las cuatro columnas', () => {
  it('existen, con su tipo, y la fila vieja sigue ahí con las cuatro a NULL', async () => {
    const cols = await db.query<{ column_name: string; data_type: string; is_nullable: string }>(
      `SELECT column_name, data_type, is_nullable FROM information_schema.columns
        WHERE table_name = 'finding_dismissals' AND column_name IN ('doc_a','cita_a','doc_b','cita_b') ORDER BY column_name`);
    expect(cols.rows).toEqual([
      { column_name: 'cita_a', data_type: 'text', is_nullable: 'YES' },
      { column_name: 'cita_b', data_type: 'text', is_nullable: 'YES' },
      { column_name: 'doc_a', data_type: 'uuid', is_nullable: 'YES' },
      { column_name: 'doc_b', data_type: 'uuid', is_nullable: 'YES' },
    ]);
    const vieja = await db.query(`SELECT doc_a, cita_a, doc_b, cita_b FROM finding_dismissals WHERE fingerprint = $1`, [huella('a')]);
    expect(vieja.rows).toEqual([{ doc_a: null, cita_a: null, doc_b: null, cita_b: null }]);
  });

  it('entran: un descarte sin citas (el de hoy, y el tabular), uno de prosa completo, y uno con el mismo documento a los dos lados', async () => {
    expect(await insertar({}, huella('b'))).toBeNull();
    expect(await insertar({ kind: 'tabular' }, huella('c'))).toBeNull();
    expect(await insertar(COMPLETA, huella('d'))).toBeNull();
    expect(await insertar({ ...COMPLETA, doc_b: MENOR }, huella('e'))).toBeNull();
  });

  it('la huella sigue siendo la identidad: las citas no la cambian', async () => {
    expect(await insertar(COMPLETA, huella('d'))).toBe('finding_dismissals_org_fingerprint_key');
  });
});

describe('lo que la base rechaza, una restricción por caso', () => {
  it('las cuatro van juntas: falta una cita, o falta un documento', async () => {
    expect(await insertar({ ...COMPLETA, cita_b: null }, huella('1'))).toBe('finding_dismissals_citas_completas');
    expect(await insertar({ ...COMPLETA, doc_a: null }, huella('2'))).toBe('finding_dismissals_citas_completas');
  });
  it('sólo en los de prosa', async () => {
    expect(await insertar({ ...COMPLETA, kind: 'tabular' }, huella('3'))).toBe('finding_dismissals_citas_solo_en_prosa');
  });
  it('en el orden canónico de huellaDeProsa: el id menor es «a»', async () => {
    expect(await insertar({ ...COMPLETA, doc_a: MAYOR, doc_b: MENOR }, huella('4'))).toBe('finding_dismissals_citas_en_orden_canonico');
    // y es el orden de JavaScript sobre el texto del uuid (`ordenCanonico` compara con `<`)
    expect(MENOR < MAYOR).toBe(true);
  });
  it('ninguna cita vacía, de ningún lado', async () => {
    expect(await insertar({ ...COMPLETA, cita_a: '' }, huella('5'))).toBe('finding_dismissals_citas_no_vacias');
    expect(await insertar({ ...COMPLETA, cita_b: '' }, huella('6'))).toBe('finding_dismissals_citas_no_vacias');
  });
  it('los dos documentos tienen que existir', async () => {
    expect(await insertar({ ...COMPLETA, doc_a: NO_EXISTE }, huella('7'))).toBe('finding_dismissals_doc_a_fkey');
    expect(await insertar({ ...COMPLETA, doc_b: NO_EXISTE }, huella('8'))).toBe('finding_dismissals_doc_b_fkey');
  });
});

describe('se van con su documento (arquitecto, 06/12, pregunta a)', () => {
  it('borrar un documento borra los descartes con citas que lo nombran, por cualquiera de los dos lados; los demás se quedan', async () => {
    expect(await insertar({ ...COMPLETA, doc_a: MENOR, doc_b: BORRABLE }, huella('9'))).toBeNull();   // BORRABLE en «b»
    expect(await insertar({ ...COMPLETA, doc_a: BORRABLE, doc_b: MAYOR }, huella('0'))).toBeNull();   // BORRABLE en «a»
    const antes = (await db.query<{ n: number }>('SELECT count(*)::int AS n FROM finding_dismissals')).rows[0].n;
    await db.query('DELETE FROM documents WHERE id = $1', [BORRABLE]);
    const quedan = await db.query<{ fingerprint: string }>('SELECT fingerprint FROM finding_dismissals ORDER BY fingerprint');
    expect(quedan.rows.length).toBe(antes - 2);
    expect(quedan.rows.map(r => r.fingerprint[0])).toEqual(['a', 'b', 'c', 'd', 'e']);   // la vieja, las sin citas y las de MENOR/MAYOR
  });
});
