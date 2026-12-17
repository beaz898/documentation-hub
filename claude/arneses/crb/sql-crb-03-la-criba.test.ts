import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * EL ARNÉS DE SQL_CRB_03_la_criba_en_sombra.sql (17/12/2026), en PGlite. Escenas:
 *   · NOR-11 con dos rápidos (cuenta el último, con criba) y un exhaustivo más nuevo que no cuenta; su cola con un
 *     documento al juez, uno afín no juzgado, uno no afín y uno borrado; el histograma con ceros que no salen;
 *   · CLI-13 con un rápido sin criba y `criba.fallo = 1`; NOR-10 con uno sin criba y sin fallo; OPE-01 sin rápidos;
 *   · otra organización con un NOR-11 que no cuenta; un patrón que casa con dos; dos pertenencias.
 * Los parámetros se sustituyen en el texto del SQL, como haría el director.
 */
const USUARIO = 'a9625e93-af2a-4416-a465-5c2fa2a25bdf';
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const OTRA = '99999999-9999-9999-9999-999999999999';
const N11 = '00000011-0000-0000-0000-000000000000', C12 = '00000012-0000-0000-0000-000000000000';
const C13 = '00000013-0000-0000-0000-000000000000', N10 = '00000010-0000-0000-0000-000000000000';
const O01 = '00000001-0000-0000-0000-000000000000', AJ = '000000aa-0000-0000-0000-000000000000';
const RRH = '000000bb-0000-0000-0000-000000000000', BORRADO = '000000ff-0000-0000-0000-000000000000';
type Fila = { bloque: string; o1: number; texto: string };

const SQL = readFileSync('SQL_CRB_03_la_criba_en_sombra.sql', 'utf8');
const PATRON_POR_DEFECTO = "'NOR-11%'::text AS documento";

let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`SET TIME ZONE 'UTC';
    CREATE TABLE memberships (user_id uuid, org_id uuid);
    CREATE TABLE documents (id uuid, org_id text, name text, chunk_count int, analysis_status text);
    CREATE TABLE analysis_results (id uuid DEFAULT gen_random_uuid(), org_id text, created_at timestamptz, analysis_type text,
                                   document_id uuid, analysis jsonb, pipeline_counters jsonb);`);
  await db.query(`INSERT INTO documents VALUES ($1,$8,'NOR-11.docx',30,'pendiente'), ($2,$8,'CLI-12.docx',12,'analizado'),
    ($3,$8,'CLI-13.docx',9,'analizado'), ($4,$8,'NOR-10.docx',40,'pendiente'), ($5,$8,'OPE-01.xlsx',50,'analizado'),
    ($6,$9,'NOR-11.docx',30,'analizado'), ($7,$8,'RRHH-02.docx',8,'analizado')`, [N11, C12, C13, N10, O01, AJ, RRH, ORG, OTRA]);
  const criba = {
    version: 1, consultas: 30, topK: 25, msBusqueda: 2345, documentosConIndicios: 6, topeDeLaColaGuardada: 100,
    documentosPorTrozo: [1, 0, 3, 0, 26, ...new Array(21).fill(0)],
    cola: [
      { documentId: C13, puesto: 1, trozos: 22, mejorScore: 0.91234, afin: true, alJuez: true,
        parejas: [{ consulta: 4, trozo: 2, score: 0.91234 }, { consulta: 7, trozo: 3, score: 0.9 }, { consulta: 1, trozo: 0, score: 0.85 }] },
      { documentId: RRH, puesto: 2, trozos: 1, mejorScore: 0.88, afin: true, alJuez: false, parejas: [{ consulta: 12, trozo: 5, score: 0.88 }] },
      { documentId: O01, puesto: 3, trozos: 29, mejorScore: 0.8, afin: false, alJuez: false, parejas: [{ consulta: 0, trozo: 9, score: 0.8 }] },
      { documentId: BORRADO, puesto: 4, trozos: 2, mejorScore: 0.75, afin: true, alJuez: false, parejas: [] },
    ],
  };
  const cont = { 'criba.documentos_con_indicios': 6, 'criba.con_indicios_no_comparados': 5, 'criba.al_juez_fuera_de_la_cola': 0 };
  const an = (org: string, cuando: string, tipo: string, doc: string, analysis: object, c: object | null) =>
    db.query('INSERT INTO analysis_results (org_id, created_at, analysis_type, document_id, analysis, pipeline_counters) VALUES ($1,$2,$3,$4,$5,$6)',
      [org, cuando, tipo, doc, JSON.stringify(analysis), c === null ? null : JSON.stringify(c)]);
  await an(ORG, '2026-12-16T10:00:00Z', 'quick', N11, { discrepancies: [] }, {});                  // viejo, sin criba: no cuenta
  await an(ORG, '2026-12-18T10:00:00Z', 'quick', N11, { criba }, cont);                            // el último
  await an(ORG, '2026-12-19T10:00:00Z', 'exhaustive', N11, { discrepancies: [] }, {});             // exhaustivo: no cuenta
  await an(OTRA, '2026-12-20T10:00:00Z', 'quick', AJ, { criba: { ...criba, consultas: 999 } }, cont); // otra organización
  await an(ORG, '2026-12-18T11:00:00Z', 'quick', C13, { discrepancies: [] }, { 'criba.fallo': 1 });
  await an(ORG, '2026-12-18T12:00:00Z', 'quick', N10, { discrepancies: [] }, { 'seleccion.candidatos_recuperados': 2 });
}, 120_000);
afterAll(async () => { await db.close(); });

