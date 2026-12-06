import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * EL ARNÉS DE SQL_CHG_10_comprobacion_pasos_2_y_3.sql (06/12/2026), en PGlite. `finding_dismissals` se monta con el
 * DDL ya ejecutado de `supabase-f86-finding-dismissals.sql`; la consulta corre primero SIN el SQL del paso 3 (todo
 * tiene que salir FALTA) y después con él. Los análisis, con las cuentas a mano:
 *   · Q, rápido, el más reciente de la organización (06/12 22:00 UTC = 23:00 en Madrid): una contradicción
 *     (ubicada / fila_de_tabla), una inconsistencia menor (ubicada / sin_texto), un solapamiento con un punto
 *     (no_encontrada / cita_vacia) y otro sin puntos, que no cuenta. 3 hallazgos con citas, 6 lados, uno por estado
 *     salvo «ubicada», que son 2. Contadores iguales: CORRE.
 *   · uno de ESTILO, más reciente que Q: no cuenta (si contara, sería «el más reciente»).
 *   · uno RÁPIDO de OTRA organización, más reciente todavía: no cuenta.
 *   · X, exhaustivo del 01/12, guardado antes del paso 2: sin contadores ni posiciones: NO CORRIÓ.
 * Y tres variantes de Q, cada una con su veredicto: un contador que no es lo guardado (NO CUADRA), uno que falta
 * (ROTO), y un punto sin `posicion` con los contadores rebajados para cuadrar con lo que queda (NO CUADRA igual,
 * porque no todos los hallazgos la llevan).
 */
const USUARIO = 'a9625e93-af2a-4416-a465-5c2fa2a25bdf';
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const OTRA = '99999999-9999-9999-9999-999999999999';
const SQL = readFileSync('SQL_CHG_10_comprobacion_pasos_2_y_3.sql', 'utf8');

const pos = (nuevo: string, existente: string) => ({ nuevo: { estado: nuevo }, existente: { estado: existente } });
const Q_ANALISIS = {
  discrepancies: [{ newDocSays: 'a', existingDocSays: 'b', posicion: pos('ubicada', 'fila_de_tabla') }],
  minorInconsistencies: [{ newDocSays: 'c', existingDocSays: 'd', posicion: pos('ubicada', 'sin_texto') }],
  overlaps: [
    { existingDocument: 'X', puntos: [{ citaNuevo: 'e', citaExistente: '', posicion: pos('no_encontrada', 'cita_vacia') }] },
    { existingDocument: 'Y' },
  ],
};
const Q_CONTADORES = {
  'verificador.confirmados': 1,
  'ubicacion.citas_ubicadas': 2, 'ubicacion.citas_fila_de_tabla': 1, 'ubicacion.citas_no_encontradas': 1,
  'ubicacion.citas_vacias': 1, 'ubicacion.citas_sin_texto': 1,
};

interface Fila { bloque: string; o1: number; o2: number; texto: string }
let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`SET TIME ZONE 'UTC';
    CREATE SCHEMA auth;
    CREATE TABLE auth.users (id uuid PRIMARY KEY);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS 'SELECT NULL::uuid';
    CREATE TABLE public.organizations (id uuid, name text);
    CREATE TABLE public.memberships (user_id uuid, org_id uuid);
    CREATE TABLE public.documents (id uuid PRIMARY KEY, org_id text);
    CREATE TABLE public.analysis_results (id uuid DEFAULT gen_random_uuid(), org_id text, created_at timestamptz,
      analysis_type text, document_name text, analysis jsonb, pipeline_counters jsonb);`);
  await db.exec(readFileSync('supabase-f86-finding-dismissals.sql', 'utf8'));
  await db.query(`INSERT INTO organizations VALUES ($1, 'Mi workspace'), ($2, 'Ajena')`, [ORG, OTRA]);
  await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  await db.query(`INSERT INTO documents VALUES (gen_random_uuid(), $1), (gen_random_uuid(), $1)`, [ORG]);
}, 120_000);
afterAll(async () => { await db.close(); });

