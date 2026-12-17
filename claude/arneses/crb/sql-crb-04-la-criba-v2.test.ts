import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * EL ARNÉS DE SQL_CRB_04_la_criba_v2.sql (17/12/2026), en PGlite. Escenas:
 *   · NOR-11 con un rápido viejo y el último con la criba v2: corpus de 4, preámbulo de 1 consulta, dos consultas
 *     genéricas con la fracción 0,5 (la 0, que además es preámbulo, y la 2); cinco documentos en la cola, cuatro con
 *     pasajes y uno sin ellos; los comparados del pipeline coinciden con los «al juez». Cada regla y cada suelo dan
 *     una cuenta distinta de la de al lado en algún sitio (el caso decisivo de cada uno, abajo);
 *   · RRHH-02 con una criba v2 SIN corpus contado y unos comparados que no coinciden; NOR-10 con una criba v1;
 *   · otra organización; dos pertenencias; un patrón que casa con dos.
 * Los parámetros se sustituyen en el texto del SQL, como haría el director.
 */
const USUARIO = 'a9625e93-af2a-4416-a465-5c2fa2a25bdf';
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const OTRA = '99999999-9999-9999-9999-999999999999';
const N11 = '00000011-0000-0000-0000-000000000000', C12 = '00000012-0000-0000-0000-000000000000';
const C13 = '00000013-0000-0000-0000-000000000000', N10 = '00000010-0000-0000-0000-000000000000';
const O01 = '00000001-0000-0000-0000-000000000000', O20 = '00000020-0000-0000-0000-000000000000';
const RRH = '000000bb-0000-0000-0000-000000000000', AJ = '000000aa-0000-0000-0000-000000000000';
type Fila = { bloque: string; o1: number; texto: string };

const SQL = readFileSync('SQL_CRB_04_la_criba_v2.sql', 'utf8');
const PARAMS_POR_DEFECTO = [
  "'NOR-11%'::text AS documento",
  '0.5::numeric AS fraccion',
  "ARRAY['CLI-13%', 'CLI-12%']::text[] AS nombres",
] as const;

const pa = (consulta: number, trozo: number, score: number) => ({ consulta, trozo, score });

