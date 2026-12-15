import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * SQL_CHG_17 (14/12/2026): el árbitro en la última pasada (fase 2 del identificador).
 * La última pasada de NOR-11, encendida: T1 del árbitro con dos juntados (ids bbbb y cccc), T2 por reglas con un distinto,
 * y una fila de tabla en medio (no cuenta). Lo que no se lee: una pasada vieja, un exhaustivo posterior, uno de otra
 * organización y uno de NOR-110.
 * Escenas de fallo: un juntado que también se enseña, una del árbitro sin la huella, una del árbitro con el árbitro apagado,
 * y (19:50) una por reglas con un juntado del árbitro estando encendido (la marca). Con un juntado de la variante, no falla.
 */
const USUARIO = 'a9625e93-af2a-4416-a465-5c2fa2a25bdf';
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const OTRA = '99999999-9999-9999-9999-999999999999';
const N11 = '0000000e-0000-0000-0000-000000000000';
const N110 = '0000000f-0000-0000-0000-000000000000';
const C13 = '0000000d-0000-0000-0000-000000000000';
const HUELLA = 'fc534aeb699ed4ea';

const t = (topic: string, grupo: string, hallazgo: object, juez = false) => ({
  topic, newDocSays: 'n', existingDocSays: 'e', existingDocument: 'CLI-13.docx', existingDocumentId: C13, confirmedBy: 'juicio',
  grupo: { id: grupo }, memoria: { encontradaPorElJuez: juez, desde: 'x' }, hallazgo,
});
const juntado = (id: string) => ({ id, alias: [], desde: 'x', cuando: 'y', tarjeta: { topic: 'secreto del cliente' } });
const FILA = { topic: 'Fila', newDocSays: 'x', existingDocSays: 'y', existingDocumentId: C13, origen: 'diff_tabular' };
type Escena = 'normal' | 'dos' | 'antes' | 'juntado_visible' | 'sin_huella' | 'apagado' | 'variante' | 'marca' | 'marca_apagado';
const ULTIMA = (e: Escena) => [
  t('Lugar', 'g1', e === 'antes' ? { id: 'aaaa', alias: ['a1'], por: 'reglas' }
    : { id: 'aaaa', alias: ['a1', 'a2', 'a3'], por: 'arbitro', ...(e === 'sin_huella' ? {} : { enunciado: HUELLA }), juntados: [juntado('bbbb'), juntado('cccc')] }),
  FILA,
  t('Plazo', 'g2', { id: e === 'juntado_visible' ? 'bbbb' : 'dddd', alias: ['d1'], por: 'reglas', ...(e === 'antes' ? {} : { distintos: ['aaaa'] }),
    ...(e === 'variante' ? { juntados: [{ ...juntado('eeee'), regla: 'variante' }] } : e === 'marca' || e === 'marca_apagado' ? { juntados: [juntado('eeee')] } : {}) }, true),
];
const CONTADORES = (e: Escena) => e === 'antes' ? { 'memoria.fallo': 0 }
  : { 'memoria.fallo': 0, 'arbitro.encendido': e === 'apagado' || e === 'marca_apagado' ? 0 : 1, 'arbitro.fallo': 0, 'arbitro.llamadas': 3, 'arbitro.ids_juntados': 2, 'arbitro.lineas_de_menos': 2 };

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
  const vieja = [t('Vieja', 'g9', { id: 'zzzz', alias: ['z'], por: 'arbitro', enunciado: HUELLA, juntados: [juntado('y1'), juntado('y2'), juntado('y3')] })];
  const pcViejo = { 'arbitro.encendido': 1, 'arbitro.llamadas': 99 };
  await an(N11, '2026-12-09T10:00:00Z', vieja, 'quick', ORG, pcViejo);
  await an(N11, '2026-12-14T19:39:00Z', ULTIMA(escena), 'quick', ORG, CONTADORES(escena));
  await an(N11, '2026-12-14T20:00:00Z', vieja, 'exhaustive', ORG, pcViejo);
  await an(N11, '2026-12-14T20:01:00Z', vieja, 'quick', OTRA, pcViejo);
  await an(N110, '2026-12-14T20:02:00Z', vieja, 'quick', ORG, pcViejo);
}

interface Fila { bloque: string; o1: number; o2: number; texto: string }
async function leer(): Promise<Fila[]> {
  const sql = readFileSync('SQL_CHG_17_el_arbitro_NOR-11.sql', 'utf8').replaceAll('public.', '');
  return (await db.query<Fila>(sql)).rows;
}
const de = (f: Fila[], bloque: string) => f.filter(x => x.bloque === bloque).map(x => x.texto);

