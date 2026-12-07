import { readFileSync, writeFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { FRASES } from './textos';

/**
 * EL ARNÉS DE SQL_CHG_11_hallazgos_entre_pasadas.sql (07/12/2026), en PGlite, con las cuentas a mano aquí.
 * Trozos de NOR-10 (generación 1): 0 = A y la retirada, 1 = B, 2 = C, 3 = K. De CLI-12: 0 = A, 1 = B, 2 = C. De CLI-13: 0 = K.
 * LAS PASADAS (hora de Madrid = UTC + 1):
 *   · 01/12 23:59 Madrid, sin editar: ANTES de la fecha, no sale en ningún sitio (con «>» o con el día 01 saldría).
 *   · pasada 1 · 02/12 00:00 Madrid, justo en la fecha: A1 («Responsable último») y C («Caducidad»); un punto B
 *     («Control biológico») y una tarjeta sin puntos.
 *   · pasada 2 · 03/12 11:00: A2 (los 59 primeros caracteres de A, «Quién responde»: 100 % en los dos lados con A1, la
 *     misma identidad con otro título), R (la retirada, otra frase del mismo trozo con la misma cita del candidato: 0 %
 *     en el analizado, otra identidad) y K, de CLI-13 (otro documento). Lee dos parejas.
 *   · pasada 3 · 04/12 11:00: A1 y C otra vez («Plazo de caducidad»), y B («Control biológico semanal»).
 *   · E1 · 07/12 16:17, editada (60.055): A1 (enlaza con C1) y NUEVA, una frase corregida que no está en los trozos
 *     guardados, con la misma cita del candidato que A (en el analizado no se ubica: no llega).
 *   · FUERA: una con la tijera vieja, una sin lectura de las parejas, un exhaustivo, otra organización y otro documento.
 * CONTRADICCIONES sin editar: 7 publicadas, 4 identidades: C1 = A (en 3), C2 = C (en 2), C3 = R y C4 = K (en 1; R va antes
 * por su id menor). SOLAPAMIENTOS: 2 publicados, 1 identidad, S1 = B (en 2). La curva: la 1 trae C1 y C2 y S1; la 2, C3 y C4.
 * EL 40 %, aparte: Y1 = C[0, 100); Y2 = C[60, 160) comparte 40 de 100 (llega); Y3 = C[61, 161) comparte 39 (no llega).
 */
const USUARIO = 'a9625e93-af2a-4416-a465-5c2fa2a25bdf';
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const OTRA = '99999999-9999-9999-9999-999999999999';
const N10 = '0000000a-0000-0000-0000-000000000000';
const C12 = '0000000c-0000-0000-0000-000000000000';
const C13 = '0000000d-0000-0000-0000-000000000000';
const N11 = '0000000e-0000-0000-0000-000000000000';

const RETIRADA = 'La decisión de retirar del servicio un autoclave que no supere un control biológico no es delegable.';
const K_NOR = 'Los residuos del grupo III se retiran cada semana por el gestor autorizado.';
const K_CLI = 'El gestor autorizado retira los residuos del grupo III cada quince días.';
const EDITADA = 'El responsable último del cumplimiento de este protocolo en cada centro es el Coordinador de Calidad.';
const A2 = FRASES.A_NOR.slice(0, 59);
const Y1 = FRASES.C_NOR.slice(0, 100);
const Y2 = FRASES.C_NOR.slice(60, 160);
const Y3 = FRASES.C_NOR.slice(61, 161);

interface Fila { bloque: string; o1: number; o2: number; texto: string }
let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`SET TIME ZONE 'UTC';
    CREATE TABLE organizations (id uuid, name text);
    CREATE TABLE memberships (user_id uuid, org_id uuid);
    CREATE TABLE documents (id uuid, org_id text, name text, active_generation int);
    CREATE TABLE document_chunks (document_id uuid, generation int, chunk_index int, text text);
    CREATE TABLE analysis_results (id uuid DEFAULT gen_random_uuid(), org_id text, created_at timestamptz, analysis_type text,
                                   document_id uuid, document_name text, analysis jsonb);`);
}, 120_000);
afterAll(async () => { await db.close(); });

