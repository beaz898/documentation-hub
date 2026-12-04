import { readFileSync, writeFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { FRASES } from './textos';

/**
 * EL ARNÉS DE SQL_CHG_05_por_sitio_voto_y_curva.sql (02/12/2026), en PGlite. Cinco pasadas de NOR-10 → CLI-12 con la
 * misma huella (diez ternas), con las cuentas a mano en los comentarios. Los sitios de contradicción:
 *   · A «0 ↔ 0» y B «2 ↔ 1» en las cinco (B dos veces en la 1: el mismo sitio con dos citas, colapsa);
 *   · C «3 ↔ 2» en la 1, 2, 3 y 5; F «4 ↔ 4» en la 1, 2 y 3 (dos veces en la 1, colapsa); E «5 ↔ 5» sólo en la 5.
 *   Por pasada, antes → después de colapsar: 6 → 4, 4 → 4, 4 → 4, 2 → 2, 4 → 4: recorrido 4 → 2.
 * Los solapamientos (puntos): en la 1, B «2 ↔ 1», O1 «6 ↔ 5» dos veces y O2 «4 ↔ 4»; en la 2, B; en la 3, O1; en la 4,
 * O2. La precedencia quita B en la 1 y la 2 y O2 en la 1 (F es contradicción ahí): O2 aparece por primera vez en la 4.
 * Y lo que NO tiene que entrar: otra organización, un exhaustivo, NOR-100, otra huella y la pareja con otro candidato.
 * Dos variantes de nueve pasadas reproducen la forma del dato real para la predicción del arquitecto sobre el voto.
 * 04/12: el esfuerzo. Con la misma huella, una pasada de 'high' (después de las cinco) y una sin juez en el registro;
 * leída con 'high' y una esperada, la consulta entera corre con una sola pasada y cero ternas.
 */
const USUARIO = 'a9625e93-af2a-4416-a465-5c2fa2a25bdf';
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const OTRA = '99999999-9999-9999-9999-999999999999';
const N10 = '0000000a-0000-0000-0000-000000000000';
const C12 = '0000000c-0000-0000-0000-000000000000';
const C13 = '0000000d-0000-0000-0000-000000000000';
const N100 = '0000000e-0000-0000-0000-000000000000';
const C120 = '0000000f-0000-0000-0000-000000000000';
const H = '5734d0b9869a11a4';

const P21 = FRASES.A_NOR + ' Es el Director Clínico quien debe asegurar que existen los recursos materiales y humanos necesarios para ejecutar cada etapa del ciclo de esterilización conforme a lo aquí descrito, quien autoriza cualquier excepción documentada al procedimiento y quien responde ante Dirección de Operaciones en caso de incidencia grave relacionada con la esterilización del instrumental.';
const P24 = FRASES.D_NOR + ' El Coordinador de Calidad no sustituye al Director Clínico en la responsabilidad última descrita en el apartado 2.1, sino que actúa como apoyo operativo directo.';
const B_CORTA = 'El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora';
const B_CORTA2 = 'mediante indicador biológico con esporas de Geobacillus stearothermophilus';
const X1 = 'Otro párrafo sobre los registros que no es ningún caso del protocolo.';
const X2 = 'Y una segunda frase del mismo trozo sobre otra cosa distinta.';
const Y = 'La persona de referencia por clínica atiende las consultas del proveedor.';
const Z = 'La auditoría trimestral de trazabilidad selecciona cargas al azar.';
const Z2 = 'Y revisa sus registros de principio a fin.';
const W = 'El comité de calidad de la red se reúne cada semestre.';
const V = 'La sesión anual de reciclaje es obligatoria para el personal habilitado.';
const OTRA_CLI = 'Otra cosa del manual de calidad.';
const OTRA2 = 'Las auditorías del manual se registran en el cuadro de mando.';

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

const contra = (n: string, e: string, cand = C12) => ({ topic: 'x', newDocSays: n, existingDocSays: e, existingDocumentId: cand, existingDocument: 'CLI-12' });
const punto = (n: string, e: string) => ({ descripcion: 'd', citaNuevo: n, citaExistente: e });
const tarjeta = (...p: object[]) => ({ existingDocumentId: C12, existingDocument: 'CLI-12', puntos: p });
const lectura = (cand: string, huella: string) => ({ documentId: cand, regimen: 'pareja_entera', huellaDelPrompt: huella });
const pet = (etapa: string, comienzoMs: number, latenciaMs: number, o: { pareja?: string; esperaMs?: number; esfuerzo?: string } = {}) =>
  ({ etapa, ...(o.pareja ? { pareja: o.pareja } : {}), modelo: 'claude-haiku-5-5', vuelta: 1, intento: 1, resultado: 'ok',
     comienzoMs, esperaMs: o.esperaMs ?? 0, latenciaMs, tokens: { entrada: 1, salida: 1, escrituraCache: 0, lecturaCache: 0 },
     parametros: { esfuerzo: etapa === 'juez' ? o.esfuerzo ?? 'medium' : 'sin_enviar' } });
const registro = (peticiones: object[], fuera = false) =>
  ({ peticiones, sinEtapa: 0, fueraDelDetalle: fuera ? { peticiones: 1, tokens: {}, latenciaMs: 0, esperaMs: 0 } : null });

const A = contra(FRASES.A_NOR, FRASES.A_CLI);
const B = contra(FRASES.B_NOR, FRASES.B_CLI);
const B2 = contra(B_CORTA, FRASES.B_CLI);
const C = contra(FRASES.C_NOR, FRASES.C_CLI);
const F = contra(X1, OTRA_CLI);
const F2 = contra(X2, OTRA_CLI);
const E = contra(Y, OTRA2);
const G = contra(W, OTRA_CLI);
const K = contra(V, OTRA2);
const DUDOSA = contra(P24, FRASES.D_CLI);   // toca A y D: no le da caso a su sitio
const OV_B = punto(B_CORTA2, FRASES.B_CLI);
const O1 = punto(Z, OTRA2);
const O1b = punto(Z2, OTRA2);
const O2 = punto(X1, OTRA_CLI);
const O3 = punto(W, OTRA2);   // «7 ↔ 5»: ninguna contradicción en ese sitio, la precedencia no lo toca

// LAS VARIANTES: cada una mueve UNA calificación o UN control.
//   · tres: G en la 1 → después 5 … 2, recorrido 3: P-C3 falla y la del arquitecto acierta;
//   · uno: F también en la 4 → de 3 a 4, recorrido 1: P-C3 acierta y la del arquitecto falla;
//   · borde2: E también en la 4 → E sale en 2 de 5 y pasa en las 3 ternas con la 4 y la 5, el 30 %: P-C1 falla;
//   · c3: C fuera de la 5 → C pasa en 7 de 10: P-C1 falla por C, con el borde bien;
//   · cuatro: G y E en la 1 → de 2 a 6, recorrido 4: fallan las dos;
//   · plana: sin el O2 de la 4 y con O3 en la 2 → ningún sitio nuevo en las tres últimas (sí en las cuatro): P-C2 falla;
//   · tercera: sin el O2 de la 4 y con O3 en la 3 → nuevo en la antepenúltima (no en las dos últimas): P-C2 acierta;
//   · dudosa: una cita de todo el §2.4 (toca A y D) en la 1, la 2 y la 3: su sitio no tiene caso;
//   · sin_registro / fuera: la 3 sin peticiones del juez CON LA PAREJA (sólo la de CLI-13) / la 2 con peticiones fuera
//     del detalle: el control 6 falla.
type Variante = 'base' | 'tres' | 'cuatro' | 'uno' | 'borde2' | 'c3' | 'plana' | 'tercera' | 'dudosa' | 'sin_registro' | 'fuera';
type Nueve = { e1: number[]; e2: number[]; e3?: number[] };

async function documentos(pertenencias: number) {
  await db.exec('DELETE FROM memberships; DELETE FROM organizations; DELETE FROM documents; DELETE FROM document_chunks; DELETE FROM analysis_results;');
  await db.query(`INSERT INTO organizations VALUES ($1, 'Mi workspace'), ($2, 'Ajena')`, [ORG, OTRA]);
  if (pertenencias >= 1) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  if (pertenencias >= 2) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, OTRA]);
  await db.query(`INSERT INTO documents VALUES ($1,$6,'NOR-10_protocolo.docx',1), ($2,$6,'CLI-12_manual.docx',1),
                  ($3,$6,'CLI-13_residuos.docx',1), ($4,$6,'NOR-100_otro.docx',1), ($5,$6,'CLI-120_otro.docx',1)`, [N10, C12, C13, N100, C120, ORG]);
  const trozo = (doc: string, gen: number, i: number, t: string) => db.query('INSERT INTO document_chunks VALUES ($1,$2,$3,$4)', [doc, gen, i, t]);
  for (const [i, t] of ['2.1 ' + P21, '2.4 ' + P24, FRASES.B_NOR, FRASES.C_NOR, X1 + ' ' + X2, Y, Z + ' ' + Z2, W, V].entries()) await trozo(N10, 1, i, t);
  await trozo(N10, 0, 0, 'De la generación vieja: ' + W);
  for (const [i, t] of [FRASES.A_CLI, FRASES.B_CLI, FRASES.C_CLI, FRASES.D_CLI, OTRA_CLI, OTRA2].entries()) await trozo(C12, 1, i, t);
}
const an = (org: string, cuando: string, modo: string, docId: string, nombre: string, a: object) =>
  db.query('INSERT INTO analysis_results (org_id, created_at, analysis_type, document_id, document_name, analysis) VALUES ($1,$2,$3,$4,$5,$6)',
    [org, cuando, modo, docId, nombre, JSON.stringify(a)]);
