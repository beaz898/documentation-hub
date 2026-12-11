import { readFileSync, writeFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { FRASES } from './textos';
import { agrupar } from '@/lib/analysis/grupos-de-hallazgos';
import { recordar } from '@/lib/analysis/memoria-de-hallazgos';
import { posicionDeLaCita, preparar, type PosicionDeLaCita } from '@/lib/analysis/posicion-de-las-citas';
import type { FinalAnalysis } from '@/lib/analysis/tipos-del-analisis-publicado';
import { normalize } from '@/lib/analysis/normalize';
import { CITA_MINIMA_DEL_TRAMO, compararLado, esElMismo, UMBRAL_DEL_TRAMO, type LadoComparado } from '@/lib/analysis/regla-del-tramo';

/**
 * EL ARNÉS DE SQL_CHG_14_la_opcion_C_NOR-11.sql y de su gemelo de NOR-10 (11/12/2026), en PGlite.
 * LAS TARJETAS LAS ARMA EL PRODUCTO: sus posiciones, con `posicionDeLaCita` sobre los textos de abajo, y sus grupos, con
 * `agrupar`. Así el control «los grupos de hoy, rehechos, son los guardados» compara la consulta con el código, no con una
 * cuenta mía. Desde el 11/12 la C está construida: la cuenta «CON C» se compara con `recordar`, y la regla de antes la escribe el arnés.
 * EL ARNÉS LEE SIEMPRE EL FICHERO DE NOR-11 y, para NOR-10, sólo cambia el documento (los gemelos los vigila
 * sql-chg-14-gemelos.test.ts): así los mutantes llegan también a las pruebas de NOR-10.
 * NOR-11, la última pasada (once de prosa y una fila de tabla, que no cuenta), con CLI-13 salvo T10:
 *   T1 plazo · T2 lugar (N71 ↔ L1) · T3 amarillo (la frase larga ↔ el negro) · T4 lugar corto (N33 ↔ S) · T5 lugar (N71 ↔ L2)
 *   T6 amarillo corto (39 ↔ el negro) · T7 negación (↔ el negro) · T8 a caballo (31, «clínica de Chamberí, desde donde» ↔ S)
 *   T9 de 19 («clínica de Chamberí» ↔ S) · T10 el quinto (CLI-12) · T11 igual que T4, letra por letra.
 *   L1 y L2 comparten S (36 de 103: no llegan). HOY: T11 se funde con T4 (iguales). CON C: T4 → T2, T6 → T3, T11 → T2 (casa también
 *   con T5); T5 se queda porque T4, que la uniría a T2, ya se fundió: CON CIERRE serían 7, no 8. T8 no está entera: se queda.
 *   Problemas de hoy: plazo, lugar (T2 T4 T5 T8 T11; T9 suelta), contenedor (T3 T6 T7), T9 y el quinto.
 */
const USUARIO = 'a9625e93-af2a-4416-a465-5c2fa2a25bdf';
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const OTRA = '99999999-9999-9999-9999-999999999999';
const N10 = '0000000a-0000-0000-0000-000000000000';
const C12 = '0000000c-0000-0000-0000-000000000000';
const C13 = '0000000d-0000-0000-0000-000000000000';
const N11 = '0000000e-0000-0000-0000-000000000000';

const AMARILLO = 'El resto de residuos biosanitarios especiales no punzantes (gasas, guantes, apósitos), que se depositan en bolsa de color amarillo dentro del contenedor correspondiente de cada gabinete.';
const A_OTRA = 'Es el Coordinador de Calidad quien firma los registros de auditoría trimestral del área y quien autoriza cualquier excepción documentada.';
// el caso decisivo de «iguales»: dos citas distintas de la MISMA longitud en los dos lados (28 y 28), cortas y sin relación
const RELLENO_N = ['Primera frase de relleno uno', 'Segunda frase de relleno dos'];
const RELLENO_E = ['Tercera frase de relleno uno', 'Quintas frase de relleno dos'];
const TEXTOS: Record<string, string> = {
  [N11]: [FRASES.PLAZO_NOR, FRASES.LUGAR_NOR, FRASES.NEG_NOR, AMARILLO, FRASES.QUINTO_NOR].join(' '),
  [C13]: [FRASES.PLAZO_CLI, FRASES.LUGAR_CLI, FRASES.NEG_CLI].join(' '),
  [C12]: [FRASES.QUINTO_CLI, FRASES.A_CLI, A_OTRA, FRASES.B_CLI, ...RELLENO_E].join('. '),
  [N10]: [FRASES.A_NOR, FRASES.B_NOR, ...RELLENO_N].join('. '),
};
const N71 = 'en un punto de retirada centralizado, ubicado en la clínica de Chamberí';
const N33 = 'ubicado en la clínica de Chamberí';
const L1 = 'El punto de retirada centralizado para las tres clínicas de la red se encuentra en la clínica de Retiro';
const L2 = 'se encuentra en la clínica de Retiro, que es el centro de referencia logística de residuos sanitarios de Dentavia';
const S = 'se encuentra en la clínica de Retiro';
const NEGRO = 'se depositan en el contenedor negro habilitado en cada gabinete';
const AMA_LARGA = 'que se depositan en bolsa de color amarillo dentro del contenedor correspondiente de cada gabinete';
const AMA_CORTA = 'se depositan en bolsa de color amarillo';
const CABALLO = 'clínica de Chamberí, desde donde';
const DE19 = 'clínica de Chamberí';
const PLAZO_N = 'los contenedores de residuos del grupo III no pueden permanecer en el área de almacenamiento intermedio más de 72 horas desde el momento en que se cierran';
const PLAZO_E = 'ningún contenedor de residuos del grupo III debe permanecer en el almacén intermedio más de 7 días naturales desde que se cierra';
const NEG_N = 'En ningún caso se depositan en el contenedor negro de zona común';
const len = (s: string) => normalize(s).length;

type Tarjeta = Record<string, unknown> & { newDocSays: string; existingDocSays: string; existingDocumentId: string };
const t = (topic: string, n: string, e: string, cand = C13, extra: Record<string, unknown> = {}): Tarjeta => ({
  topic, newDocSays: n, existingDocSays: e, existingDocumentId: cand, existingDocument: 'x', confirmedBy: 'juicio', confidence: 'alta',
  memoria: { encontradaPorElJuez: false, desde: '2026-10-26T12:30:00.000Z' }, ...extra,
});
const FILA = { topic: 'Fila', newDocSays: 'x', existingDocSays: 'y', existingDocumentId: C13, origen: 'diff_tabular' };

const NOR11 = (): Tarjeta[] => [
  t('Plazo', PLAZO_N, PLAZO_E), t('Lugar, largo', N71, L1), t('Amarillo', AMA_LARGA, NEGRO), t('Lugar, corto', N33, S),
  t('Lugar, Dentavia', N71, L2, C13, { memoria: { encontradaPorElJuez: true, desde: '2026-10-26T12:28:00.000Z' } }),
  t('Amarillo, corto', AMA_CORTA, NEGRO), t('Negación', NEG_N, NEGRO), t('A caballo', CABALLO, S), t('De 19', DE19, S),
  t('El quinto', FRASES.QUINTO_NOR, FRASES.QUINTO_CLI, C12), t('Lugar, corto otra vez', N33, S),
];
const NOR10 = (): Tarjeta[] => [
  t('Responsable', FRASES.A_NOR, FRASES.A_CLI, C12), t('Control biológico', FRASES.B_NOR, FRASES.B_CLI, C12),
  t('Responsable, otra frase', FRASES.A_NOR, A_OTRA, C12),
];

type Guardada = FinalAnalysis['discrepancies'][number];
/** Las tarjetas como las guarda el producto: con su `posicion` y su `grupo`. */
function guardadas(analizado: string, lista: Tarjeta[]): Guardada[] {
  const pa = preparar({ texto: TEXTOS[analizado], trozos: [] });
  const con = lista.map(d => (d.origen ? d : {
    ...d, posicion: { nuevo: posicionDeLaCita(pa, d.newDocSays), existente: posicionDeLaCita(preparar({ texto: TEXTOS[d.existingDocumentId], trozos: [] }), d.existingDocSays) },
  }));
  let k = 0;
  const r = agrupar({ discrepancias: con as never, analizado: TEXTOS[analizado], candidatos: new Map(Object.entries(TEXTOS)), nuevoId: () => `g${++k}` });
  return r.discrepancies;
}
/** Con la FILA en segundo lugar: la consulta no la cuenta ni la numera. */
const conFila = (l: object[]) => [l[0], FILA, ...l.slice(1)];

let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`SET TIME ZONE 'UTC';
    CREATE TABLE organizations (id uuid, name text);
    CREATE TABLE memberships (user_id uuid, org_id uuid);
    CREATE TABLE documents (id uuid, org_id text, name text);
    CREATE TABLE analysis_results (id uuid DEFAULT gen_random_uuid(), org_id text, created_at timestamptz, analysis_type text,
                                   document_id uuid, document_name text, analysis jsonb, pipeline_counters jsonb);
    CREATE TABLE finding_dismissals (org_id text, fingerprint text, kind text, doc_a uuid, cita_a text, doc_b uuid, cita_b text);`);
}, 120_000);
afterAll(async () => { await db.close(); });

