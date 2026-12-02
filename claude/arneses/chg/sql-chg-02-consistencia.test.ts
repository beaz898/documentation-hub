import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * EL ARNÉS DE SQL_CHG_02_consistencia_entre_analisis.sql (02/12/2026), en PGlite. Tres grupos sintéticos:
 *   · G1, NOR-10 → CLI-12 RÁPIDO, tres análisis con la MISMA huella del prompt: 4, 5 y 6 contradicciones (la pregunta
 *     del director), una tarjeta de solapamiento sin `puntos`, y un descarte permanente entre el segundo y el tercero;
 *   · G2, NOR-10 → CLI-12 EXHAUSTIVO, dos análisis con huellas distintas, el analizado vuelto a subir (otro id), una
 *     huella ya descartada sin publicar y las inconsistencias menores;
 *   · G3, CLI-12 → NOR-10 RÁPIDO (el par al revés), sin `lecturaDeLasParejas` y uno sin juicio.
 * Y lo que NO tiene que entrar: un par con un solo análisis (NOR-10 → NOR-11), un análisis de estilo, análisis y
 * descartes de OTRA organización.
 */
const USUARIO = 'a9625e93-af2a-4416-a465-5c2fa2a25bdf';
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const OTRA = '99999999-9999-9999-9999-999999999999';
const N10 = '0000000a-0000-0000-0000-000000000000';
const N10_BIS = '0000000b-0000-0000-0000-000000000000';
const C12 = '0000000c-0000-0000-0000-000000000000';
const N11 = '0000000d-0000-0000-0000-000000000000';
const NOR10 = 'NOR-10_protocolo.docx';
const CLI12 = 'CLI-12_manual.docx';

interface Fila { bloque: string; o1: number; o2: number; texto: string }
let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`SET TIME ZONE 'UTC';
    CREATE TABLE organizations (id uuid, name text);
    CREATE TABLE memberships (user_id uuid, org_id uuid);
    CREATE TABLE documents (id uuid, org_id text, name text);
    CREATE TABLE analysis_results (id uuid DEFAULT gen_random_uuid(), org_id text, created_at timestamptz, analysis_type text,
                                   document_id uuid, document_name text, analysis jsonb);
    CREATE TABLE finding_dismissals (org_id text, created_at timestamptz);`);
}, 120_000);
afterAll(async () => { await db.close(); });

const contra = (n: number, cand: string, nombre: string) => Array.from({ length: n }, (_, i) => ({ topic: 't' + i, existingDocumentId: cand, existingDocument: nombre }));
const juicio = (cand: string, nombre: string, exclusivos?: number) =>
  ({ documentId: cand, documentName: nombre, ...(exclusivos === undefined ? {} : { uniqueToNewDoc: Array(exclusivos).fill('x') }) });
const lectura = (cand: string, modelo: string | undefined, huella: string) =>
  ({ documentId: cand, regimen: 'pareja_entera', ...(modelo ? { modelo } : {}), huellaDelPrompt: huella });
const tarjeta = (cand: string, nombre: string, puntos?: number) =>
  ({ existingDocumentId: cand, existingDocument: nombre, ...(puntos === undefined ? {} : { puntos: Array(puntos).fill({}) }) });