const NOR10 = 'NOR-10_protocolo.docx';

async function sembrar(pertenencias = 1, v: Variante = 'base') {
  await documentos(pertenencias);
  const pasada = (min: number, discrepancies: object[], overlaps: object[], peticiones: object[], fuera = false) =>
    an(ORG, `2026-12-02T10:${String(min).padStart(2, '0')}:00Z`, 'quick', N10, NOR10,
      { discrepancies, overlaps, lecturaDeLasParejas: [lectura(C13, 'otra'), lectura(C12, H)], llamadasAlModelo: registro(peticiones, fuera) });
  // latencias: juez de la pareja 20 / 22 / 15 / 18 / 30 s; tramo del análisis 37,5 / 25 / 15 / 18 / 30 s
  await pasada(27, [A, B, B2, C, F, F2, ...(v === 'tres' || v === 'cuatro' ? [G] : []), ...(v === 'cuatro' ? [E] : []), ...(v === 'dudosa' ? [DUDOSA] : [])], [tarjeta(OV_B, O1, O1b), tarjeta(O2)],
    [pet('rerank', 0, 3000), pet('juez', 3000, 20000, { pareja: C12 }), pet('juez', 3000, 30000, { pareja: C13 }), pet('verificador', 33000, 4000, { esperaMs: 500 })]);
  await pasada(30, [A, B, C, F, ...(v === 'dudosa' ? [DUDOSA] : [])], [tarjeta(OV_B, ...(v === 'plana' ? [O3] : []))],
    [pet('juez', 1000, 10000, { pareja: C12 }), pet('juez', 12000, 12000, { pareja: C12, esperaMs: 2000 })], v === 'fuera');
  await pasada(33, [A, B, C, F, ...(v === 'dudosa' ? [DUDOSA] : [])], [tarjeta(O1, ...(v === 'tercera' ? [O3] : []))], [pet('juez', 0, 15000, { pareja: v === 'sin_registro' ? C13 : C12 })]);
  await pasada(36, [A, B, ...(v === 'uno' ? [F] : []), ...(v === 'borde2' ? [E] : [])], v === 'plana' || v === 'tercera' ? [] : [tarjeta(O2)],
    [pet('juez', 0, 18000, { pareja: C12 })]);
  await pasada(39, [A, B, ...(v === 'c3' ? [] : [C]), E], [], [pet('juez', 0, 30000, { pareja: C12 })]);
  // lo que no entra: cada uno añadiría una pasada y un sitio nuevo
  const ajeno = (huellas: object[], peticiones = [pet('juez', 0, 1000, { pareja: C12 })]) => ({ discrepancies: [G], lecturaDeLasParejas: huellas,
    llamadasAlModelo: registro(peticiones) });
  await an(OTRA, '2026-12-02T10:40:00Z', 'quick', N10, NOR10, ajeno([lectura(C12, H)]));
  await an(ORG, '2026-12-02T10:41:00Z', 'exhaustive', N10, NOR10, ajeno([lectura(C12, H)]));
  await an(ORG, '2026-12-02T10:42:00Z', 'quick', N100, 'NOR-100_otro.docx', ajeno([lectura(C12, H)]));
  await an(ORG, '2026-12-02T10:43:00Z', 'quick', N10, NOR10, ajeno([lectura(C12, 'otra000000000000')]));
  await an(ORG, '2026-12-02T10:44:00Z', 'quick', N10, NOR10, ajeno([lectura(C13, H)]));
  // 04/12: la misma huella con 'high' y sin juez en el registro: con 'medium' no entra ninguna
  await an(ORG, '2026-12-02T11:05:00Z', 'quick', N10, NOR10, ajeno([lectura(C12, H)], [pet('juez', 0, 40000, { pareja: C12, esfuerzo: 'high' })]));
  await an(ORG, '2026-12-02T10:45:00Z', 'quick', N10, NOR10, ajeno([lectura(C12, H)], [pet('rerank', 0, 1000)]));
}
// NUEVE PASADAS con la forma del dato real: A, B y C en todas; F en las ocho primeras; dos sitios del borde en dos cada uno
async function sembrarNueve(n: Nueve) {
  await documentos(1);
  for (let k = 1; k <= 9; k++) {
    await an(ORG, `2026-12-02T11:${String(10 + k).padStart(2, '0')}:00Z`, 'quick', N10, NOR10, {
      discrepancies: [A, B, C, ...(k <= 8 ? [F] : []), ...(n.e1.includes(k) ? [E] : []), ...(n.e2.includes(k) ? [G] : []), ...(n.e3?.includes(k) ? [K] : [])],
      overlaps: [], lecturaDeLasParejas: [lectura(C12, H)], llamadasAlModelo: registro([pet('juez', 0, 10000, { pareja: C12 })]) });
  }
}
async function leer(esperado: number, esfuerzo = 'medium'): Promise<Fila[]> {
  const sql = readFileSync('SQL_CHG_05_por_sitio_voto_y_curva.sql', 'utf8').replaceAll('public.', '')
    .replace('9 AS esperado', `${esperado} AS esperado`).replace("'medium'::text AS esfuerzo", `'${esfuerzo}'::text AS esfuerzo`);
  const filas = (await db.query<Fila>(sql)).rows;
  if (process.env.VOLCAR_CHG_05) writeFileSync(process.env.VOLCAR_CHG_05, filas.map(f => [f.bloque, f.o1, f.o2, f.texto].join(' | ')).join('\n'));
  return filas;
}
async function correr(o: { pertenencias?: number; esperado?: number; variante?: Variante } = {}) {
  await sembrar(o.pertenencias ?? 1, o.variante ?? 'base');
  return leer(o.esperado ?? 5);
}
const de = (f: Fila[], bloque: string) => f.filter(x => x.bloque === bloque).map(x => x.texto);
const P_C1 = 'P-C1 (Fable: A, B y C en todas las ternas; cada sitio del borde en menos del 10 %): ';
const P_C2 = 'P-C2 (Fable: la curva de solapamientos no se aplana, hay sitios nuevos en las tres últimas pasadas): ';
const VOTO = 'EL VOTO «≥2 DE 3» (simulado, sin construir nada) · recuento de contradicciones publicado por terna: ';
const LEE = 'LO QUE SE LEE: el juez con esfuerzo «medium» · 5 pasadas, del 02/12/2026 11:27 al 02/12/2026 11:39 Madrid'
  + ' · con la misma huella quedan fuera 1 de otro esfuerzo (high) y 1 sin el esfuerzo en el registro';

