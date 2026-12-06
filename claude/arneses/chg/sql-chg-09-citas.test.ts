import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { normalize } from '@/lib/analysis/normalize';

/**
 * EL ARNÉS DE SQL_CHG_09_citas_en_full_text.sql (06/12/2026), en PGlite. Las cuentas, a mano y escritas antes de
 * ejecutar.
 * LOS DOCUMENTOS: NOR-10 (REV) con un `full_text` de dos secciones y tres trozos activos (generación 2), el tercero con el
 * título de su sección pegado delante, como hace `subdivideSection`; y un trozo de la generación 1 con una frase que ya
 * no está. CLI-12 (CAND), con un trozo que no es suyo de verdad («Frase solo del otro documento»). NOR-11 (SINTEXTO) sin
 * full_text. BORRADO no existe.
 * LAS CITAS DEL ANALIZADO: Q_FT está; Q_TIT cruza el título pegado (sólo en el trozo 2); Q_MAY está con mayúsculas
 * acentuadas y signos; Q_TILDE es Q_FT sin la tilde y NO está (la normalización de la puerta no las quita); Q_EDIT sólo
 * está en la generación vieja; Q_OTRO sólo está en un trozo de OTRO documento. Las del candidato: C_OK está, C_NBSP está
 * con un espacio duro, Q_VACIA se queda en nada.
 * LOS ANÁLISIS: P1 y P2, las pasadas de A (esfuerzo medium); P3, la misma huella con esfuerzo high, y P4, un exhaustivo:
 * sólo en B. P1 lleva además un hallazgo contra NOR-11, que A no cuenta (sólo CLI-12), y una tarjeta sin puntos. P2, una
 * contradicción tabular. Y un análisis de otra organización que no cuenta en ninguno.
 *   A: 6 hallazgos, 12 lados: en full_text 7, sólo en un trozo 2, en ninguno 3.
 *   B: 9 hallazgos, 18 lados: en full_text 8, sólo en un trozo 2, en ninguno 5, sin full_text 1, ya no está 1, vacía 1.
 */
const USUARIO = 'a9625e93-af2a-4416-a465-5c2fa2a25bdf';
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const OTRA = '99999999-9999-9999-9999-999999999999';
const REV = '00000001-0000-0000-0000-000000000000';
const SINTEXTO = '0000000b-0000-0000-0000-000000000000';
const CAND = '0000000c-0000-0000-0000-000000000000';
const BORRADO = 'dddddddd-0000-0000-0000-000000000000';
const HUELLA = '5734d0b9869a11a4';

const FULL_REV = 'Intro del protocolo.\n\n# 2. Responsables\n\nLa correcta ejecución depende de todos.\n\n'
  + '## 2.2. Personal auxiliar\n\nEl personal auxiliar limpia el instrumental.';
const Q_FT = 'La correcta ejecución depende de todos.';
const Q_TIT = 'Responsables. 2.2. Personal auxiliar: El personal auxiliar limpia';
const Q_MAY = 'LA CORRECTA EJECUCIÓN, «DEPENDE» DE TODOS';
const Q_TILDE = 'la correcta ejecucion depende';
const Q_EDIT = 'Una frase que el usuario editó y ya no está';
const Q_OTRO = 'Frase solo del otro documento';
const C_OK = 'El Coordinador de Calidad decide la retirada.';
const C_NBSP = 'El Coordinador\u00a0de Calidad';
const Q_VACIA = '«…»';

const contra = (n: string, e: string, cand = CAND) => ({ topic: 'x', newDocSays: n, existingDocSays: e, existingDocumentId: cand });
const pasada = (esfuerzo: string, resto: object) => ({
  lecturaDeLasParejas: [{ documentId: CAND, huellaDelPrompt: HUELLA }],
  llamadasAlModelo: { peticiones: [{ etapa: 'juez', parametros: { esfuerzo } }] },
  ...resto,
});

