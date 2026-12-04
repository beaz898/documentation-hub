import { readFileSync, writeFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { FRASES } from './textos';

/**
 * EL ARNÉS DE SQL_CHG_03_cuales_entre_pasadas.sql (02/12/2026), en PGlite. Tres pasadas rápidas de NOR-10 contra CLI-12
 * con la misma huella del prompt, armadas para que cada rama tenga su caso decisivo:
 *   · pasada 1: A, B, C, una cita de TODO el §2.4 (toca A y D: DUDOSA), y dos contradicciones distintas del mismo trozo
 *     (el proxy por ubicación las junta: «con dos o más en una misma pasada»); y una contra OTRO candidato, que no entra;
 *   · pasada 2: A con otros espacios (misma identidad exacta), B con una cita más corta (otra exacta, mismo trozo), C y D;
 *   · pasada 3: A y B, una cita que sólo está en un trozo de una generación INACTIVA (sin ubicar), y una que cae en el
 *     solape de dos trozos.
 * Solapamientos: el mismo sitio con dos citas exactas distintas (PRESENTACIÓN), una tarjeta sin `puntos` y otra con
 * `puntos` vacío. Y lo que NO tiene que entrar: otra organización, un exhaustivo, NOR-100 (guarda del dígito), otra huella
 * y la huella buena pero en la pareja con otro candidato. El umbral se mueve para que salgan las tres lecturas.
 * 04/12: el esfuerzo. Con la misma huella, una pasada de 'high' (después de las tres: movería las fechas), una con dos
 * esfuerzos en su juez (no casa con ninguno) y una sin registro; leída con 'high', sólo la suya.
 */
const USUARIO = 'a9625e93-af2a-4416-a465-5c2fa2a25bdf';
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const OTRA = '99999999-9999-9999-9999-999999999999';
const N10 = '0000000a-0000-0000-0000-000000000000';
const C12 = '0000000c-0000-0000-0000-000000000000';
const N11 = '0000000d-0000-0000-0000-000000000000';
const N100 = '0000000e-0000-0000-0000-000000000000';
const C120 = '0000000f-0000-0000-0000-000000000000';
const H = '5734d0b9869a11a4';

const P24 = FRASES.D_NOR + ' El Coordinador de Calidad no sustituye al Director Clínico en la responsabilidad última descrita en el apartado 2.1, sino que actúa como apoyo operativo directo.';
const P21 = FRASES.A_NOR + ' Es el Director Clínico quien debe asegurar que existen los recursos materiales y humanos necesarios para ejecutar cada etapa del ciclo de esterilización conforme a lo aquí descrito, quien autoriza cualquier excepción documentada al procedimiento y quien responde ante Dirección de Operaciones en caso de incidencia grave relacionada con la esterilización del instrumental.';
const A_RESTO = 'Es el Director Clínico quien debe asegurar que existen los recursos materiales y humanos necesarios';   // §2.1 fuera de la frase de A: mismo trozo, ningún caso
const X1 = 'Otro párrafo sobre los registros que no es ningún caso del protocolo.';
const X2 = 'Y una segunda frase del mismo trozo sobre otra cosa distinta.';
const U = 'Una frase inventada que no está en ningún trozo activo del documento.';
const U2 = 'Otra frase inventada, tampoco en ningún trozo.';
const CORTA_D = 'auditorías internas';   // 19 normalizados, dentro de la frase de D: sólo la guarda de 20 de SQL_34_06 la deja fuera
const S = 'Frase compartida en el solape de dos trozos.';
const OTRA_CLI = 'Otra cosa del manual de calidad.';
const B_CORTA = 'El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora';
const B_CORTA2 = 'mediante indicador biológico con esporas de Geobacillus stearothermophilus';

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

const contra = (n: string, e: string, cand = C12) => ({ topic: 'x', newDocSays: n, existingDocSays: e, existingDocumentId: cand, existingDocument: 'CLI-12_manual.docx' });
const punto = (n: string, e: string) => ({ descripcion: 'd', citaNuevo: n, citaExistente: e });
const lectura = (cand: string, huella: string) => ({ documentId: cand, regimen: 'pareja_entera', modelo: 'claude-haiku-5-5', huellaDelPrompt: huella });
// el registro por llamada, sólo con lo que lee la consulta: el esfuerzo de cada juez (el rerank no lleva, como en el real)
const registro = (...esfuerzos: string[]) => ({ peticiones: [{ etapa: 'rerank', parametros: { esfuerzo: 'sin_enviar' } },
  ...esfuerzos.map(e => ({ etapa: 'juez', pareja: C12, parametros: { esfuerzo: e } }))], sinEtapa: 0, fueraDelDetalle: null });

// LAS VARIANTES, una por rama de los veredictos (la base da NO, ENCUENTRA en contradicciones y CITA en solapamientos):
//   · 'si': C también en la pasada 3 → SÍ, aunque D siga dudosa en la 1 (D no entra en el veredicto); y una
//     contradicción más que sale en una sola pasada → contradicciones A PARTES IGUALES (7 citado, 7 encuentra);
//   · 'no_contesta': C también en la 3, y en la 2 la A sólo como cita de todo el §2.4 (dudosa) → NO CONTESTA; y el
//     punto de solapamiento de la 2 con la misma cita que el de la 1 y la 3 → solapamientos NO VARÍA;
//   · 'mucho_igual': como la anterior en los solapamientos, más 40 puntos idénticos en las tres pasadas y UN punto de
//     la 1 citado distinto en el mismo sitio → 123 igual, 1 citado, 0 encuentra: varía EL 1 %, y la frase lo tiene que
//     decir (arquitecto, 02/12: mucho igual y poca variación no puede leerse como si variara mucho);
//   · 'casi_todo_igual': lo mismo con 70 → 1 de 214, el 0,47 %, que redondea a 0: «MENOS DEL 1 %», nunca «EL 0 %».
type Variante = 'base' | 'si' | 'no_contesta' | 'mucho_igual' | 'casi_todo_igual';
const tarjetaComun = (k: number) => ({ existingDocumentId: C12, existingDocument: 'CLI-12',
  puntos: Array.from({ length: k }, (_, i) => punto('Punto común número ' + i + ' del solapamiento.', 'Lado del manual ' + i + '.')) });
async function sembrar(pertenencias = 1, variante: Variante = 'base') {
  const comunes = variante === 'mucho_igual' ? 40 : variante === 'casi_todo_igual' ? 70 : 0;
  await db.exec('DELETE FROM memberships; DELETE FROM organizations; DELETE FROM documents; DELETE FROM document_chunks; DELETE FROM analysis_results;');
  await db.query(`INSERT INTO organizations VALUES ($1, 'Mi workspace'), ($2, 'Ajena')`, [ORG, OTRA]);
  if (pertenencias >= 1) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  if (pertenencias >= 2) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, OTRA]);
  await db.query(`INSERT INTO documents VALUES ($1,$6,'NOR-10_protocolo.docx',1), ($2,$6,'CLI-12_manual.docx',1),
                  ($3,$6,'NOR-11_residuos.docx',1), ($4,$6,'NOR-100_otro.docx',1), ($5,$6,'CLI-120_otro.docx',1)`, [N10, C12, N11, N100, C120, ORG]);
  const trozo = (doc: string, gen: number, i: number, t: string) => db.query('INSERT INTO document_chunks VALUES ($1,$2,$3,$4)', [doc, gen, i, t]);
  await trozo(N10, 1, 0, '2.1 ' + P21);
  await trozo(N10, 1, 1, '2.4 ' + P24);
  await trozo(N10, 1, 2, FRASES.B_NOR);
  await trozo(N10, 1, 3, FRASES.C_NOR);
  await trozo(N10, 1, 4, X1 + ' ' + X2);
  await trozo(N10, 1, 5, 'Final de un apartado largo. ' + S);
  await trozo(N10, 1, 6, S + ' Y sigue el apartado siguiente.');
  await trozo(N10, 0, 0, 'De la generación vieja: ' + U);
  await trozo(C12, 1, 0, FRASES.A_CLI);
  await trozo(C12, 1, 1, FRASES.B_CLI);
  await trozo(C12, 1, 2, FRASES.C_CLI);
  await trozo(C12, 1, 3, FRASES.D_CLI);
  await trozo(C12, 1, 4, OTRA_CLI);
  const an = (org: string, cuando: string, modo: string, docId: string, nombre: string, a: object) =>
    db.query('INSERT INTO analysis_results (org_id, created_at, analysis_type, document_id, document_name, analysis) VALUES ($1,$2,$3,$4,$5,$6)',
      [org, cuando, modo, docId, nombre, JSON.stringify(a)]);
  const NOR10 = 'NOR-10_protocolo.docx';
  await an(ORG, '2026-12-02T10:27:00Z', 'quick', N10, NOR10, {
    discrepancies: [contra(FRASES.A_NOR, FRASES.A_CLI), contra(FRASES.B_NOR, FRASES.B_CLI), contra(FRASES.C_NOR, FRASES.C_CLI),
                    contra(P24, FRASES.D_CLI), contra(X1, OTRA_CLI), contra(X2, OTRA_CLI), contra(FRASES.B_NOR, 'algo', N11)],
    overlaps: [{ existingDocumentId: C12, existingDocument: 'CLI-12',
                 puntos: [punto(B_CORTA, FRASES.B_CLI), ...(comunes > 0 ? [punto(B_CORTA2, FRASES.B_CLI)] : [])] },
               { existingDocumentId: N11, existingDocument: 'NOR-11', puntos: [punto(X1, 'algo')] },
               ...(comunes > 0 ? [tarjetaComun(comunes)] : [])],
    lecturaDeLasParejas: [lectura(C12, H), lectura(N11, 'nnnn')], llamadasAlModelo: registro('medium', 'medium') });
  await an(ORG, '2026-12-02T10:36:00Z', 'quick', N10, NOR10, {
    discrepancies: [variante === 'no_contesta' ? contra(P24, FRASES.A_CLI) : contra(FRASES.A_NOR.replace(' último ', '  último\n'), FRASES.A_CLI),
                    contra(B_CORTA, FRASES.B_CLI),
                    contra(FRASES.C_NOR, FRASES.C_CLI), contra(FRASES.D_NOR, FRASES.D_CLI), contra(U2, OTRA_CLI),
                    contra(A_RESTO, FRASES.A_CLI)],
    overlaps: [{ existingDocumentId: C12, existingDocument: 'CLI-12', puntos: [punto(variante === 'no_contesta' || comunes > 0 ? B_CORTA : B_CORTA2, FRASES.B_CLI)] },
               { existingDocumentId: C12, existingDocument: 'CLI-12', puntos: [] },
               ...(comunes > 0 ? [tarjetaComun(comunes)] : [])],
    lecturaDeLasParejas: [lectura(C12, H)], llamadasAlModelo: registro('medium') });
  await an(ORG, '2026-12-02T10:50:00Z', 'quick', N10, NOR10, {
    discrepancies: [contra(FRASES.A_NOR, FRASES.A_CLI), contra(FRASES.B_NOR, FRASES.B_CLI), contra(U, OTRA_CLI), contra(S, OTRA_CLI),
                    contra(X2, FRASES.C_CLI), contra(CORTA_D, FRASES.D_CLI),
                    ...(variante === 'base' ? [] : [contra(FRASES.C_NOR, FRASES.C_CLI)]),
                    ...(variante === 'si' ? [contra(X1, FRASES.A_CLI)] : [])],
    overlaps: [{ existingDocumentId: C12, existingDocument: 'CLI-12' },
               { existingDocumentId: C12, existingDocument: 'CLI-12', puntos: [punto(B_CORTA, FRASES.B_CLI)] },
               ...(comunes > 0 ? [tarjetaComun(comunes)] : [])],
    lecturaDeLasParejas: [lectura(C12, H)], llamadasAlModelo: registro('medium') });
  // lo que no entra: cada uno publicaría una C que haría salir C en todas
  const conC = (huellas: object[], esfuerzos = ['medium']) => ({ discrepancies: [contra(FRASES.C_NOR, FRASES.C_CLI)], lecturaDeLasParejas: huellas,
    llamadasAlModelo: registro(...esfuerzos) });
  await an(OTRA, '2026-12-02T10:40:00Z', 'quick', N10, NOR10, conC([lectura(C12, H)]));
  await an(ORG, '2026-12-02T10:41:00Z', 'exhaustive', N10, NOR10, conC([lectura(C12, H)]));
  await an(ORG, '2026-12-02T10:42:00Z', 'quick', N100, 'NOR-100_otro.docx', conC([lectura(C12, H)]));
  await an(ORG, '2026-12-02T10:43:00Z', 'quick', N10, NOR10, conC([lectura(C12, 'otra000000000000')]));
  await an(ORG, '2026-12-02T10:44:00Z', 'quick', N10, NOR10, conC([lectura(N11, H)]));
  // 04/12, la misma huella con otro esfuerzo, con dos y sin registro: con 'medium' no entra ninguna
  await an(ORG, '2026-12-02T11:05:00Z', 'quick', N10, NOR10, conC([lectura(C12, H)], ['high']));
  await an(ORG, '2026-12-02T10:45:00Z', 'quick', N10, NOR10, conC([lectura(C12, H)], ['medium', 'high']));
  await an(ORG, '2026-12-02T10:46:00Z', 'quick', N10, NOR10, conC([lectura(C12, H)], []));
}
async function correr(opciones: { pertenencias?: number; esperado?: number; variante?: Variante; esfuerzo?: string } = {}): Promise<Fila[]> {
  await sembrar(opciones.pertenencias ?? 1, opciones.variante ?? 'base');
  const sql = readFileSync('SQL_CHG_03_cuales_entre_pasadas.sql', 'utf8').replaceAll('public.', '')
    .replace('9 AS esperado', `${opciones.esperado ?? 3} AS esperado`).replace("'medium'::text AS esfuerzo", `'${opciones.esfuerzo ?? 'medium'}'::text AS esfuerzo`);
  const filas = (await db.query<Fila>(sql)).rows;
  if (process.env.VOLCAR_CHG_03) writeFileSync(process.env.VOLCAR_CHG_03, filas.map(f => [f.bloque, f.o1, f.o2, f.texto].join(' | ')).join('\n'));
  return filas;
}
const de = (f: Fila[], bloque: string) => f.filter(x => x.bloque === bloque).map(x => x.texto);
const LEE = 'LO QUE SE LEE: el juez con esfuerzo «medium» · 3 pasadas, del 02/12/2026 11:27 al 02/12/2026 11:50 Madrid'
  + ' · con la misma huella quedan fuera 2 de otro esfuerzo (high · high, medium) y 1 sin el esfuerzo en el registro';