type Escena = 'normal' | 'dos' | 'huella' | 'posible' | 'sin_grupo' | 'longitud';
async function sembrar(escena: Escena = 'normal') {
  await db.exec('DELETE FROM memberships; DELETE FROM organizations; DELETE FROM documents; DELETE FROM analysis_results; DELETE FROM finding_dismissals;');
  await db.query(`INSERT INTO organizations VALUES ($1, 'Mi workspace'), ($2, 'Ajena')`, [ORG, OTRA]);
  await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  if (escena === 'dos') await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, OTRA]);
  await db.query(`INSERT INTO documents VALUES ($1,$5,'NOR-10_protocolo.docx'), ($2,$5,'CLI-12_manual.docx'), ($3,$5,'CLI-13_residuos.docx'),
                  ($4,$5,'NOR-11_residuos.docx'), ($6,$5,'NOR-110_otro.docx')`, [N10, C12, C13, N11, ORG, '0000000f-0000-0000-0000-000000000000']);
  const an = (doc: string, cuando: string, discrepancies: object[], pc: object | null = null, modo = 'quick', org = ORG) =>
    db.query('INSERT INTO analysis_results (org_id, created_at, analysis_type, document_id, document_name, analysis, pipeline_counters) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      [org, cuando, modo, doc, 'x', JSON.stringify({ discrepancies }), pc ? JSON.stringify(pc) : null]);
  const n11 = guardadas(N11, NOR11());
  const conOtraHuella = (p: PosicionDeLaCita): PosicionDeLaCita => (p.estado === 'ubicada' ? { ...p, huellaDelTexto: 'otra' } : p);
  if (escena === 'huella') n11[4] = { ...n11[4], posicion: { ...n11[4].posicion!, existente: conOtraHuella(n11[4].posicion!.existente) } };
  if (escena === 'posible') n11[5] = { ...n11[5], confidence: 'posible' };
  if (escena === 'sin_grupo') { const { grupo: _g, ...sin } = n11[0]; n11[0] = sin; }
  // NOR-11: una pasada vieja (no se lee), LA ÚLTIMA, y después un exhaustivo, uno de otra organización y uno de NOR-110 (no se leen)
  await an(N11, '2026-12-09T10:00:00Z', guardadas(N11, [t('Plazo', PLAZO_N, PLAZO_E)]));
  await an(N11, '2026-12-10T19:39:00Z', conFila(n11), { 'grupos.sueltas_sin_comparar': 1, 'memoria.recordados': 10, 'memoria.reencontrados': 1, 'memoria.nuevos': 0 });
  await an(N11, '2026-12-10T20:00:00Z', guardadas(N11, [t('Plazo', PLAZO_N, PLAZO_E)]), null, 'exhaustive');
  await an(N11, '2026-12-10T20:01:00Z', guardadas(N11, [t('Plazo', PLAZO_N, PLAZO_E)]), null, 'quick', OTRA);
  await an('0000000f-0000-0000-0000-000000000000', '2026-12-10T20:02:00Z', guardadas(N11, [t('Plazo', PLAZO_N, PLAZO_E)]));
  const relleno = escena === 'longitud' ? [0, 1].map(k => t('Relleno ' + k, RELLENO_N[k], RELLENO_E[k], C12)) : [];
  await an(N10, '2026-12-10T19:41:00Z', guardadas(N10, [...NOR10(), ...relleno]));
  // los descartes: uno con citas de NOR-11 con CLI-13, uno de NOR-10, uno sin citas, uno tabular y uno de otra organización
  const des = (org: string, kind: string, a: string | null, b: string | null) =>
    db.query('INSERT INTO finding_dismissals VALUES ($1, md5(random()::text), $2, $3, $4, $5, $6)', [org, kind, a, a ? 'cita' : null, b, b ? 'cita' : null]);
  await des(ORG, 'prosa', C13 < N11 ? C13 : N11, C13 < N11 ? N11 : C13);
  await des(ORG, 'prosa', N10, C12);
  await des(ORG, 'prosa', null, null);
  await des(ORG, 'tabular', null, null);
  await des(OTRA, 'prosa', C13, N11);
}

