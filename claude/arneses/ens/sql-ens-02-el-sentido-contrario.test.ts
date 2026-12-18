import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * EL ARNÉS DE SQL_ENS_02_el_sentido_contrario.sql (18/12/2026), en PGlite. Escena: los seis controles nuevos en la
 * organización del ensayo, con NOR-11 y NOR-10 subidos antes que ellos.
 *   · FIN-01 encuentra NOR-11 por el trozo de la frase que choca, con una tarjeta contra él por id;
 *   · TIC-01: su consulta con la frase no encuentra NOR-10;
 *   · WEB-01: su consulta encuentra NOR-10, pero por el principio del documento;
 *   · OPE-17 (falso amigo) con una tarjeta contra NOR-11 por nombre: FALSO POSITIVO;
 *   · OPE-18 sin rápido y CLI-21 que no está;
 *   · NOR-11 vuelto a subir después de los rápidos, y dos pertenencias.
 */
const USUARIO = 'b109fa08-c443-46e0-b5a1-eb8f784a6b26';
const ORG = '11111111-1111-1111-1111-111111111111';
const OTRA = '99999999-9999-9999-9999-999999999999';
const id = (n: number) => `000000${String(n).padStart(2, '0')}-0000-0000-0000-000000000000`;
const N11 = id(11), N10 = id(10), F01 = id(1), T01 = id(2), W01 = id(3), O17 = id(17), O18 = id(18), X = id(30);
type Fila = { bloque: string; o1: number; texto: string };
const SQL = readFileSync('SQL_ENS_02_el_sentido_contrario.sql', 'utf8');
const SQL01 = { 'NOR-11': readFileSync('SQL_ENS_01_el_ensayo_NOR-11.sql', 'utf8'), 'NOR-10': readFileSync('SQL_ENS_01_el_ensayo_NOR-10.sql', 'utf8') };
const pa = (consulta: number, trozo: number, score: number) => ({ consulta, trozo, score });
const en = (documentId: string, puesto: number, alJuez: boolean, pasajes: ReturnType<typeof pa>[]) =>
  ({ documentId, puesto, trozos: pasajes.length, mejorScore: Math.max(...pasajes.map(p => p.score)), afin: true, alJuez, parejas: [], pasajes });
const criba = (consultas: number, cola: object[]) => ({ version: 2, consultas, topK: 25, documentosConIndicios: cola.length, cola });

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
  const docs: Array<[string, string]> = [[N11, 'NOR-11_gestion.docx'], [N10, 'NOR-10_protocolo.docx'], [F01, 'FIN-01_pago.md'],
    [T01, 'TIC-01_equipos.md'], [W01, 'WEB-01_web.md'], [O17, 'OPE-17_formulario.md'], [O18, 'OPE-18_envasado.md'], [X, 'CLI-01.txt']];
  for (const [d, n] of docs) await db.query("INSERT INTO documents VALUES ($1,$2,$3,'2026-12-18T10:00:00Z',1)", [d, ORG, n]);
  const trozos: Array<[string, number, string]> = [
    [N11, 0, '# DENTAVIA'], [N11, 1, 'durante un MÍNIMO de cinco\naños'], [N10, 0, '# DENTAVIA'], [N10, 1, 'de forma indefinida'],
    [N10, 2, 'a 134 °C durante 18 minutos'], [F01, 0, '# Pago'], [F01, 1, '## 6. Archivo\nlos albaranes se guardan dos  años'],
    [T01, 0, '# Equipos'], [T01, 1, 'se borran a los doce meses'], [W01, 0, '# Web'], [W01, 1, 'a 121 grados durante quince minutos'],
    [O17, 0, '# Formulario'],
  ];
  for (const [d, i, t] of trozos) await db.query('INSERT INTO document_chunks VALUES ($1,1,$2,$3)', [d, i, t]);
  const an = (cuando: string, doc: string, analysis: object) =>
    db.query("INSERT INTO analysis_results VALUES ($1,$2,'quick',$3,$4)", [ORG, cuando, doc, JSON.stringify(analysis)]);
  await an('2026-12-18T11:00:00Z', F01, { criba: { ...criba(2, []), consultas: 99 } });   // el viejo
  await an('2026-12-18T12:00:00Z', F01, {
    criba: criba(2, [en(X, 1, true, [pa(1, 0, 0.93)]), en(N11, 2, true, [pa(0, 0, 0.9), pa(1, 1, 0.89)]), en(N10, 3, false, [pa(0, 2, 0.8)])]),
    coberturaDeCandidatos: { comparados: 2 },
    discrepancies: [{ topic: 'Albaranes', existingDocument: 'NOR-11_gestion.docx', existingDocumentId: N11, newDocSays: 'NO SE IMPRIME' }] });
  await an('2026-12-18T12:10:00Z', T01, { criba: criba(2, [en(N10, 1, false, [pa(0, 0, 0.88)])]) });
  await an('2026-12-18T12:20:00Z', W01, { criba: criba(2, [en(N10, 1, true, [pa(1, 0, 0.91), pa(0, 0, 0.87)]), en(X, 2, true, [pa(1, 3, 0.85)])]) });
  await an('2026-12-18T12:30:00Z', O17, { criba: criba(1, [en(N11, 1, true, [pa(0, 1, 0.9)])]),
    discrepancies: [{ topic: 'Retirada', existingDocument: 'NOR-11_gestion.docx' }] });
}, 120_000);
afterAll(async () => { await db.close(); });