const NADA = ' · LO QUE SE LEE: el juez con esfuerzo «medium» · 0 pasadas · con la misma huella quedan fuera 0 de otro esfuerzo y 0 sin el esfuerzo en el registro';

describe('SQL_CHG_03, cuáles salen entre pasadas con la misma entrada', () => {
  it('LAS CINCO PRIMERAS LÍNEAS contestan solas: la organización, A B C D, las dudosas, las pasadas y el criterio', async () => {
    const f = await correr();
    expect(f.slice(0, 5).map(x => x.texto)).toEqual([
      'organización leída: ' + ORG + ' · «Mi workspace» · 5 documentos · ' + LEE,
      '¿A, B Y C EN TODAS LAS PASADAS? NO: C falta en 1 (pasada 3) (umbral 100 %, el archivado: una sola ausencia es regresión) · en 3 pasadas con la misma entrada: A sale en 3 de 3 · B sale en 3 de 3 · C sale en 2 de 3 · D sale en 1 de 3 (+1 dudosa) (no sembrada, sin guarda, fuera del veredicto)',
      'celdas DUDOSAS: 1 de 12 · ⚠️ D dudosa en 1: en esas celdas la cita toca a la vez la frase de A y la de D (§2.4) y esta tabla NO contesta si salió ese caso. No hay discriminador entre A y D: lo deciden el arquitecto y el director.',
      'las pasadas: los rápidos de NOR-10 cuyo juicio con CLI-12 lleva la huella del prompt ' + H + ' (el juez recibió exactamente el mismo texto) · 3 de 3 esperadas · del 02/12/2026 11:27 al 02/12/2026 11:50 Madrid',
      'CÓMO SE LEE el bloque 1: el criterio de SQL_34_06 sin cambios. Un caso sale en una pasada si publicó una contradicción con el candidato cuya cita del lado del analizado toca la frase del caso dentro de su párrafo; si toca la de dos casos, es DUDOSA y no cuenta en ninguno.',
    ]);
    expect(de(f, '1 · casos')).toEqual([
      'A · 1 sí · 2 sí · 3 sí · sale 3 · dudosa 0 · no 0',
      'B · 1 sí · 2 sí · 3 sí · sale 3 · dudosa 0 · no 0',
      'C · 1 sí · 2 sí · 3 no · sale 2 · dudosa 0 · no 1',
      'D · 1 dudosa · 2 sí · 3 no · sale 1 · dudosa 1 · no 1',
    ]);
  }, 60_000);

  it('LAS CONTRADICCIONES: (a) exacta, (b) por ubicación con su proxy declarado, la lista y la lectura FONDO', async () => {
    const c = de(await correr(), '2 · contradicciones');
    expect(c[0]).toContain('⚠️ El número de trozo es un artefacto de la indexación, no lo que leyó el juez: con pareja_entera el juez lee los documentos enteros');
    expect(c.slice(1)).toEqual([
      '(a) exacta: 18 publicados en 3 pasadas · 14 distintos · EN TODAS: 1 (3 de lo publicado, 17 %) · en algunas: 2 · en una sola: 11',
      '(b) por ubicación: 18 publicados en 3 pasadas · 9 distintos · EN TODAS: 3 (10 de lo publicado, 56 %) · en algunas: 1 · en una sola: 5 · sin ubicar: 2 · en el solape de dos trozos: 1 · con dos o más en una misma pasada: 2',
      // el ruido por ubicación: los 2 de 4 ↔ 4 y los cuatro sueltos salen en 1; los de 3 ↔ 2, en 2
      '¿CUÁNTA BASURA PUBLICA? (sin veredicto: es ruido, no fiabilidad, y se arregla subiendo el nivel para publicar) · de 18 publicados, salen en 1 o 2 pasadas: 8 (44 %) · el reparto, por ubicación (una cita distinta del mismo hallazgo no es ruido), pasadas → publicados: 1 → 6 · 2 → 2 · 3 → 10',
      // 3 igual (la A exacta), 10 − 3 = 7 citado distinto, 18 − 10 = 8 no sale en todas
      '¿VARÍA LO QUE ENCUENTRA O CÓMO LO CITA? VARÍA EL 83 % DE LO PUBLICADO, Y SOBRE TODO LO QUE ENCUENTRA. · de 18 publicados: igual en todas 3 (17 %) · en todas pero citado distinto 7 (39 %) · no sale en todas 8 (44 %)',
      // A en las tres, y en la pasada 2 además el resto del §2.1: el núcleo tiene 4 publicados en 3 pasadas
      'trozos 0 ↔ 0 · en 3 de 3 · 4 publicados · casos: A · «' + FRASES.A_NOR.slice(0, 90) + '…»',
      // el §2.4 entero (dudosa), la frase de D y la cita corta: tres citas distintas en el mismo par de trozos
      'trozos 1 ↔ 3 · en 3 de 3 · 3 publicados · casos: A dudosa, D, D dudosa · «' + P24.slice(0, 90) + '…»',
      'trozos 2 ↔ 1 · en 3 de 3 · 3 publicados · casos: B · «' + FRASES.B_NOR.slice(0, 90) + '…»',
      'trozos 3 ↔ 2 · en 2 de 3 · 2 publicados · casos: C · «' + FRASES.C_NOR.slice(0, 90) + '…»',
      'sin ubicar · en 1 de 3 · 1 publicado · «' + U2 + '…»',
      'sin ubicar · en 1 de 3 · 1 publicado · «' + U + '…»',
      'trozos 4 ↔ 2 · en 1 de 3 · 1 publicado · «' + X2 + '…»',
      'trozos 4 ↔ 4 · en 1 de 3 · 2 publicados · «' + X1 + '…»',
      'trozos 5 ↔ 4 · en 1 de 3 · 1 publicado · «' + S + '…»',
    ]);
  }, 60_000);

  it('LOS SOLAPAMIENTOS, punto a punto: el mismo sitio citado distinto es PRESENTACIÓN; la tarjeta sin puntos, aparte', async () => {
    const s = de(await correr(), '3 · solapamientos');
    expect(s[0]).toContain('Los solapamientos se cuentan punto a punto.');
    expect(s.slice(1)).toEqual([
      '(a) exacta: 3 publicados en 3 pasadas · 2 distintos · EN TODAS: 0 (0 de lo publicado, 0 %) · en algunas: 1 · en una sola: 1',
      '(b) por ubicación: 3 publicados en 3 pasadas · 1 distintos · EN TODAS: 1 (3 de lo publicado, 100 %) · en algunas: 0 · en una sola: 0 · sin ubicar: 0 · en el solape de dos trozos: 0 · con dos o más en una misma pasada: 0',
      '¿CUÁNTA BASURA PUBLICA? (sin veredicto: es ruido, no fiabilidad, y se arregla subiendo el nivel para publicar) · de 3 publicados, salen en 1 o 2 pasadas: 0 (0 %) · el reparto, por ubicación (una cita distinta del mismo hallazgo no es ruido), pasadas → publicados: 3 → 3',
      '¿VARÍA LO QUE ENCUENTRA O CÓMO LO CITA? VARÍA EL 100 % DE LO PUBLICADO, Y SOBRE TODO CÓMO LO CITA. · de 3 publicados: igual en todas 0 (0 %) · en todas pero citado distinto 3 (100 %) · no sale en todas 0 (0 %)',
      'tarjetas sin puntos: 1 (no tienen citas: no se identifican y no entran en la cuenta)',
      'trozos 2 ↔ 1 · en 3 de 3 · 3 publicados · «' + B_CORTA + '…»',
    ]);
  }, 60_000);

  it('LAS OTRAS RAMAS: SÍ aunque D salga dudosa, NO CONTESTA con A dudosa, A PARTES IGUALES y NO VARÍA', async () => {
    const si = await correr({ variante: 'si' });
    expect(si[1].texto).toBe('¿A, B Y C EN TODAS LAS PASADAS? SÍ (umbral 100 %, el archivado: una sola ausencia es regresión) · en 3 pasadas con la misma entrada: A sale en 3 de 3 · B sale en 3 de 3 · C sale en 3 de 3 · D sale en 1 de 3 (+1 dudosa) (no sembrada, sin guarda, fuera del veredicto)');
    // la C exacta y la A exacta en las tres (6); por ubicación, 13 en todas de 20: 7 citado distinto y 7 que no salen en todas
    expect(de(si, '2 · contradicciones')[4]).toBe('¿VARÍA LO QUE ENCUENTRA O CÓMO LO CITA? VARÍA EL 70 % DE LO PUBLICADO, A PARTES IGUALES ENTRE LO QUE ENCUENTRA Y CÓMO LO CITA. · de 20 publicados: igual en todas 6 (30 %) · en todas pero citado distinto 7 (35 %) · no sale en todas 7 (35 %)');
    const nc = await correr({ variante: 'no_contesta' });
    expect(nc[1].texto).toBe('¿A, B Y C EN TODAS LAS PASADAS? NO CONTESTA: ninguna falta, pero A sale dudosa en 1 (ver la línea siguiente) (umbral 100 %, el archivado: una sola ausencia es regresión) · en 3 pasadas con la misma entrada: A sale en 2 de 3 (+1 dudosa) · B sale en 3 de 3 · C sale en 3 de 3 · D sale en 1 de 3 (+1 dudosa) (no sembrada, sin guarda, fuera del veredicto)');
    expect(de(nc, '3 · solapamientos')[4]).toBe('¿VARÍA LO QUE ENCUENTRA O CÓMO LO CITA? NO VARÍA: todo lo publicado sale en todas las pasadas, con la misma cita. · de 3 publicados: igual en todas 3 (100 %) · en todas pero citado distinto 0 (0 %) · no sale en todas 0 (0 %)');
  }, 60_000);

  it('MUCHO IGUAL Y POCA VARIACIÓN NO SE LEE COMO SI VARIARA MUCHO: la magnitud va en la frase, y lo que redondea a 0 dice «menos del 1 %»', async () => {
    // 3 + 120 iguales en las tres pasadas, y un punto de la 1 citado distinto en el mismo sitio: 1 de 124, el 0,81 %
    const l = de(await correr({ variante: 'mucho_igual' }), '3 · solapamientos')[4];
    expect(l).toBe('¿VARÍA LO QUE ENCUENTRA O CÓMO LO CITA? VARÍA EL 1 % DE LO PUBLICADO, Y SOBRE TODO CÓMO LO CITA. · de 124 publicados: igual en todas 123 (99 %) · en todas pero citado distinto 1 (1 %) · no sale en todas 0 (0 %)');
    // 3 + 210 iguales y el mismo punto: 1 de 214, el 0,47 %, redondea a 0
    const m = de(await correr({ variante: 'casi_todo_igual' }), '3 · solapamientos')[4];
    expect(m).toBe('¿VARÍA LO QUE ENCUENTRA O CÓMO LO CITA? VARÍA MENOS DEL 1 % DE LO PUBLICADO, Y SOBRE TODO CÓMO LO CITA. · de 214 publicados: igual en todas 213 (100 %) · en todas pero citado distinto 1 (0 %) · no sale en todas 0 (0 %)');
  }, 60_000);

  it('LOS CONTROLES, y un control que falla lo grita en el titular', async () => {
    const f = await correr();
    const ctl = de(f, '4 · controles');
    expect(ctl[0]).toMatch(/^reloj de la base: \d\d\/\d\d\/\d{4} \d\d:\d\d Madrid · NO APLICA$/);
    expect(ctl.slice(1)).toEqual([
      'documentos CLI-12 en la organización: 1 (tiene que ser uno) · OK',
      'pasadas leídas: 3 · esperadas: 3 · OK',
      'ids del analizado en esas pasadas: 1 (tiene que ser uno) · OK',
      'trozos en la generación activa · del analizado: 7 · del candidato: 5 · OK',
      'frases de los casos dentro de su párrafo: 5 de 5 · OK',
    ]);
    const g = await correr({ esperado: 9 });
    expect(de(g, '0 · titular')[1]).toMatch(/^⚠️⚠️ UN CONTROL FALLA \(bloque 4\): LO QUE SIGUE NO ES UN RESULTADO · ¿A, B Y C EN TODAS LAS PASADAS\? NO: C falta/);
    expect(de(g, '4 · controles')[2]).toBe('pasadas leídas: 3 · esperadas: 9 · ⚠️⚠️ FALLA');
  }, 60_000);

  it('EL ESFUERZO (04/12): con «high» lee SÓLO la suya, y el titular dice qué esfuerzo, qué fechas y qué deja fuera', async () => {
    const f = await correr({ esfuerzo: 'high', esperado: 1 });
    expect(f[0].texto).toBe('organización leída: ' + ORG + ' · «Mi workspace» · 5 documentos · LO QUE SE LEE: el juez con esfuerzo «high» · 1 pasada, del 02/12/2026 12:05 al 02/12/2026 12:05 Madrid'
      + ' · con la misma huella quedan fuera 4 de otro esfuerzo (high, medium · medium) y 1 sin el esfuerzo en el registro');
    expect(de(f, '4 · controles')[2]).toBe('pasadas leídas: 1 · esperadas: 1 · OK');
    expect(de(f, '1 · casos')[2]).toBe('C · 1 sí · sale 1 · dudosa 0 · no 0');
  }, 60_000);

  it('SIN ORGANIZACIÓN, o con dos, no lee a nadie, y lo dice sin líneas en blanco', async () => {
    const dos = await correr({ pertenencias: 2 });
    expect(dos[0].texto).toBe('⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario ' + USUARIO + ' tiene 2 pertenencias y tiene que tener UNA. TODO LO QUE SIGUE ESTÁ LEYENDO NADA: NO ES UN RESULTADO.' + NADA);
    const f = await correr({ pertenencias: 0 });
    expect(f[0].texto).toBe('⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario ' + USUARIO + ' tiene 0 pertenencias y tiene que tener UNA. TODO LO QUE SIGUE ESTÁ LEYENDO NADA: NO ES UN RESULTADO.' + NADA);
    expect(f[1].texto).toBe('⚠️⚠️ UN CONTROL FALLA (bloque 4): LO QUE SIGUE NO ES UN RESULTADO · ¿A, B Y C EN TODAS LAS PASADAS? ⚠️ NINGUNA PASADA: no hay nada que contestar');
    expect(f.every(x => typeof x.texto === 'string' && x.texto.length > 0)).toBe(true);
    expect(de(f, '1 · casos')).toEqual([]);
    expect(de(f, '2 · contradicciones')[4]).toBe('¿VARÍA LO QUE ENCUENTRA O CÓMO LO CITA? SIN LECTURA: con menos de dos pasadas no hay nada que comparar.');
  }, 60_000);
});