describe('SQL_CHG_05, por sitio: el recuento colapsado, el voto simulado, la curva y la latencia', () => {
  it('EL TITULAR: las cinco calificaciones con su cifra, y la latencia', async () => {
    const f = await correr();
    expect(de(f, '0 · titular')).toEqual([
      'organización leída: ' + ORG + ' · «Mi workspace» · 5 documentos · ' + LEE,
      'P-C3 (Fable, recorrido de 2 o menos tras colapsar): ACIERTA · PREDICCIÓN DEL ARQUITECTO (recorrido de 2 o 3): ACIERTA · contradicciones por pasada tras colapsar: de 2 a 4, recorrido 2 (antes de colapsar: 4)',
      // A, B y C pasan en las 10; F (1, 2, 3) en las 7 con dos de ellas; E nunca
      VOTO + '3 en 3 (30 %) · 4 en 7 (70 %) · de 10 ternas · PREDICCIÓN DEL ARQUITECTO (4 en ~83 %, 5 en ~17 %): FALLA',
      P_C1 + 'ACIERTA · A en 10 de 10 · B en 10 de 10 · C en 10 de 10 · borde: trozos 5 ↔ 5 (en 1 de 5) pasa en 0 (0 %)',
      // O2 aparece en la 4 DESPUÉS de la precedencia (en la 1 es la contradicción F): antes habría sido en la 1
      P_C2 + 'ACIERTA · sitios nuevos en las pasadas 3 a 5: 1 · en total 2 sitios distintos en 5 pasadas',
      'LA LATENCIA (sin medir hasta hoy): el juez de la pareja tarda de 15.0 a 30.0 s (mediana 20.0 s) · el análisis entero, de 15.0 a 37.5 s (mediana 25.0 s) · esperar a la primera llamada para leer la caché añadiría, como mucho, lo que tarda una del juez',
    ]);
  }, 60_000);

  it('1 · POR SITIO: el mismo sitio dos veces cuenta una, y la precedencia sólo quita solapamientos', async () => {
    const b = de(await correr(), '1 · por sitio');
    expect(b[0]).toContain('⚠️ Las dos caras de A (la responsabilidad y la retirada del autoclave) son DOS sitios: colapsar no las junta.');
    expect(b.slice(1)).toEqual([
      'pasada 1 · contradicciones 6 → 4 · solapamientos (puntos) 4 → por sitio 3 → con la precedencia 1',
      'pasada 2 · contradicciones 4 → 4 · solapamientos (puntos) 1 → por sitio 1 → con la precedencia 0',
      'pasada 3 · contradicciones 4 → 4 · solapamientos (puntos) 1 → por sitio 1 → con la precedencia 1',
      'pasada 4 · contradicciones 2 → 2 · solapamientos (puntos) 1 → por sitio 1 → con la precedencia 1',
      'pasada 5 · contradicciones 4 → 4 · solapamientos (puntos) 0 → por sitio 0 → con la precedencia 0',
      'en total · contradicciones 20 → 18 (recorrido 4 → 2) · solapamientos 7 → 6 → 3 (recorrido con la precedencia 1)',
    ]);
  }, 60_000);

  it('2 · EL VOTO, sitio a sitio, lo que tira y los solapamientos', async () => {
    const v = de(await correr(), '2 · voto');
    expect(v[0]).toContain('Lo decide el director.');
    expect(v.slice(1)).toEqual([
      'trozos 0 ↔ 0 · en 5 de 5 · pasa en 10 de 10 ternas (100 %) · casos: A',
      'trozos 2 ↔ 1 · en 5 de 5 · pasa en 10 de 10 ternas (100 %) · casos: B',
      'trozos 3 ↔ 2 · en 4 de 5 · pasa en 10 de 10 ternas (100 %) · casos: C',
      'trozos 4 ↔ 4 · en 3 de 5 · pasa en 7 de 10 ternas (70 %)',
      'trozos 5 ↔ 5 · en 1 de 5 · pasa en 0 de 10 ternas (0 %)',
      // tira F en las 3 ternas con una sola de 1-2-3, y E en las 6 con la 5: 0 en 4, 1 en 3, 2 en 3
      'lo que el voto tira, por terna: sitios de contradicción vistos en alguna de sus pasadas que no pasan · 0 en 4 ternas · 1 en 3 ternas · 2 en 3 ternas',
      // O1 (1 y 3) pasa en las 3 ternas que tienen las dos; O2 sale una sola vez
      'los solapamientos con el mismo voto (por sitio, tras la precedencia), recuento por terna: 0 en 7 ternas · 1 en 3 ternas',
    ]);
  }, 60_000);

  it('3 · LA CURVA: antes y después de la precedencia, y la esperada exacta', async () => {
    expect(de(await correr(), '3 · curva')).toEqual([
      'antes de la precedencia, en el orden real · sitios acumulados por pasada: 1 → 3 (+3) · 2 → 3 (+0) · 3 → 3 (+0) · 4 → 3 (+0) · 5 → 3 (+0)',
      'después de la precedencia, en el orden real · sitios acumulados por pasada: 1 → 1 (+1) · 2 → 1 (+0) · 3 → 1 (+0) · 4 → 2 (+1) · 5 → 2 (+0)',
      // O1 (m = 2) y O2 (m = 1), n = 5: k = 1 → 0,4 + 0,2 · k = 2 → 0,7 + 0,4 · k = 3 → 0,9 + 0,6 · k = 4 → 1 + 0,8 · k = 5 → 2
      'después de la precedencia, la ESPERADA sobre todos los órdenes (exacta): 1 → 0.6 · 2 → 1.1 · 3 → 1.5 · 4 → 1.8 · 5 → 2.0',
      'trozos 6 ↔ 5 · en 2 de 5 · aparece por primera vez en la pasada 1',
      'trozos 4 ↔ 4 · en 1 de 5 · aparece por primera vez en la pasada 4',
    ]);
  }, 60_000);

  it('4 · LA LATENCIA: sólo la pareja en el juez (reintentos incluidos), y el tramo entero con sus esperas', async () => {
    expect(de(await correr(), '4 · latencia')).toEqual([
      'pasada 1 · juez de la pareja 20.0 s en 1 petición · análisis entero 37.5 s · el juez de la pareja es el 53 % del tramo',
      'pasada 2 · juez de la pareja 22.0 s en 2 peticiones · análisis entero 25.0 s · el juez de la pareja es el 88 % del tramo',
      'pasada 3 · juez de la pareja 15.0 s en 1 petición · análisis entero 15.0 s · el juez de la pareja es el 100 % del tramo',
      'pasada 4 · juez de la pareja 18.0 s en 1 petición · análisis entero 18.0 s · el juez de la pareja es el 100 % del tramo',
      'pasada 5 · juez de la pareja 30.0 s en 1 petición · análisis entero 30.0 s · el juez de la pareja es el 100 % del tramo',
    ]);
  }, 60_000);

  it('LAS OTRAS RAMAS de P-C3, P-C1 y P-C2', async () => {
    expect((await correr({ variante: 'tres' }))[1].texto).toBe('P-C3 (Fable, recorrido de 2 o menos tras colapsar): FALLA · PREDICCIÓN DEL ARQUITECTO (recorrido de 2 o 3): ACIERTA · contradicciones por pasada tras colapsar: de 2 a 5, recorrido 3 (antes de colapsar: 5)');
    expect((await correr({ variante: 'uno' }))[1].texto).toBe('P-C3 (Fable, recorrido de 2 o menos tras colapsar): ACIERTA · PREDICCIÓN DEL ARQUITECTO (recorrido de 2 o 3): FALLA · contradicciones por pasada tras colapsar: de 3 a 4, recorrido 1 (antes de colapsar: 3)');
    expect((await correr({ variante: 'borde2' }))[3].texto).toBe(P_C1 + 'FALLA · A en 10 de 10 · B en 10 de 10 · C en 10 de 10 · borde: trozos 5 ↔ 5 (en 2 de 5) pasa en 3 (30 %)');
    expect((await correr({ variante: 'c3' }))[3].texto).toBe(P_C1 + 'FALLA · A en 10 de 10 · B en 10 de 10 · C en 7 de 10 · borde: trozos 5 ↔ 5 (en 1 de 5) pasa en 0 (0 %)');
    expect((await correr({ variante: 'cuatro' }))[1].texto).toBe('P-C3 (Fable, recorrido de 2 o menos tras colapsar): FALLA · PREDICCIÓN DEL ARQUITECTO (recorrido de 2 o 3): FALLA · contradicciones por pasada tras colapsar: de 2 a 6, recorrido 4 (antes de colapsar: 6)');
    expect((await correr({ variante: 'plana' }))[4].texto).toBe(P_C2 + 'FALLA · sitios nuevos en las pasadas 3 a 5: 0 · en total 2 sitios distintos en 5 pasadas');
    expect((await correr({ variante: 'tercera' }))[4].texto).toBe(P_C2 + 'ACIERTA · sitios nuevos en las pasadas 3 a 5: 1 · en total 2 sitios distintos en 5 pasadas');
    // la cita dudosa sale en su sitio, pero sin caso: no le presta A a nadie
    expect(de(await correr({ variante: 'dudosa' }), '2 · voto')).toContain('trozos 1 ↔ 3 · en 3 de 5 · pasa en 7 de 10 ternas (70 %)');
  }, 60_000);

  it('NUEVE PASADAS: la predicción del arquitecto sobre el voto acierta con el borde en pasadas distintas y falla si comparten una', async () => {
    await sembrarNueve({ e1: [1, 2], e2: [3, 4] });
    const f = await leer(9);
    // 4 siempre (A, B, C y F, que sale en 8 de 9); cada sitio del borde pasa en las 7 ternas con sus dos pasadas: 14 con 5
    expect(f[2].texto).toBe(VOTO + '4 en 70 (83 %) · 5 en 14 (17 %) · de 84 ternas · PREDICCIÓN DEL ARQUITECTO (4 en ~83 %, 5 en ~17 %): ACIERTA');
    // 7 de 84 es el 8,3 %: por debajo del 10 de P-C1
    expect(f[3].texto).toBe(P_C1 + 'ACIERTA · A en 84 de 84 · B en 84 de 84 · C en 84 de 84 · borde: trozos 5 ↔ 5 (en 2 de 9) pasa en 7 (8 %) · trozos 7 ↔ 4 (en 2 de 9) pasa en 7 (8 %)');
    // sin solapamientos la curva está vacía: la esperada es 0, no 1 por la fila nula
    expect(de(f, '3 · curva')[2]).toBe('después de la precedencia, la ESPERADA sobre todos los órdenes (exacta): 1 → 0.0 · 2 → 0.0 · 3 → 0.0 · 4 → 0.0 · 5 → 0.0 · 6 → 0.0 · 7 → 0.0 · 8 → 0.0 · 9 → 0.0');
    await sembrarNueve({ e1: [1, 2], e2: [2, 3] });
    // la terna 1-2-3 tiene los dos: 6 en 1, 5 en 7 + 7 − 2 = 12, 4 en 71
    expect((await leer(9))[2].texto).toBe(VOTO + '4 en 71 (85 %) · 5 en 12 (14 %) · 6 en 1 (1 %) · de 84 ternas · PREDICCIÓN DEL ARQUITECTO (4 en ~83 %, 5 en ~17 %): FALLA');
    // el 4 en el 83 % no basta: E y K en la 1 y la 2 dan 6 en 7 ternas, y G en la 3 y la 4 da 5 en otras 7
    await sembrarNueve({ e1: [1, 2], e2: [3, 4], e3: [1, 2] });
    expect((await leer(9))[2].texto).toBe(VOTO + '4 en 70 (83 %) · 5 en 7 (8 %) · 6 en 7 (8 %) · de 84 ternas · PREDICCIÓN DEL ARQUITECTO (4 en ~83 %, 5 en ~17 %): FALLA');
  }, 60_000);

  it('LOS CONTROLES, y un control que falla lo grita en el titular', async () => {
    const ctl = de(await correr(), '5 · controles');
    expect(ctl[0]).toMatch(/^reloj de la base: \d\d\/\d\d\/\d{4} \d\d:\d\d Madrid · NO APLICA$/);
    expect(ctl.slice(1)).toEqual([
      'documentos CLI-12 en la organización: 1 (tiene que ser uno) · OK',
      'pasadas leídas: 5 · esperadas: 5 · OK',
      'ternas: 10 (todas las de 3 pasadas distintas de 5) · NO APLICA',
      'trozos en la generación activa · del analizado: 9 · del candidato: 6 · OK',
      'pasadas sin peticiones del juez con la pareja en el registro: 0 · con peticiones fuera del detalle: 0 · OK',
    ]);
    const g = await correr({ esperado: 9 });
    expect(g[1].texto).toMatch(/^⚠️⚠️ UN CONTROL FALLA \(bloque 5\): LO QUE SIGUE NO ES UN RESULTADO · P-C3/);
    expect(de(await correr({ variante: 'sin_registro' }), '5 · controles')[5]).toBe('pasadas sin peticiones del juez con la pareja en el registro: 1 · con peticiones fuera del detalle: 0 · ⚠️⚠️ FALLA');
    expect(de(await correr({ variante: 'fuera' }), '5 · controles')[5]).toBe('pasadas sin peticiones del juez con la pareja en el registro: 0 · con peticiones fuera del detalle: 1 · ⚠️⚠️ FALLA');
  }, 60_000);

  it('EL ESFUERZO (04/12): con «high» lee SÓLO la suya, y la consulta entera corre con una pasada y cero ternas', async () => {
    await sembrar();
    const f = await leer(1, 'high');
    expect(de(f, '0 · titular')[0]).toBe('organización leída: ' + ORG + ' · «Mi workspace» · 5 documentos · LO QUE SE LEE: el juez con esfuerzo «high» · 1 pasada, del 02/12/2026 12:05 al 02/12/2026 12:05 Madrid'
      + ' · con la misma huella quedan fuera 5 de otro esfuerzo (medium) y 1 sin el esfuerzo en el registro');
    expect(de(f, '1 · por sitio')[1]).toBe('pasada 1 · contradicciones 1 → 1 · solapamientos (puntos) 0 → por sitio 0 → con la precedencia 0');
    expect(de(f, '4 · latencia')).toEqual(['pasada 1 · juez de la pareja 40.0 s en 1 petición · análisis entero 40.0 s · el juez de la pareja es el 100 % del tramo']);
    expect(de(f, '5 · controles')[2]).toBe('pasadas leídas: 1 · esperadas: 1 · OK');
    // con cero ternas el porcentaje no existe: la línea sale con «—», no vacía, y el borde no dice «ningún sitio»
    expect(de(f, '2 · voto')[1]).toBe('trozos 7 ↔ 4 · en 1 de 1 · pasa en 0 de 0 ternas (— %)');
    expect(de(f, '0 · titular')[3]).toBe(P_C1 + 'SIN LECTURA · A en 0 de 0 · B en 0 de 0 · C en 0 de 0 · borde: trozos 7 ↔ 4 (en 1 de 1) pasa en 0 (— %)');
    expect(f.every(x => typeof x.texto === 'string' && x.texto.length > 0)).toBe(true);
  }, 60_000);

  it('SIN ORGANIZACIÓN, o con dos, no lee a nadie, y lo dice sin líneas en blanco', async () => {
    const dos = await correr({ pertenencias: 2 });
    expect(dos[0].texto).toBe('⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario ' + USUARIO + ' tiene 2 pertenencias y tiene que tener UNA. TODO LO QUE SIGUE ESTÁ LEYENDO NADA: NO ES UN RESULTADO.'
      + ' · LO QUE SE LEE: el juez con esfuerzo «medium» · 0 pasadas · con la misma huella quedan fuera 0 de otro esfuerzo y 0 sin el esfuerzo en el registro');
    const f = await correr({ pertenencias: 0 });
    expect(f[1].texto).toBe('⚠️⚠️ UN CONTROL FALLA (bloque 5): LO QUE SIGUE NO ES UN RESULTADO · P-C3 (Fable, recorrido de 2 o menos tras colapsar): SIN LECTURA · PREDICCIÓN DEL ARQUITECTO (recorrido de 2 o 3): SIN LECTURA · contradicciones por pasada tras colapsar: de — a —, recorrido — (antes de colapsar: —)');
    expect(f.every(x => typeof x.texto === 'string' && x.texto.length > 0)).toBe(true);
    expect(f[2].texto).toBe(VOTO + 'ninguna terna · de 0 ternas · PREDICCIÓN DEL ARQUITECTO (4 en ~83 %, 5 en ~17 %): SIN LECTURA');
  }, 60_000);
});