async function correr(patron = 'NOR-11%', pertenencias = 1): Promise<Fila[]> {
  await db.exec('DELETE FROM memberships;');
  await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  if (pertenencias === 2) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, OTRA]);
  if (!SQL.includes(PATRON_POR_DEFECTO)) throw new Error('el SQL ya no trae el parámetro por defecto');
  return (await db.query<Fila>(SQL.replace(PATRON_POR_DEFECTO, `'${patron}'::text AS documento`))).rows;
}
const bloque = (f: Fila[], b: string) => f.filter(x => x.bloque === b).map(x => x.texto);

describe('SQL_CRB_03, la criba en sombra', () => {
  it('lee el ÚLTIMO rápido de NOR-11 de SU organización, no el viejo, ni el exhaustivo, ni el de la otra', async () => {
    const f = await correr();
    expect(bloque(f, '0 · lectura')).toEqual([
      `organización ${ORG} · NOR-11.docx (pendiente, 30 trozos) · último rápido 18/12/2026 11:00 · con criba en sombra`]);
    expect(bloque(f, '1 · titular')).toEqual([
      'consultas: 30 (topK 25) · búsqueda en Pinecone: 2.3 s · documentos con indicios: 6 · guardados: 4 · al juez: 1 · con indicios no comparados: 5 · al juez fuera de la cola: 0 (esperado 0)']);
  });

  it('la cola, en orden, con nombre, estado, afín, juez y parejas; el borrado se dice', async () => {
    expect(bloque(await correr(), '2 · la cola')).toEqual([
      '1 · CLI-13.docx · analizado · 22 de 30 trozos · mejor 0.9123 · afín · AL JUEZ · parejas: 4→2 0.9123, 7→3 0.9000, 1→0 0.8500',
      '2 · RRHH-02.docx · analizado · 1 de 30 trozos · mejor 0.8800 · afín · no juzgado · parejas: 12→5 0.8800',
      '3 · OPE-01.xlsx · analizado · 29 de 30 trozos · mejor 0.8000 · NO afín · no juzgado · parejas: 0→9 0.8000',
      `4 · ¿borrado? ${BORRADO} · — · 2 de 30 trozos · mejor 0.7500 · afín · no juzgado · parejas: `,
    ]);
  });

  it('el histograma: sólo los cubos con consultas, en orden', async () => {
    expect(bloque(await correr(), '3 · documentos por trozo')).toEqual([
      'trozos del analizado que encuentran 0 documentos: 1',
      'trozos del analizado que encuentran 2 documentos: 3',
      'trozos del analizado que encuentran 4 documentos: 26',
    ]);
  });

  it('sin criba con fallo, sin criba sin fallo, y sin rápido: cada uno lo dice y no hay más bloques', async () => {
    const c13 = await correr('CLI-13%');
    expect(bloque(c13, '0 · lectura')[0]).toMatch(/· CLI-13\.docx · último rápido 18\/12\/2026 12:00: ⚠️ SIN CRIBA EN SOMBRA \(criba\.fallo = 1/);
    expect(c13.filter(x => x.bloque !== '0 · lectura')).toEqual([]);
    expect(bloque(await correr('NOR-10%'), '0 · lectura')[0]).toMatch(/SIN CRIBA EN SOMBRA \(interruptor apagado/);
    expect(bloque(await correr('OPE-01%'), '0 · lectura')[0]).toMatch(/OPE-01\.xlsx: ⚠️ no tiene ningún rápido guardado\.$/);
  });

  it('un patrón que casa con dos, o con ninguno, no lee nada y lo dice', async () => {
    const dos = await correr('CLI-1%');
    expect(bloque(dos, '0 · lectura')).toEqual([
      `⚠️⚠️ «CLI-1%» casa con 2 documentos de la organización ${ORG} y tiene que casar con UNO: CLI-12.docx · CLI-13.docx. NO SE LEE NADA.`]);
    expect(dos).toHaveLength(1);
    // Y aunque uno de los dos tenga criba: NOR-1% casa con NOR-11 (con criba) y NOR-10.
    const nor = await correr('NOR-1%');
    expect(nor).toHaveLength(1);
    expect(nor[0].texto).toMatch(/casa con 2 documentos .*: NOR-10\.docx · NOR-11\.docx\. NO SE LEE NADA\.$/);
    expect(bloque(await correr('ZZZ%'), '0 · lectura')[0]).toMatch(/casa con 0 documentos .*: ninguno\. NO SE LEE NADA\.$/);
  });

  it('con dos pertenencias no lee nada y lo dice', async () => {
    const f = await correr('NOR-11%', 2);
    expect(f).toHaveLength(1);
    expect(f[0].texto).toMatch(/^⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario tiene 2 pertenencias/);
  });
});
