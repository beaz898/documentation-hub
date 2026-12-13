import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * SQL_CHG_16 (13/12/2026): los ids de las tarjetas de la última pasada (fase 1 del identificador).
 * Cuatro tarjetas inventadas en la última pasada de NOR-11, con una fila de tabla en segundo lugar (no cuenta):
 *   T1 del juez, P1, id A con 3 alias · T2 recordada, P2, id B con 1 · T3 recordada, P2, id C con 2 · T4 del juez, P3, id D con 1.
 * Y lo que no se lee: una pasada vieja, un exhaustivo posterior, uno de otra organización y uno de NOR-110.
 * Escenas de fallo: una pasada de antes del push (sin `hallazgo`), un id en dos tarjetas, un id sin alias.
 */
const USUARIO = 'a9625e93-af2a-4416-a465-5c2fa2a25bdf';
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const OTRA = '99999999-9999-9999-9999-999999999999';
const N11 = '0000000e-0000-0000-0000-000000000000';
const N110 = '0000000f-0000-0000-0000-000000000000';
const C13 = '0000000d-0000-0000-0000-000000000000';

const h = (id: string, n: number) => ({ hallazgo: { id, alias: Array.from({ length: n }, (_, i) => `${id}${i}`.padEnd(16, '0')), por: 'reglas' } });
const t = (topic: string, grupo: string, extra: Record<string, unknown> = {}) => ({
  topic, newDocSays: 'n', existingDocSays: 'e', existingDocument: 'CLI-13.docx', existingDocumentId: C13, confirmedBy: 'juicio',
  grupo: { id: grupo }, ...extra,
});
const FILA = { topic: 'Fila', newDocSays: 'x', existingDocSays: 'y', existingDocumentId: C13, origen: 'diff_tabular' };
type Escena = 'normal' | 'dos' | 'sin_ids' | 'repetido' | 'sin_alias';
const ULTIMA = (e: Escena) => [
  t('Plazo', 'g1', { memoria: { encontradaPorElJuez: true, desde: 'x' }, ...(e === 'sin_ids' ? {} : h('aaaa', 3)) }),
  FILA,
  t('Lugar', 'g2', { memoria: { encontradaPorElJuez: false, desde: 'x' }, ...(e === 'sin_ids' ? {} : h('bbbb', 1)) }),
  t('Lugar bis', 'g2', { memoria: { encontradaPorElJuez: false, desde: 'x' }, ...(e === 'sin_ids' ? {} : e === 'repetido' ? h('bbbb', 1) : h('cccc', 2)) }),
  t('Otro', 'g3', e === 'sin_ids' ? {} : e === 'sin_alias' ? { hallazgo: { id: 'dddd', alias: [], por: 'reglas' } } : h('dddd', 1)),
];
const CONTADORES = { 'memoria.recordados': 2, 'memoria.ids_nuevos': 4, 'memoria.ids_por_regla': 1, 'memoria.ids_fallo': 0 };

let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`SET TIME ZONE 'UTC';
    CREATE TABLE organizations (id uuid, name text);
    CREATE TABLE memberships (user_id uuid, org_id uuid);
    CREATE TABLE documents (id uuid, org_id text, name text);
    CREATE TABLE analysis_results (id uuid DEFAULT gen_random_uuid(), org_id text, created_at timestamptz, analysis_type text,
                                   document_id uuid, analysis jsonb, pipeline_counters jsonb);`);
}, 120_000);
afterAll(async () => { await db.close(); });

async function sembrar(escena: Escena = 'normal', enLaColumna = true) {
  await db.exec('DELETE FROM memberships; DELETE FROM organizations; DELETE FROM documents; DELETE FROM analysis_results;');
  await db.query(`INSERT INTO organizations VALUES ($1, 'Mi workspace'), ($2, 'Ajena')`, [ORG, OTRA]);
  await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  if (escena === 'dos') await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, OTRA]);
  await db.query(`INSERT INTO documents VALUES ($1,$4,'NOR-11_residuos.docx'), ($2,$4,'NOR-110_otro.docx'), ($3,$4,'CLI-13_residuos.docx')`, [N11, N110, C13, ORG]);
  const an = (doc: string, cuando: string, discrepancies: object[], modo = 'quick', org = ORG, pc: object | null = null) =>
    db.query('INSERT INTO analysis_results (org_id, created_at, analysis_type, document_id, analysis, pipeline_counters) VALUES ($1,$2,$3,$4,$5,$6)',
      [org, cuando, modo, doc, JSON.stringify(enLaColumna || !pc ? { discrepancies } : { discrepancies, pipelineCounters: pc }), enLaColumna && pc ? JSON.stringify(pc) : null]);
  const vieja = [t('Vieja', 'g9', h('zzzz', 9))];
  await an(N11, '2026-12-09T10:00:00Z', vieja, 'quick', ORG, { 'memoria.ids_nuevos': 99 });
  await an(N11, '2026-12-13T19:39:00Z', ULTIMA(escena), 'quick', ORG, escena === 'sin_ids' ? { 'memoria.recordados': 2 } : CONTADORES);
  await an(N11, '2026-12-13T20:00:00Z', vieja, 'exhaustive');
  await an(N11, '2026-12-13T20:01:00Z', vieja, 'quick', OTRA);
  await an(N110, '2026-12-13T20:02:00Z', vieja);
}

