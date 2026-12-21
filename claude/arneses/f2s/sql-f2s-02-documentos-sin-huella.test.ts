import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * EL ARNÉS DE SQL_F2S_02_documentos_sin_huella.sql (21/12/2026), en PGlite: documentos de la casa con y sin huella, de
 * dos estados y dos orígenes (uno nulo), uno sin huella y sin full_text y otro con huella y sin full_text, dos fechas que
 * cambian de día en Madrid, y uno sin huella de OTRA organización que no debe contarse.
 */
const CASA = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const OTRA = '99999999-9999-9999-9999-999999999999';
const SQL = readFileSync('SQL_F2S_02_documentos_sin_huella.sql', 'utf8');
type Fila = { o: number; texto: string };

let db: PGlite;
const correr = async (sql = SQL) => (await db.query<Fila>(sql)).rows.map(f => `${f.o} | ${f.texto}`);

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    -- org_id TEXT, como en producción: con uuid aquí, la comparación con un uuid sin convertir pasaba y en Supabase falló
    -- («operator does not exist: text = uuid», 21/12/2026).
    CREATE TABLE documents (id serial PRIMARY KEY, org_id text NOT NULL, content_hash text, analysis_status text NOT NULL,
      source text, full_text text, created_at timestamptz NOT NULL);
    INSERT INTO documents (org_id, content_hash, analysis_status, source, full_text, created_at) VALUES
      ('${CASA}', 'h1', 'analizado', 'upload', 't', '2026-12-01T10:00:00Z'),
      ('${CASA}', NULL, 'analizado', 'upload', 't', '2026-05-02T10:00:00Z'),
      ('${CASA}', NULL, 'analizado', 'google_drive', NULL, '2026-06-03T23:30:00Z'),
      ('${CASA}', NULL, 'pendiente', NULL, 't', '2026-03-31T22:30:00Z'),
      ('${CASA}', 'h2', 'pendiente', 'google_drive', NULL, '2026-12-02T10:00:00Z'),
      ('${OTRA}', NULL, 'analizado', 'upload', NULL, '2026-01-01T10:00:00Z');
  `);
});
afterAll(async () => { await db.close(); });

describe('SQL_F2S_02, los documentos sin huella de la casa', () => {
  it('cuenta los de la casa por estado, por origen y sin full_text; la otra organización no entra', async () => {
    expect(await correr()).toEqual([
      '0 | TOTAL · 5 documentos; sin huella 3 (en el corpus, «analizado»: 2); el primero sin huella, del 01/04/2026; el último, del 04/06/2026',
      '1 | por estado · analizado: 3 documentos, 2 sin huella',
      '1 | por estado · pendiente: 2 documentos, 1 sin huella',
      '2 | por origen · (sin origen): 1 documentos, 1 sin huella',
      '2 | por origen · google_drive: 2 documentos, 1 sin huella',
      '2 | por origen · upload: 2 documentos, 1 sin huella',
      '3 | sin huella y sin full_text: 1',
    ]);
  });
  it('sin ningún documento sin huella, la línea 0 no lleva fechas', async () => {
    const todos = SQL.replace(`'${CASA}'::uuid`, `'00000000-0000-0000-0000-000000000000'::uuid`);
    expect((await correr(todos))[0]).toBe('0 | TOTAL · 0 documentos; sin huella 0 (en el corpus, «analizado»: 0)');
  });
  it('la organización es la de la casa y va una sola vez', () => {
    expect(SQL.split(`'${CASA}'::uuid`)).toHaveLength(2);
  });
});
