import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { REGIMENES_DE_HOY } from '@/lib/analysis/cola-de-parejas';
import { huellaDeLaPlantilla } from '@/lib/analysis/judge';
import { HAIKU_55_MODEL } from '@/lib/llm/modelos';
import { computeCostUsd } from '@/lib/observability/llm-pricing';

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
const analisis = (n: number, o: { de?: number | null; org?: string; hora?: string; tipo?: string; c?: Record<string, number> | null; a?: object; nombre?: string } = {}) =>
  db.query('INSERT INTO public.analysis_results VALUES ($1, $2, $3, $4, $5, $6, $7, $8)', [an(n), o.org ?? PILOTO, o.hora ?? ANTES,
    o.de === null ? null : doc(o.de ?? 1), o.tipo ?? 'quick', o.c ? JSON.stringify(o.c) : null, JSON.stringify(o.a ?? {}), o.nombre ?? 'x']);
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
      pipeline_counters jsonb, analysis jsonb, document_name text);
    CREATE TABLE public.usage_logs (created_at timestamptz, org_id text, endpoint text, latency_ms integer, user_query text);
    CREATE TABLE public.comparaciones_de_parejas (analysis_result_id uuid, org_id uuid, analizado_hash text, candidato_document_id uuid,
      candidato_hash text, candidato_generacion integer, lectura text, estado text, modelo_del_juez text, huella_de_la_plantilla text);
  `);
}, 120_000);

const UNO = (o: string, t = 0, m = 0, d = 0, n = 0, p = 0) =>
  `1 · ${o} · rápidos de la bandeja desde el 21/08: ${t} · MALOS: ${m} · DUDOSOS (techo): ${d} · no lo son: ${n} · posteriores al arreglo (control): ${p}`;
const DOS = (o: string, m = 0, d = 0, c = 0, um = 0, ud = 0) =>
  `2 · ${o} · parejas de los malos: ${m}, de los dudosos: ${d} · la cola las daría por comparadas: ${c} · DE UN TEXTO EN USO: ${um + ud} (malos ${um}, dudosos ${ud})`;
const SIETE = (cabeza = '0 · de 5: 0 (con segundos: 0) · vacías: 0', c = '— / — / —', s = '— / — / —') =>
  `7 · tandas del 28 y el 29/12: ${cabeza} · LAS DE 5, mínimo / mediana / máximo: ${c} céntimos de dólar · ${s} s`;
const OCHO = (resto = 'mediana — céntimos de dólar y — s · máximo — céntimos y — s · peor caso — s · pasarían de 120 s: 0 de 0') =>
  `8 · con tandas de 10 (ESTIMADO) · ${resto}`;
const TRES = (o: string, n = 0, k = 0) => `3 · ${o} · versiones en espera ahora: ${n} · atadas a un análisis malo o dudoso: ${k}`;

describe('SQL_COLA_07', () => {
  it('sólo lectura: una sola orden, ninguna palabra que escriba, y corre en una transacción de sólo lectura', async () => {
    const orden = SQL.replace(/--.*$/gm, '').trim();
    expect(orden).toMatch(/^WITH\b/);
    expect(orden.split(';').filter(x => x.trim())).toHaveLength(1);
    expect(orden).not.toMatch(/\b(INSERT|UPDATE|DELETE|ALTER|DROP|CREATE|TRUNCATE|MERGE|GRANT|REVOKE|COPY|CALL|DO|INTO)\b/i);
    await db.exec('BEGIN READ ONLY');
    try { expect(await lineas()).toHaveLength(8); } finally { await db.exec('ROLLBACK'); }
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
    expect(await lineas()).toEqual([UNO('ensayo'), UNO('piloto'), DOS('ensayo'), DOS('piloto'), TRES('ensayo'), TRES('piloto'), SIETE(), OCHO()]);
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

  // ── LAS TANDAS (31/12, 00:33, punto 3d)
  type P = { etapa?: string; modelo?: string; t?: [number, number, number, number]; en?: [number, number, number] };
  const peticion = ({ etapa = 'juez', modelo = HAIKU_55_MODEL, t = [0, 0, 0, 0], en = [0, 0, 0] }: P) => ({
    etapa, modelo, tokens: { entrada: t[0], salida: t[1], escrituraCache: t[2], lecturaCache: t[3] },
    comienzoMs: en[0], esperaMs: en[1], latenciaMs: en[2],
  });
  /** Una tanda del ensayo, a las 14:00 más `n` minutos del 28/12, con su fila de uso 5 s antes. */
  const tanda = async (n: number, o: { en?: number; ps?: P[]; ms?: number | null; org?: string; tipo?: string; hora?: string; cola?: boolean; fuera?: number; arbitro?: number; hace?: string; uso?: string } = {}) => {
    const hora = o.hora ?? `2026-12-28 14:${String(n).padStart(2, '0')}:00+01`;
    await analisis(n, { de: null, org: o.org ?? ENSAYO, tipo: o.tipo, hora, nombre: 'geranios', c: { 'arbitro.llamadas': o.arbitro ?? 0 }, a: {
      ...(o.cola === false ? {} : { cola: { enLaTanda: o.en ?? 5, comparadas: 10, conIndicios: 16 } }),
      llamadasAlModelo: { peticiones: (o.ps ?? []).map(peticion), fueraDelDetalle: o.fuera ? { peticiones: o.fuera } : null },
    } });
    if (o.ms !== null) await db.query("INSERT INTO public.usage_logs VALUES ($1::timestamptz - $2::interval, $3, $4, $5, $6)",
      [hora, o.hace ?? '5 seconds', o.org ?? ENSAYO, '/api/analyze-v2', o.ms ?? 20000, o.uso ?? 'geranios (rápido)']);
  };
  /** `c` céntimos con el juez de hoy, sólo de salida: 0,50 $ por millón. */
  const centimos = (c: number): [number, number, number, number] => [0, c * 20000, 0, 0];

  it('una tanda: el coste con los precios del código, los segundos de su fila y el juez de punta a punta', async () => {
    const ps: P[] = [
      { t: [30000, 40000, 10000, 22000], en: [1000, 500, 6000] }, { t: [0, 0, 0, 0], en: [1200, 300, 8700] },
      { etapa: 'verificador', modelo: 'claude-haiku-4-5-20251001', t: [3000, 400, 200, 100], en: [10300, 0, 2000] },
      { etapa: 'sintesis', modelo: 'claude-sonnet-4-6', t: [1000, 200, 100, 50], en: [12400, 0, 2000] },
    ];
    await tanda(1, { ps, ms: 21340, arbitro: 2 });
    const usd = (p: P) => computeCostUsd(p.modelo ?? HAIKU_55_MODEL, { inputTokens: p.t![0], outputTokens: p.t![1], cacheCreationTokens: p.t![2], cacheReadTokens: p.t![3] });
    const todo = (ps.reduce((s, p) => s + usd(p), 0) * 100).toFixed(2), juez = (usd(ps[0]) * 100).toFixed(2);
    expect([todo, juez]).toEqual(['3.61', '2.45']);
    expect((await lineas()).filter(l => l.startsWith('6 · '))).toEqual([
      '6 · tanda del 28/12 14:01 · 5 documentos · va por 10 de 16 · 3.61 céntimos de dólar (juez 2.45) · 21.3 s (juez 9.2 s) · árbitro, 2 llamadas',
    ]);
  }, 60_000);

  it('mínimo, mediana y máximo de las de 5; las otras se cuentan y no entran; con 10, otra ronda del juez', async () => {
    const con = (c: number, juezMs: number): P[] => [{ t: centimos(c), en: [0, 0, juezMs] }, { etapa: 'sintesis', t: centimos(1), en: [juezMs, 0, 1000] }];
    await tanda(1, { ps: con(1, 5000), ms: 10000 });
    await tanda(2, { ps: con(2, 50000), ms: 60000 });
    await tanda(3, { ps: con(7, 30000), ms: 95000 });
    await tanda(4, { ps: con(3, 6000), ms: 12000 });
    await tanda(5, { ps: con(50, 99000), ms: 119000, en: 1 });
    await tanda(6, { ps: [], ms: 100000, en: 0 });
    const l = await lineas();
    expect(l.filter(x => /^[78] · /.test(x))).toEqual([
      SIETE('6 · de 5: 4 (con segundos: 4) · vacías: 1', '2.00 / 3.50 / 8.00', '10.0 / 36.0 / 95.0'),
      // coste con 10: 3, 5, 15 y 7; segundos: 15, 110, 125 y 18
      OCHO('mediana 6.00 céntimos de dólar y 64.0 s · máximo 15.00 céntimos y 125.0 s · peor caso 145.0 s · pasarían de 120 s: 1 de 4'),
    ]);
    expect(l.find(x => x.includes('14:06'))).toBe('6 · tanda del 28/12 14:06 · 0 documentos · va por 10 de 16 · — céntimos de dólar (juez —) · 100.0 s (juez — s) · árbitro, 0 llamadas');
  }, 60_000);

  it('lo que no es una tanda del ensayo de esos días no sale', async () => {
    await tanda(1, { org: PILOTO }); await tanda(2, { tipo: 'exhaustive' }); await tanda(3, { cola: false });
    await tanda(4, { hora: '2026-12-27 23:59:00+01' }); await tanda(5, { hora: '2026-12-30 00:00:00+01' });
    expect((await lineas()).filter(l => /^[67] · /.test(l))).toEqual([SIETE()]);
    await tanda(6, { hora: '2026-12-28 00:00:00+01' }); await tanda(7, { hora: '2026-12-29 23:59:00+01' });
    expect((await lineas()).filter(l => l.startsWith('6 · '))).toHaveLength(2);
  }, 60_000);

  it('los segundos, sólo de su fila: la última de los 60 s anteriores y con su nombre; sin ella, una raya', async () => {
    const seg = async () => (await lineas()).filter(l => l.startsWith('6 · ')).map(l => l.match(/\) · (\S+) s \(/)?.[1]);
    await tanda(1, { ms: null }); await tanda(10, { hace: '61 seconds' }); await tanda(20, { uso: 'otro (rápido)' });
    await tanda(30, { hace: '-1 seconds' }); await tanda(40, { ms: 7000, hace: '50 seconds' });
    await db.query("INSERT INTO public.usage_logs VALUES ('2026-12-28 13:39:30+01'::timestamptz + interval '1 hour', $1, '/api/analyze-v2', 8000, 'geranios (rápido)'), ('2026-12-28 14:39:50+01', $1, '/api/ask', 9000, 'geranios (rápido)'), ('2026-12-28 14:39:55+01', $2, '/api/analyze-v2', 9500, 'geranios (rápido)')", [ENSAYO, PILOTO]);
    expect(await seg()).toEqual(['—', '—', '—', '—', '8.0']);
    expect((await lineas()).find(l => l.startsWith('7 · '))).toContain('de 5: 5 (con segundos: 1)');
  }, 60_000);

  it('una petición sin precio o fuera del detalle se dice', async () => {
    await tanda(1, { ps: [{ modelo: 'otro', t: centimos(1) }, { t: centimos(1) }], fuera: 3 });
    expect((await lineas()).find(l => l.startsWith('6 · '))).toMatch(/· 1\.00 céntimos .* · ⚠️ 4 peticiones sin precio: el coste se queda corto$/);
  }, 60_000);
});