const contra = (topic: string, n: string, e: string, doc = C12) => ({ topic, newDocSays: n, existingDocSays: e, existingDocumentId: doc, existingDocument: 'x' });
const punto = (descripcion: string, n: string, e: string) => ({ descripcion, citaNuevo: n, citaExistente: e });
const tarjeta = (...p: object[]) => ({ existingDocumentId: C12, existingDocument: 'CLI-12', puntos: p });
const lectura = (doc: string, caracteres: number, regimen = 'pareja_entera') =>
  ({ documentId: doc, regimen, analizado: { caracteres }, modelo: 'claude-haiku-5-5', parametros: { esfuerzo: 'medium' }, huellaDelPrompt: 'h1' });

const A1 = contra('Responsable último', FRASES.A_NOR, FRASES.A_CLI);
const C = contra('Caducidad', FRASES.C_NOR, FRASES.C_CLI);
const B = punto('Control biológico', FRASES.B_NOR, FRASES.B_CLI);

type Escena = 'normal' | 'u40' | 'u39';
async function sembrar(pertenencias = 1, escena: Escena = 'normal') {
  await db.exec('DELETE FROM memberships; DELETE FROM organizations; DELETE FROM documents; DELETE FROM document_chunks; DELETE FROM analysis_results;');
  await db.query(`INSERT INTO organizations VALUES ($1, 'Mi workspace'), ($2, 'Ajena')`, [ORG, OTRA]);
  if (pertenencias >= 1) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  if (pertenencias >= 2) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, OTRA]);
  await db.query(`INSERT INTO documents VALUES ($1,$5,'NOR-10_protocolo.docx',1), ($2,$5,'CLI-12_manual.docx',1),
                  ($3,$5,'CLI-13_residuos.docx',1), ($4,$5,'NOR-11_otro.docx',1)`, [N10, C12, C13, N11, ORG]);
  const trozo = (doc: string, gen: number, i: number, t: string) => db.query('INSERT INTO document_chunks VALUES ($1,$2,$3,$4)', [doc, gen, i, t]);
  for (const [i, t] of [FRASES.A_NOR + ' ' + RETIRADA, FRASES.B_NOR, FRASES.C_NOR, K_NOR].entries()) await trozo(N10, 1, i, t);
  await trozo(N10, 0, 0, EDITADA);   // la generación vieja: con ella, la NUEVA de E1 se ubicaría
  for (const [i, t] of [FRASES.A_CLI, FRASES.B_CLI, FRASES.C_CLI].entries()) await trozo(C12, 1, i, t);
  await trozo(C13, 1, 0, K_CLI);
  const an = (org: string, cuando: string, modo: string, a: object, nombre = 'NOR-10_protocolo.docx') =>
    db.query('INSERT INTO analysis_results (org_id, created_at, analysis_type, document_id, document_name, analysis) VALUES ($1,$2,$3,$4,$5,$6)',
      [org, cuando, modo, N10, nombre, JSON.stringify(a)]);
  const pasada = (discrepancies: object[], overlaps: object[], lecturas: object[] = [lectura(C12, 66801)]) =>
    ({ discrepancies, overlaps, lecturaDeLasParejas: lecturas });
  if (escena !== 'normal') {
    await an(ORG, '2026-12-03T10:00:00Z', 'quick', pasada([contra('Y1', Y1, FRASES.C_CLI)], []));
    await an(ORG, '2026-12-04T10:00:00Z', 'quick', pasada([contra('Y', escena === 'u40' ? Y2 : Y3, FRASES.C_CLI)], []));
    return;
  }
  await an(ORG, '2026-12-01T22:59:00Z', 'quick', pasada([contra('Antes', K_NOR, K_CLI, C13)], []));
  await an(ORG, '2026-12-01T23:00:00Z', 'quick', pasada([A1, C], [tarjeta(B), { existingDocumentId: C12, existingDocument: 'CLI-12', description: 'sin puntos' }]));
  await an(ORG, '2026-12-03T10:00:00Z', 'quick', pasada(
    [contra('Quién responde', A2, FRASES.A_CLI), contra('Retirada del autoclave', RETIRADA, FRASES.A_CLI), contra('Residuos', K_NOR, K_CLI, C13)], [],
    [lectura(C12, 66801), lectura(C13, 66801)]));
  await an(ORG, '2026-12-04T10:00:00Z', 'quick', pasada([A1, contra('Plazo de caducidad', FRASES.C_NOR, FRASES.C_CLI)],
    [tarjeta(punto('Control biológico semanal', FRASES.B_NOR, FRASES.B_CLI))]));
  await an(ORG, '2026-12-07T15:17:00Z', 'quick', pasada([A1, contra('Responsable corregido', EDITADA, FRASES.A_CLI)], [], [lectura(C12, 60055)]));
  // lo que no entra: cada uno metería una identidad nueva (G) si entrara
  const G = contra('G', RETIRADA, FRASES.C_CLI);
  await an(ORG, '2026-12-05T10:00:00Z', 'quick', pasada([G], [], [lectura(C12, 6000, 'tijera_vieja')]));
  await an(ORG, '2026-12-05T11:00:00Z', 'quick', { discrepancies: [G], overlaps: [] });
  await an(ORG, '2026-12-05T12:00:00Z', 'exhaustive', pasada([G], []));
  await an(OTRA, '2026-12-05T13:00:00Z', 'quick', pasada([G], []));
  await an(ORG, '2026-12-05T14:00:00Z', 'quick', pasada([G], []), 'NOR-11_otro.docx');
}
async function leer(o: { editadas?: number } = {}): Promise<Fila[]> {
  const sql = readFileSync('SQL_CHG_11_hallazgos_entre_pasadas.sql', 'utf8').replaceAll('public.', '')
    .replace('7 AS editadas_esperadas', `${o.editadas ?? 1} AS editadas_esperadas`);
  const filas = (await db.query<Fila>(sql)).rows;
  if (process.env.VOLCAR_CHG_11) writeFileSync(process.env.VOLCAR_CHG_11, filas.map(f => [f.bloque, f.o1, f.o2, f.texto].join(' | ')).join('\n'));
  return filas;
}
const de = (f: Fila[], bloque: string) => f.filter(x => x.bloque === bloque).map(x => x.texto);