async function sembrar(pertenencias = 1) {
  await db.exec('DELETE FROM memberships; DELETE FROM organizations; DELETE FROM documents; DELETE FROM analysis_results; DELETE FROM finding_dismissals;');
  await db.query(`INSERT INTO organizations VALUES ($1, 'Mi workspace'), ($2, 'Ajena')`, [ORG, OTRA]);
  if (pertenencias >= 1) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  if (pertenencias >= 2) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, OTRA]);
  await db.query(`INSERT INTO documents VALUES ($1,$4,'${NOR10}'), ($2,$4,'${CLI12}'), ($3,$4,'NOR-11_residuos.docx')`, [N10, C12, N11, ORG]);
  const an = (org: string, cuando: string, modo: string, docId: string, nombre: string, a: object) =>
    db.query('INSERT INTO analysis_results (org_id, created_at, analysis_type, document_id, document_name, analysis) VALUES ($1,$2,$3,$4,$5,$6)',
      [org, cuando, modo, docId, nombre, JSON.stringify(a)]);
  // G1 · NOR-10 → CLI-12, rápido, la misma entrada; el primero publica además una contra NOR-11 sin juicio (par de un solo análisis)
  await an(ORG, '2026-11-12T09:00:00Z', 'quick', N10, NOR10, {
    judgments: [juicio(C12, CLI12, 2)], discrepancies: [...contra(4, C12, CLI12), ...contra(1, N11, 'NOR-11_residuos.docx')],
    overlaps: [tarjeta(C12, CLI12, 2)], lecturaDeLasParejas: [lectura(C12, 'claude-haiku-5-5', 'aaaa')], discardedFindings: {} });
  await an(ORG, '2026-11-13T09:00:00Z', 'quick', N10, NOR10, {
    judgments: [juicio(C12, CLI12, 2)], discrepancies: contra(5, C12, CLI12),
    overlaps: [tarjeta(C12, CLI12)], lecturaDeLasParejas: [lectura(C12, 'claude-haiku-5-5', 'aaaa')], discardedFindings: {} });
  await an(ORG, '2026-11-14T09:00:00Z', 'quick', N10, NOR10, {
    judgments: [juicio(C12, CLI12, 3)], discrepancies: contra(6, C12, CLI12),
    overlaps: [tarjeta(C12, CLI12, 2)], lecturaDeLasParejas: [lectura(C12, 'claude-haiku-5-5', 'aaaa')], discardedFindings: {} });
  // G2 · NOR-10 → CLI-12, exhaustivo; el segundo con el analizado vuelto a subir y una huella ya descartada
  await an(ORG, '2026-11-15T09:00:00Z', 'exhaustive', N10, NOR10, {
    judgments: [juicio(C12, CLI12, 1)], discrepancies: contra(3, C12, CLI12), minorInconsistencies: [...contra(1, C12, CLI12), ...contra(1, N11, 'NOR-11_residuos.docx')],
    lecturaDeLasParejas: [lectura(C12, undefined, 'bbbb')], discardedFindings: { 'exhaustivo.huella_ya_descartada': 0 } });
  await an(ORG, '2026-11-16T09:00:00Z', 'exhaustive', N10_BIS, NOR10, {
    judgments: [juicio(C12, CLI12, 1)], discrepancies: contra(2, C12, CLI12),
    lecturaDeLasParejas: [lectura(C12, 'claude-haiku-4-5', 'cccc')], discardedFindings: { 'exhaustivo.huella_ya_descartada': 1 } });
  // G3 · CLI-12 → NOR-10, rápido, sin lecturas; el segundo sin `judgments` (lo publicado basta para verlo)
  await an(ORG, '2026-11-17T09:00:00Z', 'quick', C12, CLI12, { judgments: [juicio(N10, NOR10)], discrepancies: contra(1, N10, NOR10) });
  await an(ORG, '2026-11-18T09:00:00Z', 'quick', C12, CLI12, { discrepancies: contra(1, N10, NOR10) });
  // lo que no entra: un análisis de estilo del mismo par, y OTRA organización con el mismo par
  await an(ORG, '2026-11-14T10:00:00Z', 'style', N10, NOR10, { judgments: [juicio(C12, CLI12, 9)], discrepancies: contra(9, C12, CLI12) });
  await an(OTRA, '2026-11-13T10:00:00Z', 'quick', N10, NOR10, {
    judgments: [juicio(C12, CLI12, 9)], discrepancies: contra(9, C12, CLI12), lecturaDeLasParejas: [lectura(C12, 'otro', 'zzzz')] });
  // descartes: uno de la organización entre los dos exhaustivos de G2; uno de OTRA en el mismo hueco; uno antes de todo
  await db.query(`INSERT INTO finding_dismissals VALUES ($1,'2026-11-15T12:00:00Z'), ($2,'2026-11-15T12:00:00Z'), ($1,'2026-11-01T12:00:00Z')`, [ORG, OTRA]);
}
async function correr(par?: [string, string], pertenencias = 1): Promise<Fila[]> {
  await sembrar(pertenencias);
  let sql = readFileSync('SQL_CHG_02_consistencia_entre_analisis.sql', 'utf8').replaceAll('public.', '');
  if (par) sql = sql.replace("NULL::text AS analizado", `'${par[0]}'::text AS analizado`).replace("NULL::text AS candidato", `'${par[1]}'::text AS candidato`);
  return (await db.query<Fila>(sql)).rows;
}
const de = (f: Fila[], bloque: string) => f.filter(x => x.bloque === bloque && !(bloque === '0 · cuenta' && Number(x.o1) === 0)).map(x => x.texto);

