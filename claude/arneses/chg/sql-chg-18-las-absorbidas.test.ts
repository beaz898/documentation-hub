import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * SQL_CHG_18 (15/12/2026): las absorbidas en la última pasada (e del encargo del 15/12, tarde).
 * La última pasada de NOR-11, encendida: T1 con dos absorbidas (una de la variante y una del árbitro), T2 sin ninguna, y
 * una fila de tabla en medio (no cuenta). Lo que no se lee: una pasada vieja, un exhaustivo posterior, uno de otra
 * organización y uno de NOR-110, todos con una absorbida «secreta».
 * Escenas de fallo: una huella fuera de los alias, más absorbidas que el tope, una huella repetida y absorbidas con el
 * árbitro apagado.
 */
const USUARIO = 'a9625e93-af2a-4416-a465-5c2fa2a25bdf';
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const OTRA = '99999999-9999-9999-9999-999999999999';
const N11 = '0000000e-0000-0000-0000-000000000000';
const N110 = '0000000f-0000-0000-0000-000000000000';
const C13 = '0000000d-0000-0000-0000-000000000000';

const t = (topic: string, a: string, c: string, hallazgo: object) => ({
  topic, newDocSays: a, existingDocSays: c, existingDocument: 'CLI-13.docx', existingDocumentId: C13, confirmedBy: 'juicio',
  grupo: { id: topic }, memoria: { encontradaPorElJuez: false, desde: 'x' }, hallazgo,
});
const abs = (huella: string, topic: string, a: string, c: string, variante: boolean) =>
  ({ huella, cuando: '2026-12-15T10:00:00.000Z', tarjeta: { topic, newDocSays: a, existingDocSays: c }, ...(variante ? { regla: 'variante' } : {}) });
const FILA = { topic: 'Fila', newDocSays: 'x', existingDocSays: 'y', existingDocumentId: C13, origen: 'diff_tabular' };
type Escena = 'normal' | 'antes' | 'fuera_de_alias' | 'tope' | 'repetida' | 'apagado' | 'dos';
const ABS = (e: Escena) => {
  if (e === 'tope') return Array.from({ length: 17 }, (_, i) => abs(`h${i}`, 'x', 'a', 'c', true));
  const dos = [abs('h1', 'Lugar ancho', 'abcd', 'efgh', true), abs(e === 'repetida' ? 'h1' : 'h2', 'Lugar otro', 'ab', 'xy', false)];
  return dos;
};
const ULTIMA = (e: Escena) => [
  t('Lugar', 'ab', 'ef', e === 'antes' ? { id: 'aaaa', alias: ['a1'], por: 'reglas' }
    : { id: 'aaaa', alias: e === 'fuera_de_alias' ? ['a1', 'h1'] : ['a1', 'h1', 'h2', ...Array.from({ length: 17 }, (_, i) => `h${i}`)], por: 'arbitro', absorbidas: ABS(e) }),
  FILA,
  t('Plazo', 'p', 'q', { id: 'dddd', alias: ['d1'], por: 'reglas' }),
];
const CONTADORES = (e: Escena) => e === 'antes' ? { 'memoria.fallo': 0 }
  : { 'arbitro.encendido': e === 'apagado' ? 0 : 1, 'arbitro.alias_por_arbitro': 1, 'arbitro.juntadas_por_variante': 1, 'arbitro.absorbidas_mas_anchas': 1 };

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
  const vieja = [t('Vieja', 'v', 'w', { id: 'zzzz', alias: ['s'], por: 'arbitro', absorbidas: [abs('s', 'secreto', 'secreto', 'secreto', false)] })];
  const pcViejo = { 'arbitro.encendido': 1, 'arbitro.absorbidas_mas_anchas': 99 };
  await an(N11, '2026-12-09T10:00:00Z', vieja, 'quick', ORG, pcViejo);
  await an(N11, '2026-12-15T16:39:00Z', ULTIMA(escena), 'quick', ORG, CONTADORES(escena));
  await an(N11, '2026-12-15T17:00:00Z', vieja, 'exhaustive', ORG, pcViejo);
  await an(N11, '2026-12-15T17:01:00Z', vieja, 'quick', OTRA, pcViejo);
  await an(N110, '2026-12-15T17:02:00Z', vieja, 'quick', ORG, pcViejo);
}

interface Fila { bloque: string; o1: number; o2: number; texto: string }
async function leer(): Promise<Fila[]> {
  const sql = readFileSync('SQL_CHG_18_las_absorbidas_NOR-11.sql', 'utf8').replaceAll('public.', '');
  return (await db.query<Fila>(sql)).rows;
}
const de = (f: Fila[], bloque: string) => f.filter(x => x.bloque === bloque).map(x => x.texto);