describe('SQL_CHG_11, los hallazgos entre pasadas', () => {
  it('las citas del 40 % están bien cortadas (sin blancos en los bordes)', () => {
    for (const q of [A2, Y1, Y2, Y3]) expect(q.trim()).toBe(q);
  });

  it('EL TITULAR: la población (la fecha justa entra, la de un minuto antes no), lo que queda fuera y las versiones', async () => {
    await sembrar();
    expect(de(await leer(), '0 · titular')).toEqual([
      'organización leída: ' + ORG + ' · «Mi workspace» · 4 documentos · LO QUE SE LEE: los rápidos de NOR-10 desde el 02/12/2026 00:00 Madrid'
        + ' · 3 sin editar (del 02/12/2026 00:00 al 04/12/2026 11:00) · 1 editadas, aparte · fuera: régimen tijera_vieja (1) · sin lectura de las parejas (1)',
      'contradicciones: 7 publicadas, 4 identidades · puntos de solapamiento: 2 publicados, 1 identidades · en 3 pasadas sin editar',
      'versiones del juez en las sin editar (modelo · esfuerzo · huella del prompt: pasadas): claude-haiku-5-5 · medium · huella h1: 3',
    ]);
  }, 60_000);

  it('1 · CONTRADICCIONES: una fila por identidad, de más a menos frecuente, con sus títulos y sus citas más largas', async () => {
    await sembrar();
    expect(de(await leer(), '1 · contradicciones').slice(1)).toEqual([
      'C1 · en 3 de 3 sin editar · en 1 de 1 editadas · CLI-12_manual.docx · 3 publicadas · 2 títulos: «Quién responde» · «Responsable último»'
        + ' · analizado «' + FRASES.A_NOR + '» ↔ candidato «' + FRASES.A_CLI + '»',
      'C2 · en 2 de 3 sin editar · en 0 de 1 editadas · CLI-12_manual.docx · 2 publicadas · 2 títulos: «Caducidad» · «Plazo de caducidad»'
        + ' · analizado «' + FRASES.C_NOR + '» ↔ candidato «' + FRASES.C_CLI + '»',
      // R va antes que K por su id menor; los dos salen en una
      'C3 · en 1 de 3 sin editar · en 0 de 1 editadas · CLI-12_manual.docx · 1 publicada · 1 título: «Retirada del autoclave»'
        + ' · analizado «' + RETIRADA + '» ↔ candidato «' + FRASES.A_CLI + '»',
      'C4 · en 1 de 3 sin editar · en 0 de 1 editadas · CLI-13_residuos.docx · 1 publicada · 1 título: «Residuos»'
        + ' · analizado «' + K_NOR + '» ↔ candidato «' + K_CLI + '»',
    ]);
  }, 60_000);

  it('2 · SOLAPAMIENTOS: aparte, con el título del punto, y sin la tarjeta sin puntos', async () => {
    await sembrar();
    expect(de(await leer(), '2 · solapamientos').slice(1)).toEqual([
      'S1 · en 2 de 3 sin editar · en 0 de 1 editadas · CLI-12_manual.docx · 2 publicadas · 2 títulos: «Control biológico» · «Control biológico semanal»'
        + ' · analizado «' + FRASES.B_NOR + '» ↔ candidato «' + FRASES.B_CLI + '»',
    ]);
  }, 60_000);

  it('3 · LA CURVA: las nuevas de cada pasada, por fecha', async () => {
    await sembrar();
    expect(de(await leer(), '3 · curva').slice(1)).toEqual([
      'pasada 1 · 02/12/2026 00:00 Madrid · contradicciones: 2 publicadas, 2 identidades, 2 nuevas (C1, C2), 2 acumuladas · solapamientos: 1 publicados, 1 identidades, 1 nuevas (S1), 1 acumuladas',
      'pasada 2 · 03/12/2026 11:00 Madrid · contradicciones: 3 publicadas, 3 identidades, 2 nuevas (C3, C4), 4 acumuladas · solapamientos: 0 publicados, 0 identidades, 0 nuevas, 1 acumuladas',
      'pasada 3 · 04/12/2026 11:00 Madrid · contradicciones: 2 publicadas, 2 identidades, 0 nuevas, 4 acumuladas · solapamientos: 1 publicados, 1 identidades, 0 nuevas, 1 acumuladas',
    ]);
  }, 60_000);

  it('4 · LAS EDITADAS: aparte; la que enlaza dice con cuál, y la frase corregida sale NUEVA y fuera de los trozos guardados', async () => {
    await sembrar();
    expect(de(await leer(), '4 · editadas').slice(1)).toEqual([
      'E1 · 07/12/2026 16:17 Madrid · el analizado mide 60055 · contradicciones: 2 publicadas, de C1, nuevas 1 · solapamientos: 0 publicados, de ninguna, nuevos 0',
      'E1 · contradicción NUEVA · CLI-12_manual.docx · «Responsable corregido» · analizado «' + EDITADA + '» (fuera de los trozos guardados) ↔ candidato «' + FRASES.A_CLI + '»',
    ]);
  }, 60_000);

  it('5 · LOS CONTROLES, y uno que falla lo grita en el titular', async () => {
    await sembrar();
    const ctl = de(await leer(), '5 · controles');
    expect(ctl[0]).toMatch(/^reloj de la base: \d\d\/\d\d\/\d{4} \d\d:\d\d Madrid · NO APLICA$/);
    expect(ctl.slice(1)).toEqual([
      'documentos NOR-10 en la organización: 1 (tiene que ser uno) · OK',
      'pasadas sin editar leídas: 3 (tiene que haber alguna) · OK',
      'editadas leídas: 1 · esperadas: 1 · OK',
      'trozos del analizado en la generación activa: 4 · OK',
      'candidatos sin trozos en la generación activa (sus citas sólo se juntan por cita exacta): 0 · NO APLICA',
      'citas sin editar que no están enteras en ningún trozo · del analizado: 0 · del candidato: 0 · hallazgos sin existingDocumentId (no entran): 0 · tarjetas de solapamiento sin puntos (no entran): 1 · NO APLICA',
      // A2 con A1 dos veces (pasadas 1 y 3) y con la A1 de E1: tres pares por el 40 %, ninguno por cita exacta
      'LA REGLA SABE JUNTAR Y SEPARAR · pares de citas distintas que junta el 40 %: 3 · pares que comparten texto en los dos lados y no llegan: 0 · NO APLICA',
    ]);
    const f = await leer({ editadas: 7 });
    expect(de(f, '5 · controles')[3]).toBe('editadas leídas: 1 · esperadas: 7 · ⚠️⚠️ FALLA');
    expect(de(f, '0 · titular')[1]).toMatch(/^⚠️⚠️ UN CONTROL FALLA \(bloque 5\): LO QUE SIGUE NO ES UN RESULTADO · contradicciones: 7/);
  }, 60_000);

  it('EL 40 %, el caso decisivo: 40 de 100 llega y es una identidad; 39 de 100 no y son dos', async () => {
    await sembrar(1, 'u40');
    let f = await leer({ editadas: 0 });
    expect(de(f, '0 · titular')[1]).toBe('contradicciones: 2 publicadas, 1 identidades · puntos de solapamiento: 0 publicados, 0 identidades · en 2 pasadas sin editar');
    expect(de(f, '1 · contradicciones')[1]).toMatch(/^C1 · en 2 de 2 sin editar · en 0 de 0 editadas · CLI-12_manual.docx · 2 publicadas · 2 títulos: «Y» · «Y1» · /);
    expect(de(f, '5 · controles')[7]).toBe('LA REGLA SABE JUNTAR Y SEPARAR · pares de citas distintas que junta el 40 %: 1 · pares que comparten texto en los dos lados y no llegan: 0 · NO APLICA');
    expect(de(f, '4 · editadas').slice(1)).toEqual(['ninguna editada']);
    expect(de(f, '2 · solapamientos').slice(1)).toEqual(['ninguna']);
    await sembrar(1, 'u39');
    f = await leer({ editadas: 0 });
    expect(de(f, '0 · titular')[1]).toBe('contradicciones: 2 publicadas, 2 identidades · puntos de solapamiento: 0 publicados, 0 identidades · en 2 pasadas sin editar');
    expect(de(f, '3 · curva').slice(1).map(t => t.split(' · contradicciones: ')[1].split(' · ')[0])).toEqual([
      '1 publicadas, 1 identidades, 1 nuevas (C1), 1 acumuladas', '1 publicadas, 1 identidades, 1 nuevas (C2), 2 acumuladas',
    ]);
    expect(de(f, '5 · controles')[7]).toBe('LA REGLA SABE JUNTAR Y SEPARAR · pares de citas distintas que junta el 40 %: 0 · pares que comparten texto en los dos lados y no llegan: 1 · NO APLICA');
  }, 60_000);

  it('SIN ORGANIZACIÓN, o con dos, no lee a nadie y lo dice', async () => {
    await sembrar(2);
    const f = await leer();
    expect(f[0].texto).toMatch(/^⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario .* tiene 2 pertenencias .* · 0 sin editar · 0 editadas, aparte · fuera: ninguno$/);
    expect(f.every(x => typeof x.texto === 'string' && x.texto.length > 0)).toBe(true);
    expect(de(f, '5 · controles')[2]).toBe('pasadas sin editar leídas: 0 (tiene que haber alguna) · ⚠️⚠️ FALLA');
  }, 60_000);
});
