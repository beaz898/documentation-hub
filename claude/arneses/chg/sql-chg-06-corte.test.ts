import { readFileSync, writeFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * EL ARNÉS DE SQL_CHG_06_el_corte_del_juez.sql (04/12/2026), en PGlite. Cuatro análisis de la organización, con las
 * cuentas a mano en los comentarios:
 *   · A4, 01/12: BIG-01 con CLI-13 (medium, salida 16.000 de 16.000 SIN motivo guardado: cortada por la regla de antes) y
 *     con CLI-12 en Haiku 4.5 (4.096 de 4.096: cortada); dos caídas del rerank;
 *   · A1, 02/12: NOR-10 con CLI-12 (medium, 6.000);
 *   · A2, 03/12: NOR-10 con CLI-12 (medium, 12.000; una fallida http; y una vuelta 2 con 500 y un prompt que rompería la
 *     recta), y una caída del juez por un 529;
 *   · A3, 04/12 17:26 Madrid: la del corte. CLI-12 con high, 16.000 de 16.000, parada max_tokens, SIN tokens en la lectura;
 *     CLI-13 con high, 3.000, end_turn. Caída del juez: «Empty text response from Anthropic».
 * La recta: cada petición del juez con Haiku 5.5 en su primera vuelta lleva prompt = 100 + 2 × caracteres mostrados.
 * Los tamaños: BIG-01 5.000 y BIG-02 4.000, los dos en la bandeja; CLI-13 3.000, NOR-10 1.000 y CLI-12 800, en el
 * corpus. La mayor pareja con el candidato en el corpus es BIG-01 ↔ CLI-13, 8.000 (sin esa guarda sería BIG-01 ↔ BIG-02).
 * Y lo que NO tiene que entrar: otra organización con un juez de high, un documento enorme y una caída.
 */
const USUARIO = 'a9625e93-af2a-4416-a465-5c2fa2a25bdf';
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const OTRA = '99999999-9999-9999-9999-999999999999';
const N10 = '0000000a-0000-0000-0000-000000000000';
const C12 = '0000000c-0000-0000-0000-000000000000';
const C13 = '0000000d-0000-0000-0000-000000000000';
const BIG = '0000000e-0000-0000-0000-000000000000';
const BIG2 = '0000000f-0000-0000-0000-000000000000';
const AJENO = '00000010-0000-0000-0000-000000000000';
const H55 = 'claude-haiku-5-5';
const H45 = 'claude-haiku-4-5-20251001';

interface Fila { bloque: string; o1: number; o2: number; texto: string }
let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`SET TIME ZONE 'UTC';
    CREATE TABLE organizations (id uuid, name text);
    CREATE TABLE memberships (user_id uuid, org_id uuid);
    CREATE TABLE documents (id uuid, org_id text, name text, active_generation int, analysis_status text);
    CREATE TABLE document_chunks (document_id uuid, generation int, chunk_index int, text text);
    CREATE TABLE analysis_results (id uuid DEFAULT gen_random_uuid(), org_id text, created_at timestamptz, analysis_type text,
                                   document_id uuid, document_name text, recommendation text, analysis jsonb);`);
}, 120_000);
afterAll(async () => { await db.close(); });

const juez = (pareja: string, chars: number, salida: number, o: { modelo?: string; max?: number; esfuerzo?: string; parada?: string; vuelta?: number; resultado?: string; prompt?: number } = {}) => ({
  etapa: 'juez', pareja, modelo: o.modelo ?? H55, vuelta: o.vuelta ?? 1, intento: 1, resultado: o.resultado ?? 'ok',
  tokens: { entrada: o.prompt ?? 100 + 2 * chars, salida, escrituraCache: 0, lecturaCache: 0 },
  parametros: { maxTokens: o.max ?? 16000, temperatura: 'sin_enviar', esfuerzo: o.esfuerzo ?? 'medium' },
  ...(o.parada ? { motivoDeParada: o.parada } : {}),
});
// la lectura de la pareja: analizado y candidato, con mostrados = caracteres
const lectura = (doc: string, a: number, c: number, tokens?: number) => ({ documentId: doc, regimen: 'pareja_entera',
  analizado: { caracteres: a, mostrados: a, dejoFuera: false }, candidato: { caracteres: c, mostrados: c, dejoFuera: false },
  ...(tokens !== undefined ? { tokensDeSalida: tokens } : {}) });