let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`SET TIME ZONE 'UTC';
    CREATE TABLE memberships (user_id uuid, org_id uuid);
    CREATE TABLE documents (id uuid, org_id text, name text, chunk_count int, analysis_status text);
    CREATE TABLE analysis_results (id uuid DEFAULT gen_random_uuid(), org_id text, created_at timestamptz, analysis_type text,
                                   document_id uuid, analysis jsonb, pipeline_counters jsonb);`);
  await db.query(`INSERT INTO documents VALUES ($1,$9,'NOR-11.docx',15,'pendiente'), ($2,$9,'CLI-12.docx',30,'analizado'),
    ($3,$9,'CLI-13.docx',11,'analizado'), ($4,$9,'NOR-10.docx',40,'pendiente'), ($5,$9,'OPE-01.xlsx',50,'analizado'),
    ($6,$9,'OPE-20.xlsx',9,'analizado'), ($7,$9,'RRHH-02.docx',8,'analizado'), ($8,$10,'NOR-11.docx',15,'analizado')`,
  [N11, C12, C13, N10, O01, O20, RRH, AJ, ORG, OTRA]);
  const v2 = {
    version: 2, consultas: 6, topK: 25, msBusqueda: 1500, documentosConIndicios: 5, topeDeLaColaGuardada: 100,
    documentosPorTrozo: [1, 3, 0, 1, 1, ...new Array(21).fill(0)],
    documentosEnElCorpus: 4, consultasDelPreambulo: 1, documentosPorConsulta: [4, 1, 3, 2, 0, 1], // la 3, justo en 0,5 × 4: no es genérica
    topeDePasajesGuardados: 2000, documentosConPasajes: 4,
    cola: [
      { documentId: C13, puesto: 1, trozos: 3, mejorScore: 0.95, afin: true, alJuez: true, parejas: [],
        pasajes: [pa(0, 0, 0.95), pa(2, 4, 0.91), pa(3, 6, 0.93)] },
      { documentId: C12, puesto: 2, trozos: 3, mejorScore: 0.9475, afin: true, alJuez: true, parejas: [],
        pasajes: [pa(0, 0, 0.9475), pa(1, 5, 0.87), pa(2, 23, 0.9101)] },
      { documentId: O01, puesto: 3, trozos: 2, mejorScore: 0.91, afin: false, alJuez: false, parejas: [],
        pasajes: [pa(0, 3, 0.91), pa(2, 1, 0.885)] },
      { documentId: RRH, puesto: 4, trozos: 1, mejorScore: 0.89, afin: true, alJuez: false, parejas: [],
        pasajes: [pa(1, 0, 0.89)] },
      { documentId: O20, puesto: 5, trozos: 1, mejorScore: 0.8, afin: false, alJuez: false, parejas: [] },
    ],
  };
  const sinCorpus = {
    ...v2, consultas: 2, documentosConIndicios: 1, documentosEnElCorpus: null, consultasDelPreambulo: 0,
    documentosPorConsulta: [1, 1], documentosConPasajes: 1,
    cola: [{ documentId: C13, puesto: 1, trozos: 2, mejorScore: 0.9, afin: true, alJuez: true, parejas: [],
      pasajes: [pa(0, 0, 0.9), pa(1, 2, 0.86)] }],
  };
  const v1 = { version: 1, consultas: 3, topK: 25, msBusqueda: 900, documentosConIndicios: 1, topeDeLaColaGuardada: 100,
    documentosPorTrozo: [2, 1], cola: [{ documentId: C12, puesto: 1, trozos: 1, mejorScore: 0.9, afin: true, alJuez: true, parejas: [] }] };
  const cont = { 'criba.documentos_con_indicios': 5, 'criba.con_indicios_no_comparados': 3, 'criba.al_juez_fuera_de_la_cola': 0,
    'criba.pasajes_recortados': 1, 'criba.corpus_sin_contar': 0 };
  const an = (org: string, cuando: string, tipo: string, doc: string, analysis: object, c: object) =>
    db.query('INSERT INTO analysis_results (org_id, created_at, analysis_type, document_id, analysis, pipeline_counters) VALUES ($1,$2,$3,$4,$5,$6)',
      [org, cuando, tipo, doc, JSON.stringify(analysis), JSON.stringify(c)]);
  const cobertura = (comparados: number) => ({ coberturaDeCandidatos: { comparados, afines: 3, reparto: [] } });
  await an(ORG, '2026-12-16T10:00:00Z', 'quick', N11, { criba: { ...v2, consultas: 999 }, ...cobertura(9) }, cont); // viejo
  await an(ORG, '2026-12-18T10:00:00Z', 'quick', N11, { criba: v2, ...cobertura(2) }, cont);                         // el último
  await an(ORG, '2026-12-19T10:00:00Z', 'exhaustive', N11, { discrepancies: [] }, {});                               // no cuenta
  await an(OTRA, '2026-12-20T10:00:00Z', 'quick', AJ, { criba: { ...v2, consultas: 777 } }, cont);                   // otra org
  await an(ORG, '2026-12-18T11:00:00Z', 'quick', RRH, { criba: sinCorpus, ...cobertura(3) },
    { ...cont, 'criba.corpus_sin_contar': 1, 'criba.pasajes_recortados': 0 });
  await an(ORG, '2026-12-18T12:00:00Z', 'quick', N10, { criba: v1 }, { 'criba.documentos_con_indicios': 1 });
}, 120_000);
afterAll(async () => { await db.close(); });

async function correr(o: { documento?: string; fraccion?: string; nombres?: string[]; pertenencias?: number } = {}): Promise<Fila[]> {
  await db.exec('DELETE FROM memberships;');
  await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  if (o.pertenencias === 2) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, OTRA]);
  for (const x of PARAMS_POR_DEFECTO) if (SQL.split(x).length !== 2) throw new Error(`el SQL ya no trae el parámetro: ${x}`);
  const sql = SQL
    .replace(PARAMS_POR_DEFECTO[0], `'${o.documento ?? 'NOR-11%'}'::text AS documento`)
    .replace(PARAMS_POR_DEFECTO[1], `${o.fraccion ?? '0.5'}::numeric AS fraccion`)
    .replace(PARAMS_POR_DEFECTO[2], `ARRAY[${(o.nombres ?? ['CLI-13%', 'CLI-12%']).map(n => `'${n}'`).join(', ')}]::text[] AS nombres`);
  return (await db.query<Fila>(sql)).rows;
}
const bloque = (f: Fila[], b: string) => f.filter(x => x.bloque === b).map(x => x.texto);

