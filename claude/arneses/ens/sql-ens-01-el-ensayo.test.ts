import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * EL ARNÉS DE SQL_ENS_01_el_ensayo_NOR-11.sql y de su gemelo NOR-10 (18/12/2026), en PGlite. Escenas:
 *   · NOR-11 en la organización del ensayo, con un rápido viejo y el último con la criba v1: CLI-13 al juez, RRHH-10
 *     encontrado por su párrafo sembrado, RRHH-09 sólo por el principio, OPE-01 con un trozo sin fila y otro sin
 *     encabezado, OPE-16 fuera de la cola; cuatro tarjetas (una por id contra CLI-13, una por nombre contra RRHH-10,
 *     una de tabla, una menor contra RRHH-09) y dos solapamientos;
 *   · NOR-10 con OPE-16 al juez por su párrafo sembrado y RRHH-09 fuera de los 100 guardados;
 *   · un rápido sin criba por fallo, un documento sin rápidos, otra organización, dos pertenencias, nombres que casan
 *     con dos, un control que falta y una frase sembrada que no está.
 * Los parámetros se sustituyen en el texto del SQL, como haría el director.
 */
const USUARIO = 'b109fa08-c443-46e0-b5a1-eb8f784a6b26';
const ORG = '11111111-1111-1111-1111-111111111111';
const OTRA = '99999999-9999-9999-9999-999999999999';
const id = (n: number) => `000000${String(n).padStart(2, '0')}-0000-0000-0000-000000000000`;
const N11 = id(11), C13 = id(13), R09 = id(9), R10 = id(10), O16 = id(16), O01 = id(1), N10 = id(20), R91 = id(91);
const N12 = id(12), N13 = id(14), AJ = id(99);
type Fila = { bloque: string; o1: number; texto: string };

const SQL11 = readFileSync('SQL_ENS_01_el_ensayo_NOR-11.sql', 'utf8');
const SQL10 = readFileSync('SQL_ENS_01_el_ensayo_NOR-10.sql', 'utf8');
const PARAM = "'NOR-11'::text AS analizado";

const pa = (consulta: number, trozo: number, score: number) => ({ consulta, trozo, score });