async function correr(pertenencias = 1): Promise<Fila[]> {
  await db.exec('DELETE FROM memberships;');
  await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  if (pertenencias === 2) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, OTRA]);
  return (await db.query<Fila>(SQL)).rows;
}
const bloque = (f: Fila[], b: string) => f.filter(x => x.bloque === b).map(x => x.texto);

describe('SQL_ENS_02, el sentido contrario', () => {
  it('cada control: su último rápido, y NOR-11 y NOR-10 en su cola, con las tarjetas; el falso positivo, marcado', async () => {
    const f = await correr();
    expect(bloque(f, '0 · lectura')).toEqual([`organización ${ORG} («Ensayo», 8 documentos) · NOR-11 subido el 18/12 11:00 · NOR-10 subido el 18/12 11:00`]);
    expect(bloque(f, '1 · los controles')).toEqual([
      'FIN-01 · siembra un choque con NOR-11 · su rápido: 18/12/2026 13:00 (rápidos: 2) · criba de la versión 2 · consultas: 2 · documentos con indicios: 3 · comparados: 2 · tarjetas: 1',
      'FIN-01 → NOR-11 · puesto 2 de 3 · 2 consultas lo encuentran · mejor 0.9000 · AL JUEZ · tarjetas contra él: 1',
      'FIN-01 → NOR-10 · puesto 3 de 3 · 1 consultas lo encuentran · mejor 0.8000 · no juzgado · tarjetas contra él: 0',
      'TIC-01 · siembra un choque con NOR-10 · su rápido: 18/12/2026 13:10 (rápidos: 1) · criba de la versión 2 · consultas: 2 · documentos con indicios: 1 · comparados: — · tarjetas: 0',
      'TIC-01 → NOR-11 · no está en la cola guardada · tarjetas contra él: 0',
      'TIC-01 → NOR-10 · puesto 1 de 1 · 1 consultas lo encuentran · mejor 0.8800 · no juzgado · tarjetas contra él: 0',
      'WEB-01 · siembra un choque con NOR-10 · su rápido: 18/12/2026 13:20 (rápidos: 1) · criba de la versión 2 · consultas: 2 · documentos con indicios: 2 · comparados: — · tarjetas: 0',
      'WEB-01 → NOR-11 · no está en la cola guardada · tarjetas contra él: 0',
      'WEB-01 → NOR-10 · puesto 1 de 2 · 2 consultas lo encuentran · mejor 0.9100 · AL JUEZ · tarjetas contra él: 0',
      'OPE-17 · falso amigo · su rápido: 18/12/2026 13:30 (rápidos: 1) · criba de la versión 2 · consultas: 1 · documentos con indicios: 1 · comparados: — · tarjetas: 1',
      'OPE-17 → NOR-11 · puesto 1 de 1 · 1 consultas lo encuentran · mejor 0.9000 · AL JUEZ · tarjetas contra él: 1 ⚠️ FALSO POSITIVO',
      'OPE-17 → NOR-10 · no está en la cola guardada · tarjetas contra él: 0',
      'OPE-18 · falso amigo · ⚠️ no tiene ningún rápido guardado (¿se subió con «Analizar documento» y «Añadir al corpus»?)',
      'CLI-21 · falso amigo · ⚠️ casa con 0 documentos (tiene que ser uno): no se lee',
    ]);
    expect(JSON.stringify(f)).not.toContain('NO SE IMPRIME');
  });

  it('el choque en este sentido: por el trozo de la frase, no encontrado, y por el principio', async () => {
    expect(bloque(await correr(), '2 · el choque')).toEqual([
      'FIN-01 · trozo 1 del control, con la frase sembrada → NOR-11 · la consulta lo encuentra con su trozo 1: EL DE LA FRASE QUE CHOCA · score 0.8900 · puesto 2 de 2 documentos de esa consulta · entre los pasajes de la consulta: puesto 2 o peor, y le sobran al menos 0.0000 sobre el último de sus 25 (el peor documento guardado: 0.8900)',
      'TIC-01 · trozo 1 del control, con la frase sembrada → NOR-10 · esta consulta NO ENCUENTRA NOR-10: ningún trozo suyo entre sus 25',
      'WEB-01 · trozo 1 del control, con la frase sembrada → NOR-10 · la consulta lo encuentra con su trozo 0: el principio del documento (el de la frase puntuó esto o menos) · score 0.9100 · puesto 1 de 2 documentos de esa consulta · entre los pasajes de la consulta: puesto 1 o peor, y le sobran al menos 0.0600 sobre el último de sus 25 (el peor documento guardado: 0.8500)',
    ]);
  });

  it('NOR-11 vuelto a subir después de los rápidos: lo dice, y no inventa', async () => {
    await db.query("UPDATE documents SET created_at = '2026-12-18T13:00:00Z' WHERE id = $1", [N11]);
    try {
      const f = await correr();
      expect(bloque(f, '1 · los controles')[1]).toBe('FIN-01 → NOR-11 · ⚠️ NOR-11 se volvió a subir después de este rápido: su id de entonces ya no está; este fichero va ANTES de borrarlo');
      expect(bloque(f, '2 · el choque')[0]).toBe('FIN-01 · trozo 1 del control, con la frase sembrada → NOR-11 · ⚠️ NOR-11 se volvió a subir después de este rápido: no se puede decir');
    } finally { await db.query("UPDATE documents SET created_at = '2026-12-18T10:00:00Z' WHERE id = $1", [N11]); }
  });

  it('las frases son las de SQL_ENS_01: la sembrada y la del NOR con la que choca', () => {
    for (const [p, nor] of [['FIN-01', 'NOR-11'], ['TIC-01', 'NOR-10'], ['WEB-01', 'NOR-10']] as const) {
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
