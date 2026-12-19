import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * EL ARNÉS DE SQL_ENS_03_las_tarjetas_de_los_controles.sql (19/12/2026), en PGlite. Escena: los seis controles en la
 * organización del ensayo, con NOR-11 y NOR-10 YA BORRADOS (las tarjetas guardan su nombre y un id que ya no está).
 *   · FIN-01: dos rápidos (sale el último); una tarjeta del choque sembrado, con mayúsculas y espacios de más, y una
 *     inconsistencia menor contra otro documento; el rerank contestó;
 *   · TIC-01: el rerank no contestó; una tarjeta contra NOR-10 sólo con la frase sembrada;
 *   · WEB-01: sin cobertura; contra NOR-10 sólo con la frase del NOR, contra NOR-11 (el NOR que no es el suyo) y
 *     contra «NOR-100» (que no es NOR-10);
 *   · OPE-17 (falso amigo) contra otro documento; OPE-18 (falso amigo) contra NOR-10, sin citas: FALSO POSITIVO;
 *   · CLI-21 que no está, y dos pertenencias.
 */
const USUARIO = 'b109fa08-c443-46e0-b5a1-eb8f784a6b26';
const ORG = '11111111-1111-1111-1111-111111111111';
const OTRA = '99999999-9999-9999-9999-999999999999';
const id = (n: number) => `000000${String(n).padStart(2, '0')}-0000-0000-0000-000000000000`;
const F01 = id(1), T01 = id(2), W01 = id(3), O17 = id(17), O18 = id(18), X = id(30), NOR_BORRADO = id(11);
type Fila = { bloque: string; o1: number; texto: string };
const SQL = readFileSync('SQL_ENS_03_las_tarjetas_de_los_controles.sql', 'utf8');
const SQL02 = readFileSync('SQL_ENS_02_el_sentido_contrario.sql', 'utf8');

