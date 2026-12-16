import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * EL ARNÉS DE SQL_CHG_19_el_corte_apagado_NOR-11.sql (16/12/2026), en PGlite. Escenas:
 *   · APAGADO: la última pasada rápida de NOR-11 con sus contadores (en la columna y en el jsonb) y ninguna clave del
 *     corte → «ninguna» y «no va»;
 *   · ENCENDIDO (el control positivo: la consulta sabe ver lo que busca): dos claves en la columna, una en el jsonb y
 *     `limitesDeLongitud` con una entrada;
 *   · lo que NO tiene que contar: una pasada más vieja de NOR-11 con claves del corte, un exhaustivo más nuevo, otra
 *     organización, NOR-110 (la guarda del dígito) y una clave parecida que no es del corte;
 *   · sin contadores: el cero no dice nada y el control 2 lo marca; y dos pertenencias, el titular lo dice.
 */
const USUARIO = 'a9625e93-af2a-4416-a465-5c2fa2a25bdf';
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const OTRA = '99999999-9999-9999-9999-999999999999';
const N11 = '00000011-0000-0000-0000-000000000000';
const N110 = '00000110-0000-0000-0000-000000000000';

type Escena = 'apagado' | 'encendido' | 'sin_contadores' | 'dos';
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

const CORTE = { 'averia.respuesta_cortada_juez': 0, 'juez.continuacion_lanzada': 0 };
async function sembrar(escena: Escena) {
  await db.exec('DELETE FROM memberships; DELETE FROM organizations; DELETE FROM documents; DELETE FROM analysis_results;');
  await db.query(`INSERT INTO organizations VALUES ($1, 'Mi workspace'), ($2, 'Ajena')`, [ORG, OTRA]);
  await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  if (escena === 'dos') await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, OTRA]);
  await db.query(`INSERT INTO documents VALUES ($1,$3,'NOR-11_residuos.docx'), ($2,$3,'NOR-110_otro.docx')`, [N11, N110, ORG]);
  const an = (doc: string, cuando: string, analysis: object, columna: object | null, modo = 'quick', org = ORG) =>
    db.query('INSERT INTO analysis_results (org_id, created_at, analysis_type, document_id, analysis, pipeline_counters) VALUES ($1,$2,$3,$4,$5,$6)',
      [org, cuando, modo, doc, JSON.stringify(analysis), columna ? JSON.stringify(columna) : null]);
  const ruido = { discrepancies: [], limitesDeLongitud: [{ stage: 'judge', detail: 'x' }], pipelineCounters: CORTE };
  await an(N11, '2026-12-16T09:00:00Z', ruido, CORTE);                          // más vieja
  await an(N11, '2026-12-17T11:00:00Z', ruido, CORTE, 'exhaustive');            // exhaustivo
  await an(N11, '2026-12-17T11:01:00Z', ruido, CORTE, 'quick', OTRA);          // otra organización
  await an(N110, '2026-12-17T11:02:00Z', ruido, CORTE);                         // NOR-110
  const parecida = { 'arbitro.encendido': 1, 'juez.citas_recompuestas': 0, 'averia.respuesta_cortadaX': 3 };
  if (escena === 'encendido') {
    await an(N11, '2026-12-17T10:00:00Z',
      { discrepancies: [], limitesDeLongitud: [{ stage: 'judge', detail: 'd' }], pipelineCounters: { ...parecida, 'juez.continuacion_por_tiempo': 1 } },
      { ...parecida, 'averia.respuesta_cortada_juez': 2, 'juez.continuacion_lanzada': 1 });
  } else if (escena === 'sin_contadores') {
    await an(N11, '2026-12-17T10:00:00Z', { discrepancies: [] }, null);
  } else {
    await an(N11, '2026-12-17T10:00:00Z', { discrepancies: [], pipelineCounters: parecida }, parecida);
  }
}

interface Fila { bloque: string; o1: number; texto: string }
async function leer(): Promise<Fila[]> {
  const sql = readFileSync('SQL_CHG_19_el_corte_apagado_NOR-11.sql', 'utf8').replaceAll('public.', '');
  return (await db.query<Fila>(sql)).rows;
}
const de = (f: Fila[], bloque: string) => f.filter(x => x.bloque === bloque).map(x => x.texto);

describe('SQL_CHG_19 en NOR-11', () => {
  it('APAGADO: ninguna clave del corte y ningún limitesDeLongitud, con el denominador en el titular', async () => {
    await sembrar('apagado');
    const f = await leer();
    expect(de(f, '0 · titular')).toEqual([
      'organización leída: ' + ORG + ' · «Mi workspace» · NOR-11, LA ÚLTIMA PASADA: 17/12/2026 11:00'
        + ' · claves de contadores: 3 en la columna y 3 en el jsonb · CLAVES DEL CORTE: ninguna · limitesDeLongitud: no va',
    ]);
    expect(de(f, '1 · claves del corte')).toEqual(['ninguna']);
    expect(de(f, '2 · controles')).toEqual([
      'documentos que casan con NOR-11: 1 (uno) · OK',
      'claves de contadores en la pasada: 6 (alguna: si no, el cero no dice nada) · OK',
    ]);
  }, 60_000);

  it('CONTROL POSITIVO, ENCENDIDO: cada clave del corte con su sitio, y limitesDeLongitud con sus entradas', async () => {
    await sembrar('encendido');
    const f = await leer();
    expect(de(f, '0 · titular')[0]).toContain('CLAVES DEL CORTE: 3 · limitesDeLongitud: VA, con 1 entradas');
    expect(de(f, '1 · claves del corte')).toEqual([
      'averia.respuesta_cortada_juez = 2 (columna)',
      'juez.continuacion_lanzada = 1 (columna)',
      'juez.continuacion_por_tiempo = 1 (jsonb)',
    ]);
  }, 60_000);

  it('sin contadores en la pasada: el cero no vale y el control 2 lo marca en el titular', async () => {
    await sembrar('sin_contadores');
    const f = await leer();
    expect(de(f, '0 · titular')[0]).toMatch(/^⚠️⚠️ UN CONTROL FALLA \(bloque 2\)/);
    expect(de(f, '2 · controles')[1]).toBe('claves de contadores en la pasada: 0 (alguna: si no, el cero no dice nada) · ⚠️⚠️ FALLA');
  }, 60_000);

  it('dos pertenencias: no lee nada y lo dice', async () => {
    await sembrar('dos');
    const f = await leer();
    expect(de(f, '0 · titular')[0]).toContain('NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN');
    expect(de(f, '0 · titular')[0]).toContain('UN CONTROL FALLA');
  }, 60_000);
});
