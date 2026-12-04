import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * EL ARNÉS DE SQL_CHG_04_coste_del_juez.sql (02/12/2026), en PGlite. Tres pasadas de NOR-10 → CLI-12 con la misma
 * huella, con las cuentas hechas a mano en cada comentario (USD por millón, de la cabecera de la consulta):
 *   · pasada 1: el juez de CLI-12 (40.000 de entrada, 4.000 de salida → 0,006) y el de CLI-13 (0,003), y el rerank y la
 *     síntesis en Haiku 4.5 (0,0015 y 0,003);
 *   · pasada 2: el juez de CLI-12 en tres peticiones —una fallida con ceros, la buena (0,0055) y la repetición por JSON
 *     con 1.000 de caché leída (0,00561)— y el rerank (0,0015);
 *   · pasada 3: el juez de CLI-12 con 95.000 de entrada y 15.000 de caché leída: el prompt ENTERO, 110.000, cae en el
 *     TRAMO DE MÁS DE 100.000 (0,5, 0,05 y 2,5: 0,06075), y el verificador en Haiku 4.5 (0,0045).
 * Y lo que NO tiene que entrar: otra huella, otra organización y CLI-120 (guarda del dígito). Dos variantes rompen un
 * control cada una: un modelo sin precio y un registro con peticiones fuera del detalle.
 * 04/12: el esfuerzo y la parada. Con la misma huella, una pasada de 'high' cortada por max_tokens (después de las tres)
 * y una sin registro; la pasada 2 dice end_turn en sus respuestas y nada en la fallida, que no cuenta.
 */
const USUARIO = 'a9625e93-af2a-4416-a465-5c2fa2a25bdf';
const ORG = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const OTRA = '99999999-9999-9999-9999-999999999999';
const N10 = '0000000a-0000-0000-0000-000000000000';
const C12 = '0000000c-0000-0000-0000-000000000000';
const C13 = '0000000d-0000-0000-0000-000000000000';
const C120 = '0000000f-0000-0000-0000-000000000000';
const H = '5734d0b9869a11a4';
const H55 = 'claude-haiku-5-5';
const H45 = 'claude-haiku-4-5-20251001';

interface Fila { bloque: string; o1: number; o2: number; texto: string }
let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`SET TIME ZONE 'UTC';
    CREATE TABLE organizations (id uuid, name text);
    CREATE TABLE memberships (user_id uuid, org_id uuid);
    CREATE TABLE documents (id uuid, org_id text, name text);
    CREATE TABLE analysis_results (id uuid DEFAULT gen_random_uuid(), org_id text, created_at timestamptz, analysis_type text,
                                   document_id uuid, document_name text, analysis jsonb);`);
}, 120_000);
afterAll(async () => { await db.close(); });

type Variante = 'base' | 'sin_tarifa' | 'fuera';
const peticion = (etapa: string, modelo: string, entrada: number, salida: number, o: { pareja?: string; vuelta?: number; resultado?: string; lectura?: number; esfuerzo?: string; parada?: string } = {}) => ({
  etapa, modelo, ...(o.pareja ? { pareja: o.pareja } : {}), vuelta: o.vuelta ?? 1, intento: 1, resultado: o.resultado ?? 'ok',
  tokens: { entrada, salida, escrituraCache: 0, lecturaCache: o.lectura ?? 0 },
  parametros: etapa === 'juez' ? { maxTokens: 16000, temperatura: 'sin_enviar', esfuerzo: o.esfuerzo ?? 'medium' } : { maxTokens: 2048, temperatura: 0.1, esfuerzo: 'sin_enviar' },
  ...(o.parada ? { motivoDeParada: o.parada } : {}),
});
const lectura = (cand: string, huella: string, salida: number) => ({ documentId: cand, regimen: 'pareja_entera', huellaDelPrompt: huella, tokensDeSalida: salida });

