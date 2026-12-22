import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { computeCostUsd } from '@/lib/observability/llm-pricing';

/**
 * EL ARNÉS DE SQL_COLA_02 (22/12/2026, arquitecto 13:40, punto 4), en PGlite: la búsqueda honda medida por la subida
 * del chat. Escenas: los documentos (16 y no 16, sin huella, en la nube); la medida entera, la del 21/12 con 25 y las de
 * 50 y 100 como se predijeron, con sus segundos y su coste calculados a mano; cada aviso; lo que no es de esta subida no
 * sale (otra organización, con documento, exhaustivo, otro texto, una fila de uso de otro nombre o de hace más de 60 s);
 * la línea de 4c; dos pertenencias. Y la tabla de precios, contra la del código.
 */
const SQL = readFileSync('SQL_COLA_02_la_busqueda_honda.sql', 'utf8');
const USUARIO = 'b109fa08-c443-46e0-b5a1-eb8f784a6b26';
const ORG = '1e29fc25-21fb-42d7-82a4-605374fa4003', OTRA = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const H11 = '1'.repeat(64), H10 = '0'.repeat(64), HOTRO = 'f'.repeat(64);
const H45 = 'claude-haiku-4-5-20251001', H55 = 'claude-haiku-5-5';

// NOR-110 está para la guarda del dígito: no es NOR-11. Con él, 16.
const PREFIJOS = ['NOR-11', 'NOR-10', 'CLI-13', 'CLI-12', 'OPE-17', 'CLI-21', 'CLI-01', 'OPE-18', 'FIN-01', 'RRHH-10',
  'RRHH-09', 'OPE-16', 'RRHH-05', 'OPE-01', 'WEB-01', 'NOR-110'];
