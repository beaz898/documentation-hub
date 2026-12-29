import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { chunkSegments, extractSegments, joinSegments, stripSegmentationMarkers } from '@/lib/chunking';

/** EL ARNÉS DE SQL_COLA_06 (29/12/2026), en PGlite, con documentos reales del corpus troceados con el código del producto. */
const SQL = readFileSync('SQL_COLA_06_los_trozos_que_sobran.sql', 'utf8');
const PILOTO = '68bf28c3-8352-4052-8eb4-3a7e31b74b53', ENSAYO = '1e29fc25-21fb-42d7-82a4-605374fa4003';
const OTRA = 'a9625e93-0000-4000-8000-000000000000';
const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
const FICHEROS = ['NOR-10_protocolo-esterilizacion-instrumental.docx', 'OPE-10_tarifario-tratamientos-2026.xlsx'];

let db: PGlite;
const reales = new Map<string, { texto: string; trozos: string[] }>();
const lineas = async () => (await db.query<{ linea: string }>(SQL)).rows.map(r => r.linea);
type Doc = { n: number; org?: string; texto: string | null; dichos?: number | null; activa?: number | null };
async function doc({ n, org = PILOTO, texto, dichos = 1, activa = 1 }: Doc) {
  await db.query('INSERT INTO public.documents VALUES ($1, $2, $3, $4, $5)', [id(n), org, texto, dichos, activa]);
}
async function trozos(n: number, gen: number, textos: string[], org = PILOTO) {
  for (const [i, t] of textos.entries()) {
    await db.query('INSERT INTO public.document_chunks VALUES ($1, $2, $3, $4, $5)', [id(n), org, gen, i, t]);
  }
}
const espera = (n: number, gen: number, org = PILOTO) => db.query('INSERT INTO public.document_staged VALUES ($1, $2, $3)', [id(n), org, gen]);

beforeAll(async () => {
  db = new PGlite();
  await db.waitReady;
  for (const f of FICHEROS) {
    const s = await extractSegments(readFileSync(`corpus-pruebas/${f}`), f);
    reales.set(f, { texto: stripSegmentationMarkers(joinSegments(s)), trozos: chunkSegments(s, 'd', f, 'o').map(c => c.text) });
  }
}, 120_000);
afterAll(async () => { await db.close(); });
beforeEach(async () => {
  await db.exec(`
    DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;
    CREATE TABLE public.documents (id uuid PRIMARY KEY, org_id text, full_text text, chunk_count integer, active_generation integer);
    CREATE TABLE public.document_staged (document_id uuid PRIMARY KEY, org_id text, generation integer);
    CREATE TABLE public.document_chunks (document_id uuid, org_id text, generation integer, chunk_index integer, text text,
      UNIQUE (document_id, generation, chunk_index));
  `);
}, 120_000);

const VACIA = (o: string) => `${o}: 0 documentos, 0 trozos · SOBRAN 0 trozos en 0 documentos · NO CORRESPONDEN 0 de 0 comparados · sin trozos en la activa: 0 · con trozos y sin texto: 0`;