describe('SQL_CRB_04, la criba v2', () => {
  it('lee el ÚLTIMO rápido de NOR-11 de SU organización, con la versión del campo y los comparados del pipeline', async () => {
    const f = await correr();
    expect(bloque(f, '0 · lectura')).toEqual([
      `organización ${ORG} · NOR-11.docx (pendiente, 15 trozos) · último rápido 18/12/2026 11:00 · criba de la versión 2`]);
    expect(bloque(f, '1 · titular')).toEqual([
      'consultas: 6 (topK 25) · búsqueda en Pinecone: 1.5 s · documentos con indicios: 5 · guardados: 5 · con pasajes: 4 · corpus: 4 · preámbulo: 1 consultas · genéricas (más de 0.5 × el corpus): 2',
      'comparados del pipeline: 2 · al juez según la criba: 2 · coinciden · con indicios no comparados: 3 · al juez fuera de la cola: 0 (esperado 0) · pasajes recortados: 1',
    ]);
  });

  it('las reglas por los suelos: cada regla y cada suelo dan una cuenta distinta en algún sitio', async () => {
    expect(bloque(await correr(), '2 · las reglas')).toEqual([
      '1 · sin regla · sin suelo: 4 · 0,88: 4 · 0,90: 3 · 0,92: 2',
      '2 · sin el preámbulo · sin suelo: 4 · 0,88: 4 · 0,90: 2 · 0,92: 1',
      '3 · sin las consultas genéricas · sin suelo: 3 · 0,88: 2 · 0,90: 1 · 0,92: 1',
      '4 · sin la pareja 0→0 · sin suelo: 4 · 0,88: 4 · 0,90: 3 · 0,92: 1',
      '5 · sin el preámbulo ni las genéricas · sin suelo: 3 · 0,88: 2 · 0,90: 1 · 0,92: 1',
      'de 5 documentos con indicios, las reglas cuentan 4 (los que llevan pasajes); 1 sin pasajes guardados no entran',
    ]);
  });

  it('la fracción mueve las genéricas: con 0,8 sólo la consulta 0 pasa de 3,2 documentos y la regla 3 da lo mismo que la 2', async () => {
    const f = await correr({ fraccion: '0.8' });
    expect(bloque(f, '1 · titular')[0]).toMatch(/genéricas \(más de 0\.8 × el corpus\): 1$/);
    expect(bloque(f, '2 · las reglas')[2]).toBe('3 · sin las consultas genéricas · sin suelo: 4 · 0,88: 4 · 0,90: 2 · 0,92: 1');
  });

  it('la lista: puesto, juez, mejor pareja con su clase y la mejor sin relleno; los que no se pueden decir, dichos', async () => {
    expect(bloque(await correr({ nombres: ['CLI-1%', 'OPE-%', 'RRHH%', 'NOR-10%', 'NOR-11%', 'ZZZ%'] }), '3 · la lista')).toEqual([
      '«CLI-1%» → CLI-12.docx · puesto 2 de 5 · AL JUEZ · mejor 0.9475 (0→0, preámbulo) · sin relleno: 0.8700 (1→5)',
      '«CLI-1%» → CLI-13.docx · puesto 1 de 5 · AL JUEZ · mejor 0.9500 (0→0, preámbulo) · sin relleno: 0.9300 (3→6)',
      '«OPE-%» → OPE-01.xlsx · puesto 3 de 5 · no juzgado · mejor 0.9100 (0→3, preámbulo) · sin relleno: no le queda ningún pasaje',
      '«OPE-%» → OPE-20.xlsx · puesto 5 de 5 · mejor 0.8000 · sin pasajes guardados: no se puede quitar el relleno',
      '«RRHH%» → RRHH-02.docx · puesto 4 de 5 · no juzgado · mejor 0.8900 (1→0, contenido) · sin relleno: 0.8900 (1→0)',
      '«NOR-10%» → NOR-10.docx: no está en la cola (sin indicios en esta pasada)',
      // El NOR-11 de la otra organización no sale.
      '«NOR-11%» → NOR-11.docx: no está en la cola (sin indicios en esta pasada)',
      '«ZZZ%»: ningún documento de la organización casa',
    ]);
  });

  it('el relleno marcado: sólo las consultas de preámbulo o genéricas, con su marca', async () => {
    expect(bloque(await correr(), '4 · relleno marcado')).toEqual([
      'consulta 0 · encuentra 4 documentos · preámbulo y genérica',
      'consulta 2 · encuentra 3 documentos · genérica',
    ]);
  });

  it('sin corpus contado: lo dice, las genéricas no se quitan, y unos comparados que no coinciden se marcan', async () => {
    const f = await correr({ documento: 'RRHH%', nombres: ['CLI-13%'] });
    expect(bloque(f, '1 · titular')).toEqual([
      'consultas: 2 (topK 25) · búsqueda en Pinecone: 1.5 s · documentos con indicios: 1 · guardados: 1 · con pasajes: 1 · corpus: ⚠️ sin contar · preámbulo: 0 consultas · genéricas (más de 0.5 × el corpus): ⚠️ no se pueden contar',
      'comparados del pipeline: 3 · al juez según la criba: 1 · ⚠️ NO COINCIDEN (o hay un juzgado más allá de los 100 guardados) · con indicios no comparados: 3 · al juez fuera de la cola: 0 (esperado 0) · pasajes recortados: 0',
    ]);
    const reglas = bloque(f, '2 · las reglas');
    expect(reglas[2]).toBe('3 · sin las consultas genéricas (⚠️ sin corpus contado: las genéricas no se quitan) · sin suelo: 1 · 0,88: 1 · 0,90: 1 · 0,92: 0');
    expect(reglas[3]).toBe('4 · sin la pareja 0→0 · sin suelo: 1 · 0,88: 0 · 0,90: 0 · 0,92: 0');
    expect(bloque(f, '3 · la lista')).toEqual([
      '«CLI-13%» → CLI-13.docx · puesto 1 de 1 · AL JUEZ · mejor 0.9000 (0→0, la pareja 0→0) · sin relleno: 0.9000 (0→0)']);
    expect(bloque(f, '4 · relleno marcado')).toEqual([]);
  });

  it('una criba v1: el 0 y el 1 con rayas, y ningún bloque más', async () => {
    const f = await correr({ documento: 'NOR-10%' });
    expect(bloque(f, '0 · lectura')[0]).toMatch(/· criba de la versión 1 ⚠️ \(sin pasajes ni marcas: sólo los bloques 0 y 1\)$/);
    expect(bloque(f, '1 · titular')).toEqual([
      'consultas: 3 (topK 25) · búsqueda en Pinecone: 0.9 s · documentos con indicios: 1 · guardados: 1 · con pasajes: — · corpus: — · preámbulo: — · genéricas (más de 0.5 × el corpus): —',
      'comparados del pipeline: — · al juez según la criba: 1 · sin comparados guardados · con indicios no comparados: — · al juez fuera de la cola: — (esperado 0) · pasajes recortados: —',
    ]);
    expect(f.filter(x => !['0 · lectura', '1 · titular'].includes(x.bloque))).toEqual([]);
  });

  it('sin rápido, un patrón que casa con dos y dos pertenencias: no lee nada y lo dice', async () => {
    expect(bloque(await correr({ documento: 'OPE-01%' }), '0 · lectura')[0]).toMatch(/OPE-01\.xlsx: ⚠️ no tiene ningún rápido guardado\.$/);
    const dos = await correr({ documento: 'NOR-1%' });
    expect(dos).toHaveLength(1);
    expect(dos[0].texto).toMatch(/casa con 2 documentos .*: NOR-10\.docx · NOR-11\.docx\. NO SE LEE NADA\.$/);
    const p2 = await correr({ pertenencias: 2 });
    expect(p2).toHaveLength(1);
    expect(p2[0].texto).toMatch(/^⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario tiene 2 pertenencias/);
  });
});
