import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * EL ARNÉS DE SQL_ENS_04_el_otro_lado.sql (20/12/2026), en PGlite. Escena: NOR-11 y NOR-10 en el corpus del ensayo, y
 * los seis documentos de la medida, unos vueltos a subir y otros no.
 *   · RRHH-09: dos rápidos (sale el último); su consulta con la frase encuentra NOR-11 por el trozo de la frase que
 *     choca; tres tarjetas: la del choque sembrado (con mayúsculas y espacios de más), una sólo con la frase sembrada
 *     y otra contra un documento que no es un NOR;
 *   · RRHH-10: su consulta con la frase no encuentra NOR-11; una tarjeta contra NOR-10, que no es su NOR;
 *   · OPE-16: su rápido es de antes de los NOR (no se ha vuelto a subir);
 *   · CLI-13: el rerank no contestó, NOR-10 no está en su cola, sin tiempo de búsqueda; una tarjeta contra NOR-11 y otra
 *     contra «NOR-100» (que no es NOR-10);
 *   · OPE-01 sin rápido y RRHH-05 que no está;
 *   · los dos NOR: NOR-11 con reparto y tiempo, NOR-10 sin cobertura; y dos pertenencias.
 */
const USUARIO = 'b109fa08-c443-46e0-b5a1-eb8f784a6b26';
const ORG = '11111111-1111-1111-1111-111111111111';
const OTRA = '99999999-9999-9999-9999-999999999999';
const id = (n: number) => `000000${String(n).padStart(2, '0')}-0000-0000-0000-000000000000`;
const N11 = id(11), N10 = id(10), R09 = id(9), R10 = id(20), O16 = id(16), C13 = id(13), O01 = id(1), X = id(30);
type Fila = { bloque: string; o1: number; texto: string };
const SQL = readFileSync('SQL_ENS_04_el_otro_lado.sql', 'utf8');
const SQL01 = { 'NOR-11': readFileSync('SQL_ENS_01_el_ensayo_NOR-11.sql', 'utf8'), 'NOR-10': readFileSync('SQL_ENS_01_el_ensayo_NOR-10.sql', 'utf8') };
const pa = (consulta: number, trozo: number, score: number) => ({ consulta, trozo, score });
const en = (documentId: string, puesto: number, alJuez: boolean, pasajes: ReturnType<typeof pa>[]) =>
  ({ documentId, puesto, trozos: pasajes.length, mejorScore: Math.max(...pasajes.map(p => p.score)), afin: true, alJuez, parejas: [], pasajes });
const criba = (consultas: number, cola: object[], msBusqueda?: number) =>
  ({ version: 2, consultas, topK: 25, documentosConIndicios: cola.length, cola, ...(msBusqueda === undefined ? {} : { msBusqueda }) });
const modelo = (afines: number, comparados: number, elegidos: number, descartados: number, tope: number) =>
  ({ afines, comparados, reparto: { origen: 'modelo', elegidosPorElModelo: elegidos, descartadosPorCriterio: descartados, cortadosPorTope: tope } });

