import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { huellaDeDescarte } from '@/lib/analysis/descartes';

/**
 * EL ARNÉS DE SQL_CHG_08_descartes_y_trozos.sql (05/12/2026), en PGlite. LAS HUELLAS LAS CALCULA LA FUNCIÓN DEL
 * PRODUCTO (`huellaDeDescarte`), no esta prueba: si la consulta no reproduce el sha256 de `huellaDeProsa`, no recupera.
 * LOS DESCARTES de la organización (6: 5 de prosa y 1 tabular), con las cuentas a mano:
 *   · D1, revisado REV_A (id MENOR que el del corpus) — recuperable;
 *   · M1, una inconsistencia menor de REV_A con un EMOJI en la cita: con la longitud en puntos de código y no en
 *     UTF-16 la huella sería otra — recuperable (el caso decisivo de la longitud);
 *   · D2, revisado REV_B (id MAYOR que el del corpus), publicado en dos análisis: con el orden al revés la huella
 *     sería otra — recuperable (el caso decisivo del orden canónico);
 *   · D3, publicado sólo en un análisis de OTRA organización — no recuperable (descartado el 01/12);
 *   · un huérfano sin hallazgo — no recuperable (descartado el 03/12);
 *   · uno tabular, con su hallazgo tabular publicado: no es de prosa y no se recupera por este camino.
 * Y lo que no entra: un descarte de otra organización.
 * LOS TROZOS (generación activa): REV_A con «Uno.» y «Dos tres.» literales, «Uno. Dos» sólo con los espacios
 * colapsados (el texto lleva dos), una fila de tabla que no está, y un trozo de la generación vieja que no está y no
 * cuenta; REV_B sin full_text con dos trozos; CORPUS con uno literal y otro que no está; un documento de otra
 * organización que no cuenta.
 * LOS NOMBRES REPETIDOS (director, 06/12: CLI-01 está subido dos veces): REV_B se llama como REV_A, y CORPUS_2 como
 * CORPUS, con un trozo que no está. Agrupando por nombre saldría una pareja con 3 y un CLI-12 con 2 de 3; por id, dos y dos.
 */
const USUARIO = 'a9625e93-af2a-4416-a465-5c2fa2a25bdf';
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const OTRA = '99999999-9999-9999-9999-999999999999';
const REV_A = '00000001-0000-0000-0000-000000000000';
const CORPUS = '0000000c-0000-0000-0000-000000000000';
const REV_B = 'f0000000-0000-0000-0000-000000000000';
const CORPUS_2 = '0000000d-0000-0000-0000-000000000000';
const AJENO = 'aaaaaaaa-0000-0000-0000-000000000000';

const contra = (n: string, e: string) => ({ topic: 'x', newDocSays: n, existingDocSays: e, existingDocumentId: CORPUS, existingDocument: 'CLI-12' });
const D1 = contra('El Director Clínico firma las auditorías.', 'La Dirección de Calidad firma las auditorías.');
const M1 = contra('La revisión es anual 😀 según el comité.', 'La revisión es semestral según el comité.');
const D2 = contra('El plazo es de diez días hábiles.', 'El plazo es de quince días naturales.');
const D3 = contra('Sólo la ve otra organización.', 'Y nadie aquí la publicó.');
const TAB = { ...contra('fila | 1', 'fila | 2'), origen: 'diff_tabular', huella: 'b'.repeat(64) };
const huella = (rev: string, d: { newDocSays: string; existingDocSays: string }) =>
  huellaDeDescarte({ documentoEnRevision: rev, coordenadas: { existingDocumentId: CORPUS, newDocSays: d.newDocSays, existingDocSays: d.existingDocSays } })!;

