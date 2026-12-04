import { readFileSync, writeFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { FRASES } from './textos';

/**
 * EL ARNÉS DE SQL_CHG_07_identidad_por_tramo.sql (04/12/2026), en PGlite. Cuatro pasadas de NOR-10 → CLI-12 con la
 * misma huella, con las cuentas a mano aquí. Los trozos de NOR-10: 0 = A y la retirada (dos frases), 1 = B, 2 = C,
 * 3 = X1 y X2, 4 = Y, 5 = Z, 6 = T y S, 7 = S y U (S en el solape de los dos), 8 = W, V y otra vez W. Los de CLI-12:
 * 0 = A, 1 = B, 2 = C, 3 = E1 y E2, 4 = OTRA2, 5 = OTRA_CLI.
 * LAS CONTRADICCIONES (32 publicadas, 15 exactas, 8 pares de trozos, 10 POR TRAMO):
 *   · A «0 ↔ 0» en las cuatro (dos veces en la 4: la misma cita); R, la retirada, «0 ↔ 0» en la 1, la 2 y la 4: mismo
 *     par de trozos que A, misma cita del candidato, otra frase del analizado → se pisan SÓLO en el candidato: dos
 *     identidades (la duda del director).
 *   · B «1 ↔ 1» entera, B2 (su principio) y B3 (su mitad): B2 y B3 no se pisan en el analizado, pero las dos pisan a
 *     B → una identidad por el cierre, con una cadena B2–B–B3. B y B3 juntas en la 1 y la 3: el mismo tramo.
 *   · F (X1 ↔ E1) y F2 (X2 ↔ E2) «3 ↔ 3», juntas en la 1 y la 4: dos tramos distintos del mismo par de trozos.
 *     G (X1 ↔ E2) pisa a F sólo en el analizado y a F2 sólo en el candidato: tres identidades.
 *   · SPAN (Y + Z) cruza los trozos 4 y 5: sin ubicar, se une sólo por su cita exacta (en la 1 y la 3).
 *   · P1 (S), P2 (S + U) y P3 (T + S): P1 está en el 6 y en el 7, P2 sólo en el 7 y P3 sólo en el 6. Con «el primer
 *     trozo» P1 y P2 serían sitios distintos; con «cualquier aparición» P1 pisa a las dos y las tres son una. P1 y P3
 *     juntas en la 2: el mismo sitio de SQL_CHG_03 («6 ↔ 5», el trozo MENOR), una repetición del mismo tramo.
 *   · Las repeticiones por pasada: la 1 tiene tres; la 2 dos (A con R, de un solo lado, y P1 con P3); la 3 dos (B con
 *     B3, W1 con W2: el mismo tramo las dos); la 4 dos (A, A y R; F con F2). Cada una mueve la predicción P2.
 *   · W1 (W) y W2 (V + W) «8 ↔ 4»: W2 sólo pisa la SEGUNDA aparición de W; juntas en la 3, el mismo tramo.
 * LOS SOLAPAMIENTOS (5 puntos, 3 exactos, 2 pares de trozos, 2 por tramo): Z ↔ E1 en la 1 y la 2; B2' (la mitad de B)
 * en la 1 y la 3, y B entera en la 3, que pisa a B2'. No se mezclan con las contradicciones. Una tarjeta sin puntos.
 * Y lo que NO tiene que entrar: otra organización, un exhaustivo, otra huella, el esfuerzo 'high' y la generación vieja.
 * Aparte, EL BORDE: una sola pasada con dos citas que comparten un único carácter, que se pisan.
 */
const USUARIO = 'a9625e93-af2a-4416-a465-5c2fa2a25bdf';
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const OTRA = '99999999-9999-9999-9999-999999999999';
const N10 = '0000000a-0000-0000-0000-000000000000';
const C12 = '0000000c-0000-0000-0000-000000000000';
const H = '5734d0b9869a11a4';

const RETIRADA = 'La decisión de retirar del servicio un autoclave que no supere un control biológico no es delegable.';
const B_CORTA = 'El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora';
const B_CORTA2 = 'mediante indicador biológico con esporas de Geobacillus stearothermophilus';
const X1 = 'Otro párrafo sobre los registros que no es ningún caso del protocolo.';
const X2 = 'Y una segunda frase del mismo trozo sobre otra cosa distinta.';
const YY = 'La persona de referencia por clínica atiende las consultas del proveedor.';
const Z = 'La auditoría trimestral de trazabilidad selecciona cargas al azar.';
const S = 'Esta frase cae en el solape de los dos trozos del apartado siete.';
const T = 'Antes del solape va una frase sobre la limpieza de las bandejas.';
const U = 'Después del solape va otra sobre el secado de las cajas.';
const W = 'El comité de calidad de la red se reúne cada semestre.';
const V = 'La sesión anual de reciclaje es obligatoria para el personal habilitado.';
const E1 = 'Primera frase del manual sobre los registros de cada carga.';
const E2 = 'Segunda frase del manual sobre otra materia muy distinta.';
const OTRA2 = 'Las auditorías del manual se registran en el cuadro de mando.';
const OTRA_CLI = 'Otra cosa del manual de calidad.';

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

const contra = (n: string, e: string) => ({ topic: 'x', newDocSays: n, existingDocSays: e, existingDocumentId: C12, existingDocument: 'CLI-12' });
const punto = (n: string, e: string) => ({ descripcion: 'd', citaNuevo: n, citaExistente: e });
const tarjeta = (...p: object[]) => ({ existingDocumentId: C12, existingDocument: 'CLI-12', puntos: p });
const lectura = (huella: string) => ({ documentId: C12, regimen: 'pareja_entera', huellaDelPrompt: huella });
const registro = (esfuerzo = 'medium') => ({ peticiones: [{ etapa: 'juez', pareja: C12, resultado: 'ok', parametros: { esfuerzo } }] });

const A = contra(FRASES.A_NOR, FRASES.A_CLI);
const R = contra(RETIRADA, FRASES.A_CLI);
const B = contra(FRASES.B_NOR, FRASES.B_CLI);
const B2 = contra(B_CORTA, FRASES.B_CLI);
const B3 = contra(B_CORTA2, FRASES.B_CLI);
const C = contra(FRASES.C_NOR, FRASES.C_CLI);
const F = contra(X1, E1);
const F2 = contra(X2, E2);
const G = contra(X1, E2);
const SPAN = contra(YY + ' ' + Z, OTRA2);
const P1 = contra(S, OTRA_CLI);
const P2 = contra(S + ' ' + U, OTRA_CLI);
const P3 = contra(T + ' ' + S, OTRA_CLI);
const W1 = contra(W, OTRA2);
const W2 = contra(V + ' ' + W, OTRA2);
const OZ = punto(Z, E1);
const OB2 = punto(B_CORTA2, FRASES.B_CLI);
const OB = punto(FRASES.B_NOR, FRASES.B_CLI);

// EL 40 % (director, 04/12): Q40 comparte con X1 sus 22 primeros caracteres y mide 55 (40,0 %: llega); Q39 los mismos 22
// y mide 56 (39,3 %: no llega). Es el caso decisivo del umbral y del «≥»: con 41 se separa Q40, con 38 se junta Q39.
const Q40 = X1.slice(-22) + ' ' + X2.slice(0, 32);
const Q39 = X1.slice(-22) + ' ' + X2.slice(0, 33);
type Escena = 'normal' | 'borde' | 'u40' | 'u39' | 'cierre';

async function sembrar(pertenencias = 1, escena: Escena = 'normal') {
  await db.exec('DELETE FROM memberships; DELETE FROM organizations; DELETE FROM documents; DELETE FROM document_chunks; DELETE FROM analysis_results;');
  await db.query(`INSERT INTO organizations VALUES ($1, 'Mi workspace'), ($2, 'Ajena')`, [ORG, OTRA]);
  if (pertenencias >= 1) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  if (pertenencias >= 2) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, OTRA]);
  await db.query(`INSERT INTO documents VALUES ($1,$3,'NOR-10_protocolo.docx',1), ($2,$3,'CLI-12_manual.docx',1)`, [N10, C12, ORG]);
  const trozo = (doc: string, gen: number, i: number, t: string) => db.query('INSERT INTO document_chunks VALUES ($1,$2,$3,$4)', [doc, gen, i, t]);
  const nor = [FRASES.A_NOR + ' ' + RETIRADA, FRASES.B_NOR, FRASES.C_NOR, X1 + ' ' + X2, YY, Z, T + ' ' + S, S + ' ' + U, W + ' ' + V + ' ' + W];
  for (const [i, t] of nor.entries()) await trozo(N10, 1, i, t);
  await trozo(N10, 0, 0, YY + ' ' + Z);   // la generación vieja: con ella, SPAN se ubicaría
  for (const [i, t] of [FRASES.A_CLI, FRASES.B_CLI, FRASES.C_CLI, E1 + ' ' + E2, OTRA2, OTRA_CLI].entries()) await trozo(C12, 1, i, t);
  const an = (org: string, min: number, modo: string, a: object) =>
    db.query('INSERT INTO analysis_results (org_id, created_at, analysis_type, document_id, document_name, analysis) VALUES ($1,$2,$3,$4,$5,$6)',
      [org, `2026-12-02T10:${String(min).padStart(2, '0')}:00Z`, modo, N10, 'NOR-10_protocolo.docx', JSON.stringify(a)]);
  const pasada = (discrepancies: object[], overlaps: object[], o: { huella?: string; esfuerzo?: string } = {}) =>
    ({ discrepancies, overlaps, lecturaDeLasParejas: [lectura(o.huella ?? H)], llamadasAlModelo: registro(o.esfuerzo) });
  if (escena === 'borde') {
    // EL BORDE: «. Y una segunda…» empieza en el punto final de X1. Comparten UN carácter: se pisan.
    await an(ORG, 27, 'quick', pasada([F, contra('. ' + X2, E1)], []));
    return;
  }
  if (escena === 'u40') { await an(ORG, 27, 'quick', pasada([F, contra(Q40, E1)], [])); return; }
  if (escena === 'u39') { await an(ORG, 27, 'quick', pasada([F, contra(Q39, E1)], [tarjeta(punto(X1, E1), punto(Q39, E1))])); return; }
  if (escena === 'cierre') {
    // X1 + X2 contiene a F y a Q39 (100 % de la más corta con cada una): el cierre junta a F con Q39, que no llegan
    await an(ORG, 27, 'quick', pasada([F, contra(Q39, E1), contra(X1 + ' ' + X2, E1)], []));
    return;
  }
  // B3 ANTES que B: el extremo de la cadena B2–B–B3 tiene el id menor, y sin el cierre B2 no llegaría a él
  await an(ORG, 27, 'quick', pasada([A, R, B3, B, C, F, F2, SPAN], [tarjeta(OZ, OB2)]));
  await an(ORG, 30, 'quick', pasada([A, R, B2, C, G, P1, P3, W1], [tarjeta(OZ)]));
  await an(ORG, 33, 'quick', pasada([A, B, B3, C, P2, SPAN, W1, W2], [tarjeta(OB, OB2)]));
  await an(ORG, 36, 'quick', pasada([A, A, B, R, C, P3, F, F2], [{ existingDocumentId: C12, existingDocument: 'CLI-12', description: 'sin puntos' }]));
  // lo que no entra: cada uno metería a G2 (una identidad nueva) si entrara
  const G2 = contra(X2, E1);
  await an(OTRA, 40, 'quick', pasada([G2], []));
  await an(ORG, 41, 'exhaustive', pasada([G2], []));
  await an(ORG, 42, 'quick', pasada([G2], [], { huella: 'otra000000000000' }));
  await an(ORG, 43, 'quick', pasada([G2], [], { esfuerzo: 'high' }));
}
async function leer(o: { esperado?: number; p1?: number; p2_pasada?: number; refs?: [number, number, number, number] } = {}): Promise<Fila[]> {
  const [ce, ct, se, st] = o.refs ?? [15, 8, 3, 2];
  const sql = readFileSync('SQL_CHG_07_identidad_por_tramo.sql', 'utf8').replaceAll('public.', '')
    .replace('9 AS esperado', `${o.esperado ?? 4} AS esperado`)
    .replace('14 AS ref_c_exactas, 6 AS ref_c_trozos', `${ce} AS ref_c_exactas, ${ct} AS ref_c_trozos`)
    .replace('23 AS ref_s_exactas, 13 AS ref_s_trozos', `${se} AS ref_s_exactas, ${st} AS ref_s_trozos`)
    .replace('6 AS p1_identidades, 8 AS p2_pasada', `${o.p1 ?? 6} AS p1_identidades, ${o.p2_pasada ?? 8} AS p2_pasada`);
  const filas = (await db.query<Fila>(sql)).rows;
  if (process.env.VOLCAR_CHG_07) writeFileSync(process.env.VOLCAR_CHG_07, filas.map(f => [f.bloque, f.o1, f.o2, f.texto].join(' | ')).join('\n'));
  return filas;
}
const de = (f: Fila[], bloque: string) => f.filter(x => x.bloque === bloque).map(x => x.texto);
const AL40 = '5 · AL 40 % (director, 04/12: en cada lado, caracteres compartidos / la cita MÁS CORTA; el mismo hallazgo sólo si llega al 40 % EN LOS DOS LADOS, o si la cita exacta es igual; con el cierre) · ';
const CORTAS = (cb: number, cd: number, cm: number | null, sb: number, sd: number, sm: number | null) =>
  ` · citas con algún lado de menos de 40 caracteres (el mínimo que propone Code, sin decidir): ${cb} de ${cd} en contradicciones (la más corta, ${cm ?? '—'}) y ${sb} de ${sd} en solapamientos (la más corta, ${sm ?? '—'})`;

