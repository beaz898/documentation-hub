import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { FRASES as F } from './textos';

/**
 * EL ARNÉS DE SQL_CHG_01_inventario_de_la_siembra.sql (02/12/2026), en PGlite. Un corpus sintético con un caso de
 * cada estado: los dos lados en el texto y en un trozo (A, B), una frase partida entre dos trozos (C), una frase cambiada
 * con el ancla intacta (D en CLI-12), una frase sólo en los trozos porque la fila no tiene texto completo (el quinto en
 * NOR-11), un documento que falta (CLI-13: las tres del control) y un lado sin frase ni ancla (la negación en NOR-11).
 * Y el ruido: un NOR-100 que no es NOR-10, CLI-13 entero en OTRA organización, y un análisis de otra organización que
 * nombra a NOR-11 como candidato.
 */
// USUARIO y ORG DISTINTOS a propósito (ver el arnés de SQL_INV_01).
const USUARIO = 'a9625e93-af2a-4416-a465-5c2fa2a25bdf';
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const OTRA = '99999999-9999-9999-9999-999999999999';
const N10 = '0000000a-0000-0000-0000-000000000000';
const C12 = '0000000b-0000-0000-0000-000000000000';
const N11 = '0000000c-0000-0000-0000-000000000000';
const N100 = '0000000d-0000-0000-0000-000000000000';
const O10 = '0000000e-0000-0000-0000-000000000000';
const C12_BIS = '0000000f-0000-0000-0000-000000000000';
const R13 = '00000001-0000-0000-0000-000000000000';   // ruido: CLI-13 en otra organización

interface Fila { bloque: string; n: number; texto: string }
let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`SET TIME ZONE 'UTC';
    CREATE TABLE organizations (id uuid, name text);
    CREATE TABLE memberships (user_id uuid, org_id uuid);
    CREATE TABLE documents (id uuid, org_id text, name text, source text, active_generation int, created_at timestamptz, full_text text);
    CREATE TABLE document_chunks (document_id uuid, generation int, chunk_index int, text text);
    CREATE TABLE analysis_results (id uuid DEFAULT gen_random_uuid(), org_id text, document_id uuid, analysis jsonb);`);
}, 120_000);
afterAll(async () => { await db.close(); });

// D en CLI-12 con la frase cambiada y el ancla intacta: otra versión del documento
const D_CLI_OTRA = F.D_CLI.replace('(vacaciones, baja)', '(vacaciones, baja o formación)');
// las mayúsculas acentuadas, saltos de línea y espacios duros, que la normalización tiene que tragarse
const conRuido = (s: string) => s.replace('Director Clínico', 'DIRECTOR CLÍNICO').replace(/ de /, '\n de ');