interface Fila { bloque: string; o1: number; o2: number; texto: string }
let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`SET TIME ZONE 'UTC';
    CREATE TABLE organizations (id uuid, name text);
    CREATE TABLE memberships (user_id uuid, org_id uuid);
    CREATE TABLE documents (id uuid, org_id text, name text, active_generation int, full_text text);
    CREATE TABLE document_chunks (document_id uuid, generation int, chunk_index int, chunk_type text, text text);
    CREATE TABLE analysis_results (id uuid DEFAULT gen_random_uuid(), org_id text, created_at timestamptz, analysis_type text,
                                   document_id uuid, document_name text, analysis jsonb);
    CREATE TABLE finding_dismissals (org_id text, fingerprint text, kind text, created_at timestamptz);`);
}, 120_000);
afterAll(async () => { await db.close(); });

async function sembrar(pertenencias = 1) {
  await db.exec('DELETE FROM memberships; DELETE FROM organizations; DELETE FROM documents; DELETE FROM document_chunks; DELETE FROM analysis_results; DELETE FROM finding_dismissals;');
  await db.query(`INSERT INTO organizations VALUES ($1, 'Mi workspace'), ($2, 'Ajena')`, [ORG, OTRA]);
  if (pertenencias >= 1) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  if (pertenencias >= 2) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, OTRA]);
  await db.query(`INSERT INTO documents VALUES ($1,$5,'NOR-10.docx',1,'Uno.  Dos tres.'), ($2,$5,'NOR-10.docx',1,NULL),
                  ($3,$5,'CLI-12.docx',1,'La Dirección de Calidad firma las auditorías.'), ($4,$6,'AJENO.docx',1,''),
                  ($7,$5,'CLI-12.docx',1,'otro texto')`,
    [REV_A, REV_B, CORPUS, AJENO, ORG, OTRA, CORPUS_2]);
  const trozo = (doc: string, gen: number, i: number, tipo: string, t: string) =>
    db.query('INSERT INTO document_chunks VALUES ($1,$2,$3,$4,$5)', [doc, gen, i, tipo, t]);
  await trozo(REV_A, 1, 0, 'text', 'Uno.');
  await trozo(REV_A, 1, 1, 'text', 'Dos tres.');
  await trozo(REV_A, 1, 2, 'text', 'Uno. Dos');
  await trozo(REV_A, 1, 3, 'table_row', 'col: valor');
  await trozo(REV_A, 0, 0, 'text', 'de la generación vieja');
  await trozo(REV_B, 1, 0, 'text', 'a');
  await trozo(REV_B, 1, 1, 'text', 'b');
  await trozo(CORPUS, 1, 0, 'text', 'firma las auditorías');
  await trozo(CORPUS, 1, 1, 'text', 'ausente');
  await trozo(AJENO, 1, 0, 'text', 'no cuenta');
  await trozo(CORPUS_2, 1, 0, 'text', 'falta');
  const an = (org: string, doc: string, a: object) =>
    db.query(`INSERT INTO analysis_results (org_id, created_at, analysis_type, document_id, document_name, analysis)
              VALUES ($1, '2026-12-02T10:00:00Z', 'quick', $2, 'x', $3)`, [org, doc, JSON.stringify(a)]);
  await an(ORG, REV_A, { discrepancies: [D1, TAB], minorInconsistencies: [M1] });
  await an(ORG, REV_B, { discrepancies: [D2] });
  await an(ORG, REV_B, { discrepancies: [D2], minorInconsistencies: 'no es una lista' });
  await an(OTRA, REV_A, { discrepancies: [D3] });
  const desc = (org: string, fp: string, kind: string, dia: string) =>
    db.query('INSERT INTO finding_dismissals VALUES ($1,$2,$3,$4)', [org, fp, kind, `2026-12-${dia}T10:00:00Z`]);
  await desc(ORG, huella(REV_A, D1), 'prosa', '02');
  await desc(ORG, huella(REV_A, M1), 'prosa', '02');
  await desc(ORG, huella(REV_B, D2), 'prosa', '02');
  await desc(ORG, huella(REV_A, D3), 'prosa', '01');
  await desc(ORG, createHash('sha256').update('huérfano').digest('hex'), 'prosa', '03');
  await desc(ORG, TAB.huella, 'tabular', '02');
  await desc(OTRA, huella(REV_A, D3), 'prosa', '01');
}
async function leer(): Promise<Fila[]> {
  const sql = readFileSync('SQL_CHG_08_descartes_y_trozos.sql', 'utf8').replaceAll('public.', '');
  return (await db.query<Fila>(sql)).rows;
}
const de = (f: Fila[], bloque: string) => f.filter(x => x.bloque === bloque).map(x => x.texto);

