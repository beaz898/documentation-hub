import { readFileSync, writeFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { FRASES } from './textos';

/**
 * EL ARNÉS DE SQL_CHG_13_por_problema_NOR-10.sql y de su gemelo de NOR-11 (10/12/2026), en PGlite, con las cuentas a mano.
 * Trozos de NOR-10: 0 = A y la retirada, 1 = B, 2 = C, 3 = §2.4 (D y la segunda frase de A), 4 = K. CLI-12: 0 = un preámbulo
 * y A, 1 = B, 2 = C, 3 = D, 4 = el quinto. CLI-13: 0 = K, 1 = plazo, 2 = lugar, 3 = negación. NOR-11: 0 = plazo, 1 = lugar,
 * 2 = negación, 3 = el quinto, 4 = otra frase.
 * EL ARNÉS LEE SIEMPRE EL FICHERO DE NOR-10 y, para NOR-11, sólo cambia el documento (los gemelos los vigila
 * sql-chg-13-gemelos.test.ts): así los mutantes llegan también a las pruebas de NOR-11.
 * NOR-10 (Madrid = UTC + 1):
 *   · 20, 21 y 22/11, ANTERIORES: D por Q1, Q4 y Q2 (Q1–Q2 y Q2–Q4 al 40 %; Q1 y Q4 no se tocan): una sola X por el cierre.
 *   · S1 02/12: A, B, C.  · S2 03/12: B, C, A POR EL CANDIDATO (la retirada ↔ preámbulo + A de CLI-12: la cita es más larga que
 *     la frase) y A con un candidato que no es el suyo (CLI-13).  · S3 04/12: A, B, C.  · S4 05/12: B, C y A con el candidato de
 *     D: DUDOSA por problema.  · E1 06/12, EDITADA (60.055): A.
 *   · M1 07/12 22:56, CON MEMORIA: A y B del juez, C recordada, con sus contadores y su registro.
 *   · M2 08/12 11:00, con memoria, LA ÚLTIMA: A, B y C del juez y D recordada; sin contadores ni registro.
 *   LA GUARDA: A por frase 3 de 4 (falta S2) y por problema 3 de 4 (falta S4), y 2 de 2 con memoria. B 4 de 4 y 2 de 2. C 4 de 4
 *   y 1 de 2 (en M1 está recordada). D (informativo): 0 y 0 (la de M2 está recordada).
 * NOR-11: 25/10 y 01/11, ANTERIORES: plazo y negación; lugar sólo por el candidato (otra frase ↔ la de Retiro); una cita que ya
 *   no está en el texto (con el candidato de plazo); y el quinto. «ventana»: 49 pasadas más, y la del 25/10 sale de las 50.
 *   «tanda»: además S1 08/12 (plazo, lugar, negación) y S2 09/12 (plazo y negación): lugar 1 de 2.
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
const A_SEGUNDA = 'El Coordinador de Calidad no sustituye al Director Clínico en la responsabilidad última descrita en el apartado 2.1, sino que actúa como apoyo operativo directo.';
const OTRA_NOR11 = 'El personal auxiliar revisa cada tarde el estado de los contenedores del almacén intermedio.';
const Q1 = FRASES.D_NOR.slice(0, 100);
const Q2 = FRASES.D_NOR.slice(60, 160);    // 40 de 100 con Q1 y con Q4
const Q4 = FRASES.D_NOR.slice(120, 220);   // nada con Q1
// el trozo de CLI-12 con la frase de A lleva algo delante: una cita que lo incluye es MÁS LARGA que la frase y la toca
const PREAMBULO = 'Preámbulo del apartado tres punto uno. ';
const FANTASMA = 'Esta frase ya no está en el texto de hoy del documento analizado.';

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
                                   document_id uuid, document_name text, analysis jsonb, pipeline_counters jsonb);`);
}, 120_000);
afterAll(async () => { await db.close(); });

type Memoria = boolean | undefined;
const contra = (topic: string, n: string, e: string, doc = C12, memoria?: Memoria) => ({
  topic, newDocSays: n, existingDocSays: e, existingDocumentId: doc, existingDocument: 'x',
  ...(memoria === undefined ? {} : { memoria: { encontradaPorElJuez: memoria, desde: '2026-11-20T10:00:00.000Z' } }),
});
const lectura = (doc: string, caracteres: number) =>
  ({ documentId: doc, regimen: 'pareja_entera', analizado: { caracteres }, modelo: 'claude-haiku-5-5', parametros: { esfuerzo: 'medium' } });
const A = (m?: Memoria) => contra('Responsable último', FRASES.A_NOR, FRASES.A_CLI, C12, m);
const B = (m?: Memoria) => contra('Control biológico', FRASES.B_NOR, FRASES.B_CLI, C12, m);
const C = (m?: Memoria) => contra('Caducidad', FRASES.C_NOR, FRASES.C_CLI, C12, m);

type Escena = 'normal' | 'tanda' | 'mitad' | 'ventana';
async function sembrar(pertenencias = 1, escena: Escena = 'normal') {
  await db.exec('DELETE FROM memberships; DELETE FROM organizations; DELETE FROM documents; DELETE FROM document_chunks; DELETE FROM analysis_results;');
  await db.query(`INSERT INTO organizations VALUES ($1, 'Mi workspace'), ($2, 'Ajena')`, [ORG, OTRA]);
  if (pertenencias >= 1) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  if (pertenencias >= 2) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, OTRA]);
  await db.query(`INSERT INTO documents VALUES ($1,$5,'NOR-10_protocolo.docx',1), ($2,$5,'CLI-12_manual.docx',1),
                  ($3,$5,'CLI-13_residuos.docx',1), ($4,$5,'NOR-11_residuos.docx',1)`, [N10, C12, C13, N11, ORG]);
  const trozo = (doc: string, i: number, t: string) => db.query('INSERT INTO document_chunks VALUES ($1,1,$2,$3)', [doc, i, t]);
  for (const [i, t] of [FRASES.A_NOR + ' ' + RETIRADA, FRASES.B_NOR, FRASES.C_NOR, FRASES.D_NOR + ' ' + A_SEGUNDA, K_NOR].entries()) await trozo(N10, i, t);
  for (const [i, t] of [PREAMBULO + FRASES.A_CLI, FRASES.B_CLI, FRASES.C_CLI, FRASES.D_CLI, FRASES.QUINTO_CLI].entries()) await trozo(C12, i, t);
  for (const [i, t] of [K_CLI, FRASES.PLAZO_CLI, FRASES.LUGAR_CLI, FRASES.NEG_CLI].entries()) await trozo(C13, i, t);
  for (const [i, t] of [FRASES.PLAZO_NOR, FRASES.LUGAR_NOR, FRASES.NEG_NOR, FRASES.QUINTO_NOR, OTRA_NOR11].entries()) await trozo(N11, i, t);
  const an = (doc: 'NOR-10' | 'NOR-11', cuando: string, a: object, pc: object | null = null, modo = 'quick') =>
    db.query('INSERT INTO analysis_results (org_id, created_at, analysis_type, document_id, document_name, analysis, pipeline_counters) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      [ORG, cuando, modo, doc === 'NOR-10' ? N10 : N11, doc === 'NOR-10' ? 'NOR-10_protocolo.docx' : 'NOR-11_residuos.docx', JSON.stringify(a), pc ? JSON.stringify(pc) : null]);
  const pasada = (discrepancies: object[], caracteres = 66801, extra: object = {}) =>
    ({ discrepancies, lecturaDeLasParejas: [lectura(C12, caracteres)], ...extra });
  // ── NOR-10 ──
  // la cadena Q1 – Q2 – Q4: Q1 y Q4 no se tocan, y el cierre las junta en una X
  await an('NOR-10', '2026-11-20T10:00:00Z', pasada([contra('Quién sustituye', Q1, FRASES.D_CLI)]));
  await an('NOR-10', '2026-11-21T10:00:00Z', pasada([contra('Quién sustituye, final', Q4, FRASES.D_CLI)]));
  await an('NOR-10', '2026-11-22T10:00:00Z', pasada([contra('Quién sustituye, medio', Q2, FRASES.D_CLI)]));
  await an('NOR-10', '2026-12-02T11:00:00Z', pasada([A(), B(), C()]));
  await an('NOR-10', '2026-12-03T11:00:00Z', pasada([B(), C(), contra('Retirada y responsable', RETIRADA, PREAMBULO + FRASES.A_CLI),
    contra('Responsable, otro documento', FRASES.A_NOR, K_CLI, C13)]));
  await an('NOR-10', '2026-12-04T11:00:00Z', pasada([A(), B(), C()]));
  await an('NOR-10', '2026-12-05T11:00:00Z', pasada([B(), C(), contra('Responsable y sustituto', FRASES.A_NOR, FRASES.D_CLI)]));
  await an('NOR-10', '2026-12-06T11:00:00Z', pasada([A()], escena === 'mitad' ? 66801 : 60055));
  await an('NOR-10', '2026-12-07T21:56:00Z', pasada([A(true), B(true), C(false)], 66801, {
    llamadasAlModelo: { peticiones: [
      { etapa: 'juez', pareja: C12, motivoDeParada: 'end_turn', tokens: { salida: 4100 } },
      { etapa: 'verificador', pareja: C12, motivoDeParada: 'end_turn', tokens: { salida: 300 } },
      { etapa: 'juez', pareja: C13, motivoDeParada: 'max_tokens', tokens: { salida: 16000 } },
    ] },
  }), { 'verificador.confirmados': 2, 'memoria.recordados': 1, 'memoria.reencontrados': 2, 'memoria.nuevos': 0,
        'memoria.quitados_por_frase': 0, 'memoria.quitados_sin_candidato': 0 });
  await an('NOR-10', '2026-12-07T22:00:00Z', pasada([A()]), null, 'exhaustive');   // no se lee
  // M2, la segunda con memoria: con el corte en la última, M1 contaría como «antes»
  await an('NOR-10', '2026-12-08T10:00:00Z', pasada([A(true), B(true), C(true), contra('Quién sustituye', Q1, FRASES.D_CLI, C12, false)]));
  // ── NOR-11 ──
  const n11 = (discrepancies: object[], caracteres = 40000) => ({ discrepancies, lecturaDeLasParejas: [lectura(C13, caracteres)] });
  const plazo = contra('Plazo', FRASES.PLAZO_NOR, FRASES.PLAZO_CLI, C13);
  const neg = contra('Contenedor negro', FRASES.NEG_NOR, FRASES.NEG_CLI, C13);
  const lugar = contra('Punto de retirada', FRASES.LUGAR_NOR, FRASES.LUGAR_CLI, C13);
  const lugarPorElCandidato = contra('Punto de retirada', OTRA_NOR11, FRASES.LUGAR_CLI, C13);
  const quinto = contra('Quién audita', FRASES.QUINTO_NOR, FRASES.QUINTO_CLI, C12);
  await an('NOR-11', '2026-10-25T10:00:00Z', n11([plazo, neg, lugarPorElCandidato, contra('Frase borrada', FANTASMA, FRASES.PLAZO_CLI, C13)]));
  await an('NOR-11', '2026-11-01T10:00:00Z', n11([plazo, neg, quinto]));
  if (escena === 'ventana') {   // 49 más: 51 en total, y la del 25/10 sale de las 50 que lee la memoria; la del 01/11 es la 50
    for (let k = 0; k < 49; k++) await an('NOR-11', new Date(Date.UTC(2026, 10, 2, 10, k)).toISOString(), n11([]));
  }
  if (escena === 'tanda') {
    await an('NOR-11', '2026-12-08T10:00:00Z', n11([plazo, lugar, neg]));
    await an('NOR-11', '2026-12-09T10:00:00Z', n11([plazo, neg]));
  }
}
async function leer(doc: 'NOR-10' | 'NOR-11' = 'NOR-10'): Promise<Fila[]> {
  // SIEMPRE el fichero de NOR-10, y para NOR-11 sólo cambia el documento: los dos son gemelos (sql-chg-13-gemelos.test.ts),
  // y así los mutantes del de NOR-10 llegan también a las pruebas de NOR-11.
  const ANCLA = "'NOR-10'::text AS analizado,";
  const base = readFileSync('SQL_CHG_13_por_problema_NOR-10.sql', 'utf8');
  if (base.split(ANCLA).length !== 2) throw new Error('el documento de parametros no está una sola vez');
  const sql = base.replace(ANCLA, `'${doc}'::text AS analizado,`).replaceAll('public.', '');
  const filas = (await db.query<Fila>(sql)).rows;
  if (process.env.VOLCAR_CHG_13) writeFileSync(process.env.VOLCAR_CHG_13 + '.' + doc, filas.map(f => [f.bloque, f.o1, f.o2, f.texto].join(' | ')).join('\n'));
  return filas;
}
const de = (f: Fila[], bloque: string) => f.filter(x => x.bloque === bloque).map(x => x.texto);

// Que los dos ficheros sean gemelos lo vigila sql-chg-13-gemelos.test.ts, aparte: aquí mataría a todos los mutantes.
const D_CLI_FRASE = 'En ausencia programada o imprevista del Coordinador de Calidad (vacaciones, baja), sus funciones son asumidas temporalmente'
  + ' por el Coordinador de Calidad de otra clínica de la red, nunca por el Director Clínico del propio centro, precisamente para mantener la'
  + ' separación de funciones descrita en el apartado 3.1.';

describe('SQL_CHG_13 en NOR-10', () => {
  it('1 · LA GUARDA: por problema y por frase, con la dudosa, el candidato y lo recordado', async () => {
    await sembrar();
    expect(de(await leer(), '1 · guarda')).toEqual([
      '⚠️ LA GUARDA POR PROBLEMA FALLA: A, C falta en alguna pasada sin editar',
      'A · POR PROBLEMA: antes de la memoria en 3 de 4, con la memoria en 2 de 2 · por frase: 3 de 4 y 2 de 2 · por problema falta en las pasadas 4 · por frase falta en las pasadas 2',
      'B · POR PROBLEMA: antes de la memoria en 4 de 4, con la memoria en 2 de 2 · por frase: 4 de 4 y 2 de 2',
      'C · POR PROBLEMA: antes de la memoria en 4 de 4, con la memoria en 1 de 2 · por frase: 4 de 4 y 1 de 2 · por problema falta en las pasadas 5 · por frase falta en las pasadas 5',
      'D (informativo) · POR PROBLEMA: antes de la memoria en 0 de 4, con la memoria en 0 de 2 · por frase: 0 de 4 y 0 de 2',   // la D de M2 está recordada
      'la de esfuerzo alto, aparte: ninguna',
    ]);
  }, 60_000);

  it('2 y 3 · A por el candidato (cita más larga que la frase) lleva [A]; con otro candidato, nada; la dudosa, nada; la cadena de D, una X', async () => {
    await sembrar();
    const f = await leer();
    expect(de(f, '2 · identidades').map(t => t.split(' · el juez')[0])).toEqual(['C1 [B]', 'C2 [C]', 'C3 [A]', 'C4 [A]', 'C5', 'C6']);
    expect(de(f, '2 · identidades')[2]).toMatch(/^C3 \[A\] · el juez la encontró en 4 pasadas sin editar y en 1 otras · .* · en la ventana de la memoria: 5 · /);
    expect(de(f, '2 · identidades')[3]).toContain('«Retirada y responsable» · analizado «' + RETIRADA + '» ↔ candidato «' + PREAMBULO + FRASES.A_CLI + '»');
    expect(de(f, '2 · identidades')[4]).toContain('«Responsable, otro documento»');
    expect(de(f, '2 · identidades')[5]).toContain('«Responsable y sustituto»');
    expect(de(f, '3 · sin identidad')).toEqual([
      'X1 [D] · el juez la encontró en 3 pasadas · primera vez 20/11/2026 11:00 (anterior al 02/12) · última 22/11/2026 11:00 · en la ventana de la memoria: 3'
        + ' · CLI-12_manual.docx · «Quién sustituye, medio» · analizado «' + Q1 + '» ↔ candidato «' + D_CLI_FRASE + '»',
    ]);
  }, 60_000);

  it('5 · CON MEMORIA, POR DENTRO: lo que publicó el pipeline, la memoria y cómo paró el juez de cada pareja', async () => {
    await sembrar();
    expect(de(await leer(), '5 · con memoria, por dentro')).toEqual([
      '07/12/2026 22:56 (sin editar) · el pipeline publicó 2 (verificador.confirmados) · en la base: 2 del juez y 1 recordadas'
        + ' · memoria: recordados 1, reencontrados 2, nuevos 0, quitados 0 + 0 · juez: CLI-12_manual.docx end_turn 4100 · CLI-13_residuos.docx max_tokens 16000',
      // M2 no lleva contadores ni registro: lo dice, no se inventa
      '08/12/2026 11:00 (sin editar) · el pipeline publicó ¿? (verificador.confirmados) · en la base: 3 del juez y 1 recordadas · memoria: recordados ¿?,'
        + ' reencontrados ¿?, nuevos ¿?, quitados ¿? + ¿? · juez: sin peticiones en el registro',
    ]);
  }, 60_000);

  it('4 y 6 · la curva y la última pasada', async () => {
    await sembrar();
    const f = await leer();
    expect(de(f, '4 · curva').map(t => t.split(' · del juez: ')[1])).toEqual([
      '3 contradicciones, 3 identidades, 3 nuevas (C1, C2, C3), 3 acumuladas · recordadas que no cuentan: 0',
      '4 contradicciones, 4 identidades, 2 nuevas (C4, C5), 5 acumuladas · recordadas que no cuentan: 0',
      '3 contradicciones, 3 identidades, 0 nuevas, 5 acumuladas · recordadas que no cuentan: 0',
      '3 contradicciones, 3 identidades, 1 nuevas (C6), 6 acumuladas · recordadas que no cuentan: 0',
      '2 contradicciones, 2 identidades, 0 nuevas, 6 acumuladas · recordadas que no cuentan: 1',
      '3 contradicciones, 3 identidades, 0 nuevas, 6 acumuladas · recordadas que no cuentan: 1',
    ]);
    expect(de(f, '6 · última pasada')).toEqual([
      'la más reciente: 08/12/2026 11:00 (sin editar) · 4 tarjetas · 3 del juez · 1 recordadas',
      'T1 · del juez · C3 · «Responsable último»', 'T2 · del juez · C1 · «Control biológico»', 'T3 · del juez · C2 · «Caducidad»',
      'T4 · recordada desde 2026-11-20T10:00:00.000Z · X1 · «Quién sustituye»',
    ]);
  }, 60_000);

  it('7 · LOS CONTROLES; y la longitud sin editar es la más repetida (con la editada a 66.801, son seis)', async () => {
    await sembrar();
    const ctl = de(await leer(), '7 · controles');
    expect(ctl.slice(1)).toEqual([
      'documentos: NOR-10 1 · CLI-12 1 (uno de cada) · OK',
      'casos de NOR-10: A, B, C, D (informativo) · frases ubicadas en su contexto: 9 de 9 · OK',
      'longitud SIN EDITAR: 66801 caracteres, en 6 de 7 pasadas desde el 02/12/2026 · sin editar: 6 (sin ellas no hay guarda, identidades ni curva) · NO APLICA',
      'trozos del analizado en la generación activa: 5 · OK',
      'la memoria: primera pasada con marcas 07/12/2026 22:56 Madrid · contradicciones recordadas que NO cuentan: 2 · OK',
      'marcas de memoria sin encontradaPorElJuez booleano (cuentan como recordadas): 0 · OK',
      'citas de las sin editar que no están enteras en ningún trozo · del analizado: 0 · del candidato: 0 · contradicciones sin existingDocumentId (no entran): 0 · NO APLICA',
      'LA REGLA SABE JUNTAR Y SEPARAR · pares de citas distintas que junta el 40 %: 3 · pares que comparten texto en los dos lados y no llegan: 0 · NO APLICA',
      'la ventana de la memoria: de las pasadas leídas, 10 están entre las 50 más recientes; 0 son más antiguas · NO APLICA',
    ]);
    await sembrar(1, 'mitad');
    expect(de(await leer(), '7 · controles')[3]).toMatch(/^longitud SIN EDITAR: 66801 caracteres, en 7 de 7 pasadas .* sin editar: 7 /);
  }, 60_000);

  it('una frase de caso que no está en ningún trozo lo grita', async () => {
    await sembrar();
    await db.query('UPDATE document_chunks SET text = $1 WHERE document_id = $2 AND chunk_index = 3', ['Otra cosa.', C12]);
    const f = await leer();
    expect(de(f, '7 · controles')[2]).toBe('casos de NOR-10: A, B, C, D (informativo) · frases ubicadas en su contexto: 8 de 9 · ⚠️⚠️ FALLA');
    expect(de(f, '0 · titular')[1]).toMatch(/^⚠️⚠️ UN CONTROL FALLA \(bloque 7\): /);
    // y un documento de los casos que está dos veces, también
    await sembrar();
    await db.query(`INSERT INTO documents VALUES (gen_random_uuid(), $1, 'CLI-12_copia.docx', 1)`, [ORG]);
    expect(de(await leer(), '7 · controles')[1]).toBe('documentos: NOR-10 1 · CLI-12 2 (uno de cada) · ⚠️⚠️ FALLA');
  }, 60_000);

  it('SIN ORGANIZACIÓN, o con dos, no lee a nadie y lo dice', async () => {
    await sembrar(2);
    const f = await leer();
    expect(f[0].texto).toMatch(/^⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: .* todos los rápidos de NOR-10: 0 · ninguno · /);
    expect(f.every(x => typeof x.texto === 'string' && x.texto.length > 0)).toBe(true);
  }, 60_000);
});

describe('SQL_CHG_13 en NOR-11', () => {
  it('ANTES DE LA TANDA: todo es anterior; los casos salen como X, con lo que podrá recordar la memoria', async () => {
    await sembrar();
    const f = await leer('NOR-11');
    expect(de(f, '0 · titular')[0]).toMatch(/· LO QUE SE LEE: todos los rápidos de NOR-11: 2 · anterior al 02\/12 2 · sólo las sin editar/);
    expect(de(f, '1 · guarda')[0]).toBe('SIN LECTURA: ninguna pasada sin editar');
    expect(de(f, '3 · sin identidad').map(t => { const m = /^(X\d+ \[[^\]]+\]) · .* (en la ventana de la memoria: \d+)( · sus citas NO)?/.exec(t); return m ? m[1] + ' · ' + m[2] + (m[3] ?? '') : t; }))
      .toEqual([
        'X1 [control 1 · plazo] · en la ventana de la memoria: 2',
        'X2 [control 3 · negación] · en la ventana de la memoria: 2',
        'X3 [control 2 · lugar] · en la ventana de la memoria: 1',
        'X4 [control 1 · plazo] · en la ventana de la memoria: 1 · sus citas NO',
        'X5 [quinto] · en la ventana de la memoria: 1',
      ]);
    // 51 pasadas: la del 25/10 queda fuera de las 50 que lee la memoria; la del 01/11, justo dentro
    await sembrar(1, 'ventana');
    const v = de(await leer('NOR-11'), '3 · sin identidad').map(t => /^(X\d+) .* (en la ventana de la memoria: \d+)/.exec(t)?.slice(1).join(' · '));
    expect(v).toEqual(['X1 · en la ventana de la memoria: 1', 'X2 · en la ventana de la memoria: 1', 'X3 · en la ventana de la memoria: 0',
      'X4 · en la ventana de la memoria: 0', 'X5 · en la ventana de la memoria: 1']);
    expect(de(f, '4 · curva')).toEqual(['ninguna pasada sin editar']);
    expect(de(f, '5 · con memoria, por dentro')).toEqual(['ninguna pasada con memoria']);
    const ctl = de(f, '7 · controles');
    expect(ctl[1]).toBe('documentos: NOR-11 1 · CLI-12 1 · CLI-13 1 (uno de cada) · OK');
    expect(ctl[2]).toBe('casos de NOR-11: control 1 · plazo, control 2 · lugar, control 3 · negación, quinto (informativo) · frases ubicadas en su contexto: 8 de 8 · OK');
    expect(ctl[3]).toMatch(/^longitud SIN EDITAR: ninguna de 0 pasadas desde el 02\/12\/2026 · sin editar: 0 /);
    expect(ctl[5]).toBe('la memoria: primera pasada con marcas NINGUNA todavía · contradicciones recordadas que NO cuentan: 0 · OK');
  }, 60_000);

  it('DESPUÉS: la guarda por problema de los tres casos de control; lugar falta en la segunda', async () => {
    await sembrar(1, 'tanda');
    expect(de(await leer('NOR-11'), '1 · guarda')).toEqual([
      '⚠️ LA GUARDA POR PROBLEMA FALLA: control 2 · lugar falta en alguna pasada sin editar',
      'control 1 · plazo · POR PROBLEMA: antes de la memoria en 2 de 2, con la memoria en 0 de 0 · por frase: 2 de 2 y 0 de 0',
      'control 2 · lugar · POR PROBLEMA: antes de la memoria en 1 de 2, con la memoria en 0 de 0 · por frase: 1 de 2 y 0 de 0 · por problema falta en las pasadas 2 · por frase falta en las pasadas 2',
      'control 3 · negación · POR PROBLEMA: antes de la memoria en 2 de 2, con la memoria en 0 de 0 · por frase: 2 de 2 y 0 de 0',
      'quinto (informativo) · POR PROBLEMA: antes de la memoria en 0 de 2, con la memoria en 0 de 0 · por frase: 0 de 2 y 0 de 0',
      'la de esfuerzo alto, aparte: ninguna',
    ]);
  }, 60_000);
});