interface Fila { bloque: string; o1: number; o2: number; texto: string }
async function leer(doc: 'NOR-11' | 'NOR-10' = 'NOR-11'): Promise<Fila[]> {
  const ANCLA = "'NOR-11'::text AS analizado,";
  const base = readFileSync('SQL_CHG_14_la_opcion_C_NOR-11.sql', 'utf8');
  if (base.split(ANCLA).length !== 2) throw new Error('el documento de parametros no está una sola vez');
  const sql = base.replace(ANCLA, `'${doc}'::text AS analizado,`).replaceAll('public.', '');
  const filas = (await db.query<Fila>(sql)).rows;
  if (process.env.VOLCAR_CHG_14) writeFileSync(process.env.VOLCAR_CHG_14 + '.' + doc, filas.map(f => [f.bloque, f.o1, f.o2, f.texto].join(' | ')).join('\n'));
  return filas;
}
const de = (f: Fila[], bloque: string) => f.filter(x => x.bloque === bloque).map(x => x.texto);

describe('las tarjetas de prueba, contadas por el producto', () => {
  it('las longitudes y los solapes que el arnés da por supuestos', () => {
    expect([len(N71), len(N33), len(L1), len(L2), len(S), len(AMA_CORTA), len(CABALLO), len(DE19)]).toEqual([70, 33, 103, 112, 36, 39, 31, 19]);
    const g = agrupar({ discrepancias: guardadas(N11, NOR11()) as never, analizado: TEXTOS[N11], candidatos: new Map(Object.entries(TEXTOS)), nuevoId: () => 'x' });
    expect([g.tarjetas, g.grupos, g.mayor, g.contadores['grupos.sueltas_sin_comparar']]).toEqual([11, 5, 5, 1]);
    // La memoria del producto, con la última pasada como única pasada recordada. Hasta el 11/12 (sin la C) dejaba 10
    // (T11 es T4). Con la C construida (11/12) deja 8, las mismas que la consulta «CON C»; el producto se queda con el mayor
    // número de distintas (corrección del 11/12) y la consulta va en el orden de la lista, así que T4 y T11 se funden aquí
    // con T5, no con T2.
    const r = recordar({ nuevas: [], memoria: [{ creado: '2026-12-10T19:39:00Z', discrepancias: guardadas(N11, NOR11()) }], documento: N11,
      analizado: TEXTOS[N11], candidatos: new Map([[C13, TEXTOS[C13]], [C12, TEXTOS[C12]]]), ahora: 'x' });
    expect(r.discrepancies.map(d => d.topic)).toEqual(['Plazo', 'Lugar, largo', 'Amarillo', 'Lugar, Dentavia', 'Negación', 'A caballo', 'De 19', 'El quinto']);
  });

  // Desde el 11/12 la C es la regla del producto (`esElMismo`), y la de «hoy» de la consulta —el 40 % con la cita mínima
  // de 40, o iguales— se escribe aquí, que es lo que la consulta sigue contando como «HOY».
  it('la regla C del producto junta lo que dice la cabecera del arnés, y la de antes no', () => {
    const p = guardadas(N11, NOR11());
    const apar = (q: PosicionDeLaCita | undefined) => (q?.estado === 'ubicada' ? q.apariciones : []);
    const lado = (x: Guardada, y: Guardada, l: 'nuevo' | 'existente', c: 'newDocSays' | 'existingDocSays') =>
      compararLado({ apariciones: apar(x.posicion?.[l]), cita: x[c] ?? '' }, { apariciones: apar(y.posicion?.[l]), cita: y[c] ?? '' });
    const conC = (x: number, y: number) => esElMismo(lado(p[x], p[y], 'nuevo', 'newDocSays'), lado(p[x], p[y], 'existente', 'existingDocSays'));
    const hoy = (x: number, y: number) => {
      const n = lado(p[x], p[y], 'nuevo', 'newDocSays'), e = lado(p[x], p[y], 'existente', 'existingDocSays');
      const cuarenta = (l: LadoComparado) => l.corta >= CITA_MINIMA_DEL_TRAMO && l.porcentaje >= UMBRAL_DEL_TRAMO;
      return (n.igual && e.igual) || (cuarenta(n) && cuarenta(e));
    };
    const pares: string[] = [];
    for (let x = 0; x < p.length; x++) for (let y = x + 1; y < p.length; y++) {
      if (p[x].existingDocumentId === p[y].existingDocumentId && conC(x, y) && !hoy(x, y)) pares.push(`T${x + 1}-T${y + 1}`);
    }
    expect(pares).toEqual(['T2-T4', 'T2-T11', 'T3-T6', 'T4-T5', 'T5-T11']);
  });
});

