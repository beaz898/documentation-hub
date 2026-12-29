import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * EL ARNÉS DE SQL_COLA_04 (29/12/2026), en PGlite: por qué renació la versión descartada. Escenas: los tres casos, lo que no
 * se puede decidir con su motivo, los bordes de las fechas, lo que es de otra organización, y las llamadas cobradas sin
 * análisis guardado.
 */
const SQL = readFileSync('SQL_COLA_04_la_version_descartada.sql', 'utf8');
const USUARIO = 'b109fa08-c443-46e0-b5a1-eb8f784a6b26';
const ORG = '1e29fc25-21fb-42d7-82a4-605374fa4003', OTRA = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const GERANIOS = '15c5cb16-1385-4649-8691-52b6efccb8de', DESCARTADO = '7e6c7933-43de-4efb-aa46-00648296f4dd';
const DE_LA_ACTIVA = 'a0000000-0000-0000-0000-000000000001';
const NEGRA = 'a'.repeat(64), SEIS = 'b'.repeat(64), SIETE = 'c'.repeat(64);
/** Una hora UTC del 29/12: en Madrid, una más. */
const h = (hora: string) => `2026-12-29T${hora}Z`;

let db: PGlite;
const lineas = async () => (await db.query<{ linea: string }>(SQL)).rows.map(r => r.linea);
const veredicto = async () => (await lineas())[1].replace('1 · VEREDICTO: ', '');

const documento = (sello: string | null, o: { org?: string; activada?: string | null } = {}) =>
  db.query('INSERT INTO public.documents VALUES ($1, $2, 4, $3, $4, $5)',
    [GERANIOS, o.org ?? ORG, sello, NEGRA, o.activada === undefined ? h('11:00:30') : o.activada]);
const espera = (fecha: string | null, hash = SEIS, org = ORG, analisis: string | null = null) =>
  db.query('INSERT INTO public.document_staged VALUES ($1, $2, 5, $3, $4, $5, $6)', [GERANIOS, org, fecha, hash, h('11:04:19'), analisis]);
const pareja = (analisis: string, hash: string, hora: string, org = ORG) =>
  db.query('INSERT INTO public.comparaciones_de_parejas VALUES ($1, $2, $3, $4)', [analisis, org, hash, hora]);
const uso = (hora: string, creditos: number, nombre: string | null, o: { org?: string; ruta?: string } = {}) =>
  db.query('INSERT INTO public.usage_logs VALUES ($1, $2, $3, $4, $5)', [hora, o.org ?? ORG, o.ruta ?? '/api/analyze-v2', creditos, nombre]);
const analisis = (hora: string, o: { org?: string; tipo?: string } = {}) =>
  db.query('INSERT INTO public.analysis_results VALUES ($1, $2, $3)', [o.org ?? ORG, hora, o.tipo ?? 'quick']);

/** Lo que pasó: «negra» analizada a las 11:58:58 y 11:59:42, activada a las 12:00:30; «seis» analizada a las 12:03:19. */
async function losAnalisis() {
  await pareja(DE_LA_ACTIVA, NEGRA, h('10:59:42'));
  await pareja(DE_LA_ACTIVA, NEGRA, h('10:58:58'));
  await pareja(DESCARTADO, SEIS, h('11:03:19'));
  await pareja(DESCARTADO, SEIS, h('11:03:20'));
}

beforeAll(async () => { db = new PGlite(); }, 120_000);
afterAll(async () => { await db.close(); });
beforeEach(async () => {
  await db.exec(`
    DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;
    CREATE TABLE public.memberships (user_id uuid, org_id uuid);
    CREATE TABLE public.documents (id uuid PRIMARY KEY, org_id text, active_generation integer, source_modified_at timestamptz, content_hash text, reviewed_at timestamptz);
    CREATE TABLE public.document_staged (document_id uuid PRIMARY KEY, org_id text, generation integer, source_modified_at timestamptz, content_hash text, created_at timestamptz, analysis_result_id uuid);
    CREATE TABLE public.comparaciones_de_parejas (analysis_result_id uuid, org_id uuid, analizado_hash text, created_at timestamptz);
    CREATE TABLE public.usage_logs (created_at timestamptz, org_id text, endpoint text, credits_consumed integer, user_query text);
    CREATE TABLE public.analysis_results (org_id text, created_at timestamptz, analysis_type text);
    INSERT INTO public.memberships VALUES ('${USUARIO}', '${ORG}');
  `);
}, 120_000);

