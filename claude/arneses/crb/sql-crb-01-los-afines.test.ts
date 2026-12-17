import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * EL ARNÉS DE SQL_CRB_01_los_afines_por_documento.sql (17/12/2026), en PGlite. Escenas:
 *   · un corpus de 4 analizados y 1 pendiente; A con dos rápidos (cuenta el último, el de 3 afines, no el viejo de 1)
 *     y un exhaustivo más nuevo que no cuenta; B con 2 afines; C sin cobertura (sale aparte, no como 0);
 *   · lo que no tiene que contar: otra organización y un rápido sin documento propietario;
 *   · dos pertenencias: el titular lo dice y no lee nada.
 */
const USUARIO = 'a9625e93-af2a-4416-a465-5c2fa2a25bdf';
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const OTRA = '99999999-9999-9999-9999-999999999999';
const A = '0000000a-0000-0000-0000-000000000000', B = '0000000b-0000-0000-0000-000000000000';
const C = '0000000c-0000-0000-0000-000000000000', D = '0000000d-0000-0000-0000-000000000000';
const P = '0000000e-0000-0000-0000-000000000000', X = '0000000f-0000-0000-0000-000000000000';
type Fila = { bloque: string; o1: number; texto: string };

let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`SET TIME ZONE 'UTC';
    CREATE TABLE organizations (id uuid, name text);
    CREATE TABLE memberships (user_id uuid, org_id uuid);
    CREATE TABLE documents (id uuid, org_id text, name text, chunk_count int, analysis_status text);
    CREATE TABLE analysis_results (id uuid DEFAULT gen_random_uuid(), org_id text, created_at timestamptz, analysis_type text,
                                   document_id uuid, analysis jsonb);`);
  await db.query(`INSERT INTO organizations VALUES ($1, 'Mi workspace'), ($2, 'Ajena')`, [ORG, OTRA]);
  await db.query(`INSERT INTO documents VALUES ($1,$7,'NOR-10.docx',40,'analizado'), ($2,$7,'NOR-11.docx',30,'analizado'),
    ($3,$7,'CLI-12.docx',12,'analizado'), ($4,$7,'CLI-13.docx',9,'analizado'), ($5,$7,'NUEVO.docx',5,'pendiente'),
    ($6,$8,'AJENO.docx',3,'analizado')`, [A, B, C, D, P, X, ORG, OTRA]);
  const cob = (afines: number, comparados: number, criterio: number, tope: number, devueltos = afines, consultas = 10) =>
    ({ coberturaDeCandidatos: { afines, comparados, reparto: { origen: 'modelo', recuperados: afines, elegidosPorElModelo: comparados + tope,
      descartadosPorCriterio: criterio, cortadosPorTope: tope, idsNoReconocidos: 0, repetidos: 0 } },
      termometro: { consultas, topK: 25, documentos_candidatos: devueltos, scores: { minimo: 0.7012, maximo: 0.8899 } } });
  const an = (org: string, cuando: string, tipo: string, doc: string | null, analysis: object) =>
    db.query('INSERT INTO analysis_results (org_id, created_at, analysis_type, document_id, analysis) VALUES ($1,$2,$3,$4,$5)',
      [org, cuando, tipo, doc, JSON.stringify(analysis)]);
  await an(ORG, '2026-12-10T10:00:00Z', 'quick', A, cob(1, 1, 0, 0));          // viejo: no cuenta
  await an(ORG, '2026-12-16T10:00:00Z', 'quick', A, cob(3, 2, 1, 0, 30, 40));  // el último de A: 30 devueltos, 3 tras el corte (aquí, a mano)
  await an(ORG, '2026-12-17T10:00:00Z', 'exhaustive', A, cob(9, 9, 0, 0));     // exhaustivo: no cuenta
  await an(ORG, '2026-12-16T11:00:00Z', 'quick', B, cob(2, 2, 0, 0, 2, 30));
  await an(ORG, '2026-12-16T12:00:00Z', 'quick', C, { discrepancies: [] });    // sin cobertura
  await an(OTRA, '2026-12-16T13:00:00Z', 'quick', X, cob(7, 7, 0, 0));         // otra organización
  await an(ORG, '2026-12-16T14:00:00Z', 'quick', null, cob(8, 8, 0, 0));       // sin propietario
}, 120_000);
afterAll(async () => { await db.close(); });

async function correr(pertenencias: number): Promise<Fila[]> {
  await db.exec('DELETE FROM memberships;');
  await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  if (pertenencias === 2) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, OTRA]);
  return (await db.query<Fila>(readFileSync('SQL_CRB_01_los_afines_por_documento.sql', 'utf8'))).rows;
}
const bloque = (f: Fila[], b: string) => f.filter(x => x.bloque === b).map(x => x.texto);

describe('SQL_CRB_01, los afines por documento', () => {
  it('la organización y el corpus de hoy: 6 documentos suyos no, 5; 4 en el corpus', async () => {
    const f = await correr(1);
    expect(bloque(f, '0 · organización')).toEqual([`organización leída: ${ORG} · «Mi workspace» · documentos: 5 · en el corpus (analizado): 4`]);
  });

  it('el titular: tres documentos con rápido, uno sin cobertura, y los dos con afines >= la mitad del corpus', async () => {
    const f = await correr(1);
    expect(bloque(f, '1 · titular')).toEqual([
      'documentos con un rápido guardado: 3 · con cobertura: 2 · sin ella: 1 · devueltos por la búsqueda: mediana 2, máximo 30 · afines (tras el corte a 25): mediana 2, máximo 3 · comparados: mediana 2, máximo 2 · con afines >= la mitad del corpus de hoy: 2']);
  });

  it('por documento: el ÚLTIMO rápido (3, no 1 ni el 9 del exhaustivo), con su porcentaje y su reparto', async () => {
    const f = bloque(await correr(1), '2 · por documento');
    expect(f).toHaveLength(2);
    expect(f[0]).toMatch(/^NOR-10\.docx · 40 trozos · estado analizado · último rápido 16\/12\/2026 11:00 \(hace \d+ días\) · 40 consultas · devueltos 30 · afines 3 \(75 % del corpus de hoy\) · comparados 2 · fuera: 1 por criterio, 0 por tope · reparto modelo · scores de 0\.701 a 0\.890$/);
    expect(f[1]).toMatch(/^NOR-11\.docx · 30 trozos .* 30 consultas · devueltos 2 · afines 2 \(50 % del corpus de hoy\) · comparados 2 · fuera: 0 por criterio, 0 por tope/);
  });

  it('sin cobertura sale aparte, no como 0 afines', async () => {
    const f = await correr(1);
    expect(bloque(f, '3 · sin cobertura')).toEqual([
      'CLI-12.docx · último rápido 16/12/2026 13:00 · sin coberturaDeCandidatos (salida antes del juez, o anterior al 16/09/2026)']);
  });

  it('con dos pertenencias no lee nada y lo dice', async () => {
    const f = await correr(2);
    expect(bloque(f, '0 · organización')[0]).toMatch(/^⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario tiene 2 pertenencias/);
    expect(bloque(f, '2 · por documento')).toEqual([]);
  });
});