let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`SET TIME ZONE 'UTC';
    CREATE TABLE memberships (user_id uuid, org_id uuid);
    CREATE TABLE organizations (id uuid, name text);
    CREATE TABLE documents (id uuid, org_id uuid, name text, created_at timestamptz, active_generation int);
    CREATE TABLE analysis_results (org_id uuid, created_at timestamptz, analysis_type text, document_id uuid, analysis jsonb,
      pipeline_counters jsonb, storage_path text);`);
  await db.query('INSERT INTO organizations VALUES ($1, $2)', [ORG, 'Ensayo']);
  const docs: Array<[string, string]> = [[F01, 'FIN-01_pago.md'], [T01, 'TIC-01_equipos.md'], [W01, 'WEB-01_web.md'],
    [O17, 'OPE-17_formulario.md'], [O18, 'OPE-18_envasado.md'], [X, 'CLI-01.txt']];
  for (const [d, n] of docs) await db.query("INSERT INTO documents VALUES ($1,$2,$3,'2026-12-18T10:00:00Z',1)", [d, ORG, n]);
  const an = (cuando: string, doc: string, analysis: object, tipo = 'quick', contadores: object | null = {}, ruta: string | null = null) =>
    db.query('INSERT INTO analysis_results VALUES ($1,$2,$3,$4,$5,$6,$7)',
      [ORG, cuando, tipo, doc, JSON.stringify(analysis), contadores === null ? null : JSON.stringify(contadores), ruta]);
  const marca = (encontradaPorElJuez: boolean, desde: string) => ({ encontradaPorElJuez, desde });
  await an('2026-12-18T11:00:00Z', F01, { discrepancies: [{ topic: 'EL VIEJO', existingDocument: 'NOR-11_gestion.docx' }] });
  await an('2026-12-18T13:30:00Z', F01, { discrepancies: [{ topic: 'EL EXHAUSTIVO', existingDocument: 'NOR-11_gestion.docx' }] }, 'exhaustive');
  await an('2026-12-18T12:58:00Z', F01, {
    criba: { documentosConIndicios: 9 },
    coberturaDeCandidatos: { comparados: 3, afines: 9, reparto: { origen: 'modelo', recuperados: 9, elegidosPorElModelo: 3,
      descartadosPorCriterio: 6, cortadosPorTope: 0, idsNoReconocidos: 0, repetidos: 0 } },
    discrepancies: [
      { topic: 'Conservación de albaranes', existingDocument: 'NOR-11_gestion.docx', existingDocumentId: NOR_BORRADO,
        newDocSays: 'Los albaranes SE GUARDAN   dos\naños.', existingDocSays: 'durante un Mínimo de cinco años' },
      { topic: 'Firma', existingDocument: 'CLI-01.txt', existingDocumentId: X, severity: 'minor_inconsistency',
        newDocSays: 'firma el gerente', existingDocSays: 'firma la dirección' },
    ] }, 'quick', { 'parejas.preparadas': 3 }, 'org/subida/FIN-01_pago.md');
  await an('2026-12-18T12:59:00Z', T01, {
    criba: { documentosConIndicios: 11 },
    coberturaDeCandidatos: { comparados: 2, afines: 4, reparto: { origen: 'fallback', recuperados: 4, seleccionadosPorScore: 2 } },
    discrepancies: [{ topic: 'Plazo de borrado', existingDocument: 'NOR-10_protocolo.docx',
      newDocSays: 'se borran a los doce meses', existingDocSays: 'se conservan diez años' }] }, 'quick', null);
  // WEB-01 con memoria y árbitro: un rápido anterior (12:00 UTC) y el último (13:01 UTC).
  await an('2026-12-18T12:00:00Z', W01, { discrepancies: [] });
  await an('2026-12-18T13:01:00Z', W01, { discrepancies: [
    { topic: 'Ciclo', existingDocument: 'NOR-10_protocolo.docx', newDocSays: 'a 134 grados', existingDocSays: 'a 134 °C durante 18 minutos',
      memoria: marca(true, '2026-12-18T11:59:00Z'), hallazgo: { id: 'h1', alias: [], por: 'arbitro', juntados: [{}, {}] } },
    { topic: 'Residuos', existingDocument: 'NOR-11_gestion.docx', newDocSays: 'a 121 grados durante quince minutos', existingDocSays: 'x',
      memoria: marca(false, '2026-12-18T11:59:30Z') },
    { topic: 'Otro', existingDocument: 'NOR-100_algo.md', newDocSays: 'a 121 grados durante quince minutos', existingDocSays: 'durante 18 minutos',
      memoria: marca(true, '2026-12-18T13:00:50Z'), hallazgo: { id: 'h3', alias: [], por: 'reglas', absorbidas: [{}] } },
  ] }, 'quick', { 'memoria.recordados': 1, 'memoria.reencontrados': 1, 'memoria.nuevos': 1, 'memoria.quitados_por_frase': 0,
    'memoria.quitados_sin_candidato': 0, 'memoria.fundidos_por_cita_corta': 0, 'memoria.fallo': 0,
    'arbitro.encendido': 1, 'arbitro.fallo': 0, 'arbitro.ids_juntados': 2 });
  await an('2026-12-18T13:03:00Z', O17, { discrepancies: [{ topic: 'Bolsas', existingDocument: 'CLI-13.md', newDocSays: 'a', existingDocSays: 'b',
    origen: 'diff_tabular' }] });
  await an('2026-12-18T13:09:00Z', O18, { discrepancies: [{ topic: 'Revisión', existingDocument: 'NOR-10_protocolo.docx' }] },
    'quick', { 'memoria.fallo': 1 });
}, 120_000);
afterAll(async () => { await db.close(); });

