import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { computeCostUsd } from '@/lib/observability/llm-pricing';

/**
 * EL ARNÉS DE SQL_CRB_02_el_gasto_por_etapa.sql (17/12/2026), en PGlite. Dos rápidos con registro dentro de la ventana,
 * con cifras que se calculan a mano; y lo que no tiene que contar: un rápido de hace 20 días, un exhaustivo, otra
 * organización. Un rápido sin registro cuenta en el control 2 y en nada más. Y la tabla de precios, contra el código.
 */
const USUARIO = 'a9625e93-af2a-4416-a465-5c2fa2a25bdf';
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const OTRA = '99999999-9999-9999-9999-999999999999';
const H45 = 'claude-haiku-4-5-20251001', H55 = 'claude-haiku-5-5';
const SQL = readFileSync('SQL_CRB_02_el_gasto_por_etapa.sql', 'utf8');
type Fila = { bloque: string; o1: number; texto: string };
type P = { etapa: string; modelo: string; te: number; ts: number; lat: number; com: number; vuelta?: number; resultado?: string; parada?: string };
const pet = (p: P, n: number) => ({ n, etapa: p.etapa, modelo: p.modelo, vuelta: p.vuelta ?? 1, intento: 1, resultado: p.resultado ?? 'ok',
  latenciaMs: p.lat, esperaMs: 0, comienzoMs: p.com, tokens: { entrada: p.te, salida: p.ts, escrituraCache: 0, lecturaCache: 0 },
  ...(p.parada ? { motivoDeParada: p.parada } : {}) });
const reg = (ps: P[]) => ({ peticiones: ps.map(pet), sinEtapa: 0, fueraDelDetalle: null });

// Análisis 1: rerank 1000/100 en H45 = 0,0015 $; juez 20000/3000 en H55 = 0,0035 $ (cortado); juez vuelta 2 100/10 = 0,000015 $.
const UNO: P[] = [
  { etapa: 'rerank', modelo: H45, te: 1000, ts: 100, lat: 1000, com: 0 },
  { etapa: 'juez', modelo: H55, te: 20000, ts: 3000, lat: 20000, com: 1000, parada: 'max_tokens' },
  { etapa: 'juez', modelo: H55, te: 100, ts: 10, lat: 500, com: 21000, vuelta: 2 },
];
// Análisis 2: rerank fallido (0 tokens); juez 10000/1000 en H55 = 0,0015 $; síntesis 1000/200 en H45 = 0,002 $.
const DOS: P[] = [
  { etapa: 'rerank', modelo: H45, te: 0, ts: 0, lat: 300, com: 0, resultado: 'http' },
  { etapa: 'juez', modelo: H55, te: 10000, ts: 1000, lat: 10000, com: 300 },
  { etapa: 'sintesis', modelo: H45, te: 1000, ts: 200, lat: 2000, com: 10300 },
];

let db: PGlite;
let filas: Fila[] = [];
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`CREATE TABLE organizations (id uuid, name text); CREATE TABLE memberships (user_id uuid, org_id uuid);
    CREATE TABLE analysis_results (id uuid DEFAULT gen_random_uuid(), org_id text, created_at timestamptz, analysis_type text, analysis jsonb);`);
  await db.query(`INSERT INTO organizations VALUES ($1, 'Mi workspace')`, [ORG]);
  await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  const hace = (dias: number) => new Date(Date.now() - dias * 86_400_000).toISOString();
  const an = (org: string, cuando: string, tipo: string, analysis: object) =>
    db.query('INSERT INTO analysis_results (org_id, created_at, analysis_type, analysis) VALUES ($1,$2,$3,$4)', [org, cuando, tipo, JSON.stringify(analysis)]);
  await an(ORG, hace(2), 'quick', { llamadasAlModelo: reg(UNO), limitesDeLongitud: [{ stage: 'judge' }] });
  await an(ORG, hace(1), 'quick', { llamadasAlModelo: reg(DOS), stageFailures: [{ stage: 'rerank', detail: 'x' }] });
  await an(ORG, hace(1), 'quick', { discrepancies: [] });                                    // sin registro
  await an(ORG, hace(20), 'quick', { llamadasAlModelo: reg(UNO), stageFailures: [{ stage: 'judge' }] });   // fuera de la ventana
  await an(ORG, hace(1), 'exhaustive', { llamadasAlModelo: reg(UNO) });                     // exhaustivo
  await an(OTRA, hace(1), 'quick', { llamadasAlModelo: reg([{ ...UNO[0], modelo: 'raro' }]) }); // otra organización
  filas = (await db.query<Fila>(SQL)).rows;
}, 120_000);
afterAll(async () => { await db.close(); });
const bloque = (b: string) => filas.filter(x => x.bloque === b).map(x => x.texto);

