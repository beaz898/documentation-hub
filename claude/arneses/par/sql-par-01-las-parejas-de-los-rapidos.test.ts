import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * EL ARNÉS DE SQL_PAR_01 (18/12/2026, arquitecto, 10:15, punto 4), en PGlite: por cada rápido con los contadores de las
 * parejas, las preparadas al lado de las filas escritas con su id. Escenas: coinciden, faltan, la preparación falló, uno
 * del 17/12, uno de otra organización, uno sin los contadores, un exhaustivo; el tope de 15; sin rápidos; dos pertenencias.
 */
const SQL = readFileSync('SQL_PAR_01_las_parejas_de_los_rapidos.sql', 'utf8');
const USUARIO = 'a9625e93-af2a-4416-a465-5c2fa2a25bdf';
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53', OTRA = '1e29fc25-21fb-42d7-82a4-605374fa4003';
const id = (n: number) => `a0000000-0000-0000-0000-${String(n).padStart(12, '0')}`;

let db: PGlite;

async function montar() {
  await db.exec(`
    DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;
    CREATE TABLE public.memberships (user_id uuid, org_id uuid);
    CREATE TABLE public.analysis_results (id uuid PRIMARY KEY, org_id text, created_at timestamptz, document_name text,
                                          analysis_type text, pipeline_counters jsonb);
    CREATE TABLE public.comparaciones_de_parejas (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), analysis_result_id uuid NOT NULL);
    INSERT INTO public.memberships VALUES ('${USUARIO}', '${ORG}');
  `);
}
async function analisis(n: number, o: { org?: string; hora: string; nombre: string; tipo?: string; c: Record<string, number> | null; filas?: number }) {
  await db.query('INSERT INTO public.analysis_results VALUES ($1, $2, $3, $4, $5, $6)',
    [id(n), o.org ?? ORG, o.hora, o.nombre, o.tipo ?? 'quick', o.c === null ? null : JSON.stringify(o.c)]);
  for (let i = 0; i < (o.filas ?? 0); i++) await db.query('INSERT INTO public.comparaciones_de_parejas (analysis_result_id) VALUES ($1)', [id(n)]);
}
const lineas = async () => (await db.query<{ linea: string }>(SQL)).rows.map(r => r.linea);
const nuevo = (preparadas: number, fallo = 0) => ({ 'parejas.preparadas': preparadas, 'parejas.sin_huella_del_prompt': 0, 'parejas.candidatos_sin_huella': 0, 'parejas.fallo_al_preparar': fallo });

beforeAll(async () => { db = new PGlite(); }, 120_000);
afterAll(async () => { await db.close(); });

describe('SQL_PAR_01', () => {
  it('cada rápido con las parejas, el más nuevo primero, con su veredicto; los demás no salen', async () => {
    await montar();
    await analisis(1, { hora: '2026-12-18T09:00:00Z', nombre: 'NOR-11.docx', c: nuevo(2), filas: 2 });
    await analisis(2, { hora: '2026-12-18T10:00:00Z', nombre: 'NOR-10.docx', c: nuevo(4), filas: 1 });
    await analisis(3, { hora: '2026-12-18T11:00:00Z', nombre: 'CLI-12.docx', c: nuevo(0, 1) });
    await analisis(4, { hora: '2026-12-17T18:00:00Z', nombre: 'NOR-11.docx', c: { 'parejas.escritas': 2, 'parejas.fallo_al_escribir': 0 } });
    await analisis(5, { hora: '2026-12-18T12:00:00Z', nombre: 'OTRA.docx', org: OTRA, c: nuevo(3), filas: 3 });
    await analisis(6, { hora: '2026-12-18T12:30:00Z', nombre: 'SIN.docx', c: { 'criba.fallo': 0 } });
    await analisis(7, { hora: '2026-12-18T12:40:00Z', nombre: 'EXH.docx', tipo: 'exhaustive', c: nuevo(1) });
    await analisis(8, { hora: '2026-12-18T12:50:00Z', nombre: 'NULO.docx', c: null });
    await analisis(9, { hora: '2026-12-18T13:00:00Z', nombre: 'RARO.docx', c: nuevo(1), filas: 2 });
    expect(await lineas()).toEqual([
      '5 rápidos con las parejas (los últimos 15 como mucho); el más nuevo primero',
      '18/12 14:00 · RARO.docx · preparadas 1, en la tabla 2: ⚠️ sobran 1 (no debería poder pasar)',
      '18/12 12:00 · CLI-12.docx · ⚠️ la preparación falló (PAREJAS_FALLO_AL_PREPARAR); en la tabla: 0',
      `18/12 11:00 · NOR-10.docx · preparadas 4, en la tabla 1: ⚠️ faltan 3 (PAREJAS_FALLO_AL_ESCRIBIR, análisis ${id(2)})`,
      '18/12 10:00 · NOR-11.docx · preparadas 2, en la tabla 2: coinciden',
      '17/12 19:00 · NOR-11.docx · del 17/12: se escribían antes de guardar, sin atar; no se cuentan',
    ]);
  });

  it('cero preparadas y cero filas coinciden', async () => {
    await montar();
    await analisis(1, { hora: '2026-12-18T09:00:00Z', nombre: 'X.docx', c: nuevo(0) });
    expect((await lineas())[1]).toBe('18/12 10:00 · X.docx · preparadas 0, en la tabla 0: coinciden');
  });

  it('como mucho los 15 últimos', async () => {
    await montar();
    for (let n = 1; n <= 17; n++) await analisis(n, { hora: `2026-12-18T${String(n).padStart(2, '0')}:00:00Z`, nombre: `D${n}.docx`, c: nuevo(1), filas: 1 });
    const l = await lineas();
    expect(l).toHaveLength(16);
    expect(l[0]).toBe('15 rápidos con las parejas (los últimos 15 como mucho); el más nuevo primero');
    expect(l[1]).toContain('D17.docx');
    expect(l[15]).toContain('D3.docx');
  });

  it('sin rápidos con las parejas lo dice', async () => {
    await montar();
    await analisis(1, { hora: '2026-12-18T09:00:00Z', nombre: 'X.docx', c: { 'criba.fallo': 0 } });
    expect(await lineas()).toEqual(['ningún rápido con los contadores de las parejas: ¿estaba encendida ANALYSIS_CRIBA_SOMBRA?']);
  });

  it('con dos pertenencias no lee nada', async () => {
    await montar();
    await db.exec(`INSERT INTO public.memberships VALUES ('${USUARIO}', '${OTRA}');`);
    await analisis(1, { hora: '2026-12-18T09:00:00Z', nombre: 'X.docx', c: nuevo(1), filas: 1 });
    expect(await lineas()).toEqual(['⚠️ el usuario tiene 2 pertenencias (tiene que ser una): no se lee nada']);
  });
});