interface Fila { bloque: string; o1: number; o2: number; texto: string }
let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`SET TIME ZONE 'UTC';
    CREATE TABLE organizations (id uuid, name text);
    CREATE TABLE memberships (user_id uuid, org_id uuid);
    CREATE TABLE documents (id uuid, org_id text, name text, active_generation int, full_text text);
    CREATE TABLE document_chunks (document_id uuid, generation int, chunk_index int, chunk_type text, text text);
    CREATE TABLE analysis_results (id uuid DEFAULT gen_random_uuid(), org_id text, created_at timestamptz, analysis_type text,
                                   document_id uuid, document_name text, analysis jsonb);`);
}, 120_000);
afterAll(async () => { await db.close(); });

async function sembrar(pertenencias = 1) {
  await db.exec('DELETE FROM memberships; DELETE FROM organizations; DELETE FROM documents; DELETE FROM document_chunks; DELETE FROM analysis_results;');
  await db.query(`INSERT INTO organizations VALUES ($1, 'Mi workspace'), ($2, 'Ajena')`, [ORG, OTRA]);
  if (pertenencias >= 1) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  if (pertenencias >= 2) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, OTRA]);
  await db.query(`INSERT INTO documents VALUES ($1,$5,'NOR-10.docx',2,$6), ($2,$5,'CLI-12.docx',1,$7), ($3,$5,'NOR-11.docx',1,NULL),
                  ($4,$8,'AJENO.docx',1,'nada')`,
    [REV, CAND, SINTEXTO, '0000000a-0000-0000-0000-000000000000', ORG, FULL_REV, C_OK, OTRA]);
  const trozo = (doc: string, gen: number, i: number, t: string) =>
    db.query(`INSERT INTO document_chunks VALUES ($1,$2,$3,'text',$4)`, [doc, gen, i, t]);
  await trozo(REV, 2, 0, 'Intro del protocolo.');
  await trozo(REV, 2, 1, '# 2. Responsables\n\nLa correcta ejecución depende de todos.');
  await trozo(REV, 2, 2, '# 2. Responsables\n\n## 2.2. Personal auxiliar\n\nEl personal auxiliar limpia el instrumental.');
  await trozo(REV, 1, 0, Q_EDIT);
  await trozo(CAND, 1, 0, C_OK);
  await trozo(CAND, 1, 1, Q_OTRO);
  await trozo(SINTEXTO, 1, 0, 'algo');
  const an = (org: string, dia: string, tipo: string, a: object) =>
    db.query(`INSERT INTO analysis_results (org_id, created_at, analysis_type, document_id, document_name, analysis)
              VALUES ($1, $2, $3, $4, 'NOR-10.docx', $5)`, [org, `2026-12-${dia}T10:00:00Z`, tipo, REV, JSON.stringify(a)]);
  await an(ORG, '02', 'quick', pasada('medium', {
    discrepancies: [contra(Q_FT, C_OK), contra(Q_TIT, C_NBSP), contra(Q_OTRO, C_OK, SINTEXTO)],
    minorInconsistencies: [contra(Q_MAY, C_OK)],
    overlaps: [{ existingDocumentId: CAND, puntos: [{ citaNuevo: Q_TILDE, citaExistente: C_OK }] },
               { existingDocumentId: CAND, descripcion: 'una tarjeta sin puntos' }],
  }));
  await an(ORG, '03', 'quick', pasada('medium', {
    discrepancies: [contra(Q_TIT, C_OK), { ...contra('fila | 1', 'fila | 2'), origen: 'diff_tabular' }],
  }));
  await an(ORG, '04', 'quick', pasada('high', { discrepancies: [contra(Q_EDIT, Q_VACIA)] }));
  await an(ORG, '05', 'exhaustive', { discrepancies: [contra(Q_FT, 'Lo que dijo un borrado', BORRADO)] });
  await an(OTRA, '05', 'quick', pasada('medium', { discrepancies: [contra(Q_TILDE, C_OK)] }));
}
const SQL = () => readFileSync('SQL_CHG_09_citas_en_full_text.sql', 'utf8').replaceAll('public.', '');
async function leer(sql = SQL()): Promise<Fila[]> { return (await db.query<Fila>(sql)).rows; }
const de = (f: Fila[], bloque: string) => f.filter(x => x.bloque === bloque).map(x => x.texto);