async function sembrar(q: { analysis?: object; contadores?: object }) {
  await db.exec('DELETE FROM analysis_results');
  const ins = (org: string, cuando: string, tipo: string, nombre: string, a: object | null, c: object | null) =>
    db.query('INSERT INTO analysis_results (org_id, created_at, analysis_type, document_name, analysis, pipeline_counters) VALUES ($1,$2,$3,$4,$5,$6)',
      [org, cuando, tipo, nombre, a === null ? null : JSON.stringify(a), c === null ? null : JSON.stringify(c)]);
  await ins(ORG, '2026-12-06T22:00:00Z', 'quick', 'NOR-10.docx', q.analysis ?? Q_ANALISIS, q.contadores ?? Q_CONTADORES);
  await ins(ORG, '2026-12-06T22:30:00Z', 'style', 'NOR-10.docx', {}, null);
  await ins(OTRA, '2026-12-06T23:00:00Z', 'quick', 'AJENO.docx', Q_ANALISIS, Q_CONTADORES);
  await ins(ORG, '2026-12-01T10:00:00Z', 'exhaustive', 'CLI-12.docx', { discrepancies: [{ newDocSays: 'x', existingDocSays: 'y' }], overlaps: [] }, { 'verificador.confirmados': 2 });
}
const correr = async () => (await db.query<Fila>(SQL)).rows;
const textos = (filas: Fila[], bloque: string) => filas.filter(f => f.bloque === bloque).map(f => f.texto);

describe('sin el SQL del paso 3', () => {
  it('las cuatro columnas y las seis reglas salen FALTA', async () => {
    await sembrar({});
    const f = await correr();
    expect(textos(f, '1 · columnas de finding_dismissals')).toEqual(['doc_a · ⚠️ FALTA', 'cita_a · ⚠️ FALTA', 'doc_b · ⚠️ FALTA', 'cita_b · ⚠️ FALTA']);
    expect(textos(f, '2 · reglas de finding_dismissals').every(t => t.endsWith(' · ⚠️ FALTA'))).toBe(true);
    expect(textos(f, '2 · reglas de finding_dismissals')).toHaveLength(6);
  });
});