const registro = (peticiones: object[]) => ({ peticiones: [{ etapa: 'rerank', modelo: H45, resultado: 'ok' }, ...peticiones], sinEtapa: 0, fueraDelDetalle: null });

async function sembrar(pertenencias = 1, sinCorte = false) {
  await db.exec('DELETE FROM memberships; DELETE FROM organizations; DELETE FROM documents; DELETE FROM document_chunks; DELETE FROM analysis_results;');
  await db.query(`INSERT INTO organizations VALUES ($1, 'Mi workspace'), ($2, 'Ajena')`, [ORG, OTRA]);
  if (pertenencias >= 1) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  if (pertenencias >= 2) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, OTRA]);
  const doc = async (id: string, org: string, nombre: string, estado: string, largos: number[]) => {
    await db.query('INSERT INTO documents VALUES ($1,$2,$3,2,$4)', [id, org, nombre, estado]);
    for (const [i, l] of largos.entries()) await db.query('INSERT INTO document_chunks VALUES ($1,2,$2,$3)', [id, i, 'x'.repeat(l)]);
    await db.query('INSERT INTO document_chunks VALUES ($1,1,0,$2)', [id, 'y'.repeat(9000)]);   // generación vieja: no cuenta
  };
  await doc(N10, ORG, 'NOR-10_protocolo.docx', 'analizado', [600, 400]);
  await doc(C12, ORG, 'CLI-12_manual.docx', 'analizado', [800]);
  await doc(C13, ORG, 'CLI-13_otro.docx', 'analizado', [3000]);
  await doc(BIG, ORG, 'BIG-01_grande.docx', 'en_revision', [2500, 2500]);
  await doc(BIG2, ORG, 'BIG-02_grande.docx', 'en_revision', [4000]);
  await doc(AJENO, OTRA, 'ENORME.docx', 'analizado', [50000]);
  const an = (org: string, cuando: string, nombre: string, recomendacion: string, a: object) =>
    db.query(`INSERT INTO analysis_results (org_id, created_at, analysis_type, document_name, recommendation, analysis) VALUES ($1,$2,'quick',$3,$4,$5)`,
      [org, cuando, nombre, recomendacion, JSON.stringify(a)]);
  await an(ORG, '2026-12-01T10:00:00Z', 'BIG-01_grande.docx', 'REVISAR', {
    lecturaDeLasParejas: [lectura(C13, 500, 500, 16000), lectura(C12, 700, 700, 4096)],
    llamadasAlModelo: registro([juez(C13, 1000, 16000), juez(C12, 1400, 4096, { modelo: H45, max: 4096, esfuerzo: 'sin_enviar', prompt: 99999 })]),
    stageFailures: [{ stage: 'rerank', detail: 'Timeout' }, { stage: 'rerank', detail: 'Timeout' }] });
  await an(ORG, '2026-12-02T10:00:00Z', 'NOR-10_protocolo.docx', 'INDEXAR', {
    lecturaDeLasParejas: [lectura(C12, 1000, 800, 6000)], llamadasAlModelo: registro([juez(C12, 1800, 6000)]) });
  await an(ORG, '2026-12-03T10:00:00Z', 'NOR-10_protocolo.docx', 'REVISAR', {
    lecturaDeLasParejas: [lectura(C12, 2000, 1000, 12500)],
    llamadasAlModelo: registro([juez(C12, 3000, 0, { resultado: 'http' }), juez(C12, 3000, 12000), juez(C12, 3000, 500, { vuelta: 2, prompt: 99999 })]),
    stageFailures: [{ stage: 'judge', detail: 'HTTP 529: overloaded' }] });
  if (!sinCorte) await an(ORG, '2026-12-04T16:26:00Z', 'NOR-10_protocolo.docx', 'REVISAR', {
    summary: 'El análisis NO llegó a completarse: 1 etapa del proceso fallaron (judge).',
    lecturaDeLasParejas: [lectura(C12, 2500, 1500), lectura(C13, 1500, 1500, 3000)],
    llamadasAlModelo: registro([juez(C12, 4000, 16000, { esfuerzo: 'high', parada: 'max_tokens' }), juez(C13, 3000, 3000, { esfuerzo: 'high', parada: 'end_turn' })]),
    stageFailures: [{ stage: 'judge', detail: 'Empty text response from Anthropic' }] });
  // lo que no entra: otra organización, con un juez de high, una salida enorme y una caída
  await an(OTRA, '2026-12-04T16:30:00Z', 'NOR-10_protocolo.docx', 'REVISAR', {
    lecturaDeLasParejas: [lectura(AJENO, 1, 1, 99000)], llamadasAlModelo: registro([juez(AJENO, 1, 99000, { esfuerzo: 'high', max: 99000 })]),
    stageFailures: [{ stage: 'judge', detail: 'Ajena' }] });
}
async function correr(o: { pertenencias?: number; ventana?: number; sinCorte?: boolean } = {}): Promise<Fila[]> {
  await sembrar(o.pertenencias ?? 1, o.sinCorte ?? false);
  const sql = readFileSync('SQL_CHG_06_el_corte_del_juez.sql', 'utf8').replaceAll('public.', '')
    .replace('150000 AS ventana', `${o.ventana ?? 150000} AS ventana`);
  const filas = (await db.query<Fila>(sql)).rows;
  if (process.env.VOLCAR_CHG_06) writeFileSync(process.env.VOLCAR_CHG_06, filas.map(f => [f.bloque, f.o1, f.o2, f.texto].join(' | ')).join('\n'));
  return filas;
}
const de = (f: Fila[], bloque: string) => f.filter(x => x.bloque === bloque).map(x => x.texto);