describe('SQL_CHG_07, la identidad del hallazgo por tramo', () => {
  it('EL TITULAR: las tres preguntas y la predicción, con sus cifras', async () => {
    await sembrar();
    const t = de(await leer(), '0 · titular');
    expect(t[0]).toBe('organización leída: ' + ORG + " · «Mi workspace» · 2 documentos · LO QUE SE LEE: el juez con esfuerzo «medium» · 4 pasadas, del 02/12/2026 11:27 al 02/12/2026 11:36 Madrid · con la misma huella quedan fuera 1 de otro esfuerzo (high) y 0 sin el esfuerzo en el registro");
    expect(t.slice(1)).toEqual([
      "1 · IDENTIDADES DISTINTAS · contradicciones (32 publicadas): exactas 15 · por par de trozos 8 · POR TRAMO 10 · puntos de solapamiento (5): exactas 3 · por par de trozos 2 · POR TRAMO 2",
      "2 · LAS REPETICIONES EN UNA MISMA PASADA (dos o más en el mismo par de trozos), par a par · contradicciones: pasada 1, trozos 0 ↔ 0: se pisan SÓLO en el lado del candidato · pasada 1, trozos 1 ↔ 1: EL MISMO TRAMO citado distinto: se pisan en los dos lados · pasada 1, trozos 3 ↔ 3: DOS TRAMOS DISTINTOS del mismo par de trozos: no se pisan en ningún lado · pasada 2, trozos 0 ↔ 0: se pisan SÓLO en el lado del candidato · pasada 2, trozos 6 ↔ 5: EL MISMO TRAMO citado distinto: se pisan en los dos lados · pasada 3, trozos 1 ↔ 1: EL MISMO TRAMO citado distinto: se pisan en los dos lados · pasada 3, trozos 8 ↔ 4: EL MISMO TRAMO citado distinto: se pisan en los dos lados · pasada 4, trozos 0 ↔ 0: LA MISMA CITA dos veces · pasada 4, trozos 0 ↔ 0: se pisan SÓLO en el lado del candidato · pasada 4, trozos 0 ↔ 0: se pisan SÓLO en el lado del candidato · pasada 4, trozos 3 ↔ 3: DOS TRAMOS DISTINTOS del mismo par de trozos: no se pisan en ningún lado · solapamientos: pasada 3, trozos 1 ↔ 1: EL MISMO TRAMO citado distinto: se pisan en los dos lados (las citas, enteras, en los bloques 1 y 2)",
      "3 · LOS CASOS DIFÍCILES, sin resolver (detalle en el bloque 3) · pares de citas que se pisan SÓLO en un lado: 29 en contradicciones, 0 en solapamientos · pares que el cierre une sin que se pisen: 4 en contradicciones (8 cadenas X–Y–Z, una por cada Y), 0 en solapamientos (0 cadenas X–Y–Z, una por cada Y) · citas que no están enteras en ningún trozo de un lado: 2 · citas que aparecen en más de un sitio de un lado: 3",
      "PREDICCIÓN DEL ARQUITECTO (04/12, antes de ejecutar) · P1, «las contradicciones siguen siendo 6 identidades»: FALLA (salen 10) · P2, «las dos repeticiones de la pasada 8 son la misma frase» (cada par se pisa en los dos lados): SIN LECTURA (la pasada 8 tiene 0 repeticiones)",
      AL40 + 'contradicciones: 10 identidades (a un carácter, 10) · se parten: ninguna · pares que junta el cierre sin llegar: 4 · puntos de solapamiento: 2 identidades (a un carácter, 2) · se parten: ninguna · pares que junta el cierre sin llegar: 0 · pares de citas distintas con solape PARCIAL (más de 0 y menos de 100 %) en algún lado: 0 en contradicciones y 0 en solapamientos (todos, debajo, con sus dos porcentajes)' + CORTAS(4, 32, 32, 0, 5, 59),
      // P2 y P3 comparten S, pero cada una está entera en un trozo distinto: sin trozo común no se comparan (el límite del solape)
      'ningún par con solape parcial en ningún lado',
    ]);
  }, 60_000);

  it('5 · AL 40 %: el caso decisivo del umbral (22 de 55 llega, 22 de 56 no) y el cierre que junta lo que no llega', async () => {
    const F_ = 'pasada 1 · C1 · analizado «' + X1 + '» (trozo 3 [1–69]) ↔ candidato «' + E1 + '» (trozo 3 [1–59])';
    await sembrar(1, 'u40');
    let t = de(await leer({ esperado: 1, refs: [2, 1, 0, 0] }), '0 · titular');
    expect(t.slice(5)).toEqual([
      AL40 + 'contradicciones: 1 identidades (a un carácter, 1) · se parten: ninguna · pares que junta el cierre sin llegar: 0 · puntos de solapamiento: 0 identidades (a un carácter, 0) · se parten: ninguna · pares que junta el cierre sin llegar: 0 · pares de citas distintas con solape PARCIAL (más de 0 y menos de 100 %) en algún lado: 1 en contradicciones y 0 en solapamientos (todos, debajo, con sus dos porcentajes)' + CORTAS(0, 2, 55, 0, 0, null),
      'contradicciones · dentro de C1 · analizado 40,0 % (22 de 55) · candidato 100,0 % (59 de 59) · AL 40 %: EL MISMO · 1 par de publicadas con estas dos citas · '
        + F_ + ' ⟷ pasada 1 · C1 · analizado «' + Q40 + '» (trozo 3 [48–102]) ↔ candidato «' + E1 + '» (trozo 3 [1–59])',
    ]);
    await sembrar(1, 'u39');
    t = de(await leer({ esperado: 1, refs: [2, 1, 2, 1] }), '0 · titular');
    expect(t.slice(5)).toEqual([
      AL40 + 'contradicciones: 2 identidades (a un carácter, 1) · se parten: C1 en 2 · pares que junta el cierre sin llegar: 0 · puntos de solapamiento: 2 identidades (a un carácter, 1) · se parten: S1 en 2 · pares que junta el cierre sin llegar: 0 · pares de citas distintas con solape PARCIAL (más de 0 y menos de 100 %) en algún lado: 1 en contradicciones y 1 en solapamientos (todos, debajo, con sus dos porcentajes)' + CORTAS(0, 2, 56, 0, 2, 56),
      'contradicciones · dentro de C1 · analizado 39,3 % (22 de 56) · candidato 100,0 % (59 de 59) · AL 40 %: DISTINTOS · 1 par de publicadas con estas dos citas · '
        + F_ + ' ⟷ pasada 1 · C1 · analizado «' + Q39 + '» (trozo 3 [48–103]) ↔ candidato «' + E1 + '» (trozo 3 [1–59])',
      'solapamientos · dentro de S1 · analizado 39,3 % (22 de 56) · candidato 100,0 % (59 de 59) · AL 40 %: DISTINTOS · 1 par de publicadas con estas dos citas · '
        + F_.replace('C1', 'S1') + ' ⟷ pasada 1 · S1 · analizado «' + Q39 + '» (trozo 3 [48–103]) ↔ candidato «' + E1 + '» (trozo 3 [1–59])',
    ]);
    await sembrar(1, 'cierre');
    t = de(await leer({ esperado: 1, refs: [3, 1, 0, 0] }), '0 · titular');
    expect(t[5]).toBe(AL40 + 'contradicciones: 1 identidades (a un carácter, 1) · se parten: ninguna · pares que junta el cierre sin llegar: 1 · puntos de solapamiento: 0 identidades (a un carácter, 0) · se parten: ninguna · pares que junta el cierre sin llegar: 0 · pares de citas distintas con solape PARCIAL (más de 0 y menos de 100 %) en algún lado: 1 en contradicciones y 0 en solapamientos (todos, debajo, con sus dos porcentajes)' + CORTAS(0, 3, 56, 0, 0, null));
    expect(t[6]).toMatch(/^contradicciones · dentro de C1 · analizado 39,3 % \(22 de 56\) · candidato 100,0 % \(59 de 59\) · AL 40 %: NO LLEGA, pero el cierre los junta · 1 par /);
  }, 60_000);

  it('1 · CONTRADICCIONES: las diez identidades con su tramo, y cada repetición par a par con sus citas enteras', async () => {
    await sembrar();
    expect(de(await leer(), '1 · contradicciones')).toEqual([
      "CÓMO SE LEE: cada identidad por tramo (la cadena de citas que se pisan en los dos lados), en cuántas pasadas sale, cuántas publicadas, cuántas citas exactas y cuántos pares de trozos junta, y el tramo que cubre en cada lado (de la primera a la última posición, sobre el texto normalizado). Después, cada repetición de una misma pasada con sus citas enteras.",
      "C1 · en 4 de 4 · 6 publicadas (hasta 2 en una misma pasada) · 3 citas exactas · 1 sitio: trozos 1 ↔ 1 · casos: B · analizado trozo 1 [1–300] · candidato trozo 1 [1–272] · «mediante indicador biológico con esporas de Geobacillus stearothermophilus…»",
      "C2 · en 4 de 4 · 5 publicadas (hasta 2 en una misma pasada) · 1 cita exacta · 1 sitio: trozos 0 ↔ 0 · casos: A · analizado trozo 0 [1–125] · candidato trozo 0 [1–140] · «El responsable último del cumplimiento de este protocolo en cada centro es el Director Clí…»",
      "C3 · en 4 de 4 · 4 publicadas · 1 cita exacta · 1 sitio: trozos 2 ↔ 2 · casos: C · analizado trozo 2 [1–312] · candidato trozo 2 [1–289] · «El instrumental esterilizado y envasado en bolsa mixta papel-plástico mantiene su esterili…»",
      "C4 · en 3 de 4 · 4 publicadas (hasta 2 en una misma pasada) · 3 citas exactas · 2 sitios: trozos 6 ↔ 5 · trozos 7 ↔ 5 · analizado trozo 6 [1–130] y trozo 7 [1–122] · candidato trozo 5 [1–32] · «Esta frase cae en el solape de los dos trozos del apartado siete.…»",
      "C5 · en 3 de 4 · 3 publicadas · 1 cita exacta · 1 sitio: trozos 0 ↔ 0 · analizado trozo 0 [127–226] · candidato trozo 0 [1–140] · «La decisión de retirar del servicio un autoclave que no supere un control biológico no es …»",
      "C6 · en 2 de 4 · 3 publicadas (hasta 2 en una misma pasada) · 2 citas exactas · 1 sitio: trozos 8 ↔ 4 · analizado trozo 8 [1–182] · candidato trozo 4 [1–61] · «El comité de calidad de la red se reúne cada semestre.…»",
      "C7 · en 2 de 4 · 2 publicadas · 1 cita exacta · 1 sitio: trozos 3 ↔ 3 · analizado trozo 3 [1–69] · candidato trozo 3 [1–59] · «Otro párrafo sobre los registros que no es ningún caso del protocolo.…»",
      "C8 · en 2 de 4 · 2 publicadas · 1 cita exacta · 1 sitio: trozos 3 ↔ 3 · analizado trozo 3 [71–131] · candidato trozo 3 [61–117] · «Y una segunda frase del mismo trozo sobre otra cosa distinta.…»",
      "C9 · en 2 de 4 · 2 publicadas · 1 cita exacta · 1 sitio: sin ubicar · [\"La persona de referencia por clínica atiende las consultas del proveedor. La auditoría trimestral de trazabilidad selecciona cargas al azar.\", \"Las auditorías del manual se registran en el cuadro de mando.\"] · analizado sin posición · candidato trozo 4 [1–61] · «La persona de referencia por clínica atiende las consultas del proveedor. La auditoría tri…»",
      "C10 · en 1 de 4 · 1 publicada · 1 cita exacta · 1 sitio: trozos 3 ↔ 3 · analizado trozo 3 [1–69] · candidato trozo 3 [61–117] · «Otro párrafo sobre los registros que no es ningún caso del protocolo.…»",
      "REPETICIÓN · pasada 1 · trozos 0 ↔ 0 · se pisan SÓLO en el lado del candidato · 1: pasada 1 · C2 · analizado «El responsable último del cumplimiento de este protocolo en cada centro es el Director Clínico de la clínica correspondiente.» (trozo 0 [1–125]) ↔ candidato «El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico.» (trozo 0 [1–140]) · 2: pasada 1 · C5 · analizado «La decisión de retirar del servicio un autoclave que no supere un control biológico no es delegable.» (trozo 0 [127–226]) ↔ candidato «El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico.» (trozo 0 [1–140])",
      "REPETICIÓN · pasada 1 · trozos 1 ↔ 1 · EL MISMO TRAMO citado distinto: se pisan en los dos lados · 1: pasada 1 · C1 · analizado «mediante indicador biológico con esporas de Geobacillus stearothermophilus» (trozo 1 [93–166]) ↔ candidato «El control biológico del autoclave se realiza con periodicidad mensual, el primer día laborable de cada mes, mediante indicador biológico con esporas de Geobacillus stearothermophilus, y el resultado se incorpora como indicador fijo al cuadro de mando de calidad del área.» (trozo 1 [1–272]) · 2: pasada 1 · C1 · analizado «El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora, mediante indicador biológico con esporas de Geobacillus stearothermophilus introducido en el punto de peor penetración de vapor de la cámara (habitualmente el centro geométrico de la carga más densa del día).» (trozo 1 [1–300]) ↔ candidato «El control biológico del autoclave se realiza con periodicidad mensual, el primer día laborable de cada mes, mediante indicador biológico con esporas de Geobacillus stearothermophilus, y el resultado se incorpora como indicador fijo al cuadro de mando de calidad del área.» (trozo 1 [1–272])",
      "REPETICIÓN · pasada 1 · trozos 3 ↔ 3 · DOS TRAMOS DISTINTOS del mismo par de trozos: no se pisan en ningún lado · 1: pasada 1 · C7 · analizado «Otro párrafo sobre los registros que no es ningún caso del protocolo.» (trozo 3 [1–69]) ↔ candidato «Primera frase del manual sobre los registros de cada carga.» (trozo 3 [1–59]) · 2: pasada 1 · C8 · analizado «Y una segunda frase del mismo trozo sobre otra cosa distinta.» (trozo 3 [71–131]) ↔ candidato «Segunda frase del manual sobre otra materia muy distinta.» (trozo 3 [61–117])",
      "REPETICIÓN · pasada 2 · trozos 0 ↔ 0 · se pisan SÓLO en el lado del candidato · 1: pasada 2 · C2 · analizado «El responsable último del cumplimiento de este protocolo en cada centro es el Director Clínico de la clínica correspondiente.» (trozo 0 [1–125]) ↔ candidato «El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico.» (trozo 0 [1–140]) · 2: pasada 2 · C5 · analizado «La decisión de retirar del servicio un autoclave que no supere un control biológico no es delegable.» (trozo 0 [127–226]) ↔ candidato «El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico.» (trozo 0 [1–140])",
      "REPETICIÓN · pasada 2 · trozos 6 ↔ 5 · EL MISMO TRAMO citado distinto: se pisan en los dos lados · 1: pasada 2 · C4 · analizado «Esta frase cae en el solape de los dos trozos del apartado siete.» (trozo 6 [66–130] y trozo 7 [1–65]) ↔ candidato «Otra cosa del manual de calidad.» (trozo 5 [1–32]) · 2: pasada 2 · C4 · analizado «Antes del solape va una frase sobre la limpieza de las bandejas. Esta frase cae en el solape de los dos trozos del apartado siete.» (trozo 6 [1–130]) ↔ candidato «Otra cosa del manual de calidad.» (trozo 5 [1–32])",
      "REPETICIÓN · pasada 3 · trozos 1 ↔ 1 · EL MISMO TRAMO citado distinto: se pisan en los dos lados · 1: pasada 3 · C1 · analizado «El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora, mediante indicador biológico con esporas de Geobacillus stearothermophilus introducido en el punto de peor penetración de vapor de la cámara (habitualmente el centro geométrico de la carga más densa del día).» (trozo 1 [1–300]) ↔ candidato «El control biológico del autoclave se realiza con periodicidad mensual, el primer día laborable de cada mes, mediante indicador biológico con esporas de Geobacillus stearothermophilus, y el resultado se incorpora como indicador fijo al cuadro de mando de calidad del área.» (trozo 1 [1–272]) · 2: pasada 3 · C1 · analizado «mediante indicador biológico con esporas de Geobacillus stearothermophilus» (trozo 1 [93–166]) ↔ candidato «El control biológico del autoclave se realiza con periodicidad mensual, el primer día laborable de cada mes, mediante indicador biológico con esporas de Geobacillus stearothermophilus, y el resultado se incorpora como indicador fijo al cuadro de mando de calidad del área.» (trozo 1 [1–272])",
      "REPETICIÓN · pasada 3 · trozos 8 ↔ 4 · EL MISMO TRAMO citado distinto: se pisan en los dos lados · 1: pasada 3 · C6 · analizado «El comité de calidad de la red se reúne cada semestre.» (trozo 8 [1–54] y trozo 8 [129–182]) ↔ candidato «Las auditorías del manual se registran en el cuadro de mando.» (trozo 4 [1–61]) · 2: pasada 3 · C6 · analizado «La sesión anual de reciclaje es obligatoria para el personal habilitado. El comité de calidad de la red se reúne cada semestre.» (trozo 8 [56–182]) ↔ candidato «Las auditorías del manual se registran en el cuadro de mando.» (trozo 4 [1–61])",
      "REPETICIÓN · pasada 4 · trozos 0 ↔ 0 · LA MISMA CITA dos veces · 1: pasada 4 · C2 · analizado «El responsable último del cumplimiento de este protocolo en cada centro es el Director Clínico de la clínica correspondiente.» (trozo 0 [1–125]) ↔ candidato «El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico.» (trozo 0 [1–140]) · 2: pasada 4 · C2 · analizado «El responsable último del cumplimiento de este protocolo en cada centro es el Director Clínico de la clínica correspondiente.» (trozo 0 [1–125]) ↔ candidato «El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico.» (trozo 0 [1–140])",
      "REPETICIÓN · pasada 4 · trozos 0 ↔ 0 · se pisan SÓLO en el lado del candidato · 1: pasada 4 · C2 · analizado «El responsable último del cumplimiento de este protocolo en cada centro es el Director Clínico de la clínica correspondiente.» (trozo 0 [1–125]) ↔ candidato «El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico.» (trozo 0 [1–140]) · 2: pasada 4 · C5 · analizado «La decisión de retirar del servicio un autoclave que no supere un control biológico no es delegable.» (trozo 0 [127–226]) ↔ candidato «El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico.» (trozo 0 [1–140])",
      "REPETICIÓN · pasada 4 · trozos 0 ↔ 0 · se pisan SÓLO en el lado del candidato · 1: pasada 4 · C2 · analizado «El responsable último del cumplimiento de este protocolo en cada centro es el Director Clínico de la clínica correspondiente.» (trozo 0 [1–125]) ↔ candidato «El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico.» (trozo 0 [1–140]) · 2: pasada 4 · C5 · analizado «La decisión de retirar del servicio un autoclave que no supere un control biológico no es delegable.» (trozo 0 [127–226]) ↔ candidato «El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico.» (trozo 0 [1–140])",
      "REPETICIÓN · pasada 4 · trozos 3 ↔ 3 · DOS TRAMOS DISTINTOS del mismo par de trozos: no se pisan en ningún lado · 1: pasada 4 · C7 · analizado «Otro párrafo sobre los registros que no es ningún caso del protocolo.» (trozo 3 [1–69]) ↔ candidato «Primera frase del manual sobre los registros de cada carga.» (trozo 3 [1–59]) · 2: pasada 4 · C8 · analizado «Y una segunda frase del mismo trozo sobre otra cosa distinta.» (trozo 3 [71–131]) ↔ candidato «Segunda frase del manual sobre otra materia muy distinta.» (trozo 3 [61–117])",
    ]);
  }, 60_000);

  it('2 · SOLAPAMIENTOS: aparte de las contradicciones, aunque citen lo mismo, y sin la tarjeta sin puntos', async () => {
    await sembrar();
    expect(de(await leer(), '2 · solapamientos')).toEqual([
      "CÓMO SE LEE: cada identidad por tramo (la cadena de citas que se pisan en los dos lados), en cuántas pasadas sale, cuántas publicadas, cuántas citas exactas y cuántos pares de trozos junta, y el tramo que cubre en cada lado (de la primera a la última posición, sobre el texto normalizado). Después, cada repetición de una misma pasada con sus citas enteras.",
      "S1 · en 2 de 4 · 3 publicadas (hasta 2 en una misma pasada) · 2 citas exactas · 1 sitio: trozos 1 ↔ 1 · analizado trozo 1 [1–300] · candidato trozo 1 [1–272] · «mediante indicador biológico con esporas de Geobacillus stearothermophilus…»",
      "S2 · en 2 de 4 · 2 publicadas · 1 cita exacta · 1 sitio: trozos 5 ↔ 3 · analizado trozo 5 [1–66] · candidato trozo 3 [1–59] · «La auditoría trimestral de trazabilidad selecciona cargas al azar.…»",
      "REPETICIÓN · pasada 3 · trozos 1 ↔ 1 · EL MISMO TRAMO citado distinto: se pisan en los dos lados · 1: pasada 3 · S1 · analizado «El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora, mediante indicador biológico con esporas de Geobacillus stearothermophilus introducido en el punto de peor penetración de vapor de la cámara (habitualmente el centro geométrico de la carga más densa del día).» (trozo 1 [1–300]) ↔ candidato «El control biológico del autoclave se realiza con periodicidad mensual, el primer día laborable de cada mes, mediante indicador biológico con esporas de Geobacillus stearothermophilus, y el resultado se incorpora como indicador fijo al cuadro de mando de calidad del área.» (trozo 1 [1–272]) · 2: pasada 3 · S1 · analizado «mediante indicador biológico con esporas de Geobacillus stearothermophilus» (trozo 1 [93–166]) ↔ candidato «El control biológico del autoclave se realiza con periodicidad mensual, el primer día laborable de cada mes, mediante indicador biológico con esporas de Geobacillus stearothermophilus, y el resultado se incorpora como indicador fijo al cuadro de mando de calidad del área.» (trozo 1 [1–272])",
    ]);
  }, 60_000);

  it('3 · LOS CASOS DIFÍCILES: un solo lado, las cadenas del cierre y las citas raras, con su texto', async () => {
    await sembrar();
    expect(de(await leer(), '3 · casos difíciles')).toEqual([
      "CÓMO SE LEE: (a) pares de citas que se pisan en un solo lado, agrupados por las identidades de sus dos citas, con un par de ejemplo; (b) identidades que el cierre arma con citas que no se pisan entre sí, con una cadena de ejemplo; (c) citas que en un lado no están enteras en ningún trozo (cruzan dos trozos o no son literales) o aparecen en más de un sitio. No se resuelve nada.",
      "(a) contradicciones · dentro de C1 · se pisan SÓLO en el lado del candidato · 2 pares · ejemplo: pasada 1 · C1 · analizado «mediante indicador biológico con esporas de Geobacillus stearothermophilus» (trozo 1 [93–166]) ↔ candidato «El control biológico del autoclave se realiza con periodicidad mensual, el primer día laborable de cada mes, mediante indicador biológico con esporas de Geobacillus stearothermophilus, y el resultado se incorpora como indicador fijo al cuadro de mando de calidad del área.» (trozo 1 [1–272]) ⟷ pasada 2 · C1 · analizado «El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora» (trozo 1 [1–90]) ↔ candidato «El control biológico del autoclave se realiza con periodicidad mensual, el primer día laborable de cada mes, mediante indicador biológico con esporas de Geobacillus stearothermophilus, y el resultado se incorpora como indicador fijo al cuadro de mando de calidad del área.» (trozo 1 [1–272])",
      "(a) contradicciones · entre C10 y C7 · se pisan SÓLO en el lado del analizado · 2 pares · ejemplo: pasada 1 · C7 · analizado «Otro párrafo sobre los registros que no es ningún caso del protocolo.» (trozo 3 [1–69]) ↔ candidato «Primera frase del manual sobre los registros de cada carga.» (trozo 3 [1–59]) ⟷ pasada 2 · C10 · analizado «Otro párrafo sobre los registros que no es ningún caso del protocolo.» (trozo 3 [1–69]) ↔ candidato «Segunda frase del manual sobre otra materia muy distinta.» (trozo 3 [61–117])",
      "(a) contradicciones · entre C10 y C8 · se pisan SÓLO en el lado del candidato · 2 pares · ejemplo: pasada 1 · C8 · analizado «Y una segunda frase del mismo trozo sobre otra cosa distinta.» (trozo 3 [71–131]) ↔ candidato «Segunda frase del manual sobre otra materia muy distinta.» (trozo 3 [61–117]) ⟷ pasada 2 · C10 · analizado «Otro párrafo sobre los registros que no es ningún caso del protocolo.» (trozo 3 [1–69]) ↔ candidato «Segunda frase del manual sobre otra materia muy distinta.» (trozo 3 [61–117])",
      "(a) contradicciones · entre C2 y C5 · se pisan SÓLO en el lado del candidato · 15 pares · ejemplo: pasada 1 · C2 · analizado «El responsable último del cumplimiento de este protocolo en cada centro es el Director Clínico de la clínica correspondiente.» (trozo 0 [1–125]) ↔ candidato «El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico.» (trozo 0 [1–140]) ⟷ pasada 1 · C5 · analizado «La decisión de retirar del servicio un autoclave que no supere un control biológico no es delegable.» (trozo 0 [127–226]) ↔ candidato «El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico.» (trozo 0 [1–140])",
      "(a) contradicciones · dentro de C4 · se pisan SÓLO en el lado del candidato · 2 pares · ejemplo: pasada 2 · C4 · analizado «Antes del solape va una frase sobre la limpieza de las bandejas. Esta frase cae en el solape de los dos trozos del apartado siete.» (trozo 6 [1–130]) ↔ candidato «Otra cosa del manual de calidad.» (trozo 5 [1–32]) ⟷ pasada 3 · C4 · analizado «Esta frase cae en el solape de los dos trozos del apartado siete. Después del solape va otra sobre el secado de las cajas.» (trozo 7 [1–122]) ↔ candidato «Otra cosa del manual de calidad.» (trozo 5 [1–32])",
      "(a) contradicciones · entre C6 y C9 · se pisan SÓLO en el lado del candidato · 6 pares · ejemplo: pasada 1 · C9 · analizado «La persona de referencia por clínica atiende las consultas del proveedor. La auditoría trimestral de trazabilidad selecciona cargas al azar.» (en ningún trozo entera) ↔ candidato «Las auditorías del manual se registran en el cuadro de mando.» (trozo 4 [1–61]) ⟷ pasada 2 · C6 · analizado «El comité de calidad de la red se reúne cada semestre.» (trozo 8 [1–54] y trozo 8 [129–182]) ↔ candidato «Las auditorías del manual se registran en el cuadro de mando.» (trozo 4 [1–61])",
      "(b) contradicciones · C1 (6 publicadas) · 2 pares sin pisarse, 2 a dos pasos y 0 a más · ejemplo: X = pasada 1 · C1 · analizado «mediante indicador biológico con esporas de Geobacillus stearothermophilus» (trozo 1 [93–166]) ↔ candidato «El control biológico del autoclave se realiza con periodicidad mensual, el primer día laborable de cada mes, mediante indicador biológico con esporas de Geobacillus stearothermophilus, y el resultado se incorpora como indicador fijo al cuadro de mando de calidad del área.» (trozo 1 [1–272]) · Y = pasada 1 · C1 · analizado «El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora, mediante indicador biológico con esporas de Geobacillus stearothermophilus introducido en el punto de peor penetración de vapor de la cámara (habitualmente el centro geométrico de la carga más densa del día).» (trozo 1 [1–300]) ↔ candidato «El control biológico del autoclave se realiza con periodicidad mensual, el primer día laborable de cada mes, mediante indicador biológico con esporas de Geobacillus stearothermophilus, y el resultado se incorpora como indicador fijo al cuadro de mando de calidad del área.» (trozo 1 [1–272]) · Z = pasada 2 · C1 · analizado «El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora» (trozo 1 [1–90]) ↔ candidato «El control biológico del autoclave se realiza con periodicidad mensual, el primer día laborable de cada mes, mediante indicador biológico con esporas de Geobacillus stearothermophilus, y el resultado se incorpora como indicador fijo al cuadro de mando de calidad del área.» (trozo 1 [1–272]) · X pisa a Y, Y pisa a Z, X no pisa a Z",
      "(b) contradicciones · C4 (4 publicadas) · 2 pares sin pisarse, 2 a dos pasos y 0 a más · ejemplo: X = pasada 2 · C4 · analizado «Antes del solape va una frase sobre la limpieza de las bandejas. Esta frase cae en el solape de los dos trozos del apartado siete.» (trozo 6 [1–130]) ↔ candidato «Otra cosa del manual de calidad.» (trozo 5 [1–32]) · Y = pasada 2 · C4 · analizado «Esta frase cae en el solape de los dos trozos del apartado siete.» (trozo 6 [66–130] y trozo 7 [1–65]) ↔ candidato «Otra cosa del manual de calidad.» (trozo 5 [1–32]) · Z = pasada 3 · C4 · analizado «Esta frase cae en el solape de los dos trozos del apartado siete. Después del solape va otra sobre el secado de las cajas.» (trozo 7 [1–122]) ↔ candidato «Otra cosa del manual de calidad.» (trozo 5 [1–32]) · X pisa a Y, Y pisa a Z, X no pisa a Z",
      "(c) contradicción · lado del analizado · NO ESTÁ ENTERA EN NINGÚN TROZO · pasada 1 · C9 · analizado «La persona de referencia por clínica atiende las consultas del proveedor. La auditoría trimestral de trazabilidad selecciona cargas al azar.» (en ningún trozo entera) ↔ candidato «Las auditorías del manual se registran en el cuadro de mando.» (trozo 4 [1–61])",
      "(c) contradicción · lado del analizado · APARECE 2 VECES (trozo 6 [66–130] y trozo 7 [1–65]) · pasada 2 · C4 · analizado «Esta frase cae en el solape de los dos trozos del apartado siete.» (trozo 6 [66–130] y trozo 7 [1–65]) ↔ candidato «Otra cosa del manual de calidad.» (trozo 5 [1–32])",
      "(c) contradicción · lado del analizado · APARECE 2 VECES (trozo 8 [1–54] y trozo 8 [129–182]) · pasada 2 · C6 · analizado «El comité de calidad de la red se reúne cada semestre.» (trozo 8 [1–54] y trozo 8 [129–182]) ↔ candidato «Las auditorías del manual se registran en el cuadro de mando.» (trozo 4 [1–61])",
      "(c) contradicción · lado del analizado · NO ESTÁ ENTERA EN NINGÚN TROZO · pasada 3 · C9 · analizado «La persona de referencia por clínica atiende las consultas del proveedor. La auditoría trimestral de trazabilidad selecciona cargas al azar.» (en ningún trozo entera) ↔ candidato «Las auditorías del manual se registran en el cuadro de mando.» (trozo 4 [1–61])",
      "(c) contradicción · lado del analizado · APARECE 2 VECES (trozo 8 [1–54] y trozo 8 [129–182]) · pasada 3 · C6 · analizado «El comité de calidad de la red se reúne cada semestre.» (trozo 8 [1–54] y trozo 8 [129–182]) ↔ candidato «Las auditorías del manual se registran en el cuadro de mando.» (trozo 4 [1–61])",
    ]);
  }, 60_000);

  it('LA PREDICCIÓN, en todas sus ramas', async () => {
    await sembrar();
    const p = (f: Fila[]) => de(f, '0 · titular')[4];
    const P = 'PREDICCIÓN DEL ARQUITECTO (04/12, antes de ejecutar) · P1, «las contradicciones siguen siendo ';
    // P1 acierta con 10; P2 en la 3 (B con B3 y W1 con W2: dos, las dos el mismo tramo) acierta
    expect(p(await leer({ p1: 10, p2_pasada: 3 }))).toBe(P + '10 identidades»: ACIERTA (salen 10) · P2, «las dos repeticiones de la pasada 3 son la misma frase» (cada par se pisa en los dos lados): ACIERTA');
    // en la 2 hay dos: P1 con P3 es el mismo tramo, pero A con R sólo se pisa en el candidato: falla
    expect(p(await leer({ p2_pasada: 2 }))).toBe(P + '6 identidades»: FALLA (salen 10) · P2, «las dos repeticiones de la pasada 2 son la misma frase» (cada par se pisa en los dos lados): FALLA');
    // en la 4 hay dos (A, A y R; F con F2): A con A es la misma cita, pero lo demás no se pisa en los dos lados: falla
    expect(p(await leer({ p2_pasada: 4 }))).toBe(P + '6 identidades»: FALLA (salen 10) · P2, «las dos repeticiones de la pasada 4 son la misma frase» (cada par se pisa en los dos lados): FALLA');
    // en la 1 hay tres: no es la pregunta, sin lectura
    expect(p(await leer({ p2_pasada: 1 }))).toBe(P + '6 identidades»: FALLA (salen 10) · P2, «las dos repeticiones de la pasada 1 son la misma frase» (cada par se pisa en los dos lados): SIN LECTURA (la pasada 1 tiene 3 repeticiones)');
  }, 60_000);

  it('LOS CONTROLES, y un control que falla lo grita en el titular', async () => {
    await sembrar();
    const ctl = de(await leer(), '4 · controles');
    expect(ctl[0]).toMatch(/^reloj de la base: \d\d\/\d\d\/\d{4} \d\d:\d\d Madrid · NO APLICA$/);
    expect(ctl.slice(1)).toEqual([
      "documentos CLI-12 en la organización: 1 (tiene que ser uno) · OK",
      "pasadas leídas: 4 · esperadas: 4 · OK",
      "trozos en la generación activa · del analizado: 9 · del candidato: 6 · OK",
      "reproduce SQL_CHG_03 · contradicciones: exactas 15 (allí 15) · por par de trozos 8 (allí 8) · solapamientos: exactas 3 (allí 3) · por par de trozos 2 (allí 2) · OK",
      "LA REGLA SABE JUNTAR Y SEPARAR (sin umbral: si los dos fueran cero, la identidad por tramo no se distinguiría de la del par de trozos) · pares de sitios DISTINTOS que la regla junta (se pisan en los dos lados): 1 · pares del MISMO sitio que la regla separa (no se pisan en algún lado): 25 · NO APLICA",
    ]);
    for (const refs of [[14, 8, 3, 2], [15, 6, 3, 2], [15, 8, 23, 2], [15, 8, 3, 13]] as [number, number, number, number][]) {
      const f = await leer({ refs });
      expect(de(f, '4 · controles')[4]).toMatch(/· ⚠️⚠️ FALLA$/);
      expect(de(f, '0 · titular')[1]).toMatch(/^⚠️⚠️ UN CONTROL FALLA \(bloque 4\): LO QUE SIGUE NO ES UN RESULTADO · 1 · IDENTIDADES/);
    }
    expect(de(await leer({ esperado: 9 }), '4 · controles')[2]).toBe('pasadas leídas: 4 · esperadas: 9 · ⚠️⚠️ FALLA');
  }, 60_000);

  it('EL BORDE: dos citas que comparten un solo carácter se pisan, y son una identidad', async () => {
    await sembrar(1, 'borde');
    const f = await leer({ esperado: 1, refs: [2, 1, 0, 0] });
    expect(de(f, '0 · titular')[1]).toBe('1 · IDENTIDADES DISTINTAS · contradicciones (2 publicadas): exactas 2 · por par de trozos 1 · POR TRAMO 1 · puntos de solapamiento (0): exactas 0 · por par de trozos 0 · POR TRAMO 0');
    expect(de(f, '1 · contradicciones')[2]).toMatch(/^REPETICIÓN · pasada 1 · trozos 3 ↔ 3 · EL MISMO TRAMO citado distinto: se pisan en los dos lados · 1: .*\(trozo 3 \[1–69\]\).* · 2: .*\(trozo 3 \[69–131\]\)/);
  }, 60_000);

  it('SIN ORGANIZACIÓN, o con dos, no lee a nadie, y lo dice sin líneas en blanco', async () => {
    await sembrar(2);
    const dos = await leer();
    expect(dos[0].texto).toBe('⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario ' + USUARIO + ' tiene 2 pertenencias y tiene que tener UNA. TODO LO QUE SIGUE ESTÁ LEYENDO NADA: NO ES UN RESULTADO.'
      + ' · LO QUE SE LEE: el juez con esfuerzo «medium» · 0 pasadas · con la misma huella quedan fuera 0 de otro esfuerzo y 0 sin el esfuerzo en el registro');
    await sembrar(0);
    const f = await leer();
    expect(f.every(x => typeof x.texto === 'string' && x.texto.length > 0)).toBe(true);
    expect(de(f, '0 · titular').slice(1)).toEqual([
      '⚠️⚠️ UN CONTROL FALLA (bloque 4): LO QUE SIGUE NO ES UN RESULTADO · 1 · IDENTIDADES DISTINTAS · contradicciones (0 publicadas): exactas 0 · por par de trozos 0 · POR TRAMO 0 · puntos de solapamiento (0): exactas 0 · por par de trozos 0 · POR TRAMO 0',
      '2 · LAS REPETICIONES EN UNA MISMA PASADA (dos o más en el mismo par de trozos), par a par · contradicciones: ninguna · solapamientos: ninguna (las citas, enteras, en los bloques 1 y 2)',
      '3 · LOS CASOS DIFÍCILES, sin resolver (detalle en el bloque 3) · pares de citas que se pisan SÓLO en un lado: 0 en contradicciones, 0 en solapamientos · pares que el cierre une sin que se pisen: 0 en contradicciones (0 cadenas X–Y–Z, una por cada Y), 0 en solapamientos (0 cadenas X–Y–Z, una por cada Y) · citas que no están enteras en ningún trozo de un lado: 0 · citas que aparecen en más de un sitio de un lado: 0',
      'PREDICCIÓN DEL ARQUITECTO (04/12, antes de ejecutar) · P1, «las contradicciones siguen siendo 6 identidades»: SIN LECTURA (salen 0) · P2, «las dos repeticiones de la pasada 8 son la misma frase» (cada par se pisa en los dos lados): SIN LECTURA (la pasada 8 tiene 0 repeticiones)',
      AL40 + 'contradicciones: 0 identidades (a un carácter, 0) · se parten: ninguna · pares que junta el cierre sin llegar: 0 · puntos de solapamiento: 0 identidades (a un carácter, 0) · se parten: ninguna · pares que junta el cierre sin llegar: 0 · pares de citas distintas con solape PARCIAL (más de 0 y menos de 100 %) en algún lado: 0 en contradicciones y 0 en solapamientos (todos, debajo, con sus dos porcentajes)' + CORTAS(0, 0, null, 0, 0, null),
      'ningún par con solape parcial en ningún lado',
    ]);
    expect(de(f, '3 · casos difíciles')[1]).toBe('ninguno: todo par se pisa en los dos lados o en ninguno, ninguna identidad necesita el cierre y toda cita está una vez en un trozo');
  }, 60_000);
});
