import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/** EL ARNÉS DE SQL_COLA_05 (29/12/2026), en PGlite: si el descarte escribió el sello, por la hora del último cambio de la fila. */
const SQL = readFileSync('SQL_COLA_05_se_escribio_el_sello.sql', 'utf8');
const ORG = '1e29fc25-21fb-42d7-82a4-605374fa4003', OTRA = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const GERANIOS = '15c5cb16-1385-4649-8691-52b6efccb8de';
/** Hora UTC del 29/12: en Madrid, una más. */
const h = (hora: string) => `2026-12-29T${hora}Z`;

let db: PGlite;
const lineas = async () => (await db.query<{ linea: string }>(SQL)).rows.map(r => r.linea);
const veredicto = async () => (await lineas())[0];
/** Se inserta, no se actualiza: así el disparador no pisa la hora que se quiere probar. */
async function fila(cambio: string, activada: string | null = h('11:01:01'), org = ORG) {
  await db.exec('DELETE FROM public.documents');
  await db.query('INSERT INTO public.documents VALUES ($1, $2, $3, $4, $5)', [GERANIOS, org, h('10:54:13.872'), activada, cambio]);
}

beforeAll(async () => { db = new PGlite(); }, 120_000);
afterAll(async () => { await db.close(); });
beforeEach(async () => {
  await db.exec(`
    DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;
    CREATE TABLE public.documents (id uuid PRIMARY KEY, org_id text, source_modified_at timestamptz, reviewed_at timestamptz, updated_at timestamptz);
    CREATE FUNCTION public.update_updated_at() RETURNS trigger LANGUAGE plpgsql AS $f$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $f$;
    CREATE TRIGGER documents_updated_at BEFORE UPDATE ON public.documents FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
  `);
}, 120_000);

const ESCRITO = 'VEREDICTO: el sello SE ESCRIBIÓ al descartar, con una fecha de Google atrasada';
const NO_ESCRITO = 'VEREDICTO: el sello NO se escribió: la fila no ha cambiado desde la activación';
const OTRA_HORA = 'VEREDICTO: NO SE DECIDE · la fila cambió a otra hora';

describe('SQL_COLA_05', () => {
  it('el último cambio fue al descartar: el sello se escribió; con los dos bordes', async () => {
    await fila(h('11:04:08.5'));
    expect(await lineas()).toEqual([
      ESCRITO,
      'último cambio de la fila: 29/12 12:04:08.500 · activada a mano: 29/12 12:01:01.000 · fecha de Google sellada: 29/12 11:54:13.872 · disparador: sí',
    ]);
    await fila(h('11:04:03')); expect(await veredicto()).toBe(ESCRITO);
    await fila(h('11:04:02.999')); expect(await veredicto()).toBe(OTRA_HORA);
    await fila(h('11:04:17')); expect(await veredicto()).toBe(OTRA_HORA);
  }, 60_000);

  it('el último cambio fue la activación: el sello no se escribió; con los dos bordes', async () => {
    await fila(h('11:01:01')); expect(await veredicto()).toBe(NO_ESCRITO);
    await fila(h('11:01:06')); expect(await veredicto()).toBe(NO_ESCRITO);
    await fila(h('11:01:06.001')); expect(await veredicto()).toBe(OTRA_HORA);
    await fila(h('11:01:00.999')); expect(await veredicto()).toBe(OTRA_HORA);
    await fila(h('11:01:01'), null); expect(await veredicto()).toBe(OTRA_HORA);
  }, 60_000);

  it('sin documento, de otra organización o sin disparador (o apagado), no se decide', async () => {
    expect(await veredicto()).toBe('VEREDICTO: NO SE DECIDE · el documento no está');
    await fila(h('11:04:08'), h('11:01:01'), OTRA);
    expect(await veredicto()).toBe('VEREDICTO: NO SE DECIDE · el documento no está');
    await fila(h('11:04:08'));
    await db.exec('ALTER TABLE public.documents DISABLE TRIGGER documents_updated_at');
    expect(await veredicto()).toBe('VEREDICTO: NO SE DECIDE · falta el disparador que anota la hora del último cambio');
    await db.exec('DROP TRIGGER documents_updated_at ON public.documents');
    expect((await lineas())[1]).toContain('disparador: no');
  }, 60_000);
});