describe('SQL_CHG_02, la consistencia entre análisis del mismo par', () => {
  it('LA ORGANIZACIÓN LEÍDA va primera, y sin pertenencia o con dos lo grita y no lee a nadie', async () => {
    const f = await correr();
    expect(f[0]).toMatchObject({ bloque: '0 · cuenta', texto: 'organización leída: ' + ORG + ' · «Mi workspace» · 3 documentos' });
    expect(f[1].texto).toMatch(/^reloj de la base: \d\d\/\d\d\/\d{4} \d\d:\d\d Madrid$/);
    for (const n of [0, 2]) {
      const g = await correr(undefined, n);
      expect(g[0].texto).toBe('⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario ' + USUARIO + ' tiene ' + n +
        ' pertenencias y tiene que tener UNA. TODO LO QUE SIGUE ESTÁ LEYENDO NADA: NO ES UN RESULTADO.');
      expect(de(g, '0 · cuenta')[1]).toBe('análisis rápidos: 0 · exhaustivos: 0 · sin `judgments` guardado: 0 · sin `lecturaDeLasParejas`: 0');
      expect(de(g, '2 · total')).toEqual(['grupos: 0 · con las contradicciones VARIANDO: 0 (de ellos con la MISMA entrada en todos: 0) · con los solapamientos VARIANDO: 0 (con la MISMA entrada: 0)']);
    }
  }, 60_000);

  it('LA CUENTA: sólo rápidos y exhaustivos de la organización, y los pares con más de un análisis del mismo modo', async () => {
    expect(de(await correr(), '0 · cuenta').slice(1)).toEqual([
      'análisis rápidos: 5 · exhaustivos: 2 · sin `judgments` guardado: 1 · sin `lecturaDeLasParejas`: 2',
      'pares con más de un análisis del mismo modo: 3 (rápidos 2, exhaustivos 1)',
      'pulsación: RESUMEN (sin par elegido)',
      'CÓMO SE LEE: en el RÁPIDO los descartes del usuario no confunden (se marcan después de guardar, y esto cuenta lo guardado); el confusor queda acotado al EXHAUSTIVO, con su contador. Misma huella del prompt = el juez leyó lo mismo = la variación es del modelo. Los exclusivos son un PROXY declarado: salen del juicio de la pareja y el usuario no los ve como lista. Se cuenta CUÁNTOS, no CUÁLES: dos análisis con 4 pueden ser 4 distintos.',
    ]);
  }, 60_000);

  it('EL RESUMEN: el recorrido de cada cifra por par y modo, la entrada, los descartes y los avisos', async () => {
    const f = await correr();
    expect(de(f, '1 · resumen')).toEqual([
      'CLI-12_manual.docx → NOR-10_protocolo.docx · rápido · 2 análisis del 17/11/2026 10:00 al 18/11/2026 10:00 · CONTRADICCIONES 1–1 (recorrido 0) · SOLAPAMIENTOS 0–0 (recorrido 0) · exclusivos del juicio sin la lista · modelo: sin guardar · régimen: sin guardar · ENTRADA: sin huella del prompt (anteriores al 11/11) · DESCARTES: no confunden en el rápido · ⚠️ 1 sin juicio de la pareja',
      'NOR-10_protocolo.docx → CLI-12_manual.docx · exhaustivo · 2 análisis del 15/11/2026 10:00 al 16/11/2026 10:00 · CONTRADICCIONES 2–3 (recorrido 1) · menores 0–1 · SOLAPAMIENTOS 0–0 (recorrido 0) · exclusivos del juicio 1–1 · modelo: claude-haiku-4-5 (y 1 sin guardar) · régimen: pareja_entera · ENTRADA: 2 huellas distintas (cambió lo que leyó el juez) · DESCARTES: huellas ya descartadas que no se publicaron 1 · permanentes creados en la organización entre análisis 1 · ⚠️ el analizado tuvo 2 ids (se volvió a subir)',
      'NOR-10_protocolo.docx → CLI-12_manual.docx · rápido · 3 análisis del 12/11/2026 10:00 al 14/11/2026 10:00 · CONTRADICCIONES 4–6 (recorrido 2) · SOLAPAMIENTOS 1–2 (recorrido 1) · exclusivos del juicio 2–3 · modelo: claude-haiku-5-5 · régimen: pareja_entera · ENTRADA: la MISMA en todos (la variación es del modelo) · DESCARTES: no confunden en el rápido · ⚠️ 1 con una tarjeta de solapamiento sin puntos (cuenta 1)',
    ]);
    expect(de(f, '2 · total')).toEqual(['grupos: 3 · con las contradicciones VARIANDO: 2 (de ellos con la MISMA entrada en todos: 1) · con los solapamientos VARIANDO: 1 (con la MISMA entrada: 1)']);
    expect(de(f, '3 · detalle')).toEqual([]);
  }, 60_000);

  it('EL DETALLE del par elegido por prefijo: análisis por análisis, y sin el resumen', async () => {
    const f = await correr(['NOR-10', 'CLI-12']);
    expect(de(f, '0 · cuenta')[3]).toBe('pulsación: DETALLE de NOR-10 → CLI-12 · grupos que casan: 2');
    expect(de(f, '1 · resumen')).toEqual([]);
    expect(de(f, '2 · total')).toEqual([]);
    expect(de(f, '3 · detalle')).toEqual([
      'NOR-10_protocolo.docx → CLI-12_manual.docx · exhaustivo · 1 de 2 · 15/11 10:00:00 · modelo sin guardar · pareja_entera · huella bbbb · contradicciones 3 · menores 1 · solapamientos 0 · exclusivos 1 · ya descartadas sin publicar 0 · descartes permanentes desde el anterior — (es el primero)',
      'NOR-10_protocolo.docx → CLI-12_manual.docx · exhaustivo · 2 de 2 · 16/11 10:00:00 · claude-haiku-4-5 · pareja_entera · huella cccc · contradicciones 2 · menores 0 · solapamientos 0 · exclusivos 1 · ya descartadas sin publicar 1 · descartes permanentes desde el anterior 1 · ⚠️ otro id del analizado',
      'NOR-10_protocolo.docx → CLI-12_manual.docx · rápido · 1 de 3 · 12/11 10:00:00 · claude-haiku-5-5 · pareja_entera · huella aaaa · contradicciones 4 · solapamientos 2 · exclusivos 2',
      'NOR-10_protocolo.docx → CLI-12_manual.docx · rápido · 2 de 3 · 13/11 10:00:00 · claude-haiku-5-5 · pareja_entera · huella aaaa · contradicciones 5 · solapamientos 1 (tarjeta sin puntos) · exclusivos 2',
      'NOR-10_protocolo.docx → CLI-12_manual.docx · rápido · 3 de 3 · 14/11 10:00:00 · claude-haiku-5-5 · pareja_entera · huella aaaa · contradicciones 6 · solapamientos 2 · exclusivos 3',
    ]);
  }, 60_000);

  it('EL PREFIJO lleva la guarda del dígito: NOR-1 no coge NOR-10, y un par que no existe lo avisa', async () => {
    const f = await correr(['NOR-1', 'CLI-12']);
    expect(de(f, '0 · cuenta')[3]).toBe('pulsación: DETALLE de NOR-1 → CLI-12 · grupos que casan: 0 ⚠️ NINGUNO: revisa los nombres');
    expect(de(f, '3 · detalle')).toEqual([]);
  }, 60_000);
});
