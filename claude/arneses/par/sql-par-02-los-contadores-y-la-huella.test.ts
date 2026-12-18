import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * EL ARNÉS DE SQL_PAR_02_los_contadores_y_la_huella.sql (18/12/2026), en PGlite. Escena: la casa con el rápido de las
 * 12:47 (todo coincide), uno del 17/12 (no cuenta), uno con la huella distinta y uno sin huella; el ensayo con el de
 * las 12:20 (preparadas antes de la tabla: faltan), uno cuyo documento ya no existe y uno sin documento; el tope de
 * 10; y un usuario con dos pertenencias.
 */
const CASA_U = 'a9625e93-af2a-4416-a465-5c2fa2a25bdf', ENS_U = 'b109fa08-c443-46e0-b5a1-eb8f784a6b26';
const CASA = '68bf28c3-8352-4052-8eb4-3a7e31b74b53', ENS = '1e29fc25-21fb-42d7-82a4-605374fa4003';
const id = (n: number) => `000000${String(n).padStart(2, '0')}-0000-0000-0000-000000000000`;
const SQL = readFileSync('SQL_PAR_02_los_contadores_y_la_huella.sql', 'utf8');
type Fila = { orden: number; cuando: string | null; linea: string };
const C = (preparadas: number, extra: object = {}) => ({ 'parejas.preparadas': preparadas, 'parejas.sin_huella_del_prompt': 0,
  'parejas.candidatos_sin_huella': 0, 'parejas.fallo_al_preparar': 0, ...extra });

let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`SET TIME ZONE 'UTC';
    CREATE TABLE memberships (user_id uuid, org_id uuid);
    CREATE TABLE documents (id uuid, content_hash text);
    CREATE TABLE analysis_results (id uuid, org_id uuid, created_at timestamptz, analysis_type text, document_id uuid,
                                   document_name text, analysis jsonb, pipeline_counters jsonb);
    CREATE TABLE comparaciones_de_parejas (analysis_result_id uuid);`);
  await db.query('INSERT INTO memberships VALUES ($1,$2), ($3,$4)', [CASA_U, CASA, ENS_U, ENS]);
  await db.query("INSERT INTO documents VALUES ($1,'huella-de-nor-11-aaaa'), ($2,'huella-de-nor-10-bbbb'), ($3,NULL)", [id(11), id(10), id(12)]);
  const an = (i: number, org: string, cuando: string, doc: string | null, nombre: string, analysis: object, c: object, tipo = 'quick') =>
    db.query('INSERT INTO analysis_results VALUES ($1,$2,$3,$4,$5,$6,$7,$8)', [id(i), org, cuando, tipo, doc, nombre, JSON.stringify(analysis), JSON.stringify(c)]);
  await an(50, CASA, '2026-12-18T11:47:00Z', id(11), 'NOR-11_g.docx', { huellaDelAnalizado: 'huella-de-nor-11-aaaa', coberturaDeCandidatos: { comparados: 2 } }, C(2));
  await an(51, CASA, '2026-12-18T08:58:00Z', id(11), 'NOR-11_g.docx', {}, { 'parejas.preparadas': 2, 'parejas.escritas': 2 });
  await an(52, CASA, '2026-12-18T11:40:00Z', id(11), 'NOR-11_g.docx', { huellaDelAnalizado: 'otra-huella-cccc', coberturaDeCandidatos: { comparados: 3 } }, C(2, { 'parejas.fallo_al_preparar': 1 }));
  await an(53, CASA, '2026-12-18T11:30:00Z', id(12), 'NOR-12_x.docx', {}, C(0, { 'parejas.sin_huella_del_prompt': 4, 'parejas.candidatos_sin_huella': 1 }));
  await an(54, CASA, '2026-12-18T11:50:00Z', id(11), 'NOR-11_g.docx', { huellaDelAnalizado: 'x' }, C(2), 'exhaustive');
  await an(60, ENS, '2026-12-18T11:20:00Z', id(10), 'NOR-10_p.docx', { huellaDelAnalizado: 'huella-de-nor-10-bbbb', coberturaDeCandidatos: { comparados: 5 } }, C(5));
  await an(61, ENS, '2026-12-18T11:21:00Z', id(99), 'NOR-11_viejo.docx', { huellaDelAnalizado: 'huella-de-nor-11-aaaa' }, C(3));
  await an(62, ENS, '2026-12-18T11:22:00Z', null, 'subida.md', { huellaDelAnalizado: 'h' }, C(0));
  await db.query('INSERT INTO comparaciones_de_parejas VALUES ($1), ($1)', [id(50)]);
}, 120_000);
afterAll(async () => { await db.close(); });

