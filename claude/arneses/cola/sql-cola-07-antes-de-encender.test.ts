import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { REGIMENES_DE_HOY } from '@/lib/analysis/cola-de-parejas';
import { huellaDeLaPlantilla } from '@/lib/analysis/judge';
import { HAIKU_55_MODEL } from '@/lib/llm/modelos';

/** EL ARNÉS DE SQL_COLA_07 (31/12/2026), en PGlite: los rápidos de versiones en espera anteriores al arreglo y sus parejas. */
const SQL = readFileSync('SQL_COLA_07_antes_de_encender_la_cola.sql', 'utf8');
const PILOTO = '68bf28c3-8352-4052-8eb4-3a7e31b74b53', ENSAYO = '1e29fc25-21fb-42d7-82a4-605374fa4003';
const OTRA = 'a9625e93-0000-4000-8000-000000000000';
const doc = (n: number) => `d0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const an = (n: number) => `a0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const HOY = '19e651294d5e8f47';
const ANTES = '2026-12-22 12:00:00+01', DESPUES = '2026-12-28 12:00:00+01';
const MARCA = { 'portero.version_cambiada': 0 };

let db: PGlite;
const lineas = async () => (await db.query<{ linea: string }>(SQL)).rows.map(r => r.linea);
const linea = async (n: number, org = 'piloto') => (await lineas()).filter(l => l.startsWith(`${n} · ${org} · `));

const documento = (n: number, o: { org?: string; hash?: string | null; gen?: number | null; nube?: string | null } = {}) =>
  db.query('INSERT INTO public.documents VALUES ($1, $2, $3, $4, $5)',
    [doc(n), o.org ?? PILOTO, o.hash === undefined ? `h${n}` : o.hash, o.gen === undefined ? 1 : o.gen, o.nube === undefined ? 'f' : o.nube]);
const espera = (n: number, hash: string, analisis: number | null = null, org = PILOTO) =>
  db.query('INSERT INTO public.document_staged VALUES ($1, $2, $3, $4)', [doc(n), org, hash, analisis === null ? null : an(analisis)]);
const analisis = (n: number, o: { de?: number | null; org?: string; hora?: string; tipo?: string; c?: Record<string, number> | null; a?: object } = {}) =>
  db.query('INSERT INTO public.analysis_results VALUES ($1, $2, $3, $4, $5, $6, $7)', [an(n), o.org ?? PILOTO, o.hora ?? ANTES,
    o.de === null ? null : doc(o.de ?? 1), o.tipo ?? 'quick', o.c ? JSON.stringify(o.c) : null, JSON.stringify(o.a ?? {})]);
type Pareja = { org?: string; texto?: string; hash?: string | null; gen?: number | null; lectura?: string; estado?: string; juez?: string; plantilla?: string | null };
/** Por defecto, una que la cola contaría: contra el documento 9, del texto en espera `nuevo`. */
const pareja = (analisisN: number, o: Pareja = {}) =>
  db.query('INSERT INTO public.comparaciones_de_parejas VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)', [
    an(analisisN), o.org ?? PILOTO, o.texto ?? 'nuevo', doc(9), o.hash === undefined ? 'h9' : o.hash, o.gen === undefined ? 1 : o.gen,
    o.lectura ?? 'pareja_entera', o.estado ?? 'leida', o.juez ?? HAIKU_55_MODEL, o.plantilla === undefined ? HOY : o.plantilla]);

beforeAll(async () => { db = new PGlite(); await db.waitReady; }, 120_000);
afterAll(async () => { await db.close(); });
beforeEach(async () => {
  await db.exec(`
    DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;
    CREATE TABLE public.documents (id uuid PRIMARY KEY, org_id text, content_hash text, active_generation integer, provider_file_id text);
    CREATE TABLE public.document_staged (document_id uuid PRIMARY KEY, org_id text, content_hash text, analysis_result_id uuid);
    CREATE TABLE public.analysis_results (id uuid PRIMARY KEY, org_id text, created_at timestamptz, document_id uuid, analysis_type text,
      pipeline_counters jsonb, analysis jsonb);
    CREATE TABLE public.comparaciones_de_parejas (analysis_result_id uuid, org_id uuid, analizado_hash text, candidato_document_id uuid,
      candidato_hash text, candidato_generacion integer, lectura text, estado text, modelo_del_juez text, huella_de_la_plantilla text);
  `);
}, 120_000);

const UNO = (o: string, t = 0, m = 0, d = 0, n = 0, p = 0) =>
  `1 · ${o} · rápidos de la bandeja desde el 21/08: ${t} · MALOS: ${m} · DUDOSOS (techo): ${d} · no lo son: ${n} · posteriores al arreglo (control): ${p}`;