async function sembrar(pertenencias = 1, variante: Variante = 'base') {
  await db.exec('DELETE FROM memberships; DELETE FROM organizations; DELETE FROM documents; DELETE FROM analysis_results;');
  await db.query(`INSERT INTO organizations VALUES ($1, 'Mi workspace'), ($2, 'Ajena')`, [ORG, OTRA]);
  if (pertenencias >= 1) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, ORG]);
  if (pertenencias >= 2) await db.query('INSERT INTO memberships VALUES ($1, $2)', [USUARIO, OTRA]);
  await db.query(`INSERT INTO documents VALUES ($1,$5,'NOR-10_protocolo.docx'), ($2,$5,'CLI-12_manual.docx'),
                  ($3,$5,'CLI-13_residuos.docx'), ($4,$5,'CLI-120_otro.docx')`, [N10, C12, C13, C120, ORG]);
  const an = (org: string, cuando: string, a: object) =>
    db.query(`INSERT INTO analysis_results (org_id, created_at, analysis_type, document_id, document_name, analysis)
              VALUES ($1,$2,'quick',$3,'NOR-10_protocolo.docx',$4)`, [org, cuando, N10, JSON.stringify(a)]);
  await an(ORG, '2026-12-02T10:27:00Z', {
    lecturaDeLasParejas: [lectura(C13, 'otra', 2000), lectura(C12, H, 4000)],   // CLI-13 primero: el control cruzado tiene que buscar la pareja
    llamadasAlModelo: { peticiones: [
      peticion('rerank', H45, 1000, 100),
      peticion('juez', H55, 40000, 4000, { pareja: C12 }),
      peticion('juez', H55, 20000, 2000, { pareja: C13 }),
      peticion('sintesis', H45, 2000, 200),
      ...(variante === 'sin_tarifa' ? [peticion('verificador', 'claude-misterio-9', 100, 10)] : []),
    ], sinEtapa: 0, fueraDelDetalle: variante === 'fuera' ? { peticiones: 3, tokens: { entrada: 1, salida: 1, escrituraCache: 0, lecturaCache: 0 }, latenciaMs: 1, esperaMs: 0 } : null } });
  await an(ORG, '2026-12-02T10:36:00Z', {
    lecturaDeLasParejas: [lectura(C12, H, 6000)],
    llamadasAlModelo: { peticiones: [
      peticion('rerank', H45, 1000, 100),
      peticion('juez', H55, 0, 0, { pareja: C12, resultado: 'http' }),
      peticion('juez', H55, 40000, 3000, { pareja: C12, parada: 'end_turn' }),
      peticion('juez', H55, 41000, 3000, { pareja: C12, vuelta: 2, lectura: 1000, parada: 'end_turn' }),
    ], sinEtapa: 0, fueraDelDetalle: null } });
  await an(ORG, '2026-12-02T10:50:00Z', {
    lecturaDeLasParejas: [lectura(C12, H, 5000)],
    llamadasAlModelo: { peticiones: [
      peticion('juez', H55, 95000, 5000, { pareja: C12, lectura: 15000 }),   // 95.000 + 15.000 de caché: el tramo va por el prompt entero
      peticion('verificador', H45, 3000, 300),
    ], sinEtapa: 0, fueraDelDetalle: null } });
  // lo que no entra: cada una sumaría un juez de 1 USD
  const caro = (huella: string) => ({ lecturaDeLasParejas: [lectura(C12, huella, 1)],
    llamadasAlModelo: { peticiones: [peticion('juez', H55, 2000000, 0, { pareja: C12 })], sinEtapa: 0, fueraDelDetalle: null } });
  await an(ORG, '2026-12-02T10:40:00Z', caro('otra000000000000'));
  await an(OTRA, '2026-12-02T10:41:00Z', caro(H));
  // 04/12: la misma huella con 'high', cortada (54.000 · 0,10 + 16.000 · 0,50 = 13.400 por millón), y otra sin registro
  await an(ORG, '2026-12-02T11:05:00Z', { lecturaDeLasParejas: [lectura(C12, H, 16000)],
    llamadasAlModelo: { peticiones: [peticion('juez', H55, 54000, 16000, { pareja: C12, esfuerzo: 'high', parada: 'max_tokens' })], sinEtapa: 0, fueraDelDetalle: null } });
  await an(ORG, '2026-12-02T10:45:00Z', { lecturaDeLasParejas: [lectura(C12, H, 1)] });
}
async function correr(opciones: { pertenencias?: number; esperado?: number; variante?: Variante; esfuerzo?: string } = {}): Promise<Fila[]> {
  await sembrar(opciones.pertenencias ?? 1, opciones.variante ?? 'base');
  const sql = readFileSync('SQL_CHG_04_coste_del_juez.sql', 'utf8').replaceAll('public.', '')
    .replace('9 AS esperado', `${opciones.esperado ?? 3} AS esperado`).replace("'medium'::text AS esfuerzo", `'${opciones.esfuerzo ?? 'medium'}'::text AS esfuerzo`);
  return (await db.query<Fila>(sql)).rows;
}
const de = (f: Fila[], bloque: string) => f.filter(x => x.bloque === bloque).map(x => x.texto);
const LEE = 'LO QUE SE LEE: el juez con esfuerzo «medium» · 3 pasadas, del 02/12/2026 11:27 al 02/12/2026 11:50 Madrid'
  + ' · con la misma huella quedan fuera 1 de otro esfuerzo (high) y 1 sin el esfuerzo en el registro';