let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`SET TIME ZONE 'UTC';
    CREATE TABLE memberships (user_id uuid, org_id uuid);
    CREATE TABLE organizations (id uuid, name text);
    CREATE TABLE documents (id uuid, org_id uuid, name text, chunk_count int, analysis_status text, active_generation int);
    CREATE TABLE document_chunks (document_id uuid, org_id text, generation int, chunk_index int, text text);
    CREATE TABLE analysis_results (id uuid DEFAULT gen_random_uuid(), org_id uuid, created_at timestamptz, analysis_type text,
                                   document_id uuid, analysis jsonb, pipeline_counters jsonb);`);
  await db.query('INSERT INTO organizations VALUES ($1, $2), ($3, $4)', [ORG, 'Ensayo', OTRA, 'Otra']);
  const docs: Array<[string, string, string, number, number]> = [
    [N11, ORG, 'NOR-11_gestion.docx', 4, 1], [C13, ORG, 'CLI-13_instr.docx', 4, 2], [R09, ORG, 'RRHH-09_manual.md', 3, 1],
    [R10, ORG, 'RRHH-10_plan.md', 3, 1], [O16, ORG, 'OPE-16_politica.md', 2, 1], [O01, ORG, 'OPE-01.docx', 3, 1],
    [N10, ORG, 'NOR-10_protocolo.docx', 3, 1], [R91, ORG, 'RRHH-091_otro.md', 1, 1], [N12, ORG, 'NOR-12_x.docx', 1, 1],
    [N13, ORG, 'NOR-13_x.docx', 1, 1], [AJ, OTRA, 'NOR-11_gestion.docx', 4, 1],
  ];
  for (const [i, o, n, c, g] of docs) await db.query('INSERT INTO documents VALUES ($1,$2,$3,$4,$5,$6)', [i, o, n, c, 'analizado', g]);
  const trozos: Array<[string, number, number, string]> = [
    [N11, 1, 0, '# DENTAVIA\n# 9 de febrero de 2026'], [N11, 1, 1, '## 2 · Principio general\nno más de 72 horas'],
    [N11, 1, 2, '## 6 · Retirada por gestor autorizado\nun punto de retirada centralizado en Chamberí'], [N11, 1, 3, 'continuación sin encabezado'],
    [C13, 1, 3, '## 9 · De la generación vieja'],
    [C13, 2, 0, '# DENTAVIA\ncabecera'], [C13, 2, 1, '## 2 · Regla general\n7 días'], [C13, 2, 3, '## 5 · Dónde se retiran'],
    [R09, 1, 0, '# Manual de acogida\n## 1. Bienvenida'], [R09, 1, 1, '## 7. Proveedores\nhasta DIEZ  días\nnaturales antes'],
    [R09, 1, 2, '## 8. Cierre'],
    [R10, 1, 0, '# Plan de comunicación'], [R10, 1, 1, '## 5. Preguntas\nla red no tiene un punto de retirada centralizado'],
    [R10, 1, 2, '## 6. Otro'],
    [O16, 1, 0, '# Política de compras'], [O16, 1, 1, '## 6. Contratos\ncon una periodicidad trimestral: el laboratorio'],
    [O16, 1, 2, 'una periodicidad trimestral: el laboratorio (el solape)'],
    [O01, 1, 0, '# Apertura'], [O01, 1, 2, 'texto sin encabezado'],
    [N10, 1, 0, '# DENTAVIA'], [N10, 1, 1, '## 10.2 Control biológico\nsemanalmente, todos los\nlunes'],
    [N10, 1, 2, 'y otra vez todos los lunes'],
    [R91, 1, 0, 'diez días naturales'], [AJ, 1, 0, '# otra'],
  ];
  for (const [d, g, i, t] of trozos) {
    await db.query('INSERT INTO document_chunks VALUES ($1,$2,$3,$4,$5)', [d, d === AJ ? OTRA : ORG, g, i, t]);
  }
  const an = (org: string, cuando: string, tipo: string, doc: string, analysis: object, c: object | null) =>
    db.query('INSERT INTO analysis_results (org_id, created_at, analysis_type, document_id, analysis, pipeline_counters) VALUES ($1,$2,$3,$4,$5,$6)',
      [org, cuando, tipo, doc, JSON.stringify(analysis), c === null ? null : JSON.stringify(c)]);
  const criba11 = {
    version: 1, consultas: 4, topK: 25, msBusqueda: 800, documentosConIndicios: 4, topeDeLaColaGuardada: 100,
    documentosPorTrozo: [0, 2, 1],
    cola: [
      { documentId: C13, puesto: 1, trozos: 4, mejorScore: 0.95, afin: true, alJuez: true, parejas: [pa(2, 3, 0.95), pa(0, 0, 0.94), pa(1, 1, 0.93)] },
      { documentId: R10, puesto: 2, trozos: 2, mejorScore: 0.9, afin: true, alJuez: false, parejas: [pa(0, 0, 0.88), pa(2, 1, 0.9)] },
      { documentId: R09, puesto: 3, trozos: 1, mejorScore: 0.87, afin: false, alJuez: false, parejas: [pa(0, 0, 0.87)] },
      { documentId: O01, puesto: 4, trozos: 2, mejorScore: 0.86, afin: false, alJuez: false, parejas: [pa(0, 5, 0.86), pa(3, 2, 0.85)] },
    ],
  };
  const tarjetas = [
    { topic: 'Plazo de retirada', existingDocument: 'CLI-13_instr.docx', existingDocumentId: C13, newDocSays: 'NO SE IMPRIME' },
    { topic: 'Punto de retirada', existingDocument: 'RRHH-10_plan.md' },
    { topic: 'Fila', existingDocument: 'OPE-01.docx', origen: 'diff_tabular' },
    { topic: 'Menor', existingDocument: 'RRHH-09_nombre_viejo.md', existingDocumentId: R09, severity: 'minor_inconsistency' },
  ];
  const overlaps = [{ existingDocument: 'CLI-13_instr.docx', description: 'x' }, { existingDocument: 'CLI-13_instr.docx', description: 'y' }];
  await an(ORG, '2026-12-18T07:00:00Z', 'quick', N11, { criba: { ...criba11, consultas: 999 } }, {});            // viejo
  await an(ORG, '2026-12-18T08:00:00Z', 'quick', N11,
    { criba: criba11, coberturaDeCandidatos: { comparados: 1, afines: 3 }, discrepancies: tarjetas, overlaps },
    { 'criba.con_indicios_no_comparados': 3 });
  await an(ORG, '2026-12-18T09:00:00Z', 'exhaustive', N11, { discrepancies: [] }, {});                            // no cuenta
  await an(OTRA, '2026-12-18T10:00:00Z', 'quick', AJ, { criba: { ...criba11, consultas: 777 } }, {});               // otra org
  // v2: la consulta 1 (frase que choca) encuentra OPE-16 por su trozo sembrado, en el puesto 2 de los 2 guardados de
  // los 4 que encuentra; la 2 (también con la frase) no lo encuentra; OPE-01 sin pasajes (tope).
  const criba10 = {
    version: 2, consultas: 3, topK: 25, msBusqueda: 500, documentosConIndicios: 150, topeDeLaColaGuardada: 100,
    documentosPorTrozo: [0, 1], documentosPorConsulta: [1, 4, 1], documentosEnElCorpus: 10, consultasDelPreambulo: 1,
    topeDePasajesGuardados: 2000, documentosConPasajes: 2,
    cola: [
      { documentId: C13, puesto: 1, trozos: 2, mejorScore: 0.95, afin: true, alJuez: true, parejas: [pa(1, 0, 0.95), pa(2, 3, 0.8)],
        pasajes: [pa(1, 0, 0.95), pa(2, 3, 0.8)] },
      { documentId: O16, puesto: 2, trozos: 2, mejorScore: 0.91, afin: true, alJuez: false, parejas: [pa(1, 1, 0.91), pa(0, 0, 0.85)],
        pasajes: [pa(0, 0, 0.85), pa(1, 1, 0.91)] },
      { documentId: O01, puesto: 3, trozos: 1, mejorScore: 0.9, afin: false, alJuez: false, parejas: [pa(1, 2, 0.9)] },
    ],
  };
  await an(ORG, '2026-12-18T08:30:00Z', 'quick', N10,
    { criba: criba10, coberturaDeCandidatos: { comparados: 2, afines: 2 }, discrepancies: [
      { topic: 'Control biológico', existingDocument: 'OPE-16_politica.md', existingDocumentId: O16 }] },
    { 'criba.con_indicios_no_comparados': 149 });
  await an(ORG, '2026-12-18T08:40:00Z', 'quick', N12, { discrepancies: [] }, { 'criba.fallo': 1 });
}, 120_000);
afterAll(async () => { await db.close(); });