const DOS = (o: string, m = 0, d = 0, c = 0, um = 0, ud = 0) =>
  `2 · ${o} · parejas de los malos: ${m}, de los dudosos: ${d} · la cola las daría por comparadas: ${c} · DE UN TEXTO EN USO: ${um + ud} (malos ${um}, dudosos ${ud})`;
const TRES = (o: string, n = 0, k = 0) => `3 · ${o} · versiones en espera ahora: ${n} · atadas a un análisis malo o dudoso: ${k}`;

describe('SQL_COLA_07', () => {
  it('sólo lectura: una sola orden, ninguna palabra que escriba, y corre en una transacción de sólo lectura', async () => {
    const orden = SQL.replace(/--.*$/gm, '').trim();
    expect(orden).toMatch(/^WITH\b/);
    expect(orden.split(';').filter(x => x.trim())).toHaveLength(1);
    expect(orden).not.toMatch(/\b(INSERT|UPDATE|DELETE|ALTER|DROP|CREATE|TRUNCATE|MERGE|GRANT|REVOKE|COPY|CALL|DO|INTO)\b/i);
    await db.exec('BEGIN READ ONLY');
    try { expect(await lineas()).toHaveLength(6); } finally { await db.exec('ROLLBACK'); }
  }, 60_000);

  it('el juez, la plantilla y los regímenes son los del código de hoy', () => {
    expect(huellaDeLaPlantilla()).toBe(HOY);
    expect(SQL).toContain(`'${HOY}'::text AS plantilla, '${HAIKU_55_MODEL}'::text AS juez`);
    expect(SQL).toContain(`cp.lectura IN (${REGIMENES_DE_HOY.map(r => `'${r}'`).join(', ')})`);
  });

  it('sin nada, todo a cero; lo de otra organización, lo del chat, lo que no es rápido y lo anterior al fallo no cuentan', async () => {
    await documento(1, { org: OTRA });
    await espera(1, 'nuevo', null, OTRA);
    await analisis(1, { org: OTRA, c: MARCA, a: { criba: { topK: 25, documentosConIndicios: 3 } } });
    await pareja(1, { org: OTRA });
    await analisis(2, { de: null });
    await analisis(3, { tipo: 'exhaustive', c: MARCA, a: { criba: { topK: 25, documentosConIndicios: 3 } } });
    await analisis(4, { hora: '2026-08-20 23:59:00+02' });
    expect(await lineas()).toEqual([UNO('ensayo'), UNO('piloto'), DOS('ensayo'), DOS('piloto'), TRES('ensayo'), TRES('piloto')]);
  }, 60_000);

  it('los cuatro montones: las marcas mandan sobre la fecha, y sin ellas, cada motivo', async () => {
    await documento(1, { hash: 'activo', gen: 2 });
    await documento(2, { nube: null, gen: 2 });
    await documento(3, { nube: '', gen: 2 });
    await documento(4, { hash: 'igual' });
    await documento(5, { hash: 'igual', gen: 2 });
    await documento(6, { hash: 'activo' });
    await documento(7, { hash: 'igual', gen: null });
    await analisis(1, { c: MARCA, hora: DESPUES });                                              // malo, aunque la hora sea posterior
    await analisis(2, { c: { ...MARCA, 'trozos.de_la_version_en_espera': 1 } });                 // posterior, aunque la hora sea anterior
    await analisis(3, { c: { ...MARCA, 'trozos.del_texto_recibido': 1 } });                      // posterior
    await analisis(4, { hora: DESPUES });                                                        // no: después del arreglo
    await analisis(5, { de: 2 });                                                                // no: subido a mano
    await analisis(6, { de: 3 });                                                                // no: subido a mano
    for (const [a, d, t] of [[7, 4, 'igual'], [8, 5, 'igual'], [9, 6, 'otro'], [10, 7, 'igual']] as const) {
      await analisis(a, { de: d }); await pareja(a, { texto: t, plantilla: null });              // no, dudoso, dudoso, no
    }
    await analisis(11);                                                                          // dudoso: sin parejas no se sabe
    await analisis(12, { de: 8 });                                                               // dudoso: el documento ya no está
    expect(await linea(1)).toEqual([UNO('piloto', 12, 1, 4, 5, 2)]);
    expect(await linea(1, 'ensayo')).toEqual([UNO('ensayo')]);
  }, 60_000);

  it('las parejas que deciden: las que la cola daría por comparadas y son de un texto en uso, en espera o activo', async () => {
    await documento(1, { hash: 'activo', gen: 2 }); await documento(9, { nube: null });
    await espera(1, 'nuevo', 1);
    await analisis(1, { c: MARCA }); await pareja(1); await pareja(1, { lectura: 'corte_honesto', estado: 'cortada' });
    await analisis(2); await pareja(2, { texto: 'activo' }); await pareja(2, { texto: 'activo', plantilla: null });
    await analisis(3); await pareja(3, { texto: 'de nadie' });
    await analisis(4, { c: { ...MARCA, 'trozos.de_la_version_en_espera': 1 } }); await pareja(4);
    expect((await lineas()).filter(l => /^[234] · piloto/.test(l))).toEqual([
      DOS('piloto', 2, 3, 4, 2, 1), TRES('piloto', 1, 1),
      `4 · piloto · 22/12 12:00 · análisis ${an(1)} · documento ${doc(1)} · malo · parejas 2, daría por comparadas 2, de un texto en uso 2`,
      `4 · piloto · 22/12 12:00 · análisis ${an(2)} · documento ${doc(1)} · dudoso · parejas 2, daría por comparadas 1, de un texto en uso 1`,
      `4 · piloto · 22/12 12:00 · análisis ${an(3)} · documento ${doc(1)} · dudoso · parejas 1, daría por comparadas 1, de un texto en uso 0`,
    ]);
  }, 60_000);

  it.each<[string, Pareja]>([
    ['otra plantilla', { plantilla: '0000000000000000' }], ['sin plantilla', { plantilla: null }], ['otro juez', { juez: 'otro' }],
    ['fallida', { estado: 'fallida' }], ['la tijera vieja', { lectura: 'tijera_vieja' }],
    ['el candidato ha cambiado', { hash: 'viejo' }], ['el candidato tenía huella y la fila no', { hash: null }],
  ])('no la cuenta la cola: %s', async (_n, o) => {
    await documento(1); await documento(9); await espera(1, 'nuevo');
    await analisis(1, { c: MARCA }); await pareja(1, o);
    expect(await linea(2)).toEqual([DOS('piloto', 1)]);
    expect(await linea(4)).toEqual([]);
  }, 60_000);

  it('un candidato sin huella se reconoce por su generación', async () => {
    await documento(1); await documento(9, { hash: null, gen: 3 }); await espera(1, 'nuevo');
    await analisis(1, { c: MARCA });
    await pareja(1, { hash: null, gen: 3 }); await pareja(1, { hash: null, gen: 2 });
    expect(await linea(2)).toEqual([DOS('piloto', 2, 0, 1, 1)]);
  }, 60_000);

  it('un texto en uso en la otra organización no lo está en ésta', async () => {
    await documento(1); await documento(9);
    await documento(2, { org: ENSAYO, hash: 'nuevo' }); await espera(2, 'nuevo', null, ENSAYO);
    await analisis(1, { c: MARCA }); await pareja(1);
    expect(await linea(2)).toEqual([DOS('piloto', 1, 0, 1)]);
    expect(await linea(3, 'ensayo')).toEqual([TRES('ensayo', 1)]);
  }, 60_000);

  it('una versión en espera atada a un análisis bueno, o a ninguno, no se señala', async () => {
    await documento(1); await documento(2);
    await analisis(1, { c: { 'trozos.de_la_version_en_espera': 1 } });
    await espera(1, 'nuevo', 1); await espera(2, 'otro');
    expect(await linea(3)).toEqual([TRES('piloto', 2)]);
  }, 60_000);

  it('los documentos con indicios, por topK y también los del chat; sin criba no salen', async () => {
    const criba = (topK: number, m: number, corpus: number | null) => ({ criba: { topK, documentosConIndicios: m, documentosEnElCorpus: corpus } });
    await analisis(1, { de: null, a: criba(25, 10, 45) }); await analisis(2, { a: criba(25, 13, 44) });
    await analisis(3, { de: null, a: criba(100, 30, null) }); await analisis(4);
    await analisis(5, { org: ENSAYO, de: null, a: criba(100, 15, 17) });
    expect((await lineas()).filter(l => l.startsWith('5 · '))).toEqual([
      '5 · ensayo · topK 100: 1 rápidos · documentos con indicios, de 15 a 15, media 15.0 · corpus, de 17 a 17',
      '5 · piloto · topK 25: 2 rápidos · documentos con indicios, de 10 a 13, media 11.5 · corpus, de 44 a 45',
      '5 · piloto · topK 100: 1 rápidos · documentos con indicios, de 30 a 30, media 30.0 · corpus, de — a —',
    ]);
  }, 60_000);
});