describe('SQL_COLA_04', () => {
  it('CASO 1, entero: mismo texto, el sello se escribió y Google movió la fecha', async () => {
    await losAnalisis(); await documento(h('11:02:10.250')); await espera(h('11:03:40.500'));
    expect(await lineas()).toEqual([
      'la versión descartada de los geranios, y las llamadas cobradas sin análisis',
      '1 · VEREDICTO: CASO 1 · mismo texto; el descarte selló la fecha y Google la movió después',
      '2 · generación activa 4 · en espera 5 (sin analizar)',
      '   huellas · descartada bbbbbbbbbbbb · en espera bbbbbbbbbbbb · activa aaaaaaaaaaaa',
      '   fecha de Google sellada en el documento: 29/12 12:02:10.250 · de la versión en espera: 29/12 12:03:40.500 · diferencia: 90.250 s',
      '   primer análisis del texto activo: 29/12 11:58:58 · activada a mano: 29/12 12:00:30 · descartada, analizada: 29/12 12:03:19 · en espera, llegó: 29/12 12:04:19',
      '3 · llamadas cobradas desde el 23/12: 0 · con su análisis guardado: 0 · SIN análisis guardado: 0, 0 créditos',
    ]);
  }, 60_000);

  it('CASO 2: otro texto, nuevo o el que ya estaba activo', async () => {
    await losAnalisis(); await documento(h('11:02:10')); await espera(h('11:03:40'), SIETE);
    expect(await veredicto()).toBe('CASO 2 · el texto NO es el que se descartó: el documento cambió');
    await db.exec(`UPDATE public.document_staged SET content_hash = '${NEGRA}'`);
    expect(await veredicto()).toBe('CASO 2 · el texto NO es el que se descartó: es el mismo que está activo');
  }, 60_000);

  it('CASO 3: la fecha sellada es la de la versión activa; con el borde del primer análisis', async () => {
    await losAnalisis(); await documento(h('10:55:00')); await espera(h('11:02:10'));
    const caso3 = 'CASO 3 · mismo texto; la fecha sellada es la de la versión activa: el descarte NO la selló';
    expect(await veredicto()).toBe(caso3);
    await db.exec(`UPDATE public.documents SET source_modified_at = '${h('10:58:58')}'`);
    expect(await veredicto()).toBe(caso3);
  }, 60_000);

  it('entre el primer análisis de la activa y su activación, o sin activación, no se decide', async () => {
    await losAnalisis(); await documento(h('10:59:20')); await espera(h('11:02:10'));
    const noConsta = 'NO SE DECIDE · mismo texto, pero no consta de qué versión es la fecha sellada';
    expect(await veredicto()).toBe(noConsta);
    await db.exec(`UPDATE public.documents SET source_modified_at = reviewed_at`);
    expect(await veredicto()).toBe(noConsta);
    await db.exec(`UPDATE public.documents SET source_modified_at = '${h('11:01:00')}', reviewed_at = NULL`);
    expect(await veredicto()).toBe(noConsta);
  }, 60_000);

  it('la fecha en espera no pasa de la sellada: no lo explica ningún caso', async () => {
    await losAnalisis(); await documento(h('11:02:10')); await espera(h('11:02:10'));
    expect(await veredicto()).toMatch(/^NO SE DECIDE · mismo texto, y la fecha en espera no pasa de la sellada/);
  }, 60_000);

  it('sin documento, sin versión en espera, sin fechas o sin una sola huella, lo dice', async () => {
    expect(await veredicto()).toBe('NO SE DECIDE · el documento no está');
    await documento(null);
    expect(await veredicto()).toBe('NO SE DECIDE · ya no hay versión en espera: la prueba se ha perdido');
    expect((await lineas())[2]).toBe('2 · generación activa 4 · en espera ninguna');
    await espera(h('11:03:40'), SEIS, ORG, DE_LA_ACTIVA);
    expect((await lineas())[2]).toBe('2 · generación activa 4 · en espera 5 (analizada)');
    expect(await veredicto()).toContain('da 0 huellas');
    await pareja(DESCARTADO, SEIS, h('11:03:19'));
    expect(await veredicto()).toBe('NO SE DECIDE · mismo texto, pero falta una de las dos fechas de Google');
    await db.exec(`UPDATE public.documents SET source_modified_at = '${h('11:02:10')}'; UPDATE public.document_staged SET source_modified_at = NULL`);
    expect(await veredicto()).toBe('NO SE DECIDE · mismo texto, pero falta una de las dos fechas de Google');
    await pareja(DESCARTADO, SIETE, h('11:03:19'));
    expect(await veredicto()).toContain('da 2 huellas');
  }, 60_000);

  it('lo de otra organización no entra en el veredicto', async () => {
    await documento(h('11:02:10'), { org: OTRA });
    expect(await veredicto()).toBe('NO SE DECIDE · el documento no está');
    await db.exec('DELETE FROM public.documents');
    await documento(h('11:02:10')); await espera(h('11:03:40'), SEIS, OTRA);
    expect(await veredicto()).toContain('ya no hay versión en espera');
    await db.exec('DELETE FROM public.document_staged');
    await espera(h('11:03:40')); await pareja(DESCARTADO, SEIS, h('11:03:19'), OTRA);
    expect(await veredicto()).toContain('da 0 huellas');
    // El primer análisis del texto activo, sólo el de esta organización: con el de la otra saldría CASO 3.
    await pareja(DESCARTADO, SEIS, h('11:03:19')); await pareja(DE_LA_ACTIVA, NEGRA, h('10:58:58'), OTRA);
    await db.exec(`UPDATE public.documents SET source_modified_at = '${h('10:55:00')}'`);
    expect(await veredicto()).toContain('no consta de qué versión');
  }, 60_000);

  it('las llamadas cobradas sin análisis: sólo las de la ruta, de la organización, del ensayo y con créditos', async () => {
    await uso(h('10:00:00'), 5, 'Con análisis (rápido)'); await analisis(h('10:00:30'));
    await uso(h('10:10:00'), 5, 'Tarde (rápido)'); await analisis(h('10:10:31'));
    await uso(h('10:20:00'), 5, 'Antes (rápido)'); await analisis(h('10:19:59'));
    await uso('2026-12-22T23:00:00Z', 5, null);
    await uso(h('09:30:00'), 5, 'De otra (rápido)'); await analisis(h('09:30:01'), { org: OTRA });
    await uso(h('09:40:00'), 5, 'De estilo (rápido)'); await analisis(h('09:40:01'), { tipo: 'style' });
    await uso(h('11:00:00'), 0, 'Rechazada'); await uso(h('11:00:00'), 5, 'Uso ajeno', { org: OTRA });
    await uso(h('11:00:00'), 1, 'Chat', { ruta: '/api/ask' }); await uso('2026-12-22T22:59:59Z', 5, 'La víspera');
    expect((await lineas()).slice(6)).toEqual([
      '3 · llamadas cobradas desde el 23/12: 6 · con su análisis guardado: 1 · SIN análisis guardado: 5, 25 créditos',
      '   23/12 00:00:00 · 5 créditos · sin nombre',
      '   29/12 10:30:00 · 5 créditos · De otra (rápido)',
      '   29/12 10:40:00 · 5 créditos · De estilo (rápido)',
      '   29/12 11:10:00 · 5 créditos · Tarde (rápido)',
      '   29/12 11:20:00 · 5 créditos · Antes (rápido)',
    ]);
  }, 60_000);

  it('con dos pertenencias no se lee nada', async () => {
    await db.query('INSERT INTO public.memberships VALUES ($1, $2)', [USUARIO, OTRA]);
    expect(await lineas()).toEqual(['⚠️ el usuario tiene 2 pertenencias (tiene que ser una): no se lee nada']);
  }, 60_000);
});