let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`SET TIME ZONE 'UTC';
    CREATE TABLE memberships (user_id uuid, org_id uuid);
    CREATE TABLE organizations (id uuid, name text);
    CREATE TABLE documents (id uuid, org_id uuid, name text, created_at timestamptz, active_generation int);
    CREATE TABLE document_chunks (document_id uuid, generation int, chunk_index int, text text);
    CREATE TABLE analysis_results (org_id uuid, created_at timestamptz, analysis_type text, document_id uuid, analysis jsonb);`);
  await db.query('INSERT INTO organizations VALUES ($1, $2)', [ORG, 'Ensayo']);
  const docs: Array<[string, string, string]> = [[N11, 'NOR-11_gestion.docx', '2026-12-20T17:40:00Z'], [N10, 'NOR-10_protocolo.docx', '2026-12-20T17:42:00Z'],
    [R09, 'RRHH-09_acogida.md', '2026-12-20T18:00:00Z'], [R10, 'RRHH-10_plan.md', '2026-12-20T18:05:00Z'], [O16, 'OPE-16_compras.md', '2026-12-18T10:00:00Z'],
    [C13, 'CLI-13_residuos.docx', '2026-12-20T18:10:00Z'], [O01, 'OPE-01_apertura.docx', '2026-12-20T18:15:00Z'], [X, 'CLI-01.txt', '2026-12-18T10:00:00Z']];
  for (const [d, n, c] of docs) await db.query('INSERT INTO documents VALUES ($1,$2,$3,$4,1)', [d, ORG, n, c]);
  const trozos: Array<[string, number, string]> = [
    [N11, 0, '# DENTAVIA'], [N11, 1, 'se retiran en un plazo de 72  horas'], [N11, 2, 'el punto de retirada centralizado'],
    [N10, 0, '# DENTAVIA'], [N10, 1, 'semanalmente, todos los lunes'],
    [R09, 0, '# Acogida'], [R09, 1, '## 6. Residuos'], [R09, 2, 'se guardan DIEZ  días naturales'],
    [R10, 0, '# Plan'], [R10, 1, 'la red no tiene un punto de retirada centralizado'],
    [O16, 0, '# Compras'], [O16, 1, 'con una periodicidad trimestral'],
  ];
  for (const [d, i, t] of trozos) await db.query('INSERT INTO document_chunks VALUES ($1,1,$2,$3)', [d, i, t]);
  await db.query("INSERT INTO document_chunks VALUES ($1,2,2,'de otra generación')", [R09]);   // no es la activa
  const an = (cuando: string, doc: string, analysis: object, tipo = 'quick') =>
    db.query('INSERT INTO analysis_results VALUES ($1,$2,$3,$4,$5)', [ORG, cuando, tipo, doc, JSON.stringify(analysis)]);
  await an('2026-12-18T11:00:00Z', R09, { criba: criba(99, []) });   // el viejo
  await an('2026-12-20T19:00:00Z', R09, { criba: criba(98, []) }, 'exhaustive');   // más nuevo, pero no es un rápido
  await an('2026-12-20T18:01:00Z', R09, {
    criba: criba(3, [en(X, 1, true, [pa(2, 0, 0.93)]), en(N11, 2, true, [pa(0, 0, 0.9), pa(2, 1, 0.8886)]), en(N10, 3, false, [pa(1, 0, 0.85)])], 812),
    coberturaDeCandidatos: modelo(3, 2, 2, 1, 0),
    discrepancies: [
      { topic: 'Plazo de retirada', existingDocument: 'NOR-11_gestion.docx', existingDocumentId: N11,
        newDocSays: 'Se Guardan  DIEZ días   naturales', existingDocSays: 'En un plazo de 72 HORAS' },
      { topic: 'Otro plazo', severity: 'minor_inconsistency', existingDocument: 'NOR-11_gestion.docx', newDocSays: 'diez días naturales', existingDocSays: 'otra cosa' },
      { topic: 'Ajeno', existingDocument: 'CLI-01.txt', newDocSays: 'NO SE IMPRIME', existingDocSays: 'NO SE IMPRIME' },
    ] });
  await an('2026-12-20T18:06:00Z', R10, {
    criba: criba(2, [en(N11, 1, false, [pa(0, 0, 0.89)]), en(N10, 2, true, [pa(1, 1, 0.86)])], 640),
    coberturaDeCandidatos: modelo(2, 1, 1, 1, 0),
    discrepancies: [{ topic: 'Retirada', existingDocument: 'NOR-10_protocolo.docx', newDocSays: 'x', existingDocSays: 'y' }] });
  await an('2026-12-18T12:00:00Z', O16, { criba: criba(2, [en(id(99), 1, true, [pa(1, 0, 0.88)])], 500) });
  await an('2026-12-20T18:11:00Z', C13, {
    criba: criba(4, [en(N11, 1, true, [pa(0, 0, 0.95)])]),
    coberturaDeCandidatos: { afines: 1, comparados: 1, reparto: { origen: 'fallback', seleccionadosPorScore: 1 } },
    discrepancies: [{ topic: 'Contenedor', existingDocument: 'NOR-11_gestion.docx', newDocSays: 'negro', existingDocSays: 'amarillo' },
      { topic: 'Ciclo', existingDocument: 'NOR-100_otro.docx', newDocSays: 'NO SE IMPRIME', existingDocSays: 'NO SE IMPRIME' }] });
  await an('2026-12-20T17:41:00Z', N11, { criba: criba(15, [], 2100), coberturaDeCandidatos: modelo(12, 4, 4, 8, 0) });
  await an('2026-12-20T17:43:00Z', N10, { criba: criba(67, []) });
}, 120_000);
afterAll(async () => { await db.close(); });

async function correr(pertenencias = 1): Promise<Fila[]> {
  await db.exec('DELETE FROM memberships;');
  await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  if (pertenencias === 2) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, OTRA]);
  return (await db.query<Fila>(SQL)).rows;
}
const bloque = (f: Fila[], b: string) => f.filter(x => x.bloque === b).map(x => x.texto);