describe('SQL_CHG_06, el corte del juez', () => {
  it('EL TITULAR: una línea por pregunta', async () => {
    expect(de(await correr(), '0 · titular')).toEqual([
      'organización leída: ' + ORG + ' · «Mi workspace» · 5 documentos',
      '1 · LA PASADA DEL CORTE (esfuerzo «high»): 1 análisis · con fallo de etapa del juez: 1 · mensajes: «Empty text response from Anthropic»',
      // ok: 16.000 y 4.096 (A4), 6.000 (A1), 12.000 y 500 (A2), 16.000 y 3.000 (A3); cortadas: las dos de A4 y la de CLI-12 en A3
      '3 · CUÁNTO ESCRIBE EL JUEZ: 7 respuestas en el registro · salida máxima 16000 · de más de 10000: 3 · CORTADAS por max_tokens: 3 (con esfuerzo distinto de «high»: 2)',
      // 100 + 2 × 8.000
      '4 · LA PAREJA MÁS GRANDE POSIBLE HOY: BIG-01_grande.docx (en_revision, 5000) ↔ CLI-13_otro.docx (3000) · 8000 caracteres en trozos · cabe en la ventana de 150000 · entrada ESTIMADA: 16100 tokens',
    ]);
  }, 60_000);

  it('1 · LA PASADA DEL CORTE: su caída, su resumen, y cada juez con su parada y lo que apuntó la lectura', async () => {
    expect(de(await correr(), '1 · la pasada del corte')).toEqual([
      '04/12/2026 17:26 Madrid · «NOR-10_protocolo.docx» · quick · recomendación REVISAR · fallos de etapa: 1 · resumen: «El análisis NO llegó a completarse: 1 etapa del proceso fallaron (judge).…»',
      'fallo de etapa «judge»: «Empty text response from Anthropic»',
      'juez con «CLI-12_manual.docx» · vuelta 1 · ok · esfuerzo high · salida 16000 de 16000 · parada max_tokens · tokens apuntados en la lectura de la pareja: NO CONSTAN',
      'juez con «CLI-13_otro.docx» · vuelta 1 · ok · esfuerzo high · salida 3000 de 16000 · parada end_turn · tokens apuntados en la lectura de la pareja: 3000',
    ]);
  }, 60_000);

  it('2 · LOS FALLOS DE ETAPA, por etapa y mensaje, sólo de la organización', async () => {
    expect(de(await correr(), '2 · fallos de etapa')).toEqual([
      'análisis leídos: 4 · con algún fallo de etapa: 3',
      'etapa «rerank» · «Timeout» · 2 veces en 1 análisis · del 01/12/2026 al 01/12/2026',
      'etapa «judge» · «Empty text response from Anthropic» · 1 veces en 1 análisis · del 04/12/2026 al 04/12/2026',
      'etapa «judge» · «HTTP 529: overloaded» · 1 veces en 1 análisis · del 03/12/2026 al 03/12/2026',
    ]);
  }, 60_000);

  it('3 · CUÁNTO ESCRIBE EL JUEZ: por grupo con sus percentiles, las mayores, y la lectura de las parejas', async () => {
    expect(de(await correr(), '3 · salida del juez')).toEqual([
      'claude-haiku-4-5-20251001 · esfuerzo sin_enviar · max_tokens 4096 · 1 respuestas, del 01/12/2026 al 01/12/2026 · salida: p50 4096 · p95 4096 · p99 4096 · máxima 4096 · de más de 10000: 0 · cortadas: 1 · con el motivo de parada guardado: 0',
      // [3.000, 16.000]: p50 9.500 · p95 3.000 + 0,95 × 13.000 · p99 3.000 + 0,99 × 13.000
      'claude-haiku-5-5 · esfuerzo high · max_tokens 16000 · 2 respuestas, del 04/12/2026 al 04/12/2026 · salida: p50 9500 · p95 15350 · p99 15870 · máxima 16000 · de más de 10000: 1 · cortadas: 1 · con el motivo de parada guardado: 2',
      // [500, 6.000, 12.000, 16.000]: p50 9.000 · p95 12.000 + 0,85 × 4.000 · p99 12.000 + 0,97 × 4.000
      'claude-haiku-5-5 · esfuerzo medium · max_tokens 16000 · 4 respuestas, del 01/12/2026 al 03/12/2026 · salida: p50 9000 · p95 15400 · p99 15880 · máxima 16000 · de más de 10000: 2 · cortadas: 1 · con el motivo de parada guardado: 0',
      'salida 16000 de 16000 (⚠️ CORTADA) · 01/12/2026 11:00 · quick · «BIG-01_grande.docx» ↔ «CLI-13_otro.docx» · claude-haiku-5-5 · esfuerzo medium · prompt 2100 · parada sin registrar',
      'salida 16000 de 16000 (⚠️ CORTADA) · 04/12/2026 17:26 · quick · «NOR-10_protocolo.docx» ↔ «CLI-12_manual.docx» · claude-haiku-5-5 · esfuerzo high · prompt 8100 · parada max_tokens',
      'salida 12000 de 16000 · 03/12/2026 11:00 · quick · «NOR-10_protocolo.docx» ↔ «CLI-12_manual.docx» · claude-haiku-5-5 · esfuerzo medium · prompt 6100 · parada sin registrar',
      'salida 6000 de 16000 · 02/12/2026 11:00 · quick · «NOR-10_protocolo.docx» ↔ «CLI-12_manual.docx» · claude-haiku-5-5 · esfuerzo medium · prompt 3700 · parada sin registrar',
      'salida 4096 de 4096 (⚠️ CORTADA) · 01/12/2026 11:00 · quick · «BIG-01_grande.docx» ↔ «CLI-12_manual.docx» · claude-haiku-4-5-20251001 · esfuerzo sin_enviar · prompt 99999 · parada sin registrar',
      'salida 3000 de 16000 · 04/12/2026 17:26 · quick · «NOR-10_protocolo.docx» ↔ «CLI-13_otro.docx» · claude-haiku-5-5 · esfuerzo high · prompt 6100 · parada end_turn',
      'salida 500 de 16000 · 03/12/2026 11:00 · quick · «NOR-10_protocolo.docx» ↔ «CLI-12_manual.docx» · claude-haiku-5-5 · esfuerzo medium · prompt 99999 · parada sin registrar',
      // 16.000, 4.096, 6.000, 12.500 y 3.000: la de CLI-12 en A3 no tiene
      'en lecturaDeLasParejas (desde el 19/10, también lo que no está en el registro): 5 parejas con tokensDeSalida · máxima 16000 · de más de 10000: 2',
    ]);
  }, 60_000);

  it('4 · LOS TAMAÑOS, de la generación activa y sólo de la organización', async () => {
    expect(de(await correr(), '4 · tamaños')).toEqual([
      'BIG-01_grande.docx · en_revision · 5000 caracteres en trozos',
      'BIG-02_grande.docx · en_revision · 4000 caracteres en trozos',
      'CLI-13_otro.docx · analizado · 3000 caracteres en trozos',
      'NOR-10_protocolo.docx · analizado · 1000 caracteres en trozos',
      'CLI-12_manual.docx · analizado · 800 caracteres en trozos',
    ]);
  }, 60_000);

  it('5 · LOS CONTROLES: la medida de referencia contra la última lectura entera, y la recta sin la vuelta 2 ni Haiku 4.5', async () => {
    const c = de(await correr(), '5 · controles');
    expect(c[0]).toMatch(/^reloj de la base: \d\d\/\d\d\/\d{4} \d\d:\d\d Madrid$/);
    expect(c.slice(1)).toEqual([
      'análisis con un juez de esfuerzo «high»: 1 · OK',
      // trozos 1.000 + 800; la última lectura entera, la de A3: 2.500 + 1.500
      'la medida de la pareja de referencia (NOR-10 ↔ CLI-12): en trozos 1800 · montada por el juez la última vez que la leyó entera 4000 · los trozos son el 45 % de lo montado',
      // 1.000 (A4), 1.800 (A1), 3.000 (A2), 4.000 y 3.000 (A3)
      'la recta de la entrada (Haiku 5.5, primera vuelta): 5 peticiones, de 1000 a 4000 caracteres · tokens = 100 + 2.0000 × caracteres · r² 1.000 · OK',
    ]);
  }, 60_000);

  it('LAS OTRAS RAMAS: la pareja que no cabe en la ventana, sin la pasada del corte, y sin organización', async () => {
    // con una ventana de 6.000 la pareja de 8.000 no cabe: el juez leería 6.000 → 100 + 2 × 6.000
    expect(de(await correr({ ventana: 6000 }), '0 · titular')[3]).toBe('4 · LA PAREJA MÁS GRANDE POSIBLE HOY: BIG-01_grande.docx (en_revision, 5000) ↔ CLI-13_otro.docx (3000) · 8000 caracteres en trozos · NO CABE en la ventana de 6000: el juez leería como mucho la ventana · entrada ESTIMADA: 12100 tokens');
    const s = await correr({ sinCorte: true });
    expect(de(s, '5 · controles')[1]).toBe('análisis con un juez de esfuerzo «high»: 0 · ⚠️⚠️ FALLA: no se encuentra la pasada del corte');
    expect(de(s, '0 · titular')[1]).toBe('1 · LA PASADA DEL CORTE (esfuerzo «high»): 0 análisis · con fallo de etapa del juez: 0 · mensajes: ninguno');
    const dos = await correr({ pertenencias: 2 });
    expect(dos[0].texto).toBe('⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario ' + USUARIO + ' tiene 2 pertenencias y tiene que tener UNA. TODO LO QUE SIGUE ESTÁ LEYENDO NADA: NO ES UN RESULTADO.');
    const f = await correr({ pertenencias: 0 });
    expect(f[0].texto).toBe('⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario ' + USUARIO + ' tiene 0 pertenencias y tiene que tener UNA. TODO LO QUE SIGUE ESTÁ LEYENDO NADA: NO ES UN RESULTADO.');
    expect(f.every(x => typeof x.texto === 'string' && x.texto.length > 0)).toBe(true);
    expect(de(f, '0 · titular')[2]).toBe('3 · CUÁNTO ESCRIBE EL JUEZ: 0 respuestas en el registro · salida máxima — · de más de 10000: 0 · CORTADAS por max_tokens: 0 (con esfuerzo distinto de «high»: 0)');
    expect(de(f, '5 · controles')[3]).toBe('la recta de la entrada (Haiku 5.5, primera vuelta): 0 peticiones · ⚠️ SIN RECTA: menos de 3 peticiones');
  }, 60_000);
});