describe('SQL_CHG_14 en NOR-11', () => {
  it('0 · el titular: lo guardado, la pasada siguiente con la regla de hoy y con C, con y sin orden', async () => {
    await sembrar();
    expect(de(await leer(), '0 · titular')).toEqual([
      'organización leída: ' + ORG + ' · «Mi workspace» · 5 documentos · NOR-11, LA ÚLTIMA PASADA: 10/12/2026 20:39 · 11 tarjetas (1 del juez, 10 recordadas) en 5 problemas guardados',
      'LO GUARDADO, rehecho: 11 tarjetas en 5 problemas (el mayor, 5) · LA PASADA SIGUIENTE, sin nada nuevo del juez · con la regla de hoy: 10 tarjetas'
        + ' · CON C: 8 tarjetas en 5 problemas (el mayor, 3) · con C sin orden (con cierre): 7 tarjetas · pares que C junta y hoy no: 5',
    ]);
  }, 60_000);

  it('1 · cada tarjeta: sus longitudes, su problema, qué le pasa hoy y con C, y con quién casa', async () => {
    await sembrar();
    expect(de(await leer(), '1 · tarjetas')).toEqual([
      'T1 · recordada · analizado 154 · candidato 128 · problema de hoy P1 · HOY: se queda · CON C: se queda · «Plazo»',
      'T2 · recordada · analizado 70 · candidato 103 · problema de hoy P2 · HOY: se queda · CON C: se queda · con C casa con T4, T11 · «Lugar, largo»',
      'T3 · recordada · analizado 98 · candidato 63 · problema de hoy P3 · HOY: se queda · CON C: se queda · con C casa con T6 · «Amarillo»',
      'T4 · recordada · analizado 33 · candidato 36 · problema de hoy P2 · HOY: se queda · CON C: se funde con T2 · con C casa con T2, T5, T11 · «Lugar, corto»',
      'T5 · del juez · analizado 70 · candidato 112 · problema de hoy P2 · HOY: se queda · CON C: se queda · con C casa con T4, T11 · «Lugar, Dentavia»',
      'T6 · recordada · analizado 39 · candidato 63 · problema de hoy P3 · HOY: se queda · CON C: se funde con T3 · con C casa con T3 · «Amarillo, corto»',
      'T7 · recordada · analizado 64 · candidato 63 · problema de hoy P3 · HOY: se queda · CON C: se queda · «Negación»',
      'T8 · recordada · analizado 31 · candidato 36 · problema de hoy P2 · HOY: se queda · CON C: se queda · «A caballo»',
      'T9 · recordada · analizado 19 · candidato 36 · problema de hoy P4 · HOY: se queda · CON C: se queda · «De 19»',
      'T10 · recordada · analizado 302 · candidato 183 · problema de hoy P5 · HOY: se queda · CON C: se queda · «El quinto»',
      'T11 · recordada · analizado 33 · candidato 36 · problema de hoy P2 · HOY: se funde con T4 · CON C: se funde con T2 · con C casa con T2, T4, T5 · «Lugar, corto otra vez»',
    ]);
  }, 60_000);

  it('2 · los pares que C junta y hoy no, con sus cuatro citas y quién se queda', async () => {
    await sembrar();
    const f = de(await leer(), '2 · pares que C junta y hoy no');
    expect(f.map(x => x.split(' · T')[0])).toEqual([
      'T2 ↔ T4 · analizado: comparten 33 de 33 · candidato: comparten 36 de 36 · con C, T4 se funde con T2',
      'T2 ↔ T11 · analizado: comparten 33 de 33 · candidato: comparten 36 de 36 · con C, T11 se funde con T2',
      'T3 ↔ T6 · analizado: comparten 39 de 39 · candidato: comparten 63 de 63 · con C, T6 se funde con T3',
      'T4 ↔ T5 · analizado: comparten 33 de 33 · candidato: comparten 36 de 36 · con C, T5: se queda',
      'T5 ↔ T11 · analizado: comparten 33 de 33 · candidato: comparten 36 de 36 · con C, T11: se funde con T2',
    ]);
    expect(f[0]).toContain(' · T2: analizado «' + N71 + '» ↔ candidato «' + L1 + '» · T4: analizado «' + N33 + '» ↔ candidato «' + S + '»');
  }, 60_000);

  it('3 · los problemas, hoy (todas las guardadas) y con C (las que se quedan)', async () => {
    await sembrar();
    expect(de(await leer(), '3 · problemas')).toEqual([
      'hoy · P1 · 1 tarjetas: T1', 'hoy · P2 · 5 tarjetas: T2, T4, T5, T8, T11', 'hoy · P3 · 3 tarjetas: T3, T6, T7', 'hoy · P4 · 1 tarjetas: T9',
      'hoy · P5 · 1 tarjetas: T10',
      'con C · P1 · 1 tarjetas: T1', 'con C · P2 · 3 tarjetas: T2, T5, T8', 'con C · P3 · 2 tarjetas: T3, T7', 'con C · P4 · 1 tarjetas: T9',
      'con C · P5 · 1 tarjetas: T10',
    ]);
  }, 60_000);

  it('4 y 5 · los descartes y los controles', async () => {
    await sembrar();
    const f = await leer();
    expect(de(f, '4 · descartes')).toEqual([
      'de prosa con citas, de NOR-11: 1 (CLI-13_residuos.docx 1) · de prosa sin citas en la organización (sólo huella; no se sabe de qué documento son): 1',
    ]);
    expect(de(f, '5 · controles').slice(1)).toEqual([
      'documento: NOR-11 1 (uno) · rápidos suyos leídos: 2 (se usa el más reciente) · OK',
      'tarjetas con las dos citas ubicadas en lo guardado: 11 de 11 · OK',
      'textos: huellas distintas del analizado 1 (una) · por candidato 1, 1 (una cada uno) · OK',
      'tarjetas que la memoria no puede recordar (posibles, sin confirmar, sin candidato o sin cita): 0 · OK',
      'LOS GRUPOS DE HOY, REHECHOS AQUÍ, SON LOS GUARDADOS: grupos guardados 5 · rehechos 5 · pares de tarjetas en desacuerdo 0 · tarjetas sin grupo guardado 0 · OK',
      'el [grupos] guardado de esa pasada: sueltas_sin_comparar 1 · memoria: recordados 10, reencontrados 1, nuevos 0 · NO APLICA',
      'citas por longitud (normalizada) · menos de 20: 1 · de 20 a 39: 8 · 40 o más: 13 · NO APLICA',
      'LAS REGLAS SABEN JUNTAR Y SEPARAR · pares comparados 45 · el mismo hoy 1 · el mismo con C 6 · con C y no hoy 5 · en el mismo grupo y distintos con C 7 · NO APLICA',
    ]);
  }, 60_000);

  it('los controles que saltan: una huella distinta, una tarjeta posible y una sin grupo', async () => {
    await sembrar('huella');
    let f = await leer();
    expect(de(f, '5 · controles')[3]).toBe('textos: huellas distintas del analizado 1 (una) · por candidato 1, 2 (una cada uno) · ⚠️⚠️ FALLA');
    expect(de(f, '0 · titular')[1]).toMatch(/^⚠️⚠️ UN CONTROL FALLA/);
    // y los grupos rehechos ya no son los guardados: T5 sale sola, en desacuerdo con las otras cuatro del lugar
    expect(de(f, '5 · controles')[5]).toBe(
      'LOS GRUPOS DE HOY, REHECHOS AQUÍ, SON LOS GUARDADOS: grupos guardados 5 · rehechos 6 · pares de tarjetas en desacuerdo 4 · tarjetas sin grupo guardado 0 · ⚠️⚠️ FALLA');
    // T5 no se compara con nadie: no une T4 y T11 con nada de su lado, y C ya no casa a nadie con ella
    expect(de(f, '1 · tarjetas')[4]).toBe('T5 · del juez · analizado 70 · candidato 112 · problema de hoy P4 · HOY: se queda · CON C: se queda · «Lugar, Dentavia»');
    await sembrar('posible');
    f = await leer();
    expect(de(f, '5 · controles')[4]).toBe('tarjetas que la memoria no puede recordar (posibles, sin confirmar, sin candidato o sin cita): 1 · ⚠️⚠️ FALLA');
    expect(de(f, '1 · tarjetas')[5]).toContain('HOY: la memoria no la recordaría · CON C: la memoria no la recordaría');
    await sembrar('sin_grupo');
    expect(de(await leer(), '5 · controles')[5]).toBe(
      'LOS GRUPOS DE HOY, REHECHOS AQUÍ, SON LOS GUARDADOS: grupos guardados 4 · rehechos 5 · pares de tarjetas en desacuerdo 0 · tarjetas sin grupo guardado 1 · ⚠️⚠️ FALLA');
  }, 60_000);

  it('con dos pertenencias no lee nada, y lo dice', async () => {
    await sembrar('dos');
    const f = await leer();
    expect(de(f, '0 · titular')[0]).toMatch(/^⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN/);
    expect(de(f, '0 · titular')[1]).toBe('⚠️⚠️ UN CONTROL FALLA (bloque 5): LO QUE SIGUE NO ES UN RESULTADO · LO GUARDADO, rehecho: 0 tarjetas en 0 problemas (el mayor, 0)'
      + ' · LA PASADA SIGUIENTE, sin nada nuevo del juez · con la regla de hoy: 0 tarjetas · CON C: 0 tarjetas en 0 problemas (el mayor, 0) · con C sin orden (con cierre): 0 tarjetas · pares que C junta y hoy no: 0');
    expect(de(f, '5 · controles')[1]).toBe('documento: NOR-11 0 (uno) · rápidos suyos leídos: 0 (se usa el más reciente) · ⚠️⚠️ FALLA');
  }, 60_000);
});