describe('SQL_CHG_18 en NOR-11', () => {
  it('0 · el titular: la última pasada rápida, el árbitro encendido, y cuántas absorbidas y de quién', async () => {
    await sembrar();
    expect(de(await leer(), '0 · titular')).toEqual([
      'organización leída: ' + ORG + ' · «Mi workspace» · 3 documentos · NOR-11, LA ÚLTIMA PASADA: 15/12/2026 17:39 · árbitro: encendido'
        + ' · 2 tarjetas · con absorbidas: 1 · 2 absorbidas (de la variante 1, del árbitro 1)',
    ]);
  }, 60_000);

  it('1 · cada absorbida junto a la tarjeta que se enseña, con sus citas, quién la juntó y cuándo; nada de otras pasadas', async () => {
    await sembrar();
    const f = de(await leer(), '1 · absorbidas');
    expect(f).toEqual([
      'T1 · id H1 · A1 · la juntó la variante · 2026-12-15T10:00:00.000Z · ENSEÑA «Lugar»: analizado «ab» · candidato «ef» · ABSORBIDA «Lugar ancho»: analizado «abcd» · candidato «efgh» · largo 4 frente a 8',
      'T1 · id H1 · A2 · la juntó el árbitro · 2026-12-15T10:00:00.000Z · ENSEÑA «Lugar»: analizado «ab» · candidato «ef» · ABSORBIDA «Lugar otro»: analizado «ab» · candidato «xy» · largo 4 frente a 4',
    ]);
    expect(f.join()).not.toContain('secreto');
  }, 60_000);

  it('2 · los contadores de esa pasada, de la columna o, si no está, del jsonb; el que falta, «no va»', async () => {
    for (const enLaColumna of [true, false]) {
      await sembrar('normal', enLaColumna);
      expect(de(await leer(), '2 · contadores')).toEqual([
        'arbitro.encendido = 1', 'arbitro.alias_por_arbitro = 1', 'arbitro.juntadas_por_variante = 1',
        'arbitro.absorbidas_recortadas = — (no va)', 'arbitro.absorbidas_mas_anchas = 1',
      ]);
    }
  }, 60_000);

  it('3 · los controles, en verde', async () => {
    await sembrar();
    const f = await leer();
    expect(de(f, '3 · controles').slice(1)).toEqual([
      'documento: NOR-11 1 (tiene que ser uno) · OK',
      'absorbidas cuya huella no está en los alias de su tarjeta: 0 (ninguna; si falla, mirar arbitro.alias_recortados en SQL_CHG_17) · OK',
      'tarjetas con más absorbidas que el tope (16): 0 (ninguna) · OK',
      'una misma huella dos veces en las absorbidas de una tarjeta: 0 (ninguna) · OK',
      'absorbidas en una pasada que no tiene el árbitro encendido: 0 (apagado, la fase 1 no las escribe) · OK',
    ]);
    expect(de(f, '0 · titular')[0].startsWith('⚠️')).toBe(false);
  }, 60_000);

  it('una pasada de antes de las absorbidas: 0 absorbidas, «árbitro: no consta» y los controles en verde', async () => {
    await sembrar('antes');
    const f = await leer();
    expect(de(f, '0 · titular')[0]).toMatch(/ · árbitro: no consta · 2 tarjetas · con absorbidas: 0 · 0 absorbidas \(de la variante 0, del árbitro 0\)$/);
    expect(de(f, '1 · absorbidas')).toEqual([]);
    expect(de(f, '3 · controles').every(x => !x.includes('FALLA'))).toBe(true);
  }, 60_000);

  it('una huella fuera de los alias, y una repetida, hacen fallar su control y el titular avisa', async () => {
    await sembrar('fuera_de_alias');
    let f = await leer();
    expect(de(f, '3 · controles')).toContain('absorbidas cuya huella no está en los alias de su tarjeta: 1 (ninguna; si falla, mirar arbitro.alias_recortados en SQL_CHG_17) · ⚠️⚠️ FALLA');
    expect(de(f, '0 · titular')[0].startsWith('⚠️⚠️ UN CONTROL FALLA (bloque 3)')).toBe(true);
    await sembrar('repetida');
    f = await leer();
    expect(de(f, '3 · controles')).toContain('una misma huella dos veces en las absorbidas de una tarjeta: 1 (ninguna) · ⚠️⚠️ FALLA');
  }, 60_000);

  it('más absorbidas que el tope, y absorbidas con el árbitro apagado, hacen fallar su control', async () => {
    await sembrar('tope');
    expect(de(await leer(), '3 · controles')).toContain('tarjetas con más absorbidas que el tope (16): 1 (ninguna) · ⚠️⚠️ FALLA');
    await sembrar('apagado');
    const f = await leer();
    expect(de(f, '0 · titular')[0]).toContain(' · árbitro: apagado · ');
    expect(de(f, '3 · controles')).toContain('absorbidas en una pasada que no tiene el árbitro encendido: 2 (apagado, la fase 1 no las escribe) · ⚠️⚠️ FALLA');
  }, 60_000);

  it('dos pertenencias: no se resuelve la organización, no se lee nada y el control del documento falla', async () => {
    await sembrar('dos');
    const f = await leer();
    expect(de(f, '0 · titular')[0]).toContain('⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN');
    expect(de(f, '1 · absorbidas')).toEqual([]);
    expect(de(f, '3 · controles')).toContain('documento: NOR-11 0 (tiene que ser uno) · ⚠️⚠️ FALLA');
  }, 60_000);
});