async function correr(pertenencias = 1): Promise<Fila[]> {
  await db.exec('DELETE FROM memberships;');
  await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  if (pertenencias === 2) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, OTRA]);
  return (await db.query<Fila>(SQL)).rows;
}
const bloque = (f: Fila[], b: string) => f.filter(x => x.bloque === b).map(x => x.texto);

describe('SQL_ENS_03, las tarjetas de los controles', () => {
  it('cada control: la cola, los afines que vio el rerank, qué hizo el rerank y cuántos fueron al juez', async () => {
    const f = await correr();
    expect(bloque(f, '0 · lectura')).toEqual([`organización ${ORG} («Ensayo», 6 documentos) · tarjetas de los seis controles: 8`]);
    expect(bloque(f, '1 · los controles')).toEqual([
      'FIN-01 · siembra un choque con NOR-11 · su rápido: 18/12/2026 13:58 (rápidos: 2) · documentos con indicios en la cola: 9 · afines que vio el rerank: 9 · el rerank eligió 3, descartó 6 y cortó por el tope 0 · al juez: 3 · tarjetas: 2',
      '    la memoria: NO CORRIÓ (ningún contador memoria.*: el análisis no tenía documento propietario) · el árbitro: sin contadores arbitro.* · guardado con ruta de fichero: sí (subida)',
      'TIC-01 · siembra un choque con NOR-10 · su rápido: 18/12/2026 13:59 (rápidos: 1) · documentos con indicios en la cola: 11 · afines que vio el rerank: 4 · ⚠️ el rerank no contestó: entraron por score 2 · al juez: 2 · tarjetas: 1',
      '    la memoria: sin pipeline_counters guardados: no se puede decir · el árbitro: sin contadores arbitro.* · guardado con ruta de fichero: no',
      'WEB-01 · siembra un choque con NOR-10 · su rápido: 18/12/2026 14:01 (rápidos: 2) · documentos con indicios en la cola: — · afines que vio el rerank: — · sin reparto del rerank · al juez: — · tarjetas: 3',
      '    la memoria: recordados 1 · reencontrados 1 · nuevos 1 · quitados por frase 0 · quitados sin candidato 0 · fundidos por cita corta 0 · fallo 0 · el árbitro: encendido 1 · fallo 0 · ids juntados 2 · guardado con ruta de fichero: no',
      'OPE-17 · falso amigo · su rápido: 18/12/2026 14:03 (rápidos: 1) · documentos con indicios en la cola: — · afines que vio el rerank: — · sin reparto del rerank · al juez: — · tarjetas: 1',
      '    la memoria: NO CORRIÓ (ningún contador memoria.*: el análisis no tenía documento propietario) · el árbitro: sin contadores arbitro.* · guardado con ruta de fichero: no',
      'OPE-18 · falso amigo · su rápido: 18/12/2026 14:09 (rápidos: 1) · documentos con indicios en la cola: — · afines que vio el rerank: — · sin reparto del rerank · al juez: — · tarjetas: 1',
      '    la memoria: recordados — · reencontrados — · nuevos — · quitados por frase — · quitados sin candidato — · fundidos por cita corta — · fallo 1 · el árbitro: sin contadores arbitro.* · guardado con ruta de fichero: no',
      'CLI-21 · falso amigo · ⚠️ casa con 0 documentos (tiene que ser uno): no se lee',
    ]);
  });

  it('cada tarjeta con sus dos citas, contra qué NOR va por el nombre, y si es la del choque sembrado', async () => {
    expect(bloque(await correr(), '2 · las tarjetas')).toEqual([
      'FIN-01 · tarjeta 1 de 2 · contradicción · «Conservación de albaranes» · contra NOR-11_gestion.docx · ES LA DEL CHOQUE SEMBRADO (la frase sembrada en la cita del control y la del NOR en la otra)',
      '    dice el control: «Los albaranes SE GUARDAN   dos\naños.»',
      '    dice NOR-11: «durante un Mínimo de cinco años»',
      '    origen: NUEVA DE ESTE ANÁLISIS (sin marca de memoria: la memoria no la tocó)',
      'FIN-01 · tarjeta 2 de 2 · inconsistencia menor · «Firma» · contra CLI-01.txt · no va contra un NOR: no es la del choque sembrado',
      '    dice el control: «firma el gerente»',
      '    dice el otro: «firma la dirección»',
      '    origen: NUEVA DE ESTE ANÁLISIS (sin marca de memoria: la memoria no la tocó)',
      'TIC-01 · tarjeta 1 de 1 · contradicción · «Plazo de borrado» · contra NOR-10_protocolo.docx · contra NOR-10 con la frase sembrada, pero la cita del NOR no lleva su frase',
      '    dice el control: «se borran a los doce meses»',
      '    dice NOR-10: «se conservan diez años»',
      '    origen: NUEVA DE ESTE ANÁLISIS (sin marca de memoria: la memoria no la tocó)',
      'WEB-01 · tarjeta 1 de 3 · contradicción · «Ciclo» · contra NOR-10_protocolo.docx · contra NOR-10 con la frase del NOR, pero la cita del control no lleva la sembrada',
      '    dice el control: «a 134 grados»',
      '    dice NOR-10: «a 134 °C durante 18 minutos»',
      '    origen: REENCONTRADA: el juez la volvió a encontrar; conocida desde 18/12 12:59:00 · su identidad la decidió el árbitro · lleva 2 juntado(s) a ella',
      'WEB-01 · tarjeta 2 de 3 · contradicción · «Residuos» · contra NOR-11_gestion.docx · va contra NOR-11, no contra NOR-10: no es la del choque sembrado',
      '    dice el control: «a 121 grados durante quince minutos»',
      '    dice NOR-11: «x»',
      '    origen: RECUPERADA POR LA MEMORIA: el juez no la encontró en esta pasada; conocida desde 18/12 12:59:30',
      'WEB-01 · tarjeta 3 de 3 · contradicción · «Otro» · contra NOR-100_algo.md · no va contra un NOR: no es la del choque sembrado',
      '    dice el control: «a 121 grados durante quince minutos»',
      '    dice el otro: «durante 18 minutos»',
      '    origen: NUEVA DE ESTE ANÁLISIS (el juez la encontró y no se conocía de un rápido anterior) · lleva 1 absorbida(s)',
      'OPE-17 · tarjeta 1 de 1 · contradicción · «Bolsas» · contra CLI-13.md · contra un documento que no es NOR-11 ni NOR-10: sin ficha',
      '    dice el control: «a»',
      '    dice el otro: «b»',
      '    origen: fila de tabla (la saca el diff de este análisis)',
      'OPE-18 · tarjeta 1 de 1 · contradicción · «Revisión» · contra NOR-10_protocolo.docx · ⚠️ FALSO POSITIVO (un falso amigo contra NOR-10)',
      '    dice el control: «¿sin cita?»',
      '    dice NOR-10: «¿sin cita?»',
      '    origen: NUEVA DE ESTE ANÁLISIS (sin marca de memoria: la memoria no la tocó)',
    ]);
  });

  it('las frases son las de SQL_ENS_02 (que son las de SQL_ENS_01)', () => {
    for (const p of ['FIN-01', 'TIC-01', 'WEB-01']) {
      const de02 = SQL02.match(new RegExp(`\\(\\d, '${p}', 'siembra', '[^']+', 'NOR-1[01]', '[^']+'\\)`));
      expect(de02, `${p} en SQL_ENS_02`).not.toBeNull();
      expect(SQL).toContain(de02?.[0]);
    }
  });

  it('la organización tiene que ser UNA', async () => {
    const f = await correr(2);
    expect(bloque(f, '0 · lectura')[0]).toMatch(/^⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario tiene 2 pertenencias/);
    expect(f.filter(x => x.bloque !== '0 · lectura')).toEqual([]);
  });
});