describe('SQL_CHG_04, lo que cuesta hoy una pasada del juez', () => {
  it('LOS CONTROLES, en verde con los datos buenos', async () => {
    const c = de(await correr(), '0 · controles');
    expect(c[0]).toBe('organización leída: ' + ORG + ' · «Mi workspace» · 4 documentos · ' + LEE);
    expect(c[1]).toMatch(/^reloj de la base: \d\d\/\d\d\/\d{4} \d\d:\d\d Madrid$/);
    expect(c.slice(2)).toEqual([
      'pasadas leídas: 3 · esperadas: 3 · OK · documentos CLI-12: 1 · OK',
      'pasadas con peticiones FUERA DEL DETALLE (más de 200; sus tokens no se suman aquí): 0 · OK',
      'peticiones de un modelo SIN PRECIO en la tabla: 0 · OK',
      'la salida del juez de la pareja, por dos caminos (registro por llamada / lecturaDeLasParejas): coincide en 3 de 3 · OK',
    ]);
  }, 60_000);

  it('EL JUEZ DE LA PAREJA, PASADA A PASADA: las repeticiones y la fallida suman, y el tramo de más de 100.000 cambia el precio', async () => {
    expect(de(await correr(), '1 · juez de la pareja')).toEqual([
      'pasada 1 · 02/12 11:27:00 · claude-haiku-5-5 · temperatura / esfuerzo: sin_enviar / medium · peticiones 1 · entrada 40000 · salida 4000 (parada: sin registrar) · caché escrita 0 · caché leída 0 · prompt mayor 40000 · USD 0.006000',
      // 0 + (40.000·0,10 + 3.000·0,50) + (41.000·0,10 + 3.000·0,50 + 1.000·0,01) = 5.500 + 5.610, por millón
      'pasada 2 · 02/12 11:36:00 · claude-haiku-5-5 · temperatura / esfuerzo: sin_enviar / medium · peticiones 3 (1 repetición por JSON) (1 fallida) · entrada 81000 · salida 6000 (parada: end_turn) · caché escrita 0 · caché leída 1000 · prompt mayor 42000 · USD 0.011110',
      // 95.000·0,50 + 15.000·0,05 + 5.000·2,50 = 60.750, por millón: la entrada sola no pasa de 100.000, el prompt sí
      'pasada 3 · 02/12 11:50:00 · claude-haiku-5-5 · temperatura / esfuerzo: sin_enviar / medium · peticiones 1 · entrada 95000 · salida 5000 (parada: sin registrar) · caché escrita 0 · caché leída 15000 · prompt mayor 110000 (⚠️ TRAMO DE MÁS DE 100.000) · USD 0.060750',
    ]);
  }, 60_000);

  it('EL RESUMEN: la casilla ×1, el juez entero, el análisis entero y cada etapa', async () => {
    expect(de(await correr(), '2 · resumen')).toEqual([
      // media (0,006 + 0,01111 + 0,06075) / 3; salida 7.500 de 21.600 + 7.500 + 160 = 29.260 en la tarifa baja
      'JUEZ DE LA PAREJA (la casilla ×1 del cuadro) · USD por pasada: mínimo 0.006000 · mediana 0.011110 · media 0.025953 · máximo 0.060750 · tokens medios: entrada 72000 · salida 5000 (de 4000 a 6000) · caché leída 5333 · la salida es el 26 % del coste (con la tarifa de hasta 100.000)',
      // juez (0,009 + 0,01111 + 0,06075) / 3; análisis (0,0135 + 0,01261 + 0,06525) / 3
      'JUEZ ENTERO (todas las parejas, 1–2 por pasada) · USD medio por pasada 0.026953 · ANÁLISIS ENTERO · USD medio por pasada 0.030453 · el juez de la pareja es el 85 % del análisis, y el juez entero el 89 %',
      'etapa juez · claude-haiku-5-5 · 6 peticiones en 3 pasadas · USD medio por pasada 0.026953',
      'etapa verificador · claude-haiku-4-5-20251001 · 1 peticiones en 3 pasadas · USD medio por pasada 0.001500',
      'etapa rerank · claude-haiku-4-5-20251001 · 2 peticiones en 3 pasadas · USD medio por pasada 0.001000',
      'etapa sintesis · claude-haiku-4-5-20251001 · 1 peticiones en 3 pasadas · USD medio por pasada 0.001000',
    ]);
  }, 60_000);

  it('UN MODELO SIN PRECIO y UN REGISTRO CON PETICIONES FUERA DEL DETALLE hacen saltar su control, y nadie se queda en cero callado', async () => {
    const s = await correr({ variante: 'sin_tarifa' });
    expect(de(s, '0 · controles')[4]).toBe('peticiones de un modelo SIN PRECIO en la tabla: 1 (claude-misterio-9) · ⚠️⚠️ FALLA: esas no suman y el coste se queda corto');
    expect(de(s, '2 · resumen')).toContain('etapa verificador · claude-misterio-9 · 1 peticiones en 3 pasadas · USD medio por pasada SIN PRECIO');
    const f = await correr({ variante: 'fuera' });
    expect(de(f, '0 · controles')[3]).toBe('pasadas con peticiones FUERA DEL DETALLE (más de 200; sus tokens no se suman aquí): 1 · ⚠️⚠️ FALLA: los totales se quedan cortos');
  }, 60_000);

  it('EL ESFUERZO Y LA PARADA (04/12): con «high» lee SÓLO la suya, y un corte por max_tokens se grita', async () => {
    const f = await correr({ esfuerzo: 'high', esperado: 1 });
    expect(de(f, '0 · controles')[0]).toBe('organización leída: ' + ORG + ' · «Mi workspace» · 4 documentos · LO QUE SE LEE: el juez con esfuerzo «high» · 1 pasada, del 02/12/2026 12:05 al 02/12/2026 12:05 Madrid'
      + ' · con la misma huella quedan fuera 3 de otro esfuerzo (medium) y 1 sin el esfuerzo en el registro');
    expect(de(f, '0 · controles')[2]).toBe('pasadas leídas: 1 · esperadas: 1 · OK · documentos CLI-12: 1 · OK');
    expect(de(f, '1 · juez de la pareja')).toEqual([
      'pasada 1 · 02/12 12:05:00 · claude-haiku-5-5 · temperatura / esfuerzo: sin_enviar / high · peticiones 1 · entrada 54000 · salida 16000 (parada: max_tokens · ⚠️⚠️ CORTADA: la salida llegó a max_tokens) · caché escrita 0 · caché leída 0 · prompt mayor 54000 · USD 0.013400',
    ]);
  }, 60_000);

  it('LAS PASADAS QUE FALTAN y LA ORGANIZACIÓN SIN RESOLVER lo dicen', async () => {
    expect(de(await correr({ esperado: 9 }), '0 · controles')[2]).toBe('pasadas leídas: 3 · esperadas: 9 · ⚠️⚠️ FALLA · documentos CLI-12: 1 · OK');
    const g = await correr({ pertenencias: 2 });
    expect(g[0].texto).toBe('⚠️⚠️ NO SE HA PODIDO RESOLVER LA ORGANIZACIÓN: el usuario ' + USUARIO + ' tiene 2 pertenencias y tiene que tener UNA. TODO LO QUE SIGUE ESTÁ LEYENDO NADA: NO ES UN RESULTADO.'
      + ' · LO QUE SE LEE: el juez con esfuerzo «medium» · 0 pasadas · con la misma huella quedan fuera 0 de otro esfuerzo y 0 sin el esfuerzo en el registro');
    expect(de(g, '0 · controles')[2]).toBe('pasadas leídas: 0 · esperadas: 3 · ⚠️⚠️ FALLA · documentos CLI-12: 0 · ⚠️⚠️ FALLA (tiene que ser uno)');
  }, 60_000);
});
