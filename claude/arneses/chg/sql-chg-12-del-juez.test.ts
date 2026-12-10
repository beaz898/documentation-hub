import { readFileSync, writeFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { FRASES } from './textos';

/**
 * EL ARNÉS DE SQL_CHG_12_lo_que_encontro_el_juez.sql (10/12/2026), en PGlite, con las cuentas a mano aquí.
 * Trozos de NOR-10 (generación 1): 0 = A y la retirada, 1 = B, 2 = C, 3 = D, 4 = K. De CLI-12: 0 = A, 1 = B, 2 = C, 3 = D.
 * De CLI-13: 0 = K. LAS PASADAS (Madrid = UTC + 1), con su clase:
 *   · P0a 20/11 11:00 y P0b 21/11 11:00, ANTERIORES AL 02/12: D, sin marca (las dos con la misma cita: X1).
 *   · S1 02/12 12:00, sin editar: A, B, C.        · S2 03/12 12:00, sin editar: A2 (40 % con A), C, R (la retirada).
 *   · H 04/12 17:26, ESFUERZO ALTO: ninguna.      · F 05/12 11:00, FUERA (tijera vieja): G (X2).
 *   · E1 07/12 16:17, EDITADA (60.055): A (enlaza con C1) y EX, la frase corregida (X3).
 *   · M1 07/12 22:56, sin editar, CON MEMORIA (el corte): A, B y K del juez; C y D recordadas.
 *   · M2 09/12 18:04, sin editar, con memoria, LA ÚLTIMA: A, B y C del juez; D, EX y K recordadas.
 *   · No se leen: un exhaustivo, otra organización y NOR-11.
 * IDENTIDADES (sólo nodos: sin editar y del juez): C1 = A (en 4), C2 = B (en 3), C3 = C (en 3), C4 = R y C5 = K (en 1).
 * LA GUARDA: A 2 de 2 y 2 de 2; B 1 de 2 y 2 de 2; C 2 de 2 y 1 de 2 (en M1 está recordada); D 0 y 0.
 * P-12a FALLA (B y C); con la escena «completa» (B en S2 y C del juez en M1), ACIERTA. P-12b FALLA: C5 (K) es de M1.
 * P-12c ACIERTA: D sólo la encontró el juez en P0a y P0b, anteriores, y en la noche del 07/12 sólo está recordada.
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
const DESDE = '2026-11-20T10:00:00.000Z';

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

type Memoria = boolean | 'rara' | undefined;
const contra = (topic: string, n: string, e: string, memoria?: Memoria, doc = C12) => ({
  topic, newDocSays: n, existingDocSays: e, existingDocumentId: doc, existingDocument: 'x',
  ...(memoria === undefined ? {} : { memoria: memoria === 'rara' ? { desde: DESDE } : { encontradaPorElJuez: memoria, desde: DESDE } }),
});
const lectura = (doc: string, caracteres: number, regimen = 'pareja_entera', esfuerzo = 'medium') =>
  ({ documentId: doc, regimen, analizado: { caracteres }, modelo: 'claude-haiku-5-5', parametros: { esfuerzo }, huellaDelPrompt: 'h1' });
const A = (t = 'Responsable último', m?: Memoria) => contra(t, FRASES.A_NOR, FRASES.A_CLI, m);
const B = (m?: Memoria) => contra('Control biológico', FRASES.B_NOR, FRASES.B_CLI, m);
const C = (m?: Memoria) => contra('Caducidad', FRASES.C_NOR, FRASES.C_CLI, m);
const D = (m?: Memoria) => contra('Quién sustituye', FRASES.D_NOR, FRASES.D_CLI, m);
const EX = (m?: Memoria) => contra('Responsable corregido', EDITADA, FRASES.A_CLI, m);
const K = (m?: Memoria) => contra('Residuos', K_NOR, K_CLI, m, C13);

// A CABALLO de D y de la segunda frase de A en §2.4: toca los dos casos, es DUDOSA y no cuenta en ninguno (SQL_34_06)
const A_CABALLO = 'experiencia diaria del centro. El Coordinador de Calidad no sustituye al Director Clínico';
const Y4 = FRASES.C_NOR.slice(120, 220);   // 40 con Y2 y nada con Y1: sólo el cierre la junta con Y1
const E_0 = FRASES.C_CLI.slice(0, 100);
const E_61 = FRASES.C_CLI.slice(61, 161);   // 39 de 100 con E_0: el candidato no llega
type Escena = 'normal' | 'completa' | 'antes' | 'rara' | 'u40' | 'u39' | 'unlado' | 'cadena' | 'dudosa' | 'noche';
async function sembrar(pertenencias = 1, escena: Escena = 'normal') {
  await db.exec('DELETE FROM memberships; DELETE FROM organizations; DELETE FROM documents; DELETE FROM document_chunks; DELETE FROM analysis_results;');
  await db.query(`INSERT INTO organizations VALUES ($1, 'Mi workspace'), ($2, 'Ajena')`, [ORG, OTRA]);
  if (pertenencias >= 1) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  if (pertenencias >= 2) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, OTRA]);
  await db.query(`INSERT INTO documents VALUES ($1,$5,'NOR-10_protocolo.docx',1), ($2,$5,'CLI-12_manual.docx',1),
                  ($3,$5,'CLI-13_residuos.docx',1), ($4,$5,'NOR-11_otro.docx',1)`, [N10, C12, C13, N11, ORG]);
  const trozo = (doc: string, i: number, t: string, gen = 1) => db.query('INSERT INTO document_chunks VALUES ($1,$2,$3,$4)', [doc, gen, i, t]);
  for (const [i, t] of [FRASES.A_NOR + ' ' + RETIRADA, FRASES.B_NOR, FRASES.C_NOR, FRASES.D_NOR, K_NOR].entries()) await trozo(N10, i, t);
  await trozo(N10, 0, EDITADA, 0);   // la generación vieja: con ella, EX se ubicaría
  for (const [i, t] of [FRASES.A_CLI, FRASES.B_CLI, FRASES.C_CLI, FRASES.D_CLI].entries()) await trozo(C12, i, t);
  await trozo(C13, 0, K_CLI);
  const an = (cuando: string, a: object, o: { org?: string; modo?: string; nombre?: string } = {}) =>
    db.query('INSERT INTO analysis_results (org_id, created_at, analysis_type, document_id, document_name, analysis) VALUES ($1,$2,$3,$4,$5,$6)',
      [o.org ?? ORG, cuando, o.modo ?? 'quick', N10, o.nombre ?? 'NOR-10_protocolo.docx', JSON.stringify(a)]);
  const pasada = (discrepancies: object[], lecturas: object[] = [lectura(C12, 66801)]) => ({ discrepancies, lecturaDeLasParejas: lecturas });
  if (escena === 'u40' || escena === 'u39') {
    await an('2026-12-03T10:00:00Z', pasada([contra('Y1', Y1, FRASES.C_CLI)]));
    await an('2026-12-04T10:00:00Z', pasada([contra('Y', escena === 'u40' ? Y2 : Y3, FRASES.C_CLI)]));
    return;
  }
  if (escena === 'unlado') {   // el analizado igual (100 %), el candidato a 39 de 100: no es el mismo
    await an('2026-12-03T10:00:00Z', pasada([contra('Y1', Y1, E_0)]));
    await an('2026-12-04T10:00:00Z', pasada([contra('Y1 bis', Y1, E_61)]));
    return;
  }
  if (escena === 'cadena') {   // Y1 – Y2 – Y4: Y1 y Y4 no se tocan, y el cierre las junta
    await an('2026-12-03T10:00:00Z', pasada([contra('Y1', Y1, FRASES.C_CLI)]));
    await an('2026-12-04T10:00:00Z', pasada([contra('Y4', Y4, FRASES.C_CLI)]));
    await an('2026-12-05T10:00:00Z', pasada([contra('Y2', Y2, FRASES.C_CLI)]));
    return;
  }
  if (escena === 'dudosa') {   // una sola pasada sin editar con la cita a caballo
    await an('2026-12-03T10:00:00Z', pasada([contra('A caballo', A_CABALLO, FRASES.D_CLI)]));
    return;
  }
  if (escena === 'noche') {   // D anterior; la memoria el 07/12 a las 22:56; D del juez el 08/12 a las 06:00 y a las 05:59 Madrid
    await an('2026-11-20T10:00:00Z', pasada([D()]));
    await an('2026-12-07T21:56:00Z', pasada([A('Responsable último', true)]));
    await an('2026-12-08T05:00:00Z', pasada([A('Responsable último', true), D(true)]));
    await an('2026-12-08T08:00:00Z', pasada([EX()], [lectura(C12, 60055)]));   // una X nueva desde la memoria
    return;
  }
  const completa = escena === 'completa';
  const conBEnS2 = completa;
  const conCEnM1 = completa || escena === 'antes';
  await an('2026-11-20T10:00:00Z', pasada([D()]));
  await an('2026-11-21T10:00:00Z', pasada([D()]));
  await an('2026-12-02T11:00:00Z', pasada([A(), B(), C()]));
  await an('2026-12-03T11:00:00Z', pasada([contra('Quién responde', A2, FRASES.A_CLI), ...(conBEnS2 ? [B()] : []), C(), contra('Retirada', RETIRADA, FRASES.A_CLI)]));
  await an('2026-12-04T16:26:00Z', pasada([], [lectura(C12, 66801, 'pareja_entera', 'high')]));
  await an('2026-12-05T10:00:00Z', pasada([contra('G', RETIRADA, FRASES.C_CLI)], [lectura(C12, 6000, 'tijera_vieja')]));
  await an('2026-12-07T15:17:00Z', pasada([A(), EX()], [lectura(C12, 60055)]));
  await an('2026-12-07T21:56:00Z', pasada([A('Responsable último', true), C(conCEnM1), B(true), D(escena === 'rara' ? 'rara' : false), K(true)],
    [lectura(C12, 66801), lectura(C13, 66801)]));
  await an('2026-12-09T17:04:00Z', pasada([A('Responsable final', true), B(true), C(true), D(false), EX(false), K(false)],
    [lectura(C12, 66801), lectura(C13, 66801)]));
  // lo que no se lee: cada uno metería D en la noche del 07/12 si entrara
  await an('2026-12-07T22:30:00Z', pasada([D()]), { modo: 'exhaustive' });
  await an('2026-12-07T22:31:00Z', pasada([D()]), { org: OTRA });
  await an('2026-12-07T22:32:00Z', pasada([D()]), { nombre: 'NOR-11_otro.docx' });
  await an('2026-12-07T22:33:00Z', pasada([D()]), { nombre: 'NOR-100_otro.docx' });
}
async function leer(): Promise<Fila[]> {
  const sql = readFileSync('SQL_CHG_12_lo_que_encontro_el_juez.sql', 'utf8').replaceAll('public.', '');
  const filas = (await db.query<Fila>(sql)).rows;
  if (process.env.VOLCAR_CHG_12) writeFileSync(process.env.VOLCAR_CHG_12, filas.map(f => [f.bloque, f.o1, f.o2, f.texto].join(' | ')).join('\n'));
  return filas;
}
const de = (f: Fila[], bloque: string) => f.filter(x => x.bloque === bloque).map(x => x.texto);
const cita = (n: string, e: string) => ' · analizado «' + n + '» ↔ candidato «' + e + '»';

describe('SQL_CHG_12, lo que encontró el juez en cada pasada', () => {
  it('los casos son los de SQL_34_06, copiados sin cambios', () => {
    const viejo = readFileSync('SQL_34_06_hallazgos_por_pasada.sql', 'utf8').split(/\r?\n/).slice(95, 101);
    const nuevo = readFileSync('SQL_CHG_12_lo_que_encontro_el_juez.sql', 'utf8').split(/\r?\n/).filter(l => l.startsWith("    ('NOR-1"));
    expect(nuevo).toEqual(viejo);
    expect(nuevo).toHaveLength(6);
  });

  it('0 · EL TITULAR: todas las pasadas con su clase, y lo que no se lee no entra', async () => {
    await sembrar();
    expect(de(await leer(), '0 · titular')).toEqual([
      'organización leída: ' + ORG + ' · «Mi workspace» · 4 documentos · LO QUE SE LEE: todos los rápidos de NOR-10: 9 · anterior al 02/12 2'
        + ' · editada 1 · esfuerzo alto 1 · fuera: régimen tijera_vieja 1 · sin editar 4 · sólo las sin editar (desde el 02/12/2026) forman identidades, guarda y curva',
      'del juez en las sin editar: 12 contradicciones, 5 identidades · fuera de ellas, sin enlazar: 3 (X) · lo recordado no cuenta: 5 contradicciones',
    ]);
  }, 60_000);

  it('1 · LA GUARDA: lo recordado no cuenta, antes y con la memoria; la de esfuerzo alto, aparte', async () => {
    await sembrar();
    expect(de(await leer(), '1 · guarda')).toEqual([
      'A · antes de la memoria: en 2 de 2 pasadas sin editar · con la memoria: en 2 de 2',
      'B · antes de la memoria: en 1 de 2 pasadas sin editar · con la memoria: en 2 de 2',
      'C · antes de la memoria: en 2 de 2 pasadas sin editar · con la memoria: en 1 de 2',
      'D (sin guarda desde el 02/12; informativa) · antes de la memoria: en 0 de 2 pasadas sin editar · con la memoria: en 0 de 2',
      'la de esfuerzo alto, aparte: 04/12 17:26 · 0 del juez',
    ]);
  }, 60_000);

  it('2 · LAS IDENTIDADES: primera vez con su clase, en cuántas y última vez', async () => {
    await sembrar();
    expect(de(await leer(), '2 · identidades')).toEqual([
      'C1 [A] · el juez la encontró en 4 pasadas sin editar y en 1 otras · primera vez 02/12/2026 12:00 (sin editar) · última 09/12/2026 18:04'
        + ' · CLI-12_manual.docx · «Responsable final»' + cita(FRASES.A_NOR, FRASES.A_CLI),
      'C2 [B] · el juez la encontró en 3 pasadas sin editar y en 0 otras · primera vez 02/12/2026 12:00 (sin editar) · última 09/12/2026 18:04'
        + ' · CLI-12_manual.docx · «Control biológico»' + cita(FRASES.B_NOR, FRASES.B_CLI),
      'C3 [C] · el juez la encontró en 3 pasadas sin editar y en 0 otras · primera vez 02/12/2026 12:00 (sin editar) · última 09/12/2026 18:04'
        + ' · CLI-12_manual.docx · «Caducidad»' + cita(FRASES.C_NOR, FRASES.C_CLI),
      'C4 · el juez la encontró en 1 pasadas sin editar y en 0 otras · primera vez 03/12/2026 12:00 (sin editar) · última 03/12/2026 12:00'
        + ' · CLI-12_manual.docx · «Retirada»' + cita(RETIRADA, FRASES.A_CLI),
      'C5 · el juez la encontró en 1 pasadas sin editar y en 0 otras · primera vez 07/12/2026 22:56 (sin editar) · última 07/12/2026 22:56'
        + ' · CLI-13_residuos.docx · «Residuos»' + cita(K_NOR, K_CLI),
    ]);
  }, 60_000);

  it('3 · SIN IDENTIDAD: D de las anteriores, G de la que queda fuera y la frase corregida', async () => {
    await sembrar();
    expect(de(await leer(), '3 · sin identidad')).toEqual([
      'X1 [D] · el juez la encontró en 2 pasadas · primera vez 20/11/2026 11:00 (anterior al 02/12) · última 21/11/2026 11:00 · «Quién sustituye»'
        + cita(FRASES.D_NOR, FRASES.D_CLI),
      'X2 · el juez la encontró en 1 pasadas · primera vez 05/12/2026 11:00 (fuera: régimen tijera_vieja) · última 05/12/2026 11:00 · «G»'
        + cita(RETIRADA, FRASES.C_CLI),
      'X3 · el juez la encontró en 1 pasadas · primera vez 07/12/2026 16:17 (editada) · última 07/12/2026 16:17 · «Responsable corregido»'
        + cita(EDITADA, FRASES.A_CLI),
    ]);
  }, 60_000);

  it('4 · LA CURVA: sólo lo del juez, con lo recordado contado aparte', async () => {
    await sembrar();
    expect(de(await leer(), '4 · curva')).toEqual([
      'pasada 1 · 02/12/2026 12:00 · del juez: 3 contradicciones, 3 identidades, 3 nuevas (C1, C2, C3), 3 acumuladas · recordadas que no cuentan: 0',
      'pasada 2 · 03/12/2026 12:00 · del juez: 3 contradicciones, 3 identidades, 1 nuevas (C4), 4 acumuladas · recordadas que no cuentan: 0',
      'pasada 3 · 07/12/2026 22:56 · con memoria · del juez: 3 contradicciones, 3 identidades, 1 nuevas (C5), 5 acumuladas · recordadas que no cuentan: 2',
      'pasada 4 · 09/12/2026 18:04 · con memoria · del juez: 3 contradicciones, 3 identidades, 0 nuevas, 5 acumuladas · recordadas que no cuentan: 3',
    ]);
  }, 60_000);

  it('5 · LA ÚLTIMA PASADA: cada tarjeta, del juez o recordada, y de qué identidad o X es', async () => {
    await sembrar();
    expect(de(await leer(), '5 · última pasada')).toEqual([
      'la más reciente: 09/12/2026 18:04 (sin editar) · 6 tarjetas · 3 del juez · 3 recordadas',
      'T1 · del juez · C1 · «Responsable final»',
      'T2 · del juez · C2 · «Control biológico»',
      'T3 · del juez · C3 · «Caducidad»',
      'T4 · recordada desde ' + DESDE + ' · X1 · «Quién sustituye»',
      'T5 · recordada desde ' + DESDE + ' · X3 · «Responsable corregido»',
      'T6 · recordada desde ' + DESDE + ' · C5 · «Residuos»',
    ]);
  }, 60_000);

  it('6 · LAS PREDICCIONES, con su control positivo: P-12a falla aquí y acierta con la escena completa', async () => {
    await sembrar();
    expect(de(await leer(), '6 · predicciones')).toEqual([
      'P-12a (A, B y C en todas las sin editar, antes y con la memoria): FALLA',
      'P-12b (nada nuevo desde la memoria): FALLA · nuevas: C5',
      'P-12c (D: no en la noche del 07/12; primera vez editada o anterior al 02/12; en 3 pasadas o menos): ACIERTA'
        + ' · el juez encontró D en 2 pasadas · primera: 20/11/2026 11:00 (anterior al 02/12) · en la noche del 07/12: 0',
    ]);
    // sólo falla ANTES de la memoria (B no está en S2): tiene que fallar igual
    await sembrar(1, 'antes');
    expect(de(await leer(), '6 · predicciones')[0]).toBe('P-12a (A, B y C en todas las sin editar, antes y con la memoria): FALLA');
    await sembrar(1, 'completa');
    const f = await leer();
    expect(de(f, '6 · predicciones')[0]).toBe('P-12a (A, B y C en todas las sin editar, antes y con la memoria): ACIERTA');
    expect(de(f, '1 · guarda').slice(0, 3)).toEqual([
      'A · antes de la memoria: en 2 de 2 pasadas sin editar · con la memoria: en 2 de 2',
      'B · antes de la memoria: en 2 de 2 pasadas sin editar · con la memoria: en 2 de 2',
      'C · antes de la memoria: en 2 de 2 pasadas sin editar · con la memoria: en 2 de 2',
    ]);
  }, 60_000);

  it('7 · LOS CONTROLES, y una marca rara lo grita en el titular', async () => {
    await sembrar();
    const ctl = de(await leer(), '7 · controles');
    expect(ctl[0]).toMatch(/^reloj de la base: \d\d\/\d\d\/\d{4} \d\d:\d\d Madrid · NO APLICA$/);
    expect(ctl.slice(1)).toEqual([
      'documentos NOR-10 en la organización: 1 · CLI-12: 1 (uno de cada) · OK',
      'pasadas sin editar: 4 (tiene que haber alguna) · OK',
      'trozos del analizado en la generación activa: 5 · OK',
      'la memoria: primera pasada con marcas 07/12/2026 22:56 Madrid · contradicciones recordadas que NO cuentan: 5 (con la memoria tiene que haber alguna) · OK',
      'marcas de memoria sin encontradaPorElJuez booleano (cuentan como recordadas): 0 · OK',
      'citas de las sin editar que no están enteras en ningún trozo · del analizado: 0 · del candidato: 0 · contradicciones sin existingDocumentId (no entran): 0 · NO APLICA',
      // A2 con las A de S1, E1, M1 y M2: cuatro pares por el 40 %, ninguno por cita exacta
      'LA REGLA SABE JUNTAR Y SEPARAR · pares de citas distintas que junta el 40 %: 4 · pares que comparten texto en los dos lados y no llegan: 0 · NO APLICA',
      'la ventana de la memoria: de las pasadas leídas, 9 están entre las 50 más recientes; 0 son más antiguas · NO APLICA',
    ]);
    await sembrar(1, 'rara');
    const f = await leer();
    expect(de(f, '7 · controles')[5]).toBe('marcas de memoria sin encontradaPorElJuez booleano (cuentan como recordadas): 1 · ⚠️⚠️ FALLA');
    expect(de(f, '0 · titular')[1]).toMatch(/^⚠️⚠️ UN CONTROL FALLA \(bloque 7\): LO QUE SIGUE NO ES UN RESULTADO · del juez/);
  }, 60_000);

  it('EL 40 %, el caso decisivo: 40 de 100 llega y es una identidad; 39 de 100 no y son dos', async () => {
    await sembrar(1, 'u40');
    let f = await leer();
    expect(de(f, '0 · titular')[1]).toMatch(/del juez en las sin editar: 2 contradicciones, 1 identidades · /);
    await sembrar(1, 'u39');
    f = await leer();
    expect(de(f, '0 · titular')[1]).toMatch(/del juez en las sin editar: 2 contradicciones, 2 identidades · /);
    expect(de(f, '7 · controles')[7]).toBe('LA REGLA SABE JUNTAR Y SEPARAR · pares de citas distintas que junta el 40 %: 0 · pares que comparten texto en los dos lados y no llegan: 1 · NO APLICA');
    // el analizado igual y el candidato a 39 de 100: hacen falta LOS DOS lados
    await sembrar(1, 'unlado');
    expect(de(await leer(), '0 · titular')[1]).toMatch(/del juez en las sin editar: 2 contradicciones, 2 identidades · /);
  }, 60_000);

  it('EL CIERRE: Y1 – Y2 – Y4 es una identidad aunque Y1 y Y4 no se toquen', async () => {
    await sembrar(1, 'cadena');
    expect(de(await leer(), '0 · titular')[1]).toMatch(/del juez en las sin editar: 3 contradicciones, 1 identidades · /);
  }, 60_000);

  it('LA DUDOSA: una cita que toca D y A no cuenta en ninguno', async () => {
    await sembrar(1, 'dudosa');
    expect(de(await leer(), '1 · guarda').filter(t => /^[AD] /.test(t))).toEqual([
      'A · antes de la memoria: en 0 de 1 pasadas sin editar · con la memoria: en 0 de 0',
      'D (sin guarda desde el 02/12; informativa) · antes de la memoria: en 0 de 1 pasadas sin editar · con la memoria: en 0 de 0',
    ]);
  }, 60_000);

  it('LA NOCHE DEL 07/12 acaba el 08/12 a las 06:00 Madrid, D vale hasta 3 pasadas, y una X nueva es nueva', async () => {
    await sembrar(1, 'noche');
    let p = de(await leer(), '6 · predicciones');
    expect(p[1]).toBe('P-12b (nada nuevo desde la memoria): FALLA · nuevas: C1, X1');
    expect(p[2]).toBe(
      'P-12c (D: no en la noche del 07/12; primera vez editada o anterior al 02/12; en 3 pasadas o menos): ACIERTA'
        + ' · el juez encontró D en 2 pasadas · primera: 20/11/2026 11:00 (anterior al 02/12) · en la noche del 07/12: 0');
    // a las 05:59 Madrid todavía es noche
    await db.exec(`UPDATE analysis_results SET created_at = '2026-12-08T04:59:00Z' WHERE created_at = '2026-12-08T05:00:00Z'`);
    expect(de(await leer(), '6 · predicciones')[2]).toMatch(/^P-12c .*: FALLA · el juez encontró D en 2 pasadas · .* · en la noche del 07\/12: 1$/);
    // fuera de la noche otra vez; con 3 pasadas acierta, con 4 falla
    await db.exec(`UPDATE analysis_results SET created_at = '2026-12-08T05:00:00Z' WHERE created_at = '2026-12-08T04:59:00Z'`);
    const otraAnterior = (cuando: string) => db.query(
      `INSERT INTO analysis_results (org_id, created_at, analysis_type, document_id, document_name, analysis) VALUES ($1,$2,'quick',$3,'NOR-10_protocolo.docx',$4)`,
      [ORG, cuando, N10, JSON.stringify({ discrepancies: [D()], lecturaDeLasParejas: [lectura(C12, 66801)] })]);
    await otraAnterior('2026-11-22T10:00:00Z');
    p = de(await leer(), '6 · predicciones');
    expect(p[2]).toMatch(/^P-12c .*: ACIERTA · el juez encontró D en 3 pasadas · /);
    await otraAnterior('2026-11-23T10:00:00Z');
    expect(de(await leer(), '6 · predicciones')[2]).toMatch(/^P-12c .*: FALLA · el juez encontró D en 4 pasadas · .* · en la noche del 07\/12: 0$/);
  }, 60_000);

  it('SIN ORGANIZACIÓN, o con dos, no lee a nadie y lo dice', async () => {
    await sembrar(2);
    const f = await leer();
    expect(f[0].texto).toMatch(/^⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario .* tiene 2 pertenencias .* todos los rápidos de NOR-10: 0 · ninguno · /);
    expect(f.every(x => typeof x.texto === 'string' && x.texto.length > 0)).toBe(true);
    expect(de(f, '7 · controles')[2]).toBe('pasadas sin editar: 0 (tiene que haber alguna) · ⚠️⚠️ FALLA');
  }, 60_000);
});