const idDe = (prefijo: string) => `d0000000-0000-0000-0000-${String(PREFIJOS.indexOf(prefijo) + 1).padStart(12, '0')}`;
const idAn = (n: number) => `a0000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const hashDe = (p: string) => (p === 'NOR-11' ? H11 : p === 'NOR-10' ? H10 : p.replace(/[^0-9]/g, '').padStart(64, 'a'));

let db: PGlite;

async function montar(o: { sinWeb01?: boolean; nube11?: boolean; sinHash10?: boolean; dosPertenencias?: boolean } = {}) {
  await db.exec(`
    DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;
    CREATE TABLE public.memberships (user_id uuid, org_id uuid);
    CREATE TABLE public.documents (id uuid PRIMARY KEY, org_id text, name text, analysis_status text, content_hash text,
                                   provider_file_id text);
    CREATE TABLE public.analysis_results (id uuid PRIMARY KEY, org_id text, created_at timestamptz, document_id uuid,
                                          document_name text, analysis_type text, analysis jsonb, pipeline_counters jsonb);
    CREATE TABLE public.usage_logs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), created_at timestamptz, org_id text,
                                    endpoint text, latency_ms integer, user_query text);
    INSERT INTO public.memberships VALUES ('${USUARIO}', '${ORG}');
  `);
  if (o.dosPertenencias) await db.query('INSERT INTO public.memberships VALUES ($1, $2)', [USUARIO, OTRA]);
  for (const p of PREFIJOS) {
    if (p === 'WEB-01' && o.sinWeb01) continue;
    await db.query('INSERT INTO public.documents VALUES ($1, $2, $3, $4, $5, $6)', [
      idDe(p), ORG, `${p} Documento.docx`, 'analizado', p === 'NOR-10' && o.sinHash10 ? null : hashDe(p),
      p === 'NOR-11' && o.nube11 ? 'drive-123' : null,
    ]);
  }
  // Un documento de otra organización con el mismo nombre no cuenta.
  await db.query('INSERT INTO public.documents VALUES ($1, $2, $3, $4, $5, $6)',
    ['d0000000-0000-0000-0000-000000000098', OTRA, 'NOR-11 Documento.docx', 'analizado', H11, null]);
}

interface Peticion { modelo: string; entrada?: number; salida?: number; escritura?: number; lectura?: number }
async function analisis(n: number, o: {
  hora: string; doc?: 'NOR-11' | 'NOR-10'; hash?: string; org?: string; documento?: string | null; tipo?: string;
  duplicado?: boolean; termometro?: null | { topK: number | null; ms?: number | null; propios?: number; motivo?: string };
  m?: number | null; cola?: { m: number; n: number; x: number }; peticiones?: Peticion[]; fuera?: number;
  uso?: null | { ms: number; antes?: number; nombre?: string; endpoint?: string; org?: string };
}) {
  const doc = o.doc ?? 'NOR-11';
  const nombre = `${doc} Documento.docx`;
  const a: Record<string, unknown> = { huellaDelAnalizado: o.hash ?? hashDe(doc), isDuplicate: o.duplicado ?? false };
  if (o.termometro !== undefined && o.termometro !== null) {
    a.termometro = { topK: o.termometro.topK, ms_busqueda: o.termometro.ms ?? null, motivo: o.termometro.motivo ?? null,
      denominadores: o.termometro.propios === undefined ? null : { propios_excluidos: o.termometro.propios } };
  }
  if (o.m !== undefined && o.m !== null) a.criba = { version: 2, documentosConIndicios: o.m };
  if (o.cola) a.cola = { conIndicios: o.cola.m, comparadas: o.cola.n, sinCandidato: o.cola.x };
  if (o.peticiones || o.fuera) {
    a.llamadasAlModelo = {
      peticiones: (o.peticiones ?? []).map((p, i) => ({ n: i + 1, modelo: p.modelo,
        tokens: { entrada: p.entrada ?? 0, salida: p.salida ?? 0, escrituraCache: p.escritura ?? 0, lecturaCache: p.lectura ?? 0 } })),
      sinEtapa: 0,
      fueraDelDetalle: o.fuera ? { peticiones: o.fuera, tokens: { entrada: 9, salida: 9, escrituraCache: 0, lecturaCache: 0 }, latenciaMs: 1, esperaMs: 0 } : null,
    };
  }
  await db.query('INSERT INTO public.analysis_results VALUES ($1, $2, $3, $4, $5, $6, $7, $8)', [
    idAn(n), o.org ?? ORG, o.hora, o.documento ?? null, nombre, o.tipo ?? 'quick', JSON.stringify(a), null,
  ]);
  if (o.uso) {
    const cuando = new Date(new Date(o.hora).getTime() - (o.uso.antes ?? 2) * 1000).toISOString();
    await db.query('INSERT INTO public.usage_logs (created_at, org_id, endpoint, latency_ms, user_query) VALUES ($1, $2, $3, $4, $5)',
      [cuando, o.uso.org ?? o.org ?? ORG, o.uso.endpoint ?? '/api/analyze-v2', o.uso.ms, `${o.uso.nombre ?? nombre} (rápido)`]);
  }
}
const lineas = async () => (await db.query<{ linea: string }>(SQL)).rows.map(r => r.linea);
const CABECERA = 'la búsqueda honda: NOR-11 y NOR-10, la subida del chat; el más antiguo primero';
const DOCS16 = 'LOS DOCUMENTOS DE LA ORGANIZACIÓN: 16 (los 16 del ensayo del banco)';
const filaDoc = (p: string) => `   ${p} Documento.docx · analizado · ${hashDe(p)}`;
const ordenados = [...PREFIJOS].sort((x, y) => (`${x} Documento.docx` < `${y} Documento.docx` ? -1 : 1));
const antes = (doc: string, rapidos: number) =>
  `${doc} · el del corpus se llama «${doc} Documento.docx» (sube el fichero con ESE nombre) · en el corpus · sin original en la nube · rápidos de la subida del chat con este texto: ${rapidos}`;
const sinCola4c = (total: number, conX: number) =>
  `4c · rápidos de la organización con la cola: ${total} · con la tanda siguiente sin candidato (sinCandidato > 0): ${conX}`;
const docs = async () => (await lineas()).filter(l => l.startsWith('   ') && l.includes('Documento.docx'));
const delAnalisis = async () => (await lineas()).filter(l => /^NOR-1[01] · \d\d\/12/.test(l));

beforeAll(async () => { db = new PGlite(); }, 120_000);
afterAll(async () => { await db.close(); });

describe('SQL_COLA_02', () => {
  it('la tabla de precios del SQL es la de lib/observability/llm-pricing.ts', () => {
    const filas = [...SQL.matchAll(/\('(claude-[^']+)',\s*([\d.]+),\s*([\d.]+),\s*([\d.]+),\s*([\d.]+)\)/g)];
    expect(filas.length).toBe(3);
    for (const [, modelo, e, s, w, r] of filas) {
      const uno = (k: 'inputTokens' | 'outputTokens' | 'cacheCreationTokens' | 'cacheReadTokens') =>
        computeCostUsd(modelo, { inputTokens: 0, outputTokens: 0, cacheCreationTokens: 0, cacheReadTokens: 0, [k]: 1_000_000 });
      expect([uno('inputTokens'), uno('outputTokens'), uno('cacheCreationTokens'), uno('cacheReadTokens')], modelo).toEqual([+e, +s, +w, +r]);
    }
  });

  it('antes de medir: los 16 documentos con su huella, en orden, y nada todavía', async () => {
    await montar();
    expect(await lineas()).toEqual([
      CABECERA, DOCS16, ...ordenados.map(filaDoc),
      antes('NOR-11', 0), antes('NOR-10', 0),
      sinCola4c(0, 0),
    ]);
  }, 60_000);

  it('la medida entera: el 21/12 con 25 y la cola; 50 y 100 como se predijeron; segundos y coste a mano', async () => {
    await montar();
    // NOR-11: la entrada (duplicado), un rápido del 21/12 con la cola y 25, y los dos de hoy.
    await analisis(1, { hora: '2026-12-21T16:00:00Z', duplicado: true, termometro: { topK: null, motivo: 'duplicado_exacto' }, uso: { ms: 1300 } });
    // 100.000 de entrada y 10.000 de salida con Haiku 4.5: 0,10 + 0,05 = 0,15 $.
    await analisis(2, { hora: '2026-12-21T16:05:00Z', termometro: { topK: 25, propios: 7 }, m: 10, cola: { m: 10, n: 5, x: 0 },
      peticiones: [{ modelo: H45, entrada: 100_000, salida: 10_000 }], uso: { ms: 24_512 } });
    // Haiku 5.5: 1.000.000 de entrada (0,10), 200.000 de salida (0,10), 800.000 escritos (0,10), 1.000.000 leídos (0,01) = 0,31 $; y Haiku 4.5, 0,05.
    await analisis(3, { hora: '2026-12-22T15:00:00Z', termometro: { topK: 50, ms: 412, propios: 0 }, m: 13,
      peticiones: [{ modelo: H55, entrada: 1_000_000, salida: 200_000, escritura: 800_000, lectura: 1_000_000 }, { modelo: H45, salida: 10_000 }],
      uso: { ms: 30_049 } });
    await analisis(4, { hora: '2026-12-22T15:10:00Z', termometro: { topK: 100, ms: 803, propios: 0 }, m: 13, uso: { ms: 9_950, antes: 59 } });
    // NOR-10: los dos de hoy.
    await analisis(5, { hora: '2026-12-22T15:20:00Z', doc: 'NOR-10', termometro: { topK: 50, ms: 390, propios: 0 }, m: 14, uso: { ms: 71_800 } });
    await analisis(6, { hora: '2026-12-22T15:30:00Z', doc: 'NOR-10', termometro: { topK: 100, ms: 951, propios: 0 }, m: 15, uso: { ms: 5_000 } });
    // Una fila de uso anterior dentro de la ventana (la de 50 s antes): manda la ÚLTIMA.
    await db.query('INSERT INTO public.usage_logs (created_at, org_id, endpoint, latency_ms, user_query) VALUES ($1, $2, $3, $4, $5)',
      ['2026-12-22T15:29:10Z', ORG, '/api/analyze-v2', 99_999, 'NOR-10 Documento.docx (rápido)']);
    expect(await lineas()).toEqual([
      CABECERA, DOCS16, ...ordenados.map(filaDoc),
      antes('NOR-11', 4),
      'NOR-11 · 21/12 17:00:00 · duplicado exacto: no busca (la entrada) · sin cola · segundos 1,3 · coste 0,0000 $ en 0 peticiones',
      'NOR-11 · 21/12 17:05:00 · topK 25 (apagado) · búsqueda — (anterior al 22/12) · propios excluidos 7 · M 10 (predicha 10: como se predijo) · la cola: N 5 de M 10, sin candidato 0 · segundos 24,5 · coste 0,1500 $ en 1 peticiones',
      'NOR-11 · 22/12 16:00:00 · topK 50 (a 50) · búsqueda 412 ms · propios excluidos 0 (esperado 0) · M 13 (predicha 13: como se predijo) · sin cola · segundos 30,0 · coste 0,3600 $ en 2 peticiones',
      'NOR-11 · 22/12 16:10:00 · topK 100 (a 100) · búsqueda 803 ms · propios excluidos 0 (esperado 0) · M 13 (predicha 13: como se predijo) · sin cola · segundos 10,0 · coste 0,0000 $ en 0 peticiones',
      antes('NOR-10', 2),
      'NOR-10 · 22/12 16:20:00 · topK 50 (a 50) · búsqueda 390 ms · propios excluidos 0 (esperado 0) · M 14 (predicha 14: como se predijo) · sin cola · segundos 71,8 · coste 0,0000 $ en 0 peticiones',
      'NOR-10 · 22/12 16:30:00 · topK 100 (a 100) · búsqueda 951 ms · propios excluidos 0 (esperado 0) · M 15 (predicha 15: como se predijo) · sin cola · segundos 5,0 · coste 0,0000 $ en 0 peticiones',
      sinCola4c(1, 0),
    ]);
  }, 60_000);

  it('cada aviso: propios con el filtro, M distinta, otro topK, sin termómetro, sin criba, sin uso, sin precio, fuera del detalle', async () => {
    await montar();
    await analisis(1, { hora: '2026-12-22T15:00:00Z', termometro: { topK: 50, ms: 400, propios: 3 }, m: 12, uso: { ms: 1000 } });
    await analisis(2, { hora: '2026-12-22T15:01:00Z', termometro: { topK: 30, ms: 400, propios: 0 }, m: 12, uso: { ms: 1000, antes: 61 } });
    await analisis(3, { hora: '2026-12-22T15:02:00Z', termometro: null, m: 12,
      peticiones: [{ modelo: 'claude-desconocido', entrada: 5 }, { modelo: H45, salida: 1_000_000 }], fuera: 4 });
    await analisis(4, { hora: '2026-12-22T15:03:00Z', termometro: { topK: 100, ms: 400 }, m: null,
      uso: { ms: 1000, nombre: 'NOR-10 Documento.docx' } });
    await analisis(5, { hora: '2026-12-22T15:04:00Z', termometro: { topK: null, motivo: 'sin_consultas' }, uso: { ms: 1000, endpoint: '/api/ask' } });
    await analisis(6, { hora: '2026-12-22T15:05:00Z', termometro: { topK: 100, ms: 500, propios: 2 }, m: 13, uso: { ms: 1000 } });
    expect(await delAnalisis()).toEqual([
      'NOR-11 · 22/12 16:00:00 · topK 50 (a 50) · búsqueda 400 ms · propios excluidos 3 ⚠️ ESPERADO CERO: el filtro no dejó fuera la copia · M 12 ⚠️ (predicha 13: distinta) · sin cola · segundos 1,0 · coste 0,0000 $ en 0 peticiones',
      'NOR-11 · 22/12 16:01:00 · topK 30 ⚠️ (ni 25, ni 50, ni 100) · búsqueda 400 ms · propios excluidos 0 · M 12 · sin cola · segundos: ⚠️ sin fila de la ruta en usage_logs en los 60 s anteriores · coste 0,0000 $ en 0 peticiones',
      'NOR-11 · 22/12 16:02:00 · ⚠️ sin termómetro con topK · sin cola · segundos: ⚠️ sin fila de la ruta en usage_logs en los 60 s anteriores · coste 5,0000 $ en 2 peticiones · ⚠️ 1 con un modelo sin precio (no cuentan) · ⚠️ 4 fuera del detalle, sin modelo: el coste se queda corto',
      'NOR-11 · 22/12 16:03:00 · topK 100 (a 100) · búsqueda 400 ms · propios excluidos — (esperado 0) · M — (sin criba) · sin cola · segundos: ⚠️ sin fila de la ruta en usage_logs en los 60 s anteriores · coste 0,0000 $ en 0 peticiones',
      'NOR-11 · 22/12 16:04:00 · ⚠️ sin termómetro con topK (sin_consultas) · sin cola · segundos: ⚠️ sin fila de la ruta en usage_logs en los 60 s anteriores · coste 0,0000 $ en 0 peticiones',
      'NOR-11 · 22/12 16:05:00 · topK 100 (a 100) · búsqueda 500 ms · propios excluidos 2 ⚠️ ESPERADO CERO: el filtro no dejó fuera la copia · M 13 (predicha 13: como se predijo) · sin cola · segundos 1,0 · coste 0,0000 $ en 0 peticiones',
    ]);
  }, 60_000);

  it('lo que no es de esta subida no sale: otra organización, con documento, exhaustivo, otro texto; ni el uso de otra organización', async () => {
    await montar();
    const t = { termometro: { topK: 50, ms: 1, propios: 0 }, m: 13 };
    await analisis(1, { hora: '2026-12-22T15:00:00Z', org: OTRA, ...t, uso: { ms: 1000 } });
    await analisis(2, { hora: '2026-12-22T15:01:00Z', documento: idDe('NOR-11'), ...t });
    await analisis(3, { hora: '2026-12-22T15:02:00Z', tipo: 'exhaustive', ...t });
    await analisis(4, { hora: '2026-12-22T15:03:00Z', hash: HOTRO, ...t });
    await analisis(5, { hora: '2026-12-22T15:04:00Z', ...t, uso: { ms: 2000, org: OTRA } });
    expect(await delAnalisis()).toEqual([
      'NOR-11 · 22/12 16:04:00 · topK 50 (a 50) · búsqueda 1 ms · propios excluidos 0 (esperado 0) · M 13 (predicha 13: como se predijo) · sin cola · segundos: ⚠️ sin fila de la ruta en usage_logs en los 60 s anteriores · coste 0,0000 $ en 0 peticiones',
    ]);
    expect((await lineas()).find(l => l.startsWith('NOR-11 · el del corpus'))).toBe(antes('NOR-11', 1));
  }, 60_000);

  it('4c: los rápidos de la organización con la cola, y los que tienen la tanda siguiente sin candidato', async () => {
    await montar();
    await analisis(1, { hora: '2026-12-22T15:00:00Z', termometro: { topK: 25, propios: 0 }, m: 12, cola: { m: 12, n: 5, x: 0 } });
    await analisis(2, { hora: '2026-12-22T15:05:00Z', termometro: { topK: 25, propios: 0 }, m: 12, cola: { m: 12, n: 10, x: 2 } });
    // De otro texto y con documento: cuenta igual (es la organización), y en la otra organización no.
    await analisis(3, { hora: '2026-12-22T15:10:00Z', hash: HOTRO, documento: idDe('CLI-12'), cola: { m: 4, n: 3, x: 1 } });
    await analisis(4, { hora: '2026-12-22T15:15:00Z', org: OTRA, cola: { m: 4, n: 3, x: 1 } });
    await analisis(5, { hora: '2026-12-22T15:20:00Z', tipo: 'exhaustive', cola: { m: 4, n: 3, x: 1 } });
    const l = await lineas();
    expect(l.slice(l.indexOf(sinCola4c(3, 2)))).toEqual([
      sinCola4c(3, 2),
      '   ⚠️ COLA_SIN_CANDIDATO · 22/12 16:05:00 · 2 de 12',
      '   ⚠️ COLA_SIN_CANDIDATO · 22/12 16:10:00 · 1 de 4',
    ]);
  }, 60_000);

  it('los avisos de los documentos: 15, sin huella, en la nube', async () => {
    await montar({ sinWeb01: true, nube11: true, sinHash10: true });
    const l = await lineas();
    expect(l[1]).toBe('LOS DOCUMENTOS DE LA ORGANIZACIÓN: 15 · ⚠️ el ensayo del banco tenía 16: el corpus no es el de «Profundidad»');
    expect(await docs()).toContain('   NOR-11 Documento.docx · analizado · con original en la nube · ' + H11);
    expect(await docs()).toContain('   NOR-10 Documento.docx · analizado · ⚠️ SIN HUELLA');
    expect(l).toContain('NOR-11 · el del corpus se llama «NOR-11 Documento.docx» (sube el fichero con ESE nombre) · en el corpus · ⚠️ tiene original en la nube: «Reanalizar» no lo excluiría · rápidos de la subida del chat con este texto: 0');
    expect(l).toContain('NOR-10 · el del corpus se llama «NOR-10 Documento.docx» (sube el fichero con ESE nombre) · en el corpus · sin original en la nube · ⚠️ SIN HUELLA: no se puede leer nada de él · rápidos de la subida del chat con este texto: 0');
  }, 60_000);

  it('dos pertenencias: sólo el aviso, nada más', async () => {
    await montar({ dosPertenencias: true });
    await analisis(1, { hora: '2026-12-22T15:00:00Z', termometro: { topK: 50, ms: 1, propios: 0 }, m: 13 });
    expect(await lineas()).toEqual(['⚠️ el usuario tiene 2 pertenencias (tiene que ser una): no se lee nada']);
  }, 60_000);
});
