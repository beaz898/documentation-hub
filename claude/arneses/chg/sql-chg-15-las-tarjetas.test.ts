import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * SQL_CHG_15 (11/12/2026): las tarjetas de la última pasada con todo lo que guardan, para preparar el examen del árbitro.
 * Cuatro tarjetas inventadas en la última pasada de NOR-11, con una fila de tabla en segundo lugar (no cuenta):
 *   T1 del juez, P1 · T2 recordada, P2, con conflictoNormativo · T3 recordada, P2, «posible» y con description (el
 *   control de que la consulta SABE contarla) · T4 del juez sin marca de memoria, P3.
 * Y lo que no se lee: una pasada vieja, un exhaustivo posterior, uno de otra organización y uno de NOR-110.
 */
const USUARIO = 'a9625e93-af2a-4416-a465-5c2fa2a25bdf';
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const OTRA = '99999999-9999-9999-9999-999999999999';
const N11 = '0000000e-0000-0000-0000-000000000000';
const N110 = '0000000f-0000-0000-0000-000000000000';
const C13 = '0000000d-0000-0000-0000-000000000000';

const t = (topic: string, n: string, e: string, grupo: string | null, extra: Record<string, unknown> = {}) => ({
  topic, newDocSays: n, existingDocSays: e, existingDocument: 'CLI-13.docx', existingDocumentId: C13, confirmedBy: 'juicio',
  severity: 'contradiction', ...(grupo ? { grupo: { id: grupo } } : {}), ...extra,
});
const FILA = { topic: 'Fila', newDocSays: 'x', existingDocSays: 'y', existingDocumentId: C13, origen: 'diff_tabular' };
const ULTIMA = (sinGrupo = false) => [
  t('Plazo', 'n uno', 'e uno', sinGrupo ? null : 'g1', { memoria: { encontradaPorElJuez: true, desde: 'x' } }),
  FILA,
  t('Lugar', 'n dos', 'e dos!', 'g2', { memoria: { encontradaPorElJuez: false, desde: 'x' }, conflictoNormativo: 'mismo_ambito' }),
  t('Lugar bis', 'n tres', 'e tres', 'g2', { memoria: { encontradaPorElJuez: false, desde: 'x' }, confidence: 'posible', description: 'algo' }),
  t('Otro', 'n4', 'e4', 'g3'),
];

let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`SET TIME ZONE 'UTC';
    CREATE TABLE organizations (id uuid, name text);
    CREATE TABLE memberships (user_id uuid, org_id uuid);
    CREATE TABLE documents (id uuid, org_id text, name text);
    CREATE TABLE analysis_results (id uuid DEFAULT gen_random_uuid(), org_id text, created_at timestamptz, analysis_type text,
                                   document_id uuid, analysis jsonb);`);
}, 120_000);
afterAll(async () => { await db.close(); });

async function sembrar(escena: 'normal' | 'dos' | 'sin_grupo' = 'normal') {
  await db.exec('DELETE FROM memberships; DELETE FROM organizations; DELETE FROM documents; DELETE FROM analysis_results;');
  await db.query(`INSERT INTO organizations VALUES ($1, 'Mi workspace'), ($2, 'Ajena')`, [ORG, OTRA]);
  await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  if (escena === 'dos') await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, OTRA]);
  await db.query(`INSERT INTO documents VALUES ($1,$4,'NOR-11_residuos.docx'), ($2,$4,'NOR-110_otro.docx'), ($3,$4,'CLI-13_residuos.docx')`, [N11, N110, C13, ORG]);
  const an = (doc: string, cuando: string, discrepancies: object[], modo = 'quick', org = ORG) =>
    db.query('INSERT INTO analysis_results (org_id, created_at, analysis_type, document_id, analysis) VALUES ($1,$2,$3,$4,$5)',
      [org, cuando, modo, doc, JSON.stringify({ discrepancies })]);
  await an(N11, '2026-12-09T10:00:00Z', [t('Vieja', 'a', 'b', 'g9')]);
  await an(N11, '2026-12-10T19:39:00Z', ULTIMA(escena === 'sin_grupo'));
  await an(N11, '2026-12-10T20:00:00Z', [t('Exhaustivo', 'a', 'b', 'g9')], 'exhaustive');
  await an(N11, '2026-12-10T20:01:00Z', [t('Ajena', 'a', 'b', 'g9')], 'quick', OTRA);
  await an(N110, '2026-12-10T20:02:00Z', [t('NOR-110', 'a', 'b', 'g9')]);
}

interface Fila { bloque: string; o1: number; o2: number; texto: string }
async function leer(): Promise<Fila[]> {
  const sql = readFileSync('SQL_CHG_15_las_tarjetas_NOR-11.sql', 'utf8').replaceAll('public.', '');
  return (await db.query<Fila>(sql)).rows;
}
const de = (f: Fila[], bloque: string) => f.filter(x => x.bloque === bloque).map(x => x.texto);
const CLAVES = 'confirmedBy, existingDocSays, existingDocument, existingDocumentId, grupo, memoria, newDocSays, severity, topic';