describe('SQL_COLA_06', () => {
  it('sólo lectura: una sola orden, ninguna palabra que escriba, y corre en una transacción de sólo lectura', async () => {
    const orden = SQL.replace(/--.*$/gm, '').trim();
    expect(orden).toMatch(/^WITH\b/);
    expect(orden.split(';').filter(x => x.trim())).toHaveLength(1);
    expect(orden).not.toMatch(/\b(INSERT|UPDATE|DELETE|ALTER|DROP|CREATE|TRUNCATE|MERGE|GRANT|REVOKE|COPY|CALL|DO|INTO)\b/i);
    await doc({ n: 1, texto: 'a' });
    await db.exec('BEGIN READ ONLY');
    try { expect(await lineas()).toHaveLength(2); } finally { await db.exec('ROLLBACK'); }
  }, 60_000);

  it('sin nada, las dos organizaciones salen a cero; lo de otra no se cuenta', async () => {
    await doc({ n: 1, org: OTRA, texto: 'a' });
    await trozos(1, 7, ['z'], OTRA);
    expect(await lineas()).toEqual([VACIA('ensayo'), VACIA('piloto')]);
  }, 60_000);

  it.each(FICHEROS)('%s: sus trozos corresponden; con una sola cifra cambiada en el texto, ya no', async f => {
    const { texto, trozos: ts } = reales.get(f)!;
    expect(ts.length).toBeGreaterThan(5);
    await doc({ n: 1, texto, dichos: ts.length });
    await trozos(1, 1, ts);
    expect((await lineas())[1]).toContain(`NO CORRESPONDEN 0 de 1 comparados`);
    const sitios = [...texto.matchAll(/\d/g)];
    const i = sitios[Math.floor(sitios.length / 2)].index;
    await db.query('UPDATE public.documents SET full_text = $1', [texto.slice(0, i) + ((Number(texto[i]) + 1) % 10) + texto.slice(i + 1)]);
    const l = await lineas();
    expect(l[1]).toContain('NO CORRESPONDEN 1 de 1 comparados');
    expect(l[2]).toMatch(new RegExp(`^NO CORRESPONDE · piloto · ${id(1)} · activa 1 · fuera de su texto: [1-9] de ${ts.length} trozos · el documento dice ${ts.length}$`));
  }, 60_000);

  it('sobran los de una generación que no es la activa ni la que espera, por encima o por debajo', async () => {
    await doc({ n: 1, org: ENSAYO, texto: 'cinco litros', activa: 4 });
    await trozos(1, 4, ['cinco litros'], ENSAYO); await trozos(1, 5, ['ocho', 'litros'], ENSAYO);
    await espera(1, 5, ENSAYO);
    await doc({ n: 2, texto: 'cinco litros', activa: 4 });
    await trozos(2, 4, ['cinco  litros']); await trozos(2, 5, ['seis', 'litros']); await trozos(2, 3, ['tres']);
    expect(await lineas()).toEqual([
      'ensayo: 1 documentos, 3 trozos · SOBRAN 0 trozos en 0 documentos · NO CORRESPONDEN 0 de 1 comparados · sin trozos en la activa: 0 · con trozos y sin texto: 0',
      'piloto: 1 documentos, 4 trozos · SOBRAN 3 trozos en 1 documentos · NO CORRESPONDEN 0 de 1 comparados · sin trozos en la activa: 0 · con trozos y sin texto: 0',
      `SOBRAN · piloto · ${id(2)} · activa 4 · en espera ninguna · 3 trozos de la generación 3, 5`,
    ]);
  }, 60_000);

  it('el caso temido: la activa con los trozos de lo descartado; y las cuentas que no cuadran', async () => {
    await doc({ n: 1, texto: 'Riega con cinco litros.', activa: 5 });
    await trozos(1, 5, ['Riega con seis litros.']);
    await doc({ n: 2, texto: 'uno dos', dichos: 1, activa: null });
    await trozos(2, 1, ['uno', 'dos']);
    await doc({ n: 3, texto: 'uno dos', dichos: null });
    await trozos(3, 1, ['uno']);
    expect((await lineas()).slice(1)).toEqual([
      'piloto: 3 documentos, 4 trozos · SOBRAN 0 trozos en 0 documentos · NO CORRESPONDEN 3 de 3 comparados · sin trozos en la activa: 0 · con trozos y sin texto: 0',
      `NO CORRESPONDE · piloto · ${id(1)} · activa 5 · fuera de su texto: 1 de 1 trozos · el documento dice 1`,
      `NO CORRESPONDE · piloto · ${id(2)} · activa 1 · fuera de su texto: 0 de 2 trozos · el documento dice 1`,
      `NO CORRESPONDE · piloto · ${id(3)} · activa 1 · fuera de su texto: 0 de 1 trozos · el documento dice nada`,
    ]);
  }, 60_000);

  it('el título y el cuerpo de un trozo se miran los dos', async () => {
    const texto = '# Riego\n\nLunes.\n\nCinco litros.';
    await doc({ n: 1, texto }); await trozos(1, 1, ['# Riego\n\nCinco litros.']);
    await doc({ n: 2, texto }); await trozos(2, 1, ['# Poda\n\nCinco litros.']);
    await doc({ n: 3, texto }); await trozos(3, 1, ['# Riego\n\nSeis litros.']);
    expect((await lineas()).slice(2)).toEqual([2, 3].map(n =>
      `NO CORRESPONDE · piloto · ${id(n)} · activa 1 · fuera de su texto: 1 de 1 trozos · el documento dice 1`));
  }, 60_000);

  it('sin trozos en la activa, o con trozos y sin texto: aparte, no como fallo', async () => {
    await doc({ n: 1, texto: 'antiguo', dichos: 3 });
    await doc({ n: 2, texto: null }); await trozos(2, 1, ['a']);
    await doc({ n: 3, texto: '' }); await trozos(3, 1, ['a']);
    expect((await lineas()).slice(1)).toEqual([
      'piloto: 3 documentos, 2 trozos · SOBRAN 0 trozos en 0 documentos · NO CORRESPONDEN 0 de 0 comparados · sin trozos en la activa: 1 · con trozos y sin texto: 2',
    ]);
  }, 60_000);
});