describe('SQL_CRB_02, el gasto por etapa', () => {
  it('la tabla de precios del SQL es la de lib/observability/llm-pricing.ts', () => {
    const precios = [...SQL.matchAll(/\('(claude-[^']+)',\s*([\d.]+),\s*([\d.]+),\s*([\d.]+),\s*([\d.]+)\)/g)];
    expect(precios.length).toBe(3);
    for (const [, modelo, e, s, w, r] of precios) {
      const uno = (k: 'inputTokens' | 'outputTokens' | 'cacheCreationTokens' | 'cacheReadTokens') =>
        computeCostUsd(modelo, { inputTokens: 0, outputTokens: 0, cacheCreationTokens: 0, cacheReadTokens: 0, [k]: 1_000_000 });
      expect([uno('inputTokens'), uno('outputTokens'), uno('cacheCreationTokens'), uno('cacheReadTokens')], modelo).toEqual([+e, +s, +w, +r]);
    }
  });

  it('los controles: todo con precio, un rápido sin registro, nada fuera del detalle', () => {
    expect(bloque('0 · control')).toEqual([
      'peticiones con un modelo sin precio: 0 · OK',
      'rápidos sin registro por llamada: 1 de 3 (no entran en los bloques 1 y 2)',
      'rápidos con peticiones fuera del detalle (más de 200): 0 · OK',
    ]);
  });

  it('el titular: 3 rápidos, 2 con registro, 6 peticiones; 0,0085 $; por análisis 0,005015 y 0,0035 $', () => {
    // coste: 0,0015 + 0,0035 + 0,000015 = 0,005015 ; 0 + 0,0015 + 0,002 = 0,0035 → total 0,008515 ; mediana 0,00425750
    // duración: 21000 + 500 = 21,5 s ; 10300 + 2000 = 12,3 s → mediana 16,9 s
    expect(bloque('1 · titular')).toEqual([
      'rápidos en la ventana: 3 · con registro: 2 · peticiones: 6 · coste total 0.0085 $ · por análisis: mediana 0.0043 $, máximo 0.0050 $ · duración de las llamadas por análisis: mediana 16.9 s, máximo 21.5 s']);
  });

  it('por etapa, de más cara a más barata, con fallos, repeticiones y cortes', () => {
    expect(bloque('2 · por etapa')).toEqual([
      // juez: 0,0035 + 0,000015 + 0,0015 = 0,005015 → 58,9 % de 0,008515
      'juez · 3 peticiones en 2 análisis · entrada 30100 (caché escrita 0, leída 0) · salida 4010 · coste 0.0050 $ (58.9 %) · latencia por petición: mediana 10000 ms, máximo 20000 ms · fallidas 0 · repetidas por JSON 1 · cortadas por max_tokens 1 · modelos: claude-haiku-5-5',
      'sintesis · 1 peticiones en 1 análisis · entrada 1000 (caché escrita 0, leída 0) · salida 200 · coste 0.0020 $ (23.5 %) · latencia por petición: mediana 2000 ms, máximo 2000 ms · fallidas 0 · repetidas por JSON 0 · cortadas por max_tokens 0 · modelos: claude-haiku-4-5-20251001',
      'rerank · 2 peticiones en 2 análisis · entrada 1000 (caché escrita 0, leída 0) · salida 100 · coste 0.0015 $ (17.6 %) · latencia por petición: mediana 300 ms, máximo 1000 ms · fallidas 1 · repetidas por JSON 0 · cortadas por max_tokens 0 · modelos: claude-haiku-4-5-20251001',
    ]);
  });

  it('caídas y límites: sólo los de la ventana', () => {
    expect(bloque('3 · caídas y límites')).toEqual(['cayó · rerank · 1 veces en 1 análisis', 'límite de longitud · judge · 1 veces en 1 análisis']);
  });
});