describe('SQL_CHG_15 en NOR-11', () => {
  it('0 · el titular: la última pasada rápida, sus tarjetas de prosa y sus problemas', async () => {
    await sembrar();
    expect(de(await leer(), '0 · titular')).toEqual([
      'organización leída: ' + ORG + ' · «Mi workspace» · 3 documentos · NOR-11, LA ÚLTIMA PASADA: 10/12/2026 20:39'
        + ' · 4 tarjetas (2 del juez, 2 recordadas) en 3 problemas · en un problema de más de una: 2',
    ]);
  }, 60_000);

  it('1 · cada tarjeta, con su texto tal cual, sus medidas y todas sus claves', async () => {
    await sembrar();
    expect(de(await leer(), '1 · tarjetas')).toEqual([
      'T1 · del juez · problema P1 (de 1) · candidato CLI-13.docx · caracteres: título 5, analizado 5, candidato 5 (total 15) · severity contradiction'
        + ' · conflictoNormativo — · confirmedBy juicio · TÍTULO «Plazo» · ANALIZADO «n uno» · CANDIDATO «e uno» · CLAVES: ' + CLAVES,
      'T2 · recordada · problema P2 (de 2) · candidato CLI-13.docx · caracteres: título 5, analizado 5, candidato 6 (total 16) · severity contradiction'
        + ' · conflictoNormativo mismo_ambito · confirmedBy juicio · TÍTULO «Lugar» · ANALIZADO «n dos» · CANDIDATO «e dos!» · CLAVES: '
        + 'confirmedBy, conflictoNormativo, existingDocSays, existingDocument, existingDocumentId, grupo, memoria, newDocSays, severity, topic',
      'T3 · recordada · POSIBLE · problema P2 (de 2) · candidato CLI-13.docx · caracteres: título 9, analizado 6, candidato 6 (total 21)'
        + ' · severity contradiction · conflictoNormativo — · confirmedBy juicio · TÍTULO «Lugar bis» · ANALIZADO «n tres» · CANDIDATO «e tres» · CLAVES: '
        + 'confidence, confirmedBy, description, existingDocSays, existingDocument, existingDocumentId, grupo, memoria, newDocSays, severity, topic',
      'T4 · del juez · problema P3 (de 1) · candidato CLI-13.docx · caracteres: título 4, analizado 2, candidato 2 (total 8) · severity contradiction'
        + ' · conflictoNormativo — · confirmedBy juicio · TÍTULO «Otro» · ANALIZADO «n4» · CANDIDATO «e4» · CLAVES: '
        + 'confirmedBy, existingDocSays, existingDocument, existingDocumentId, grupo, newDocSays, severity, topic',
    ]);
  }, 60_000);

  it('2 · los tamaños: todas, y las que están en un problema de más de una', async () => {
    await sembrar();
    expect(de(await leer(), '2 · tamaños')).toEqual([
      'todas las tarjetas: 4 tarjetas · títulos 23 caracteres · citas 37 · en total 60 (la tarjeta mayor, 21)',
      'las que están en un problema de más de una: 2 tarjetas · títulos 14 caracteres · citas 23 · en total 37 (la tarjeta mayor, 21)',
    ]);
  }, 60_000);

  it('3 · los controles, en verde; y cuenta la description que hay', async () => {
    await sembrar();
    expect(de(await leer(), '3 · controles').slice(1)).toEqual([
      'documento: NOR-11 1 (tiene que ser uno) · rápidos suyos: 2 (se usa el más reciente) · OK',
      'contradicciones guardadas en esa pasada: 5 · de tabla: 1 · de prosa, leídas aquí: 4 · OK',
      'tarjetas sin problema guardado: 0 · OK',
      'tarjetas con description: 1 · «posibles» (la memoria no las recuerda): 1 · NO APLICA',
      'LAS CUENTAS CUADRAN: la suma de los totales por tarjeta (60) es títulos más citas de todas (60) · OK',
    ]);
  }, 60_000);

  it('una tarjeta sin problema guardado hace fallar un control y lo dice el titular', async () => {
    await sembrar('sin_grupo');
    const f = await leer();
    expect(de(f, '0 · titular')[0].startsWith('⚠️⚠️ UN CONTROL FALLA (bloque 3)')).toBe(true);
    expect(de(f, '3 · controles')).toContain('tarjetas sin problema guardado: 1 · ⚠️⚠️ FALLA');
    expect(de(f, '1 · tarjetas')[0]).toContain('problema ¿sin problema? (de 1)');
    expect(de(f, '0 · titular')[0]).toContain('en 2 problemas · en un problema de más de una: 2');
  }, 60_000);

  it('con dos pertenencias no lee nada, y lo dice', async () => {
    await sembrar('dos');
    const f = await leer();
    expect(de(f, '0 · titular')[0]).toContain('⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN');
    expect(de(f, '0 · titular')[0]).toContain('LA ÚLTIMA PASADA: NINGUNA · 0 tarjetas');
    expect(de(f, '3 · controles')[1]).toContain('⚠️⚠️ FALLA');
  }, 60_000);
});