describe('SQL_CHG_08, los descartes que hay y si los trozos están en el texto', () => {
  it('EL TITULAR: tres de cinco descartes de prosa recuperables, y los trozos por tipo', async () => {
    await sembrar();
    const f = await leer();
    expect(de(f, '0 · titular')).toEqual([
      'organización leída: ' + ORG + ' · «Mi workspace» · 4 documentos',
      '1 · LOS DESCARTES · 6 guardados (5 de prosa, 1 tabulares, del 01/12/2026 al 03/12/2026) · de los de prosa, RECUPERABLES '
        + '(su huella la reproduce algún hallazgo publicado, y con él salen las dos citas y los dos ids): 3 · sin recuperar: 2 '
        + '(por el día en que se descartaron: 01/12/2026: 1, 03/12/2026: 1)',
      '2 · LOS TROZOS DE LA GENERACIÓN ACTIVA DENTRO DE full_text · table_row: 0 de 1 literales, 0 con los espacios colapsados · '
        + 'text: 3 de 6 literales, 4 con los espacios colapsados (y 2 de documentos sin full_text) · documentos sin full_text: 1 · '
        + 'documentos con algún trozo de prosa que no está ni con los espacios colapsados: 2',
    ]);
    expect(de(f, '1 · recuperables por pareja')).toEqual([
      'revisado «NOR-10.docx · 00000001» ↔ del corpus «CLI-12.docx · 0000000c»: 2',
      'revisado «NOR-10.docx · f0000000» ↔ del corpus «CLI-12.docx · 0000000c»: 1',
    ]);
    expect(de(f, '2 · documentos con trozos que no están')).toEqual([
      '«CLI-12.docx · 0000000c»: 1 de 2 trozos de prosa no están ni con los espacios colapsados (1 no están literales)',
      '«CLI-12.docx · 0000000d»: 1 de 1 trozos de prosa no están ni con los espacios colapsados (1 no están literales)',
    ]);
    expect(de(f, '2 · documentos sin full_text')).toEqual(['«NOR-10.docx · f0000000»: 2 trozos en la generación activa']);
  }, 60_000);

  it('CONTROL: la huella de la consulta es la del producto, también con un emoji y con el revisado de id mayor', async () => {
    // Sin el emoji y sin el id mayor, una huella mal hecha recuperaría lo mismo: por eso los dos están en la siembra.
    expect(M1.newDocSays.length).toBeGreaterThan([...M1.newDocSays].length);
    expect(REV_B > CORPUS && REV_A < CORPUS).toBe(true);
    await sembrar();
    const sql = readFileSync('SQL_CHG_08_descartes_y_trozos.sql', 'utf8').replaceAll('public.', '')
      .replace(/-- ── LA SALIDA ──[\s\S]*$/, 'SELECT fingerprint FROM huellas ORDER BY fingerprint;');
    const deLaConsulta = (await db.query<{ fingerprint: string }>(sql)).rows.map(r => r.fingerprint);
    const delProducto = [huella(REV_A, D1), huella(REV_A, M1), huella(REV_B, D2), huella(REV_B, D2)].sort();
    expect(deLaConsulta).toEqual(delProducto);
  }, 60_000);

  it('SIN LA ORGANIZACIÓN RESUELTA, LO DICE Y NO CUENTA NADA', async () => {
    await sembrar(2);
    const t = de(await leer(), '0 · titular');
    expect(t[0]).toContain('⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN');
    expect(t[1]).toContain('0 guardados (0 de prosa, 0 tabulares)');
  }, 60_000);
});