const correr = async () => (await db.query<Fila>(SQL)).rows.map(f => f.linea);
const cola = '· sin_huella_del_prompt 0 · candidatos_sin_huella 0 · fallo_al_preparar 0';

describe('SQL_PAR_02, los contadores y la huella', () => {
  it('la casa y el ensayo, el más nuevo primero; el del 17/12 y el exhaustivo no cuentan', async () => {
    expect(await correr()).toEqual([
      `la casa · organización ${CASA} · rápidos con las parejas atadas: 3 (se enseñan los 10 últimos)`,
      `la casa · 18/12 12:47 · NOR-11_g.docx · preparadas 2 ${cola} · comparados 2 (= preparadas) · en la tabla 2 · huella del analizado: IGUAL al content_hash del documento`,
      'la casa · 18/12 12:40 · NOR-11_g.docx · preparadas 2 · sin_huella_del_prompt 0 · candidatos_sin_huella 0 · fallo_al_preparar 1 · comparados 3 ⚠️ (≠ preparadas) · en la tabla 0 ⚠️ (faltan 2) · huella del analizado: ⚠️ DISTINTA del content_hash del documento (otra-huella-… frente a huella-de-no…)',
      'la casa · 18/12 12:30 · NOR-12_x.docx · preparadas 0 · sin_huella_del_prompt 4 · candidatos_sin_huella 1 · fallo_al_preparar 0 · comparados — · en la tabla 0 · huella del analizado: ⚠️ NO ESTÁ (con el código de las 12:11 tendría que estar)',
      `el ensayo · organización ${ENS} · rápidos con las parejas atadas: 3 (se enseñan los 10 últimos)`,
      `el ensayo · 18/12 12:22 · subida.md · preparadas 0 ${cola} · comparados — · en la tabla 0 · huella del analizado: está, pero el análisis no tiene documento`,
      `el ensayo · 18/12 12:21 · NOR-11_viejo.docx · preparadas 3 ${cola} · comparados — · en la tabla 0 ⚠️ (faltan 3) · huella del analizado: está, pero el documento ya no existe`,
      `el ensayo · 18/12 12:20 · NOR-10_p.docx · preparadas 5 ${cola} · comparados 5 (= preparadas) · en la tabla 0 ⚠️ (faltan 5) · huella del analizado: IGUAL al content_hash del documento`,
    ]);
  });

  it('el documento sin content_hash, dicho', async () => {
    await db.query("UPDATE analysis_results SET analysis = '{\"huellaDelAnalizado\": \"h\"}' WHERE id = $1", [id(53)]);
    try {
      expect((await correr())[3]).toMatch(/huella del analizado: está, pero el documento no tiene content_hash$/);
    } finally { await db.query("UPDATE analysis_results SET analysis = '{}' WHERE id = $1", [id(53)]); }
  });

  it('como mucho los 10 últimos de cada organización', async () => {
    for (let i = 0; i < 9; i++) {
      await db.query("INSERT INTO analysis_results VALUES ($1,$2,$3,'quick',NULL,'n.md','{}',$4)",
        [id(70 + i), ENS, `2026-12-18T10:0${i}:00Z`, JSON.stringify(C(0))]);
    }
    try {
      const l = await correr();
      expect(l.filter(x => x.startsWith('el ensayo · 18/12'))).toHaveLength(10);
      expect(l).toContain(`el ensayo · organización ${ENS} · rápidos con las parejas atadas: 12 (se enseñan los 10 últimos)`);
      expect(l.some(x => x.startsWith('el ensayo · 18/12 11:00'))).toBe(false);   // el más viejo se queda fuera
    } finally { await db.query("DELETE FROM analysis_results WHERE document_name = 'n.md'"); }
  });

  it('un usuario con dos pertenencias no se lee', async () => {
    await db.query('INSERT INTO memberships VALUES ($1,$2)', [ENS_U, CASA]);
    try {
      const l = await correr();
      expect(l).toContain('el ensayo · ⚠️ el usuario tiene 2 pertenencias (tiene que ser una): no se lee');
      expect(l.filter(x => x.startsWith('el ensayo · 18/12'))).toEqual([]);
    } finally { await db.query('DELETE FROM memberships WHERE user_id = $1 AND org_id = $2', [ENS_U, CASA]); }
  });
});