describe('SQL_CHG_17 en NOR-11', () => {
  it('0 · el titular: la última pasada rápida, el árbitro encendido, sus tarjetas, sus ids y lo que juntó', async () => {
    await sembrar();
    expect(de(await leer(), '0 · titular')).toEqual([
      'organización leída: ' + ORG + ' · «Mi workspace» · 3 documentos · NOR-11, LA ÚLTIMA PASADA: 14/12/2026 20:39 · árbitro: encendido'
        + ' · 2 tarjetas en 2 problemas · 2 ids · por el árbitro: 1 · ids juntados: 2 · distintos apuntados: 1',
    ]);
  }, 60_000);

  it('1 · cada tarjeta con su id, quién lo decidió, sus alias, sus juntados y sus distintos; nada del texto de los juntados', async () => {
    await sembrar();
    const f = de(await leer(), '1 · tarjetas');
    expect(f).toEqual([
      'T1 · recordada · problema P1 (de 1) · id H1 · por arbitro · alias 3 · juntados 2 (de la variante 0) · distintos 0 · candidato CLI-13.docx · TÍTULO «Lugar» · id entero aaaa',
      'T2 · del juez · problema P2 (de 1) · id H2 · por reglas · alias 1 · juntados 0 (de la variante 0) · distintos 1 · candidato CLI-13.docx · TÍTULO «Plazo» · id entero dddd',
    ]);
    expect(f.join()).not.toContain('secreto');
  }, 60_000);

  it('2 · los contadores de esa pasada, de la columna o, si no está, del jsonb; el que falta, «no va»', async () => {
    for (const enLaColumna of [true, false]) {
      await sembrar('normal', enLaColumna);
      const c = de(await leer(), '2 · contadores');
      expect(c).toHaveLength(39);
      expect(c.at(-1)).toBe('arbitro.absorbidas_mas_anchas = — (no va)');
      expect(c.slice(0, 3)).toEqual(['memoria.fallo = 0', 'arbitro.encendido = 1', 'arbitro.fallo = 0']);
      expect(c).toContain('arbitro.llamadas = 3');
      expect(c).toContain('arbitro.ids_juntados = 2');
      expect(c).toContain('arbitro.lineas_de_menos = 2');
      expect(c).toContain('arbitro.ms = — (no va)');
    }
  }, 60_000);

  it('3 · los controles, en verde', async () => {
    await sembrar();
    expect(de(await leer(), '3 · controles').slice(1)).toEqual([
      'documento: NOR-11 1 (tiene que ser uno) · rápidos suyos: 2 (se usa el más reciente) · OK',
      'contradicciones guardadas en esa pasada: 3 · de tabla: 1 · de prosa, leídas aquí: 2 · OK',
      'tarjetas de prosa sin id: 0 (después de la fase 1, ninguna) · OK',
      'ids que se enseñan en más de una tarjeta: 0 (cada id se enseña una vez) · OK',
      `tarjetas por el árbitro sin la huella de la pregunta ${HUELLA}: 0 (ninguna) · OK`,
      'ids juntados que se enseñan también como tarjeta: 0 (ninguno) · OK',
      'tarjetas por el árbitro en una pasada que no lo tiene encendido: 0 (apagado, la fase 1 las reescribe por reglas) · OK',
      'con el árbitro encendido, tarjetas con un juntado del árbitro que salen por reglas: 0 (ninguna) · OK',
    ]);
  }, 60_000);

  it('una pasada de antes del push de la fase 2: «árbitro: no consta», sin juntados, y los controles en verde', async () => {
    await sembrar('antes');
    const f = await leer();
    expect(de(f, '0 · titular')[0]).toMatch(/ · árbitro: no consta · 2 tarjetas en 2 problemas · 2 ids · por el árbitro: 0 · ids juntados: 0 · distintos apuntados: 0$/);
    expect(de(f, '0 · titular')[0].startsWith('⚠️')).toBe(false);
    expect(de(f, '2 · contadores')[1]).toBe('arbitro.encendido = — (no va)');
  }, 60_000);

  it('apagado: «árbitro: apagado»; y una tarjeta por el árbitro ahí hace fallar su control', async () => {
    await sembrar('apagado');
    const f = await leer();
    expect(de(f, '0 · titular')[0]).toContain('⚠️⚠️ UN CONTROL FALLA');
    expect(de(f, '0 · titular')[0]).toContain(' · árbitro: apagado · ');
    expect(de(f, '3 · controles')).toContain('tarjetas por el árbitro en una pasada que no lo tiene encendido: 1 (apagado, la fase 1 las reescribe por reglas) · ⚠️⚠️ FALLA');
  }, 60_000);

  it('un juntado que también se enseña, y una del árbitro sin la huella, hacen fallar su control', async () => {
    await sembrar('juntado_visible');
    expect(de(await leer(), '3 · controles')).toContain('ids juntados que se enseñan también como tarjeta: 1 (ninguno) · ⚠️⚠️ FALLA');
    await sembrar('sin_huella');
    const f = await leer();
    expect(de(f, '3 · controles')).toContain(`tarjetas por el árbitro sin la huella de la pregunta ${HUELLA}: 1 (ninguna) · ⚠️⚠️ FALLA`);
    expect(de(f, '0 · titular')[0].startsWith('⚠️⚠️ UN CONTROL FALLA (bloque 3)')).toBe(true);
  }, 60_000);

  it('la marca (19:50): encendido, una por reglas con un juntado del árbitro hace fallar el 9; apagado, o de la variante, no', async () => {
    await sembrar('marca');
    let f = await leer();
    expect(de(f, '3 · controles')).toContain('con el árbitro encendido, tarjetas con un juntado del árbitro que salen por reglas: 1 (ninguna) · ⚠️⚠️ FALLA');
    expect(de(f, '0 · titular')[0].startsWith('⚠️⚠️ UN CONTROL FALLA (bloque 3)')).toBe(true);
    await sembrar('marca_apagado');
    expect(de(await leer(), '3 · controles')).toContain('con el árbitro encendido, tarjetas con un juntado del árbitro que salen por reglas: 0 (ninguna) · OK');
    await sembrar('variante');
    f = await leer();
    expect(de(f, '3 · controles').filter(x => x.includes('FALLA'))).toEqual([]);
    expect(de(f, '1 · tarjetas')[1]).toContain(' · por reglas · alias 1 · juntados 1 (de la variante 1) · distintos 1 · ');
  }, 60_000);

  it('con dos pertenencias no lee nada, y lo dice', async () => {
    await sembrar('dos');
    const f = await leer();
    expect(de(f, '0 · titular')[0]).toContain('⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN');
    expect(de(f, '0 · titular')[0]).toContain('LA ÚLTIMA PASADA: NINGUNA · árbitro: no consta · 0 tarjetas');
    expect(de(f, '3 · controles')[1]).toContain('⚠️⚠️ FALLA');
  }, 60_000);
});