describe('con el SQL del paso 3', () => {
  beforeAll(async () => { await db.exec(readFileSync('supabase-descartes-por-tramo.sql', 'utf8')); });

  it('titular, columnas y reglas', async () => {
    await sembrar({});
    const f = await correr();
    expect(textos(f, '0 · titular')).toEqual([`organización leída: ${ORG} · «Mi workspace» · 2 documentos`]);
    expect(textos(f, '1 · columnas de finding_dismissals')).toEqual([
      'doc_a · está · uuid · admite NULL · OK', 'cita_a · está · text · admite NULL · OK',
      'doc_b · está · uuid · admite NULL · OK', 'cita_b · está · text · admite NULL · OK',
    ]);
    const reglas = textos(f, '2 · reglas de finding_dismissals');
    expect(reglas.map(t => t.split(' · ')[0])).toEqual([
      'finding_dismissals_citas_completas', 'finding_dismissals_citas_solo_en_prosa', 'finding_dismissals_citas_en_orden_canonico',
      'finding_dismissals_citas_no_vacias', 'finding_dismissals_doc_a_fkey', 'finding_dismissals_doc_b_fkey',
    ]);
    expect(reglas.every(t => t.includes(' · está · '))).toBe(true);
    expect(reglas[4]).toContain('FOREIGN KEY (doc_a) REFERENCES documents(id) ON DELETE CASCADE');
    expect(reglas[5]).toContain('FOREIGN KEY (doc_b) REFERENCES documents(id) ON DELETE CASCADE');
  });

  it('el paso 2: el rápido más reciente CORRE (ni el de estilo ni el de otra organización), y el exhaustivo viejo NO CORRIÓ', async () => {
    await sembrar({});
    expect(textos(await correr(), '3 · el paso 2 en producción')).toEqual([
      'el más reciente · 06/12/2026 23:00 (Madrid) · rápido · «NOR-10.docx» · hallazgos con citas: 3, con posición: 3 · lados: 6 · suma de los contadores: 6 · CORRE: los cinco contadores están y cuadran con lo guardado',
      '   ubicacion.citas_ubicadas: 2 · lados guardados en «ubicada»: 2',
      '   ubicacion.citas_fila_de_tabla: 1 · lados guardados en «fila_de_tabla»: 1',
      '   ubicacion.citas_no_encontradas: 1 · lados guardados en «no_encontrada»: 1',
      '   ubicacion.citas_vacias: 1 · lados guardados en «cita_vacia»: 1',
      '   ubicacion.citas_sin_texto: 1 · lados guardados en «sin_texto»: 1',
      'el exhaustivo más reciente (el worker) · 01/12/2026 11:00 (Madrid) · exhaustivo · «CLI-12.docx» · hallazgos con citas: 1, con posición: 0 · lados: 2 · suma de los contadores: — · NO CORRIÓ: sin ningún contador ubicacion.* (si es de antes del push, es lo esperado: lanza uno después)',
      '   ubicacion.citas_ubicadas: AUSENTE · lados guardados en «ubicada»: 0',
      '   ubicacion.citas_fila_de_tabla: AUSENTE · lados guardados en «fila_de_tabla»: 0',
      '   ubicacion.citas_no_encontradas: AUSENTE · lados guardados en «no_encontrada»: 0',
      '   ubicacion.citas_vacias: AUSENTE · lados guardados en «cita_vacia»: 0',
      '   ubicacion.citas_sin_texto: AUSENTE · lados guardados en «sin_texto»: 0',
    ]);
  });

  it('un contador que no es lo guardado: NO CUADRA, y la línea lo señala', async () => {
    await sembrar({ contadores: { ...Q_CONTADORES, 'ubicacion.citas_fila_de_tabla': 2 } });
    const t = textos(await correr(), '3 · el paso 2 en producción');
    expect(t[0]).toMatch(/suma de los contadores: 7 · ⚠️ NO CUADRA: los contadores no son lo guardado/);
    expect(t[2]).toBe('   ubicacion.citas_fila_de_tabla: 2 · lados guardados en «fila_de_tabla»: 1 · ⚠️ NO CUADRA');
  });

  it('falta uno de los cinco: ROTO', async () => {
    const { ['ubicacion.citas_vacias']: _fuera, ...cuatro } = Q_CONTADORES;
    await sembrar({ contadores: cuatro });
    expect(textos(await correr(), '3 · el paso 2 en producción')[0]).toMatch(/· ⚠️ ROTO: faltan 1 de los cinco contadores$/);
  });

  it('un hallazgo sin posición, con los contadores cuadrando con el resto: NO CUADRA igual', async () => {
    const sinPunto = { ...Q_ANALISIS, overlaps: [{ existingDocument: 'X', puntos: [{ citaNuevo: 'e', citaExistente: '' }] }] };
    await sembrar({ analysis: sinPunto, contadores: { ...Q_CONTADORES, 'ubicacion.citas_no_encontradas': 0, 'ubicacion.citas_vacias': 0 } });
    expect(textos(await correr(), '3 · el paso 2 en producción')[0])
      .toMatch(/hallazgos con citas: 3, con posición: 2 · lados: 6 · suma de los contadores: 4 · ⚠️ NO CUADRA/);
  });

  it('sin ningún exhaustivo, lo dice', async () => {
    await sembrar({});
    await db.exec(`DELETE FROM analysis_results WHERE analysis_type = 'exhaustive'`);
    expect(textos(await correr(), '3 · el paso 2 en producción')).toContain('el exhaustivo más reciente (el worker) · no hay ninguno en la organización');
  });
});