async function correr(o: { sql?: string; analizado?: string; pertenencias?: number } = {}): Promise<Fila[]> {
  await db.exec('DELETE FROM memberships;');
  await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  if (o.pertenencias === 2) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, OTRA]);
  const base = o.sql ?? SQL11;
  if (base === SQL11 && SQL11.split(PARAM).length !== 2) throw new Error('el SQL ya no trae el parámetro');
  const sql = o.analizado ? base.replace(PARAM, `'${o.analizado}'::text AS analizado`) : base;
  return (await db.query<Fila>(sql)).rows;
}
const bloque = (f: Fila[], b: string) => f.filter(x => x.bloque === b).map(x => x.texto);

describe('SQL_ENS_01, el ensayo', () => {
  it('lee el ÚLTIMO rápido de NOR-11 de la organización del usuario, con la versión, y los comparados al lado', async () => {
    const f = await correr();
    expect(bloque(f, '0 · lectura')).toEqual([`organización ${ORG} («Ensayo», 10 documentos) · NOR-11_gestion.docx (analizado, 4 trozos) · rápidos guardados: 2 · el último, 18/12/2026 09:00 · criba de la versión 1`]);
    expect(bloque(f, '1 · titular')).toEqual(['consultas: 4 (topK 25) · documentos con indicios: 4 · guardados: 4 · al juez según la criba: 1 · comparados del pipeline: 1 (afines 3) · coinciden · con indicios no comparados: 3 · consulta i = trozo i del analizado: sí']);
  });

  it('la cola: cada pareja con lo que es el trozo del candidato, en la generación activa', async () => {
    expect(bloque(await correr(), '2 · la cola')).toEqual([
      '1 · CLI-13_instr.docx · 4 de 4 consultas · mejor 0.9500 · afín · AL JUEZ · parejas: 2→3 0.9500 (empieza en el apartado 5) · 0→0 0.9400 (el principio del documento) · 1→1 0.9300 (empieza en el apartado 2)',
      '2 · RRHH-10_plan.md [CONTROL RRHH-10] · 2 de 4 consultas · mejor 0.9000 · afín · no juzgado · parejas: 0→0 0.8800 (el principio del documento) · 2→1 0.9000 (EL PÁRRAFO SEMBRADO (el trozo empieza en el apartado 5), desde la frase que choca)',
      '3 · RRHH-09_manual.md [CONTROL RRHH-09] · 1 de 4 consultas · mejor 0.8700 · NO afín · no juzgado · parejas: 0→0 0.8700 (el principio del documento)',
      '4 · OPE-01.docx · 2 de 4 consultas · mejor 0.8600 · NO afín · no juzgado · parejas: 0→5 0.8600 (trozo sin fila guardada) · 3→2 0.8500 (sin encabezado propio)',
    ]);
  });

  it('los controles: puesto, mejor pareja por los dos lados, si toca la siembra, dónde está y cuántas tarjetas', async () => {
    expect(bloque(await correr(), '3 · los controles')).toEqual([
      'RRHH-09 · CHOCA con este analizado · puesto 3 de 4 · 1 consultas lo encuentran · mejor 0.8700 · mejor pareja: trozo 0 del analizado (el principio) → trozo 0: el principio del documento · parejas guardadas que tocan el párrafo sembrado: 0 de 1 · NO afín · no juzgado · trozos con el párrafo sembrado: 1 · tarjetas contra él: 1',
      'RRHH-10 · CHOCA con este analizado · puesto 2 de 4 · 2 consultas lo encuentran · mejor 0.9000 · mejor pareja: trozo 2 del analizado (empieza en el apartado 6), CON LA FRASE QUE CHOCA → trozo 1: EL PÁRRAFO SEMBRADO (el trozo empieza en el apartado 5) · parejas guardadas que tocan el párrafo sembrado: 1 de 2 · afín · no juzgado · trozos con el párrafo sembrado: 1 · tarjetas contra él: 1',
      'OPE-16 · no choca con este analizado · NO ESTÁ EN LA COLA: ninguna consulta lo encuentra · trozos con el párrafo sembrado: 1, 2 · tarjetas contra él: 0',
    ]);
  });

  it('el choque con la criba v1: dónde está la frase del analizado, y que no se puede decir más', async () => {
    expect(bloque(await correr(), '5 · el choque')).toEqual([
      'RRHH-09 · trozo 1 del analizado, con la frase que choca · criba de la versión 1: no guarda todos los pasajes; no se puede decir',
      'RRHH-10 · trozo 2 del analizado, con la frase que choca · criba de la versión 1: no guarda todos los pasajes; no se puede decir',
    ]);
  });

  it('el choque con la criba v2: por otro trozo, sin pasajes por el tope, y fuera de la cola', async () => {
    const v2 = (r09: object | null) => ({
      version: 2, consultas: 4, topK: 25, msBusqueda: 800, documentosConIndicios: r09 ? 3 : 2, topeDeLaColaGuardada: 100,
      documentosPorTrozo: [0, 1], documentosPorConsulta: [3, 1, 2, 0], documentosEnElCorpus: 9, consultasDelPreambulo: 1,
      topeDePasajesGuardados: 2000, documentosConPasajes: 2,
      cola: [
        { documentId: C13, puesto: 1, trozos: 3, mejorScore: 0.95, afin: true, alJuez: true, parejas: [],
          pasajes: [pa(0, 0, 0.94), pa(1, 1, 0.93), pa(2, 3, 0.95)] },
        { documentId: R10, puesto: 2, trozos: 2, mejorScore: 0.9, afin: true, alJuez: false, parejas: [],
          pasajes: [pa(0, 0, 0.88), pa(2, 0, 0.9)] },
        ...(r09 ? [r09] : []),
      ],
    });
    const linea10 = 'RRHH-10 · trozo 2 del analizado, con la frase que choca · la consulta lo encuentra con su trozo 0: el principio del documento (el sembrado puntuó esto o menos) · score 0.9000 · puesto 2 de 2 documentos de esa consulta';
    for (const [r09, linea09] of [
      [{ documentId: R09, puesto: 3, trozos: 1, mejorScore: 0.87, afin: false, alJuez: false, parejas: [] },
        'RRHH-09 · trozo 1 del analizado, con la frase que choca · el control no tiene pasajes guardados (tope de la pasada): no se puede decir'],
      [null, 'RRHH-09 · trozo 1 del analizado, con la frase que choca · el control no está en la cola guardada: ninguna consulta lo encuentra, o está fuera de los guardados'],
    ] as const) {
      await db.query("INSERT INTO analysis_results (org_id, created_at, analysis_type, document_id, analysis) VALUES ($1, '2026-12-18T11:00:00Z', 'quick', $2, $3)",
        [ORG, N11, JSON.stringify({ criba: v2(r09) })]);
      try {
        expect(bloque(await correr(), '5 · el choque')).toEqual([linea09, linea10]);
      } finally { await db.query("DELETE FROM analysis_results WHERE created_at = '2026-12-18T11:00:00Z'"); }
    }
    // Con un trozo más guardado que consultas, la consulta del choque no es su trozo: no se dice nada de ella.
    await db.query("INSERT INTO analysis_results (org_id, created_at, analysis_type, document_id, analysis) VALUES ($1, '2026-12-18T11:00:00Z', 'quick', $2, $3)",
      [ORG, N11, JSON.stringify({ criba: v2(null) })]);
    await db.query('INSERT INTO document_chunks VALUES ($1,$2,1,4,$3)', [N11, ORG, '## 9 · extra']);
    try {
      expect(bloque(await correr(), '5 · el choque')[1]).toBe(
        'RRHH-10 · trozo 2 del analizado, con la frase que choca · la consulta 2 no es ese trozo (hay más o menos consultas que trozos): no se puede decir');
    } finally {
      await db.query("DELETE FROM analysis_results WHERE created_at = '2026-12-18T11:00:00Z'");
      await db.query('DELETE FROM document_chunks WHERE document_id = $1 AND chunk_index = 4', [N11]);
    }
  });

  it('las tarjetas: título y documento, sin lo que dice cada lado; contra un control por id o por nombre', async () => {
    const t = bloque(await correr(), '4 · las tarjetas');
    expect(t).toEqual([
      'tarjetas publicadas en esta pasada: 4 · contra un control: 2 · solapamientos: 2 (CLI-13_instr.docx)',
      '1 · contradicción · «Plazo de retirada» · contra CLI-13_instr.docx',
      '2 · contradicción · «Punto de retirada» · contra RRHH-10_plan.md · [CONTROL RRHH-10]',
      '3 · fila de tabla · «Fila» · contra OPE-01.docx',
      // Renombrado después de la pasada: se reconoce por el id, no por el nombre.
      '4 · inconsistencia menor · «Menor» · contra RRHH-09_nombre_viejo.md · [CONTROL RRHH-09]',
    ]);
    expect(JSON.stringify(t)).not.toContain('NO SE IMPRIME');
  });

  it('sin una fila por trozo del analizado, la consulta no se toma por su trozo', async () => {
    await db.query('INSERT INTO document_chunks VALUES ($1,$2,1,4,$3)', [N11, ORG, '## 9 · extra']);
    try {
      const f = await correr();
      expect(bloque(f, '1 · titular')[0]).toMatch(/consulta i = trozo i del analizado: NO \(se dice «consulta i»\)$/);
      expect(bloque(f, '3 · los controles')[1]).toContain('mejor pareja: consulta 2 → trozo 1: EL PÁRRAFO SEMBRADO');
    } finally { await db.query('DELETE FROM document_chunks WHERE document_id = $1 AND chunk_index = 4', [N11]); }
  });

  it('el gemelo NOR-10 con la v2: el choque encontrado por el párrafo sembrado, con su puesto en la consulta', async () => {
    const f = await correr({ sql: SQL10 });
    expect(bloque(f, '0 · lectura')[0]).toContain('NOR-10_protocolo.docx (analizado, 3 trozos) · rápidos guardados: 1 · el último, 18/12/2026 09:30 · criba de la versión 2');
    expect(bloque(f, '1 · titular')[0]).toContain('al juez según la criba: 1 · comparados del pipeline: 2 (afines 2) · ⚠️ NO COINCIDEN');
    expect(bloque(f, '3 · los controles')).toEqual([
      'RRHH-09 · no choca con este analizado · no está entre los 3 guardados de la cola · trozos con el párrafo sembrado: 1 · tarjetas contra él: 0',
      'RRHH-10 · no choca con este analizado · no está entre los 3 guardados de la cola · trozos con el párrafo sembrado: 1 · tarjetas contra él: 0',
      'OPE-16 · CHOCA con este analizado · puesto 2 de 150 · 2 consultas lo encuentran · mejor 0.9100 · mejor pareja: trozo 1 del analizado (empieza en el apartado 10.2), CON LA FRASE QUE CHOCA → trozo 1: EL PÁRRAFO SEMBRADO (el trozo empieza en el apartado 6) · parejas guardadas que tocan el párrafo sembrado: 1 de 2 · afín · no juzgado · trozos con el párrafo sembrado: 1, 2 · tarjetas contra él: 1',
    ]);
    expect(bloque(f, '5 · el choque')).toEqual([
      'OPE-16 · trozo 1 del analizado, con la frase que choca · la consulta lo encuentra con su trozo 1: EL PÁRRAFO SEMBRADO · score 0.9100 · puesto 2 de 2 documentos de esa consulta · ⚠️ esa consulta encuentra 4 documentos y sólo 2 llevan pasajes guardados: el puesto puede ser peor',
      'OPE-16 · trozo 2 del analizado, con la frase que choca · esta consulta NO ENCUENTRA el control: ningún trozo suyo entre sus 25',
    ]);
  });

  it('el gemelo sólo cambia el documento, con qué frase choca cada control y la cabecera', () => {
    const cuerpo = (s: string) => s.slice(s.indexOf('WITH parametros'))
      .replace(/'NOR-1[01]'::text AS analizado/, 'X')
      .replace(/'(diez días naturales|no tiene un punto de retirada centralizado|periodicidad trimestral)', ('[^']*'|NULL::text)\)/g, "'$1', Y)");
    expect(cuerpo(SQL10)).toBe(cuerpo(SQL11));
    expect(SQL10).toContain("'NOR-10'::text AS analizado");
    expect(SQL10).toContain("(3, 'OPE-16', 'periodicidad trimestral', 'todos los lunes')");
    expect(SQL10).toContain("(1, 'RRHH-09', 'diez días naturales', NULL::text)");
    expect(SQL11).toContain("(1, 'RRHH-09', 'diez días naturales', '72 horas')");
  });

  it('sin criba por fallo, sin rápidos, y los nombres que casan con dos o con ninguno', async () => {
    expect(bloque(await correr({ analizado: 'NOR-12' }), '0 · lectura')[0]).toMatch(/⚠️ SIN CRIBA \(criba\.fallo = 1/);
    expect(bloque(await correr({ analizado: 'NOR-13' }), '0 · lectura')[0]).toMatch(/NOR-13_x\.docx: ⚠️ no tiene ningún rápido guardado\.$/);
    expect(bloque(await correr({ analizado: 'NOR-1' }), '0 · lectura')[0]).toMatch(/casa con 0 documentos .* ninguno\. NO SE LEE NADA\.$/);
    await db.query('INSERT INTO documents VALUES ($1,$2,$3,1,$4,1)', [id(50), ORG, 'NOR-11_bis.docx', 'analizado']);
    try {
      const f = await correr();
      expect(bloque(f, '0 · lectura')[0]).toMatch(/casa con 2 documentos .*: NOR-11_bis\.docx · NOR-11_gestion\.docx\. NO SE LEE NADA\.$/);
      expect(bloque(f, '2 · la cola')).toEqual([]);
    } finally { await db.query('DELETE FROM documents WHERE id = $1', [id(50)]); }
  });

  it('un control que casa con dos, uno que falta y una frase sembrada que no está, dichos', async () => {
    await db.query('INSERT INTO documents VALUES ($1,$2,$3,1,$4,1)', [id(51), ORG, 'RRHH-09 copia.md', 'analizado']);
    await db.query("UPDATE documents SET name = 'ZZ-16.md' WHERE id = $1", [O16]);
    await db.query("UPDATE document_chunks SET text = '## 5. Preguntas' WHERE document_id = $1 AND chunk_index = 1", [R10]);
    await db.query("UPDATE document_chunks SET text = 'sin la frase' WHERE document_id = $1 AND chunk_index = 2", [N11]);
    try {
      const f = await correr();
      // RRHH-09 casa con dos: no sale en el choque; RRHH-10 sin la frase en el analizado: se dice.
      expect(bloque(f, '5 · el choque')).toEqual(['RRHH-10 · ⚠️ la frase que choca no está en ningún trozo guardado del analizado']);
      const c = bloque(f, '3 · los controles');
      expect(c[0]).toBe('RRHH-09 · CHOCA con este analizado · ⚠️ casa con 2 documentos; no se lee');
      expect(c[1]).toContain('trozo 1: empieza en el apartado 5 · parejas guardadas que tocan el párrafo sembrado: 0 de 2');
      expect(c[1]).toMatch(/trozos con el párrafo sembrado: ⚠️ NINGUNO \(la frase no está en los trozos guardados\)/);
      expect(c[2]).toBe('OPE-16 · no choca con este analizado · ⚠️ no está en la organización');
    } finally {
      await db.query('DELETE FROM documents WHERE id = $1', [id(51)]);
      await db.query("UPDATE documents SET name = 'OPE-16_politica.md' WHERE id = $1", [O16]);
      await db.query("UPDATE document_chunks SET text = $2 WHERE document_id = $1 AND chunk_index = 1",
        [R10, '## 5. Preguntas\nla red no tiene un punto de retirada centralizado']);
      await db.query("UPDATE document_chunks SET text = $2 WHERE document_id = $1 AND chunk_index = 2",
        [N11, '## 6 · Retirada por gestor autorizado\nun punto de retirada centralizado en Chamberí']);
    }
  });

  it('la organización tiene que ser UNA', async () => {
    const f = await correr({ pertenencias: 2 });
    expect(bloque(f, '0 · lectura')).toEqual(['⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario tiene 2 pertenencias y tiene que tener UNA. NO SE LEE NADA.']);
    expect(f.filter(x => x.bloque !== '0 · lectura')).toEqual([]);
  });
});