describe('SQL_ENS_04, el otro lado', () => {
  it('cada documento: su último rápido, y NOR-11 y NOR-10 en su cola, con las tarjetas contra ellos', async () => {
    const f = await correr();
    expect(bloque(f, '0 · lectura')).toEqual([`organización ${ORG} («Ensayo», 8 documentos) · NOR-11 subido el 20/12 18:40 · NOR-10 subido el 20/12 18:42`]);
    expect(bloque(f, '1 · los documentos')).toEqual([
      'RRHH-09 · siembra un choque con NOR-11 · su rápido: 20/12/2026 19:01 (rápidos: 2) · criba de la versión 2 · consultas: 3 · documentos con indicios: 3 · afines que vio el rerank: 3 · el rerank eligió 2, descartó 1 y cortó por el tope 0 · al juez: 2 · tarjetas: 3 (contra un NOR: 2) · búsqueda: 812 ms para 3 consultas',
      '    → NOR-11 · puesto 2 de 3 · 2 consultas lo encuentran · mejor 0.9000 · AL JUEZ · tarjetas contra él: 2',
      '    → NOR-10 · puesto 3 de 3 · 1 consultas lo encuentran · mejor 0.8500 · no juzgado · tarjetas contra él: 0',
      'RRHH-10 · siembra un choque con NOR-11 · su rápido: 20/12/2026 19:06 (rápidos: 1) · criba de la versión 2 · consultas: 2 · documentos con indicios: 2 · afines que vio el rerank: 2 · el rerank eligió 1, descartó 1 y cortó por el tope 0 · al juez: 1 · tarjetas: 1 (contra un NOR: 1) · búsqueda: 640 ms para 2 consultas',
      '    → NOR-11 · puesto 1 de 2 · 1 consultas lo encuentran · mejor 0.8900 · no juzgado · tarjetas contra él: 0',
      '    → NOR-10 · puesto 2 de 2 · 1 consultas lo encuentran · mejor 0.8600 · AL JUEZ · tarjetas contra él: 1',
      'OPE-16 · siembra un choque con NOR-10 · su rápido: 18/12/2026 13:00 (rápidos: 1) · criba de la versión 2 · consultas: 2 · documentos con indicios: 1 · afines que vio el rerank: — · sin reparto del rerank · al juez: — · tarjetas: 0 (contra un NOR: 0) · búsqueda: 500 ms para 2 consultas',
      '    → NOR-11 · ⚠️ NOR-11 se subió el 20/12 18:40, después de este rápido: el documento no se ha vuelto a subir',
      '    → NOR-10 · ⚠️ NOR-10 se subió el 20/12 18:42, después de este rápido: el documento no se ha vuelto a subir',
      'CLI-13 · no siembra ningún choque de esta medida · su rápido: 20/12/2026 19:11 (rápidos: 1) · criba de la versión 2 · consultas: 4 · documentos con indicios: 1 · afines que vio el rerank: 1 · ⚠️ el rerank no contestó: entraron por score 1 · al juez: 1 · tarjetas: 2 (contra un NOR: 1) · búsqueda: sin tiempo guardado',
      '    → NOR-11 · puesto 1 de 1 · 1 consultas lo encuentran · mejor 0.9500 · AL JUEZ · tarjetas contra él: 1',
      '    → NOR-10 · NO ESTÁ EN LA COLA: ninguna consulta lo encuentra · tarjetas contra él: 0',
      'OPE-01 · no siembra ningún choque de esta medida · ⚠️ no tiene ningún rápido guardado (¿se subió con «Analizar documento» y «Añadir al corpus»?)',
      'RRHH-05 · no siembra ningún choque de esta medida · ⚠️ casa con 0 documentos (tiene que ser uno): no se lee',
    ]);
    expect(JSON.stringify(f)).not.toContain('NO SE IMPRIME');
  });

  it('el choque en este sentido: por el trozo de la frase, no encontrado, y sin volver a subir', async () => {
    expect(bloque(await correr(), '2 · el choque')).toEqual([
      'RRHH-09 · trozo 2 del documento, con la frase sembrada → NOR-11 · la consulta lo encuentra con su trozo 1: EL DE LA FRASE QUE CHOCA · score 0.8886 · puesto 2 de 2 documentos de esa consulta · entre los pasajes de la consulta: puesto 2 o peor, y le sobran al menos 0.0000 sobre el último de sus 25 (el peor documento guardado: 0.8886)',
      'RRHH-10 · trozo 1 del documento, con la frase sembrada → NOR-11 · esta consulta NO ENCUENTRA NOR-11: ningún trozo suyo entre sus 25',
      'OPE-16 · trozo 1 del documento, con la frase sembrada → NOR-10 · ⚠️ el documento no se ha vuelto a subir: no se puede decir',
    ]);
  });

  it('con más consultas que trozos, la consulta de la frase no es su trozo: no se puede decir', async () => {
    await db.query("UPDATE analysis_results SET analysis = jsonb_set(analysis, '{criba,consultas}', '5') WHERE document_id = $1", [R10]);
    try {
      expect(bloque(await correr(), '2 · el choque')[1]).toBe(
        'RRHH-10 · trozo 1 del documento, con la frase sembrada → NOR-11 · la consulta 1 no es ese trozo (hay más o menos consultas que trozos): no se puede decir');
    } finally { await db.query("UPDATE analysis_results SET analysis = jsonb_set(analysis, '{criba,consultas}', '2') WHERE document_id = $1", [R10]); }
  });

  it('si la consulta de la frase encuentra el NOR por el principio, lo dice', async () => {
    const viejo = (await db.query<{ p: string }>("SELECT analysis->'criba'->'cola'->0->'pasajes' AS p FROM analysis_results WHERE document_id = $1", [R10])).rows[0].p;
    await db.query("UPDATE analysis_results SET analysis = jsonb_set(analysis, '{criba,cola,0,pasajes}', $2::jsonb) WHERE document_id = $1",
      [R10, JSON.stringify([pa(1, 0, 0.87)])]);
    try {
      expect(bloque(await correr(), '2 · el choque')[1]).toBe(
        'RRHH-10 · trozo 1 del documento, con la frase sembrada → NOR-11 · la consulta lo encuentra con su trozo 0: el principio del documento (el de la frase puntuó esto o menos) · score 0.8700 · puesto 1 de 2 documentos de esa consulta · entre los pasajes de la consulta: puesto 1 o peor, y le sobran al menos 0.0100 sobre el último de sus 25 (el peor documento guardado: 0.8600)');
    } finally {
      await db.query("UPDATE analysis_results SET analysis = jsonb_set(analysis, '{criba,cola,0,pasajes}', $2::jsonb) WHERE document_id = $1", [R10, JSON.stringify(viejo)]);
    }
  });

  it('las tarjetas contra un NOR, con sus citas; el veredicto sólo en los tres del choque', async () => {
    expect(bloque(await correr(), '3 · las tarjetas')).toEqual([
      'RRHH-09 · tarjeta 1 · contradicción · «Plazo de retirada» · contra NOR-11 · ES LA DEL CHOQUE SEMBRADO (la frase sembrada en la cita del documento y la del NOR en la otra)',
      '    dice RRHH-09: «Se Guardan  DIEZ días   naturales»',
      '    dice NOR-11: «En un plazo de 72 HORAS»',
      'RRHH-09 · tarjeta 2 · inconsistencia menor · «Otro plazo» · contra NOR-11 · con la frase sembrada, pero la cita del NOR no lleva su frase',
      '    dice RRHH-09: «diez días naturales»',
      '    dice NOR-11: «otra cosa»',
      'RRHH-10 · tarjeta 1 · contradicción · «Retirada» · contra NOR-10 · va contra NOR-10, no contra NOR-11: no es la del choque sembrado',
      '    dice RRHH-10: «x»',
      '    dice NOR-10: «y»',
      'CLI-13 · tarjeta 1 · contradicción · «Contenedor» · contra NOR-11',
      '    dice CLI-13: «negro»',
      '    dice NOR-11: «amarillo»',
    ]);
  });

  it('los dos NOR: el reparto de su rerank y el tiempo de su búsqueda', async () => {
    expect(bloque(await correr(), '4 · los dos NOR')).toEqual([
      'NOR-11 · su rápido: 20/12/2026 18:41 · documentos con indicios: 0 · afines que vio el rerank: 12 · el rerank eligió 4, descartó 8 y cortó por el tope 0 · al juez: 4 · búsqueda: 2100 ms para 15 consultas',
      'NOR-10 · su rápido: 20/12/2026 18:43 · documentos con indicios: 0 · afines que vio el rerank: — · sin reparto del rerank · al juez: — · búsqueda: sin tiempo guardado',
    ]);
  });

  it('las frases son las de SQL_ENS_01: la sembrada y la del NOR con la que choca', () => {
    for (const [p, nor] of [['RRHH-09', 'NOR-11'], ['RRHH-10', 'NOR-11'], ['OPE-16', 'NOR-10']] as const) {
      const de01 = SQL01[nor].match(new RegExp(`'${p}', 'siembra', '([^']+)', '([^']+)'\\)`));
      expect(de01, `${p} en SQL_ENS_01 de ${nor}`).not.toBeNull();
      expect(SQL).toContain(`'${p}', 'siembra', '${de01?.[1]}', '${nor}', '${de01?.[2]}')`);
    }
  });

  it('la organización tiene que ser UNA', async () => {
    const f = await correr(2);
    expect(bloque(f, '0 · lectura')[0]).toMatch(/^⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario tiene 2 pertenencias/);
    expect(f.filter(x => x.bloque !== '0 · lectura')).toEqual([]);
  });
});