async function sembrar(opciones: { pertenencias?: number; dosCli12?: boolean } = {}) {
  const pertenencias = opciones.pertenencias ?? 1;
  await db.exec('DELETE FROM memberships; DELETE FROM organizations; DELETE FROM documents; DELETE FROM document_chunks; DELETE FROM analysis_results;');
  await db.query(`INSERT INTO organizations VALUES ($1, 'Mi workspace'), ($2, 'Ajena')`, [ORG, OTRA]);
  if (pertenencias >= 1) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  if (pertenencias >= 2) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, OTRA]);
  const doc = (id: string, org: string, nombre: string, gen: number, alta: string, texto: string | null, origen: string | null = 'manual') =>
    db.query('INSERT INTO documents VALUES ($1,$2,$3,$4,$5,$6,$7)', [id, org, nombre, origen, gen, alta, texto]);
  const trozo = (id: string, gen: number, i: number, texto: string) =>
    db.query('INSERT INTO document_chunks VALUES ($1,$2,$3,$4)', [id, gen, i, texto]);

  await doc(N10, ORG, 'NOR-10_protocolo.docx', 2, '2026-11-20T08:00:00Z', [conRuido(F.A_NOR), F.B_NOR, F.C_NOR, F.D_NOR].join('\n\n'));
  await trozo(N10, 2, 0, conRuido(F.A_NOR) + '\n\n' + F.B_NOR);
  await trozo(N10, 2, 1, F.D_NOR);
  await trozo(N10, 2, 2, F.C_NOR.slice(0, 120));          // C, partida entre dos trozos
  await trozo(N10, 2, 3, F.C_NOR.slice(120));
  await trozo(N10, 1, 0, F.C_NOR);                        // la generación vieja la tiene entera, y no cuenta
  await doc(C12, ORG, 'CLI-12_manual.docx', 1, '2026-11-20T09:00:00Z', [F.A_CLI, F.B_CLI, F.C_CLI, D_CLI_OTRA, F.QUINTO_CLI].join('\n'), null);
  for (const [i, t] of [F.A_CLI, F.B_CLI, F.C_CLI, D_CLI_OTRA, F.QUINTO_CLI].entries()) await trozo(C12, 1, i, t);
  // NOR-11 sin texto completo: sólo los trozos; y sin la negación (ni la frase ni el ancla)
  await doc(N11, ORG, 'NOR-11_residuos.docx', 1, '2026-11-21T08:00:00Z', null);
  for (const [i, t] of [F.QUINTO_NOR, F.PLAZO_NOR, F.LUGAR_NOR].entries()) await trozo(N11, 1, i, t);
  // NOR-100 lleva las frases de NOR-10 y no es NOR-10
  await doc(N100, ORG, 'NOR-100_otro.docx', 1, '2026-11-21T09:00:00Z', [F.A_NOR, F.D_NOR].join('\n'));
  await trozo(N100, 1, 0, F.A_NOR);
  await doc(O10, ORG, 'OPE-10_tarifario.xlsx', 1, '2026-11-22T08:00:00Z', 'tarifas');
  if (opciones.dosCli12) await doc(C12_BIS, ORG, 'CLI-12_manual (1).docx', 1, '2026-11-23T08:00:00Z', F.A_CLI);
  // ruido: CLI-13 entero en otra organización
  await doc(R13, OTRA, 'CLI-13_instrucciones.docx', 1, '2026-11-20T08:00:00Z', [F.PLAZO_CLI, F.LUGAR_CLI, F.NEG_CLI].join('\n'));
  await trozo(R13, 1, 0, [F.PLAZO_CLI, F.LUGAR_CLI, F.NEG_CLI].join('\n'));

  const an = (org: string, docId: string, analisis: object) =>
    db.query('INSERT INTO analysis_results (org_id, document_id, analysis) VALUES ($1,$2,$3)', [org, docId, JSON.stringify(analisis)]);
  // NOR-10 analizado dos veces contra CLI-12: CLI-12 cuenta UNA vez por análisis aunque salga en el juicio y en lo publicado
  await an(ORG, N10, { judgments: [{ documentId: C12 }], discrepancies: [{ existingDocumentId: C12 }] });
  await an(ORG, N10, { judgments: [{ documentId: C12 }], discrepancies: [] });
  // NOR-11 analizado una vez, con un análisis viejo sin `judgments`: CLI-12 sale sólo por lo publicado
  await an(ORG, N11, { discrepancies: [{ existingDocumentId: C12 }] });
  // ruido: otra organización nombra a NOR-11 como candidato
  await an(OTRA, R13, { judgments: [{ documentId: N11 }], discrepancies: [] });
}
async function correr(opciones: { pertenencias?: number; dosCli12?: boolean } = {}): Promise<Fila[]> {
  await sembrar(opciones);
  const sql = readFileSync('SQL_CHG_01_inventario_de_la_siembra.sql', 'utf8').replaceAll('public.', '');
  return (await db.query<Fila>(sql)).rows;
}
const de = (f: Fila[], bloque: string) => f.filter(x => x.bloque === bloque && !(bloque === '0 · cuenta' && Number(x.n) === 0)).map(x => x.texto);