describe('SQL_CHG_14 en NOR-10', () => {
  it('todas las citas de 40 o más: C no junta nada, y los grupos no cambian', async () => {
    await sembrar();
    const f = await leer('NOR-10');
    expect(de(f, '0 · titular')[1]).toBe('LO GUARDADO, rehecho: 3 tarjetas en 2 problemas (el mayor, 2) · LA PASADA SIGUIENTE, sin nada nuevo del juez · con la regla de hoy: 3 tarjetas'
      + ' · CON C: 3 tarjetas en 2 problemas (el mayor, 2) · con C sin orden (con cierre): 3 tarjetas · pares que C junta y hoy no: 0');
    expect(de(f, '2 · pares que C junta y hoy no')).toEqual(['ninguno']);
    expect(de(f, '4 · descartes')[0]).toMatch(/^de prosa con citas, de NOR-10: 1 \(CLI-12_manual\.docx 1\)/);
    expect(de(f, '5 · controles').filter(x => x.endsWith('FALLA'))).toEqual([]);
  }, 60_000);

  it('«iguales» es el mismo texto: dos citas distintas de la misma longitud en los dos lados no son la misma', async () => {
    expect(RELLENO_N.map(len)).toEqual([28, 28]);
    expect(RELLENO_E.map(len)).toEqual([28, 28]);
    await sembrar('longitud');
    expect(de(await leer('NOR-10'), '0 · titular')[1]).toBe('LO GUARDADO, rehecho: 5 tarjetas en 4 problemas (el mayor, 2) · LA PASADA SIGUIENTE, sin nada nuevo del juez'
      + ' · con la regla de hoy: 5 tarjetas · CON C: 5 tarjetas en 4 problemas (el mayor, 2) · con C sin orden (con cierre): 5 tarjetas · pares que C junta y hoy no: 0');
  }, 60_000);
});