interface Fila { bloque: string; o1: number; o2: number; texto: string }
async function leer(): Promise<Fila[]> {
  const sql = readFileSync('SQL_CHG_16_los_ids_NOR-11.sql', 'utf8').replaceAll('public.', '');
  return (await db.query<Fila>(sql)).rows;
}
const de = (f: Fila[], bloque: string) => f.filter(x => x.bloque === bloque).map(x => x.texto);

describe('SQL_CHG_16 en NOR-11', () => {
  it('0 · el titular: la última pasada rápida, sus tarjetas, sus problemas, sus ids y sus alias', async () => {
    await sembrar();
    expect(de(await leer(), '0 · titular')).toEqual([
      'organización leída: ' + ORG + ' · «Mi workspace» · 3 documentos · NOR-11, LA ÚLTIMA PASADA: 13/12/2026 20:39'
        + ' · 4 tarjetas en 3 problemas · 4 ids · alias en total: 7 · el que más: 3',
    ]);
  }, 60_000);

  it('1 · cada tarjeta con su problema, su id, quién lo decidió y cuántos alias lleva', async () => {
    await sembrar();
    expect(de(await leer(), '1 · tarjetas')).toEqual([
      'T1 · del juez · problema P1 (de 1) · id H1 · por reglas · alias 3 · candidato CLI-13.docx · TÍTULO «Plazo» · id entero aaaa',
      'T2 · recordada · problema P2 (de 2) · id H2 · por reglas · alias 1 · candidato CLI-13.docx · TÍTULO «Lugar» · id entero bbbb',
      'T3 · recordada · problema P2 (de 2) · id H3 · por reglas · alias 2 · candidato CLI-13.docx · TÍTULO «Lugar bis» · id entero cccc',
      'T4 · del juez · problema P3 (de 1) · id H4 · por reglas · alias 1 · candidato CLI-13.docx · TÍTULO «Otro» · id entero dddd',
    ]);
  }, 60_000);

  it('2 · los contadores de la fase 1 de esa pasada, de la columna o, si no está, del jsonb', async () => {
    for (const enLaColumna of [true, false]) {
      await sembrar('normal', enLaColumna);
      const c = de(await leer(), '2 · contadores');
      expect(c).toHaveLength(10);
      expect(c[0]).toBe('memoria.ids_nuevos = 4');
      expect(c[2]).toBe('memoria.ids_por_regla = 1');
      expect(c[1]).toBe('memoria.ids_por_cita_exacta = — (no va)');
      expect(c[9]).toBe('memoria.ids_fallo = 0');
    }
  }, 60_000);

  it('3 · los controles, en verde', async () => {
    await sembrar();
    expect(de(await leer(), '3 · controles').slice(1)).toEqual([
      'documento: NOR-11 1 (tiene que ser uno) · rápidos suyos: 2 (se usa el más reciente) · OK',
      'contradicciones guardadas en esa pasada: 5 · de tabla: 1 · de prosa, leídas aquí: 4 · OK',
      'tarjetas de prosa sin id: 0 (antes del push de la fase 1, todas; después, ninguna) · OK',
      'ids que se enseñan en más de una tarjeta: 0 (cada id se enseña una vez) · OK',
      'tarjetas con id y sin alias: 0 (lleva, al menos, la huella de la que se enseña) · OK',
    ]);
  }, 60_000);

  it('una pasada de antes del push: sin ids, y lo dice', async () => {
    await sembrar('sin_ids');
    const f = await leer();
    expect(de(f, '0 · titular')[0]).toMatch(/^⚠️⚠️ UN CONTROL FALLA .* 4 tarjetas en 3 problemas · 0 ids · alias en total: 0 · el que más: —$/);
    expect(de(f, '1 · tarjetas')[0]).toContain('id ¿sin id? · por — · alias —');
    expect(de(f, '2 · contadores')[0]).toBe('memoria.ids_nuevos = — (no va)');
    expect(de(f, '3 · controles')).toContain('tarjetas de prosa sin id: 4 (antes del push de la fase 1, todas; después, ninguna) · ⚠️⚠️ FALLA');
  }, 60_000);

  it('un id en dos tarjetas, y uno sin alias, hacen fallar su control', async () => {
    await sembrar('repetido');
    let f = await leer();
    expect(de(f, '3 · controles')).toContain('ids que se enseñan en más de una tarjeta: 1 (cada id se enseña una vez) · ⚠️⚠️ FALLA');
    expect(de(f, '1 · tarjetas')[2]).toContain('id H2');
    await sembrar('sin_alias');
    f = await leer();
    expect(de(f, '3 · controles')).toContain('tarjetas con id y sin alias: 1 (lleva, al menos, la huella de la que se enseña) · ⚠️⚠️ FALLA');
    expect(de(f, '0 · titular')[0].startsWith('⚠️⚠️ UN CONTROL FALLA (bloque 3)')).toBe(true);
  }, 60_000);

  it('con dos pertenencias no lee nada, y lo dice', async () => {
    await sembrar('dos');
    const f = await leer();
    expect(de(f, '0 · titular')[0]).toContain('⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN');
    expect(de(f, '0 · titular')[0]).toContain('LA ÚLTIMA PASADA: NINGUNA · 0 tarjetas');
    expect(de(f, '3 · controles')[1]).toContain('⚠️⚠️ FALLA');
  }, 60_000);
});