describe('SQL_CHG_01, el inventario de la siembra', () => {
  it('LA ORGANIZACIÓN LEÍDA va primera, y sin pertenencia o con dos lo grita y no lee a nadie', async () => {
    const f = await correr();
    expect(f[0]).toMatchObject({ bloque: '0 · cuenta', texto: 'organización leída: ' + ORG + ' · «Mi workspace» · 5 documentos' });
    for (const n of [0, 2]) {
      const g = await correr({ pertenencias: n });
      expect(g[0].texto).toBe('⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario ' + USUARIO + ' tiene ' + n +
        ' pertenencias y tiene que tener UNA. TODO LO QUE SIGUE ESTÁ LEYENDO NADA: NO ES UN RESULTADO.');
      expect(de(g, '1 · documentos')).toEqual(['documentos en el corpus: 0 · con texto completo: 0 · con trozos en la generación activa: 0']);
    }
  }, 60_000);

  it('LOS CONTROLES pasan con un código por documento, y el tercero FALLA con dos CLI-12', async () => {
    expect(de(await correr(), '0 · control')).toEqual([
      'la normalización: «  Árbol\\nÑU  ü» sale «arbol nu u» → OK',
      'anclas dentro de su frase: 16 de 16 → OK',
      'códigos de los casos con MÁS DE UN documento: ninguno → OK',
    ]);
    expect(de(await correr({ dosCli12: true }), '0 · control')[2]).toBe('códigos de los casos con MÁS DE UN documento: CLI-12 (2) → ⚠️⚠️ FALLA');
  }, 60_000);

  it('LOS DOCUMENTOS: código, generación, texto, trozos de la generación activa, y análisis de la organización', async () => {
    const d = de(await correr(), '1 · documentos');
    expect(d).toEqual([
      'documentos en el corpus: 5 · con texto completo: 4 · con trozos en la generación activa: 4',
      'CLI-12 · CLI-12_manual.docx · id ' + C12 + ' · origen manual · generación activa 1 · texto completo sí · trozos 5 · análisis como analizado 0 · como candidato 3 · alta 20/11/2026 10:00',
      'NOR-10 · NOR-10_protocolo.docx · id ' + N10 + ' · origen manual · generación activa 2 · texto completo sí · trozos 4 · análisis como analizado 2 · como candidato 0 · alta 20/11/2026 09:00',
      'NOR-100 · NOR-100_otro.docx · id ' + N100 + ' · origen manual · generación activa 1 · texto completo sí · trozos 1 · análisis como analizado 0 · como candidato 0 · alta 21/11/2026 10:00',
      'NOR-11 · NOR-11_residuos.docx · id ' + N11 + ' · origen manual · generación activa 1 · texto completo NO · trozos 3 · análisis como analizado 1 · como candidato 0 · alta 21/11/2026 09:00',
      'OPE-10 · OPE-10_tarifario.xlsx · id ' + O10 + ' · origen manual · generación activa 1 · texto completo sí · trozos 0 · análisis como analizado 0 · como candidato 0 · alta 22/11/2026 09:00',
    ]);
  }, 60_000);

  it('LOS CASOS: los dos lados, la frase partida, la otra versión, el documento que falta y el lado sin frase', async () => {
    expect(de(await correr(), '2 · casos')).toEqual([
      'casos con LOS DOS LADOS: 4 de 8 · sin pareja: D, control 1 · plazo, control 2 · lugar, control 3 · negación',
      'A (sembrado, SIEMBRA_corpus_ampliado.md §1) → LOS DOS LADOS: se puede medir',
      '   NOR-10: 1 documento · frase en el texto completo: 1 · en un solo trozo: 1 · ancla: 1',
      '   CLI-12: 1 documento · frase en el texto completo: 1 · en un solo trozo: 1 · ancla: 1',
      'B (sembrado, SIEMBRA_corpus_ampliado.md §1) → LOS DOS LADOS: se puede medir',
      '   NOR-10: 1 documento · frase en el texto completo: 1 · en un solo trozo: 1 · ancla: 1',
      '   CLI-12: 1 documento · frase en el texto completo: 1 · en un solo trozo: 1 · ancla: 1',
      'C (sembrado, SIEMBRA_corpus_ampliado.md §1) → LOS DOS LADOS: se puede medir · ⚠️ una frase está en el texto completo pero partida entre dos trozos',
      '   NOR-10: 1 documento · frase en el texto completo: 1 · en un solo trozo: 0 · ancla: 1',
      '   CLI-12: 1 documento · frase en el texto completo: 1 · en un solo trozo: 1 · ancla: 1',
      'D (NO sembrado (hallazgo real), SIEMBRA_corpus_ampliado.md §1) → ⚠️ SIN PAREJA, NO SE PUEDE MEDIR: CLI-12 ESTÁ, PERO ES OTRA VERSIÓN: la frase no, el ancla sí',
      '   NOR-10: 1 documento · frase en el texto completo: 1 · en un solo trozo: 1 · ancla: 1',
      '   CLI-12: 1 documento · frase en el texto completo: 0 · en un solo trozo: 0 · ancla: 1',
      'el quinto (NO sembrado (hallazgo real), SIEMBRA_corpus_ampliado.md §9) → LOS DOS LADOS: se puede medir',
      '   NOR-11: 1 documento · frase en el texto completo: 0 · en un solo trozo: 1 · ancla: 1',
      '   CLI-12: 1 documento · frase en el texto completo: 1 · en un solo trozo: 1 · ancla: 1',
      'control 1 · plazo (sembrado, SIEMBRA_caso_control.md) → ⚠️ SIN PAREJA, NO SE PUEDE MEDIR: NO ESTÁ CLI-13',
      '   NOR-11: 1 documento · frase en el texto completo: 0 · en un solo trozo: 1 · ancla: 1',
      '   CLI-13: 0 documentos · frase en el texto completo: 0 · en un solo trozo: 0 · ancla: 0',
      'control 2 · lugar (sembrado, SIEMBRA_caso_control.md) → ⚠️ SIN PAREJA, NO SE PUEDE MEDIR: NO ESTÁ CLI-13',
      '   NOR-11: 1 documento · frase en el texto completo: 0 · en un solo trozo: 1 · ancla: 1',
      '   CLI-13: 0 documentos · frase en el texto completo: 0 · en un solo trozo: 0 · ancla: 0',
      'control 3 · negación (sembrado, SIEMBRA_caso_control.md) → ⚠️ SIN PAREJA, NO SE PUEDE MEDIR: NOR-11 ESTÁ, PERO SIN LA FRASE NI EL ANCLA · NO ESTÁ CLI-13',
      '   NOR-11: 1 documento · frase en el texto completo: 0 · en un solo trozo: 0 · ancla: 0',
      '   CLI-13: 0 documentos · frase en el texto completo: 0 · en un solo trozo: 0 · ancla: 0',
    ]);
  }, 60_000);

  it('LOS SEMBRADOS: los que no están, el que está sin análisis, y los análisis de otra organización no cuentan', async () => {
    expect(de(await correr(), '3 · sembrados')).toEqual([
      'NOR-10 (SIEMBRA_corpus_ampliado.md) → está, en 2 análisis como analizado y 0 como candidato',
      'CLI-12 (SIEMBRA_corpus_ampliado.md) → está, en 0 análisis como analizado y 3 como candidato',
      'NOR-11 (SIEMBRA_caso_control.md) → está, en 1 análisis como analizado y 0 como candidato',
      'CLI-13 (SIEMBRA_caso_control.md) → NO ESTÁ EN EL CORPUS',
      'OPE-10 (SIEMBRA_corpus_ampliado.md y SIEMBRA_OPE-15.md) → ⚠️ ESTÁ, Y NO APARECE EN NINGÚN ANÁLISIS',
      'OPE-11 (SIEMBRA_corpus_ampliado.md y SIEMBRA_OPE-14.md) → NO ESTÁ EN EL CORPUS',
      'OPE-14 (SIEMBRA_OPE-14.md) → NO ESTÁ EN EL CORPUS',
      'OPE-15 (SIEMBRA_OPE-15.md) → NO ESTÁ EN EL CORPUS',
      'CLI-20 (SIEMBRA_CLI-20.md) → NO ESTÁ EN EL CORPUS',
      'RRHH-08 (SIEMBRA_guardias_cobertura.md) → NO ESTÁ EN EL CORPUS',
      'OPE-13 (SIEMBRA_guardias_cobertura.md) → NO ESTÁ EN EL CORPUS',
    ]);
    expect(de(await correr({ dosCli12: true }), '3 · sembrados')[1]).toBe(
      'CLI-12 (SIEMBRA_corpus_ampliado.md) → está, en 0 análisis como analizado y 3 como candidato · ⚠️ 2 documentos con este código');
  }, 60_000);
});