describe('SQL_CHG_09, las citas publicadas en el full_text de su documento', () => {
  it('LA SIEMBRA DICE LO QUE DICE LA CABECERA, medida con normalize() del producto', () => {
    const n = normalize;
    expect(n(FULL_REV).includes(n(Q_FT))).toBe(true);
    expect(n(FULL_REV).includes(n(Q_MAY))).toBe(true);
    expect(n(FULL_REV).includes(n(Q_TIT))).toBe(false);
    expect(n('# 2. Responsables\n\n## 2.2. Personal auxiliar\n\nEl personal auxiliar limpia el instrumental.').includes(n(Q_TIT))).toBe(true);
    expect(n(FULL_REV).includes(n(Q_TILDE))).toBe(false);
    expect(n(C_OK).includes(n(C_NBSP))).toBe(true);
    expect(n(Q_VACIA)).toBe('');
  });

  it('EL TITULAR Y EL REPARTO POR TIPO Y LADO', async () => {
    await sembrar();
    const f = await leer();
    expect(de(f, '0 · titular')).toEqual([
      'organización leída: ' + ORG + ' · «Mi workspace» · 3 documentos',
      'A · LAS NUEVE PASADAS (NOR-10 ↔ CLI-12, esfuerzo «medium») · 2 análisis con citas, de 2 (del 02/12/2026 al 03/12/2026) · '
        + 'LADOS DE CITA: 12 · 1 · en full_text: 7 · 2 · sólo en un trozo: 2 · 3 · en ninguno: 3 · 4 · documento sin full_text: 0 · '
        + '5 · documento que ya no está: 0 · 6 · cita vacía: 0',
      'B · TODO LO PUBLICADO EN LA ORGANIZACIÓN · 4 análisis con citas, de 4 (del 02/12/2026 al 05/12/2026) · '
        + 'LADOS DE CITA: 18 · 1 · en full_text: 8 · 2 · sólo en un trozo: 2 · 3 · en ninguno: 5 · 4 · documento sin full_text: 1 · '
        + '5 · documento que ya no está: 1 · 6 · cita vacía: 1',
    ]);
    expect(de(f, '1 · A por tipo y lado')).toEqual([
      'contradicción · analizado: 3 lados · en full_text 1 · sólo en un trozo 2 · en ninguno 0',
      'contradicción · candidato: 3 lados · en full_text 3 · sólo en un trozo 0 · en ninguno 0',
      'contradicción tabular · analizado: 1 lados · en full_text 0 · sólo en un trozo 0 · en ninguno 1',
      'contradicción tabular · candidato: 1 lados · en full_text 0 · sólo en un trozo 0 · en ninguno 1',
      'inconsistencia menor · analizado: 1 lados · en full_text 1 · sólo en un trozo 0 · en ninguno 0',
      'inconsistencia menor · candidato: 1 lados · en full_text 1 · sólo en un trozo 0 · en ninguno 0',
      'solapamiento · analizado: 1 lados · en full_text 0 · sólo en un trozo 0 · en ninguno 1',
      'solapamiento · candidato: 1 lados · en full_text 1 · sólo en un trozo 0 · en ninguno 0',
    ]);
    const b = de(f, '2 · B por tipo y lado');
    expect(b).toContain('contradicción · analizado: 6 lados · en full_text 2 · sólo en un trozo 2 · en ninguno 2');
    expect(b).toContain('contradicción · candidato: 6 lados · en full_text 3 · sólo en un trozo 0 · en ninguno 0'
      + ' · sin full_text, documento que no está o cita vacía 3');
  }, 60_000);

  it('LAS QUE NO ESTÁN EN full_text, ENTERAS, con el trozo donde sí están', async () => {
    await sembrar();
    const f = await leer();
    expect(de(f, '3 · A fuera de full_text')).toEqual([
      '2 · sólo en un trozo · lado analizado · «NOR-10.docx» · 00000001 · está en el trozo 2 · contradicción · publicada 2 veces '
        + 'en 2 análisis (del 02/12/2026 al 03/12/2026) · «' + Q_TIT + '»',
      '3 · en ninguno · lado candidato · «CLI-12.docx» · 0000000c · contradicción tabular · publicada 1 vez en 1 análisis '
        + '(del 03/12/2026 al 03/12/2026) · «fila | 2»',
      '3 · en ninguno · lado analizado · «NOR-10.docx» · 00000001 · contradicción tabular · publicada 1 vez en 1 análisis '
        + '(del 03/12/2026 al 03/12/2026) · «fila | 1»',
      '3 · en ninguno · lado analizado · «NOR-10.docx» · 00000001 · solapamiento · publicada 1 vez en 1 análisis '
        + '(del 02/12/2026 al 02/12/2026) · «' + Q_TILDE + '»',
    ]);
    const b = de(f, '4 · B fuera de full_text');
    expect(b).toHaveLength(9);   // sólo en un trozo 1 (Q_TIT, sus dos veces en una fila) + en ninguno 5 + 1 + 1 + 1
    expect(b).toContain('3 · en ninguno · lado analizado · «NOR-10.docx» · 00000001 · contradicción · publicada 1 vez en 1 análisis '
      + '(del 02/12/2026 al 02/12/2026) · «' + Q_OTRO + '»');
    expect(b).toContain('3 · en ninguno · lado analizado · «NOR-10.docx» · 00000001 · contradicción · publicada 1 vez en 1 análisis '
      + '(del 04/12/2026 al 04/12/2026) · «' + Q_EDIT + '»');
    expect(b).toContain('4 · documento sin full_text · lado candidato · «NOR-11.docx» · 0000000b · contradicción · publicada 1 vez '
      + 'en 1 análisis (del 02/12/2026 al 02/12/2026) · «' + C_OK + '»');
    expect(b).toContain('5 · documento que ya no está · lado candidato · «(no está)» · dddddddd · contradicción · publicada 1 vez '
      + 'en 1 análisis (del 05/12/2026 al 05/12/2026) · «Lo que dijo un borrado»');
    expect(b).toContain('6 · cita vacía · lado candidato · «CLI-12.docx» · 0000000c · contradicción · publicada 1 vez '
      + 'en 1 análisis (del 04/12/2026 al 04/12/2026) · «' + Q_VACIA + '»');
  }, 60_000);

  it('LOS CONTROLES: fallan con los números de producción y cuadran con los de la siembra', async () => {
    await sembrar();
    expect(de(await leer(), '5 · controles')).toEqual([
      'pasadas de A: 2 · esperadas: 9 · ⚠️⚠️ FALLA',
      'pares de contradicción publicados en A: 3 (SQL_CHG_07: 41) · puntos de solapamiento: 1 (SQL_CHG_07: 30) · ⚠️⚠️ FALLA',
      'candidato CLI-12 en la organización: 1 (tiene que ser uno) · OK',
    ]);
    const conLaSiembra = SQL().replace('9 AS esperado', '2 AS esperado').replace('41 AS ref_contradicciones', '3 AS ref_contradicciones')
      .replace('30 AS ref_solapamientos', '1 AS ref_solapamientos');
    expect(de(await leer(conLaSiembra), '5 · controles').every(t => t.endsWith(' · OK'))).toBe(true);
  }, 60_000);

  it('SIN LA ORGANIZACIÓN RESUELTA, LO DICE Y NO CUENTA NADA', async () => {
    await sembrar(2);
    const t = de(await leer(), '0 · titular');
    expect(t[0]).toContain('⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN');
    expect(t[2]).toContain('0 análisis con citas, de 0');
  }, 60_000);
});
