import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { huellaDeLaPlantilla } from '@/lib/analysis/judge';
import { SEGUIR_TEXTO_CAMBIADO } from '@/lib/analysis/seguir-comparando';
import { HAIKU_55_MODEL } from '@/lib/llm/modelos';

/**
 * EL ARNÉS DE SQL_COLA_03 (23/12/2026), en PGlite: el ensayo de 4d. Escenas: los documentos y las versiones en espera; cada
 * rápido, por el chat y por la bandeja, con su tanda, lo encontrado y la puerta; cada aviso; lo que no es del ensayo no
 * sale; el texto cambiado y los créditos; dos pertenencias; lo que NOR-10 tiene ya comparado.
 */
const SQL = readFileSync('SQL_COLA_03_el_ensayo_de_4d.sql', 'utf8');
const USUARIO = 'b109fa08-c443-46e0-b5a1-eb8f784a6b26';
const ORG = '1e29fc25-21fb-42d7-82a4-605374fa4003', OTRA = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const doc = (n: number) => `d0000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const an = (n: number) => `a0000000-0000-0000-0000-${String(n).padStart(12, '0')}`;

let db: PGlite;
const lineas = async () => (await db.query<{ linea: string }>(SQL)).rows.map(r => r.linea);
const bloque = async (n: number) => {
  const l = await lineas();
  const desde = l.findIndex(x => x.startsWith(`${n} · `));
  const hasta = l.findIndex(x => x.startsWith(`${n + 1} · `));
  return l.slice(desde, hasta === -1 ? undefined : hasta);
};

async function documento(n: number, o: { name: string; org?: string; estado?: string | null; nube?: string | null; gen?: number | null; hash?: string | null }) {
  await db.query('INSERT INTO public.documents VALUES ($1, $2, $3, $4, $5, $6, $7)',
    [doc(n), o.org ?? ORG, o.name, o.estado === undefined ? 'analizado' : o.estado, o.nube ?? null, o.gen === undefined ? 1 : o.gen, o.hash ?? null]);
}
async function analisis(n: number, o: {
  hora: string; name?: string; org?: string; documento?: number; tipo?: string; a?: Record<string, unknown>; c?: Record<string, number> | null;
  contradicciones?: number; solapamientos?: number; estilo?: number; recomendacion?: string | null;
}) {
  await db.query('INSERT INTO public.analysis_results VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)', [
    an(n), o.org ?? ORG, o.hora, o.documento === undefined ? null : doc(o.documento), o.name ?? 'X.md', o.tipo ?? 'quick',
    o.contradicciones ?? 0, o.solapamientos ?? 0, o.estilo ?? 0, o.recomendacion === undefined ? 'INDEXAR' : o.recomendacion,
    JSON.stringify(o.a ?? {}), o.c === undefined || o.c === null ? null : JSON.stringify(o.c),
  ]);
}
const pareja = (analisisN: number, candidato: number, estado = 'leida') =>
  db.query('INSERT INTO public.comparaciones_de_parejas VALUES ($1, $2, $3)', [an(analisisN), doc(candidato), estado]);
const J55 = HAIKU_55_MODEL, HOY = '19e651294d5e8f47';
/** Una fila del texto de NOR-10 (huella `h10`) contra un candidato cuya huella de hoy es `h<n>`. */
const comparada = (analisisN: number, candidato: number, hora: string, o: Partial<Record<'estado' | 'org' | 'texto' | 'hash' | 'lectura' | 'juez' | 'plantilla', string | null>> & { gen?: number; hallazgos?: number } = {}) =>
  db.query('INSERT INTO public.comparaciones_de_parejas VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)', [
    an(analisisN), doc(candidato), o.estado ?? 'leida', hora, o.org ?? ORG, o.texto ?? 'h10', o.hash === undefined ? `h${candidato}` : o.hash,
    o.gen ?? 1, o.lectura ?? 'pareja_entera', o.juez ?? J55, o.plantilla === undefined ? HOY : o.plantilla, o.hallazgos ?? 0]);
const uso = (hora: string, creditos: number, error: string | null = null, org = ORG, endpoint = '/api/analyze-v2') =>
  db.query('INSERT INTO public.usage_logs VALUES ($1, $2, $3, $4, $5)', [hora, org, endpoint, creditos, error]);
const cola = (n: number, m: number, antes: number, tanda: number, x = 0, fallidas = 0) =>
  ({ comparadas: n, conIndicios: m, comparadasAntes: antes, enLaTanda: tanda, sinCandidato: x, fallidasEnLaTanda: fallidas });
const T100 = { termometro: { topK: 100 } };

beforeAll(async () => { db = new PGlite(); }, 120_000);
afterAll(async () => { await db.close(); });
beforeEach(async () => {
  await db.exec(`
    DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;
    CREATE TABLE public.memberships (user_id uuid, org_id uuid);
    CREATE TABLE public.documents (id uuid PRIMARY KEY, org_id text, name text, analysis_status text, provider_file_id text, active_generation integer, content_hash text);
    CREATE TABLE public.document_staged (document_id uuid PRIMARY KEY, org_id text, generation integer, analysis_result_id uuid);
    CREATE TABLE public.analysis_results (id uuid PRIMARY KEY, org_id text, created_at timestamptz, document_id uuid, document_name text,
      analysis_type text, contradictions_found integer, overlaps_found integer, style_problems_found integer, recommendation text,
      analysis jsonb, pipeline_counters jsonb);
    CREATE TABLE public.comparaciones_de_parejas (analysis_result_id uuid, candidato_document_id uuid, estado text, created_at timestamptz,
      org_id uuid, analizado_hash text, candidato_hash text, candidato_generacion integer, lectura text, modelo_del_juez text,
      huella_de_la_plantilla text, hallazgos integer);
    CREATE TABLE public.usage_logs (created_at timestamptz, org_id text, endpoint text, credits_consumed integer, error_message text);
    INSERT INTO public.memberships VALUES ('${USUARIO}', '${ORG}');
  `);
}, 120_000);

describe('SQL_COLA_03', () => {
  it('antes del ensayo: los documentos y todo a cero', async () => {
    await documento(1, { name: 'B.md' });
    await documento(2, { name: 'A.docx' });
    await documento(3, { name: 'De otra.md', org: OTRA });
    expect(await lineas()).toEqual([
      'el ensayo de 4d: la cola en el chat y en la bandeja',
      '1 · documentos: 2 · en el corpus: 2 · con una versión en espera: 0',
      '   A.docx · analizado · subido · generación activa 1',
      '   B.md · analizado · subido · generación activa 1',
      '2 · rápidos desde el 23/12: 0',
      '3 · «seguir» rechazados por texto cambiado: 0 · créditos anotados en ellos: 0 (tienen que ser 0)',
      '4 · créditos anotados en análisis desde el 23/12: 0, en 0 llamadas · fallos que no son de texto cambiado: 0',
      '5 · ⚠️ NOR-10: 0 documentos en el corpus con ese código, o sin huella: no se puede decir',
    ]);
  }, 60_000);

  it('los documentos de la nube, pendientes, y las versiones en espera con análisis y sin él', async () => {
    await documento(1, { name: 'A', nube: 'g1', gen: 3 });
    await documento(2, { name: 'B', nube: 'g2', gen: 2 });
    await documento(3, { name: 'C', estado: 'pendiente', nube: '' });
    await documento(4, { name: 'D', estado: null, gen: null });
    await db.query('INSERT INTO public.document_staged VALUES ($1, $2, 4, $3), ($4, $2, 3, NULL)', [doc(1), ORG, an(1), doc(2)]);
    await db.query('INSERT INTO public.document_staged VALUES ($1, $2, 9, NULL)', [doc(3), OTRA]);   // de otra organización: no cuenta
    expect(await bloque(1)).toEqual([
      '1 · documentos: 4 · en el corpus: 2 · con una versión en espera: 2',
      '   A · analizado · de la nube · generación activa 3 · VERSIÓN EN ESPERA (generación 4, analizada)',
      '   B · analizado · de la nube · generación activa 2 · VERSIÓN EN ESPERA (generación 3, sin analizar)',
      '   C · pendiente · subido · generación activa 1',
      '   D · sin estado · subido · generación activa —',
    ]);
  }, 60_000);

  it('cada rápido: el chat y la bandeja, en orden, con su tanda, lo encontrado y la puerta', async () => {
    await documento(1, { name: 'OPE-16' }); await documento(2, { name: 'CLI-12' }); await documento(9, { name: 'Geranios', nube: 'g' });
    await analisis(2, { hora: '2026-12-24T09:10:00Z', name: 'Geranios', documento: 9, a: { cola: cola(5, 12, 0, 5), ...T100,
      discrepancies: [{ existingDocument: 'OPE-16' }, { existingDocument: 'CLI-12' }, { existingDocument: 'OPE-16' }] },
      contradicciones: 3, solapamientos: 1, recomendacion: 'REVISAR', c: { 'portero.version_cambiada': 0, 'cola.no_activa_por_pendientes': 0 } });
    await analisis(1, { hora: '2026-12-24T09:00:00Z', name: 'Novelas.md', a: { cola: cola(7, 12, 5, 2), ...T100 }, estilo: 2,
      c: { 'cola.no_anade_por_pendientes': 1 } });
    await analisis(3, { hora: '2026-12-24T09:20:00Z', name: 'NOR-10', a: { isDuplicate: true }, recomendacion: 'NO_INDEXAR' });
    await analisis(4, { hora: '2026-12-24T09:30:00Z', name: 'Geranios', documento: 9, a: { cola: cola(12, 12, 12, 0), ...T100 },
      c: { 'portero.version_cambiada': 0, 'cola.no_activa_por_pendientes': 0 } });
    await pareja(1, 1); await pareja(1, 2, 'cortada'); await pareja(2, 77);
    expect(await bloque(2)).toEqual([
      '2 · rápidos desde el 23/12: 4',
      '   24/12 10:00:00 · Novelas.md · chat · N 7 de M 12 (antes 5, en esta tanda 2, sin candidato 0) · comparados ahora: CLI-12 (cortada), OPE-16 · contradicciones 0 · solapamientos 0 · estilo 2 · INDEXAR · no añadida sólo por pendientes 1',
      '   24/12 10:10:00 · Geranios · bandeja · N 5 de M 12 (antes 0, en esta tanda 5, sin candidato 0) · comparados ahora: ¿borrado? · contradicciones 3 (CLI-12 1, OPE-16 2) · solapamientos 1 · estilo 0 · REVISAR · portero: versión cambiada 0, retenida sólo por pendientes 0 · ⚠️ trozos: no consta (anterior al arreglo)',
      '   24/12 10:20:00 · NOR-10 · chat · duplicado exacto: no busca · contradicciones 0 · solapamientos 0 · estilo 0 · NO_INDEXAR',
      '   24/12 10:30:00 · Geranios · bandeja · N 12 de M 12 (antes 12, en esta tanda 0, sin candidato 0) · comparados ahora: ninguno · contradicciones 0 · solapamientos 0 · estilo 0 · INDEXAR · portero: versión cambiada 0, retenida sólo por pendientes 0 · ⚠️ trozos: no consta (anterior al arreglo)',
    ]);
  }, 60_000);

  it('de dónde salieron los trozos: sólo en la bandeja, y se distingue lo anterior al arreglo', async () => {
    await documento(9, { name: 'Geranios', nube: 'g' });
    const c = (de: number, del: number) => ({ 'portero.version_cambiada': 0, 'trozos.de_la_version_en_espera': de, 'trozos.del_texto_recibido': del });
    await analisis(1, { hora: '2026-12-24T09:00:00Z', documento: 9, c: c(1, 0) });
    await analisis(2, { hora: '2026-12-24T09:01:00Z', documento: 9, c: c(0, 1) });
    await analisis(3, { hora: '2026-12-24T09:02:00Z', documento: 9, c: { 'portero.version_cambiada': 0 } });
    await analisis(4, { hora: '2026-12-24T09:03:00Z', documento: 9 });
    await analisis(5, { hora: '2026-12-24T09:04:00Z', c: c(1, 0) });
    expect((await bloque(2)).slice(1).map(l => /trozos: .*$/.exec(l)?.[0] ?? 'nada')).toEqual([
      'trozos: de la versión en espera', 'trozos: del texto recibido', 'trozos: no consta (anterior al arreglo)',
      'trozos: los suyos (sin versión en espera)', 'nada',
    ]);
  }, 60_000);

  it('cada aviso: sin cola, topK distinto, fallidas, incompleto, sin recomendación ni contadores', async () => {
    await analisis(1, { hora: '2026-12-24T09:00:00Z', a: { stageFailures: [] } });
    await analisis(2, { hora: '2026-12-24T09:01:00Z', recomendacion: null, a: { cola: cola(4, 9, 0, 5, 2, 1), termometro: { topK: 25 }, stageFailures: [{}, {}] } });
    await analisis(3, { hora: '2026-12-24T09:02:00Z', a: { cola: cola(5, 9, 0, 5), discrepancies: [{}] }, contradicciones: 1 });
    expect(await bloque(2)).toEqual([
      '2 · rápidos desde el 23/12: 3',
      '   24/12 10:00:00 · X.md · chat · ⚠️ SIN COLA · contradicciones 0 · solapamientos 0 · estilo 0 · INDEXAR',
      '   24/12 10:01:00 · X.md · chat · N 4 de M 9 (antes 0, en esta tanda 5, sin candidato 2) · ⚠️ 1 fallidas · ⚠️ topK 25, no 100 · comparados ahora: ninguno · contradicciones 0 · solapamientos 0 · estilo 0 · sin recomendación · no añadida sólo por pendientes — · ⚠️ INCOMPLETO (2 etapas): créditos devueltos',
      '   24/12 10:02:00 · X.md · chat · N 5 de M 9 (antes 0, en esta tanda 5, sin candidato 0) · ⚠️ topK —, no 100 · comparados ahora: ninguno · contradicciones 1 (¿? 1) · solapamientos 0 · estilo 0 · INDEXAR · no añadida sólo por pendientes —',
    ]);
  }, 60_000);

  it('lo que no es del ensayo no sale: otra organización, exhaustivo, y lo anterior al 23/12 a las 00:00 de Madrid', async () => {
    await analisis(1, { hora: '2026-12-24T09:00:00Z', org: OTRA });
    await analisis(2, { hora: '2026-12-24T09:00:00Z', tipo: 'exhaustive' });
    await analisis(3, { hora: '2026-12-22T22:59:59Z' });
    await analisis(4, { hora: '2026-12-22T23:00:00Z', name: 'El primero' });
    const l = await bloque(2);
    expect(l.length).toBe(2);
    expect(l[1]).toMatch(/^ {3}23\/12 00:00:00 · El primero · chat/);
  }, 60_000);

  it('el texto cambiado y los créditos, sólo de esta ruta, de esta organización y desde el 23/12', async () => {
    expect(SEGUIR_TEXTO_CAMBIADO).toBe('cola.seguir_texto_cambiado');
    await uso('2026-12-24T09:00:00Z', 5); await uso('2026-12-24T09:01:00Z', 5, 'se cayó');
    await uso('2026-12-24T09:02:00Z', 0, SEGUIR_TEXTO_CAMBIADO); await uso('2026-12-24T09:03:00Z', 3, SEGUIR_TEXTO_CAMBIADO);
    await uso('2026-12-24T09:04:00Z', 100, SEGUIR_TEXTO_CAMBIADO, OTRA);
    await uso('2026-12-24T09:05:00Z', 100, null, ORG, '/api/ask');
    await uso('2026-12-22T22:59:59Z', 100);
    expect((await lineas()).slice(-3, -1)).toEqual([
      '3 · «seguir» rechazados por texto cambiado: 2 · créditos anotados en ellos: 3 (tienen que ser 0)',
      '4 · créditos anotados en análisis desde el 23/12: 13, en 4 llamadas · fallos que no son de texto cambiado: 1',
    ]);
  }, 60_000);

  it('NOR-10: cuentan las del 21/12 con cola y las del 22/12 sin ella; la que vale es la leída más reciente; el resto no cuenta', async () => {
    expect(huellaDeLaPlantilla()).toBe(HOY);   // si cambia la plantilla, la consulta miente: se cambian las dos
    expect(SQL).toContain(`'${HAIKU_55_MODEL}'::text AS juez`);
    await documento(10, { name: 'NOR-10_x.docx', hash: 'h10' });
    for (const [n, name] of [[1, 'CLI-01'], [2, 'CLI-12'], [3, 'FIN-01'], [4, 'OPE-16'], [5, 'TIC-01']] as const) await documento(n, { name, hash: `h${n}` });
    await documento(6, { name: 'Sin huella', gen: 3 });
    await documento(7, { name: 'Pendiente', estado: 'pendiente', hash: 'h7' });
    await analisis(1, { hora: '2026-12-21T16:42:00Z', a: { cola: cola(5, 13, 0, 5) } });
    await analisis(2, { hora: '2026-12-22T13:22:00Z' });
    await comparada(1, 1, '2026-12-21T16:42:00Z', { hallazgos: 9 }); await comparada(2, 1, '2026-12-22T13:22:00Z', { hallazgos: 6 });
    await comparada(1, 2, '2026-12-21T16:42:00Z', { hallazgos: 4 }); await comparada(2, 2, '2026-12-22T13:22:00Z', { estado: 'cortada', lectura: 'corte_honesto' });
    await comparada(2, 6, '2026-12-22T13:22:00Z', { hash: null, gen: 3 });
    await comparada(2, 7, '2026-12-22T13:22:00Z');   // un pendiente no está en el corpus: ni se cuenta ni se lista
    // Ninguna de éstas cuenta: otra plantilla, sin plantilla, otro juez, la tijera, fallida, otra versión del candidato.
    await comparada(2, 3, '2026-12-22T13:22:00Z', { plantilla: 'aaaaaaaaaaaaaaaa' }); await comparada(2, 3, '2026-12-22T13:22:00Z', { plantilla: null });
    await comparada(2, 4, '2026-12-22T13:22:00Z', { juez: 'claude-haiku-4-5-20251001' }); await comparada(2, 4, '2026-12-22T13:22:00Z', { lectura: 'tijera_vieja' });
    await comparada(2, 5, '2026-12-22T13:22:00Z', { estado: 'fallida' }); await comparada(2, 5, '2026-12-22T13:22:00Z', { hash: 'viejo' });
    await comparada(2, 6, '2026-12-22T14:00:00Z', { hash: null, gen: 2 });
    // Ni se ven: otra organización y otro texto.
    await comparada(2, 5, '2026-12-22T13:22:00Z', { org: OTRA }); await comparada(2, 5, '2026-12-22T13:22:00Z', { texto: 'h11' });
    expect(await bloque(5)).toEqual([
      '5 · NOR-10, ya comparado con el juez y la plantilla de hoy: 3 de los otros 6 del corpus · sin comparar: FIN-01, OPE-16, TIC-01 · filas de este texto: 13, de ellas no cuentan 7',
      '   CLI-01 · leida · 22/12 14:22 · en un rápido sin cola · hallazgos 6',
      '   CLI-12 · leida · 21/12 17:42 · en un rápido con cola · hallazgos 4',
      '   Sin huella · leida · 22/12 14:22 · en un rápido sin cola · hallazgos 0',
    ]);
    await documento(11, { name: 'NOR-10_copia.docx', hash: 'h10' });
    expect(await bloque(5)).toEqual(['5 · ⚠️ NOR-10: 2 documentos en el corpus con ese código, o sin huella: no se puede decir']);
  }, 60_000);

  it('dos pertenencias: sólo el aviso', async () => {
    await documento(1, { name: 'A' });
    await db.query('INSERT INTO public.memberships VALUES ($1, $2)', [USUARIO, OTRA]);
    expect(await lineas()).toEqual(['⚠️ el usuario tiene 2 pertenencias (tiene que ser una): no se lee nada']);
  }, 60_000);
});
