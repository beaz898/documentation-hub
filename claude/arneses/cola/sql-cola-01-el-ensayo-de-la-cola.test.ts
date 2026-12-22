import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

/**
 * EL ARNÉS DE SQL_COLA_01 (21/12/2026, commit 3d), en PGlite: el ensayo de la cola, NOR-11 y NOR-10 por la subida del
 * chat. Escenas: lo de antes de subir (bien, y con cada aviso); la entrada duplicada; tres análisis con la cola como se
 * predijeron, con lo traído y la de FIN-01; los mismos en otro orden; una tanda distinta; sin cola y sin requisitos; las
 * contradicciones que bajan; la lectura fallida y lo que no se pudo traer; parejas fuera de régimen y sin plantilla; lo
 * que no es de esta subida no sale (otra organización, con documento, exhaustivo, otro texto); dos pertenencias.
 */
const SQL = readFileSync('SQL_COLA_01_el_ensayo_de_la_cola.sql', 'utf8');
const USUARIO = 'b109fa08-c443-46e0-b5a1-eb8f784a6b26';
const ORG = '1e29fc25-21fb-42d7-82a4-605374fa4003', OTRA = '68bf28c3-8352-4052-8eb4-3a7e31b74b53';
const H11 = '1'.repeat(64), H10 = '0'.repeat(64), HOTRO = 'f'.repeat(64);
const PLANTILLA = '19e651294d5e8f47';

// NOR-110 está para la guarda del dígito: no es NOR-11.
const PREFIJOS = ['NOR-11', 'NOR-10', 'CLI-13', 'CLI-12', 'OPE-17', 'CLI-21', 'CLI-01', 'OPE-18', 'FIN-01', 'RRHH-10',
  'RRHH-09', 'OPE-16', 'RRHH-05', 'OPE-01', 'WEB-01', 'NOR-110'];
const idDe = (prefijo: string) => `d0000000-0000-0000-0000-${String(PREFIJOS.indexOf(prefijo) + 1).padStart(12, '0')}`;
const idAn = (n: number) => `a0000000-0000-0000-0000-${String(n).padStart(12, '0')}`;

const T11 = [['CLI-13', 'CLI-12', 'OPE-17', 'CLI-21', 'CLI-01'], ['OPE-18', 'FIN-01', 'RRHH-10', 'RRHH-09', 'OPE-16'], ['RRHH-05', 'OPE-01']];
const COLA11 = T11.flat();
const COLA10 = ['OPE-18', 'CLI-01', 'NOR-11', 'CLI-12', 'CLI-13', 'OPE-16', 'CLI-21', 'OPE-01', 'OPE-17', 'RRHH-09', 'RRHH-10', 'WEB-01', 'RRHH-05', 'FIN-01'];

let db: PGlite;

async function montar(o: { nube11?: boolean; sinHash10?: boolean; estado11?: string; dosNor11?: boolean; sinWeb01?: boolean } = {}) {
  await db.exec(`
    DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;
    CREATE TABLE public.memberships (user_id uuid, org_id uuid);
    -- documents.org_id es TEXT en producción (SQL_F2S_02 falló el 21/12 por compararlo con un uuid).
    CREATE TABLE public.documents (id uuid PRIMARY KEY, org_id text, name text, analysis_status text, content_hash text,
                                   provider_file_id text);
    CREATE TABLE public.analysis_results (id uuid PRIMARY KEY, org_id uuid, created_at timestamptz, document_id uuid,
                                          analysis_type text, analysis jsonb, pipeline_counters jsonb);
    CREATE TABLE public.comparaciones_de_parejas (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), analysis_result_id uuid NOT NULL,
                                                  org_id uuid, analizado_hash text, candidato_document_id uuid, lectura text,
                                                  estado text, huella_de_la_plantilla text);
    INSERT INTO public.memberships VALUES ('${USUARIO}', '${ORG}');
  `);
  for (const p of PREFIJOS) {
    if (p === 'WEB-01' && o.sinWeb01) continue;
    const hash = p === 'NOR-11' ? H11 : p === 'NOR-10' ? (o.sinHash10 ? null : H10) : null;
    await db.query('INSERT INTO public.documents VALUES ($1, $2, $3, $4, $5, $6)', [
      idDe(p), ORG, `${p} Documento.docx`, p === 'NOR-11' && o.estado11 ? o.estado11 : 'analizado', hash,
      p === 'NOR-11' && o.nube11 ? 'drive-123' : null,
    ]);
  }
  if (o.dosNor11) {
    await db.query('INSERT INTO public.documents VALUES ($1, $2, $3, $4, $5, $6)',
      ['d0000000-0000-0000-0000-000000000099', ORG, 'NOR-11 copia.docx', 'analizado', H11, null]);
  }
  // Un documento de otra organización con el mismo nombre no cuenta.
  await db.query('INSERT INTO public.documents VALUES ($1, $2, $3, $4, $5, $6)',
    ['d0000000-0000-0000-0000-000000000098', OTRA, 'NOR-11 Documento.docx', 'analizado', H11, null]);
}

interface Punto { contra: string; posible?: boolean; deAntes?: boolean; grupo?: string }
const punto = (p: Punto) => ({
  existingDocumentId: idDe(p.contra), existingDocument: `${p.contra} Documento.docx`,
  confidence: p.posible ? 'posible' : 'alta',
  ...(p.deAntes ? { memoria: { encontradaPorElJuez: false } } : p.grupo ? { memoria: { encontradaPorElJuez: true } } : {}),
  ...(p.grupo ? { grupo: { id: p.grupo } } : {}),
});

async function analisis(n: number, o: {
  hora: string; hash?: string; org?: string; documento?: string | null; tipo?: string;
  duplicado?: boolean; cola?: { m: number; comparadas: number; antes: number; tanda: number; fallidas?: number; enParte?: number; sinCandidato?: number; fallo?: boolean };
  ordenDeLaCola?: string[]; puntos?: Punto[]; solapamientos?: number; recomendacion?: string;
  contadores?: Record<string, number>; enLaColumna?: boolean;
  parejas?: Array<{ p: string; estado?: string; lectura?: string; sinPlantilla?: boolean }>;
}) {
  const a: Record<string, unknown> = {
    huellaDelAnalizado: o.hash ?? H11, isDuplicate: o.duplicado ?? false,
    discrepancies: (o.puntos ?? []).map(punto), overlaps: Array.from({ length: o.solapamientos ?? 0 }, () => ({})),
    recommendation: o.recomendacion ?? 'REVISAR',
  };
  if (o.cola) {
    a.cola = { version: 1, tamanoDeLaTanda: 5, conIndicios: o.cola.m, comparadas: o.cola.comparadas, comparadasAntes: o.cola.antes,
      enLaTanda: o.cola.tanda, fallidasEnLaTanda: o.cola.fallidas ?? 0, leidasEnParte: o.cola.enParte ?? 0,
      pendientes: o.cola.m - o.cola.comparadas, sinCandidato: o.cola.sinCandidato ?? 0, lecturaFallida: o.cola.fallo ?? false };
    a.criba = { cola: (o.ordenDeLaCola ?? []).map((p, i) => ({ puesto: i + 1, documentId: idDe(p) })) };
  }
  if (o.contadores && !o.enLaColumna) a.pipelineCounters = o.contadores;
  await db.query('INSERT INTO public.analysis_results VALUES ($1, $2, $3, $4, $5, $6, $7)', [
    idAn(n), o.org ?? ORG, o.hora, o.documento ?? null, o.tipo ?? 'quick', JSON.stringify(a),
    o.contadores && o.enLaColumna ? JSON.stringify(o.contadores) : null,
  ]);
  for (const pa of o.parejas ?? []) {
    await db.query('INSERT INTO public.comparaciones_de_parejas (analysis_result_id, org_id, analizado_hash, candidato_document_id, lectura, estado, huella_de_la_plantilla) VALUES ($1, $2, $3, $4, $5, $6, $7)',
      [idAn(n), o.org ?? ORG, o.hash ?? H11, idDe(pa.p), pa.lectura ?? 'pareja_entera', pa.estado ?? 'leida', pa.sinPlantilla ? null : PLANTILLA]);
  }
}
const traido = (memoria: number, vista = 0, solap = 0) => ({
  'cola.traidas_a_la_memoria': memoria, 'cola.traidas_a_la_vista': vista, 'cola.traidos_solapamientos': solap, 'cola.traidas_menores': 0,
  'cola.traidos_grupos_de_tablas': 0, 'cola.traidas_sin_analisis': 0, 'cola.fallo_al_traer': 0, 'cola.sin_requisitos': 0,
});
const lineas = async () => (await db.query<{ linea: string }>(SQL)).rows.map(r => r.linea);
const CABECERA = 'el ensayo de la cola: NOR-11 y NOR-10, la subida del chat; el más antiguo primero';
const antes = (doc: string, rapidos: number, conCola: number, filas: number) =>
  `${doc} · ANTES: el del corpus se llama «${doc} Documento.docx» (sube el fichero con ESE nombre) · en el corpus · sin original en la nube · con huella · rápidos de la subida del chat con este texto: ${rapidos} (con la cola: ${conCola}) · filas de la tabla con este texto y la plantilla: ${filas}`;
const sinTraer = '   · lo traído: a la memoria 0, a la vista 0, solapamientos 0, menores 0, grupos de tablas 0, sin análisis 0, fallo al traer 0';

beforeAll(async () => { db = new PGlite(); }, 120_000);
afterAll(async () => { await db.close(); });

// 60 s por caso, como los demás arneses: el 22/12/2026 el primero tardó 32,9 s de pared con la suite cargada y 15 s lo
// tumbó; a solas, y en la vuelta siguiente, verde (arquitecto, 22/12, 09:00, punto 3). Un tope de pared mide la máquina.
describe('SQL_COLA_01', () => {
  it('antes de subir: los dos documentos, sin nada todavía', async () => {
    await montar();
    expect(await lineas()).toEqual([
      CABECERA,
      antes('NOR-11', 0, 0, 0),
      'NOR-11 · AL FINAL: N ningún análisis con la cola (predicho 5 → 10 → 12) · contradicciones a la vista — · la de FIN-01: ninguna (predicho: desde el 2)',
      antes('NOR-10', 0, 0, 0),
      'NOR-10 · AL FINAL: N ningún análisis con la cola (predicho 5 → 10 → 14) · contradicciones a la vista — · la de FIN-01: ninguna',
    ]);
  }, 60_000);

  it('la escena entera: la entrada, las tandas, lo traído, los avisos; lo que no es de esta subida no sale', async () => {
    await montar();
    // NOR-11: la entrada, y tres con la cola como se predijeron.
    await analisis(1, { hora: '2026-12-22T09:00:00Z', duplicado: true, recomendacion: 'NO_INDEXAR' });
    await analisis(2, { hora: '2026-12-22T09:05:00Z', cola: { m: 12, comparadas: 5, antes: 0, tanda: 5 }, ordenDeLaCola: COLA11,
      puntos: [{ contra: 'CLI-12', grupo: 'g1' }, { contra: 'CLI-12', grupo: 'g1' }, { contra: 'CLI-13' }, { contra: 'OPE-17', posible: true }],
      solapamientos: 2, recomendacion: 'INDEXAR', contadores: traido(0), parejas: T11[0].map(p => ({ p })) });
    await analisis(3, { hora: '2026-12-22T09:10:00Z', cola: { m: 12, comparadas: 10, antes: 5, tanda: 5 }, ordenDeLaCola: COLA11,
      puntos: [{ contra: 'CLI-12', deAntes: true, grupo: 'g1' }, { contra: 'CLI-12', deAntes: true, grupo: 'g1' }, { contra: 'CLI-13', deAntes: true }, { contra: 'FIN-01' }],
      contadores: traido(3, 0, 2), enLaColumna: true, parejas: T11[1].map(p => ({ p, estado: p === 'RRHH-10' ? 'cortada' : 'leida' })) });
    await analisis(4, { hora: '2026-12-22T09:15:00Z', cola: { m: 12, comparadas: 12, antes: 10, tanda: 2, enParte: 1 }, ordenDeLaCola: COLA11,
      puntos: [{ contra: 'CLI-12', deAntes: true, grupo: 'g1' }, { contra: 'CLI-12', deAntes: true, grupo: 'g1' }, { contra: 'CLI-13', deAntes: true }, { contra: 'FIN-01', deAntes: true }],
      contadores: traido(4), parejas: T11[2].map(p => ({ p })) });
    // Lo que no es de esta subida: otra organización, con documento, exhaustivo, otro texto.
    const fuera = { cola: { m: 1, comparadas: 1, antes: 0, tanda: 1 }, parejas: [{ p: 'CLI-12' }] };
    await analisis(5, { hora: '2026-12-22T09:20:00Z', org: OTRA, ...fuera });
    await analisis(6, { hora: '2026-12-22T09:20:00Z', documento: idDe('NOR-11'), ...fuera });
    await analisis(7, { hora: '2026-12-22T09:20:00Z', tipo: 'exhaustive', ...fuera });
    await analisis(8, { hora: '2026-12-22T09:20:00Z', hash: HOTRO, ...fuera });
    // NOR-10: sin cola, sin requisitos, en otro orden, y una tanda distinta con todos los avisos y bajando.
    await analisis(10, { hora: '2026-12-22T10:00:00Z', hash: H10, contadores: { 'criba.fallo': 0 } });
    await analisis(11, { hora: '2026-12-22T10:01:00Z', hash: H10, contadores: { 'cola.sin_requisitos': 1 } });
    await analisis(12, { hora: '2026-12-22T10:05:00Z', hash: H10, cola: { m: 14, comparadas: 5, antes: 0, tanda: 5 },
      ordenDeLaCola: ['CLI-01', 'OPE-18', 'NOR-11', 'CLI-12', 'CLI-13', ...COLA10.slice(5)],
      puntos: [{ contra: 'NOR-11' }, { contra: 'NOR-11' }], contadores: traido(0), parejas: ['OPE-18', 'CLI-01', 'NOR-11', 'CLI-12', 'CLI-13'].map(p => ({ p })) });
    await analisis(13, { hora: '2026-12-22T10:10:00Z', hash: H10, cola: { m: 14, comparadas: 9, antes: 5, tanda: 5, fallidas: 1, fallo: true }, ordenDeLaCola: COLA10,
      puntos: [{ contra: 'NOR-11', deAntes: true }],
      contadores: { ...traido(1), 'cola.fallo_al_traer': 1, 'cola.traidas_sin_analisis': 2, 'cola.traidas_menores': 1 },
      parejas: [{ p: 'OPE-16' }, { p: 'CLI-21', lectura: 'tijera_vieja' }, { p: 'OPE-01', sinPlantilla: true }, { p: 'WEB-01' }, { p: 'RRHH-09', estado: 'fallida' }, { p: 'RRHH-05' }] });
    expect(await lineas()).toEqual([
      CABECERA,
      // 14: las 12 de esta subida y las 2 del mismo texto por otro camino (con documento, exhaustivo), que la cola
      // también cuenta como comparadas; la de otra organización y la de otro texto, no.
      antes('NOR-11', 4, 3, 14),
      'NOR-11 · 22/12 10:00 · la entrada: duplicado exacto, sin cola (lo esperado en la primera subida; no compara nada)',
      'NOR-11 · 22/12 10:05 · análisis 1 con la cola · comparado a fondo con 5 de 12 (antes 0, en la tanda 5, fallidas 0, leídas en parte 0, sin candidato 0) · tanda: CLI-13, CLI-12, OPE-17, CLI-21, CLI-01 · como se predijo',
      '   · contradicciones a la vista: puntos 3, problemas 2 (puntos de esta tanda 3, de antes 0) · contra: CLI-12 ×2, CLI-13 ×1 · solapamientos: 2 · la síntesis dijo INDEXAR',
      sinTraer,
      'NOR-11 · 22/12 10:10 · análisis 2 con la cola · comparado a fondo con 10 de 12 (antes 5, en la tanda 5, fallidas 0, leídas en parte 0, sin candidato 0) · tanda: OPE-18, FIN-01, RRHH-10 (cortada), RRHH-09, OPE-16 · como se predijo',
      '   · contradicciones a la vista: puntos 4, problemas 3 (puntos de esta tanda 1, de antes 3) · contra: CLI-12 ×2, CLI-13 ×1, FIN-01 ×1 · solapamientos: 0 · la síntesis dijo REVISAR',
      '   · lo traído: a la memoria 3, a la vista 0, solapamientos 2, menores 0, grupos de tablas 0, sin análisis 0, fallo al traer 0',
      'NOR-11 · 22/12 10:15 · análisis 3 con la cola · comparado a fondo con 12 de 12 (antes 10, en la tanda 2, fallidas 0, leídas en parte 1, sin candidato 0) · tanda: RRHH-05, OPE-01 · como se predijo',
      '   · contradicciones a la vista: puntos 4, problemas 3 (puntos de esta tanda 0, de antes 4) · contra: CLI-12 ×2, CLI-13 ×1, FIN-01 ×1 · solapamientos: 0 · la síntesis dijo REVISAR',
      '   · lo traído: a la memoria 4, a la vista 0, solapamientos 0, menores 0, grupos de tablas 0, sin análisis 0, fallo al traer 0',
      'NOR-11 · AL FINAL: N 5 → 10 → 12 (predicho 5 → 10 → 12) · contradicciones a la vista 3 → 4 → 4 · la de FIN-01: desde el análisis 2 (predicho: desde el 2)',
      antes('NOR-10', 4, 2, 10),
      'NOR-10 · 22/12 11:00 · ⚠️ sin cola: ANALYSIS_COLA no estaba a «1» en ese despliegue; corrió el rerank',
      'NOR-10 · 22/12 11:01 · ⚠️ la cola estaba encendida pero SIN REQUISITOS (la criba, ANALYSIS_CRIBA_SOMBRA, o la pareja entera, ANALYSIS_PAREJA_ENTERA): corrió el rerank',
      'NOR-10 · 22/12 11:05 · análisis 1 con la cola · comparado a fondo con 5 de 14 (antes 0, en la tanda 5, fallidas 0, leídas en parte 0, sin candidato 0) · tanda: CLI-01, OPE-18, NOR-11, CLI-12, CLI-13 · los predichos, en otro orden (predicho: OPE-18, CLI-01, NOR-11, CLI-12, CLI-13)',
      '   · contradicciones a la vista: puntos 2, problemas 2 (puntos de esta tanda 2, de antes 0) · contra: NOR-11 ×2 · solapamientos: 0 · la síntesis dijo REVISAR',
      sinTraer,
      'NOR-10 · 22/12 11:10 · análisis 2 con la cola · comparado a fondo con 9 de 14 (antes 5, en la tanda 5, fallidas 1, leídas en parte 0, sin candidato 0) · ⚠️ LA LECTURA DE LO COMPARADO FALLÓ (COLA_FALLO_AL_LEER): nada contó como comparado · tanda: OPE-16, CLI-21, OPE-01, RRHH-09 (fallida), WEB-01, RRHH-05 · ⚠️ distinto (predicho: OPE-16, CLI-21, OPE-01, OPE-17, RRHH-09) · ⚠️ en la tabla hay 6 parejas y la cola dice 5 · ⚠️ parejas fuera de la pareja entera: 1 · ⚠️ parejas sin la huella de la plantilla: 1',
      '   · contradicciones a la vista: puntos 1, problemas 1 (puntos de esta tanda 0, de antes 1) · contra: NOR-11 ×1 · solapamientos: 0 · la síntesis dijo REVISAR',
      '   · lo traído: a la memoria 1, a la vista 0, solapamientos 0, menores 1, grupos de tablas 0, sin análisis 2, fallo al traer 1 · ⚠️ NO SE PUDO TRAER (COLA_FALLO_AL_TRAER) · ⚠️ parejas cuyo análisis no volvió · ⚠️ menores traídas (el rápido no las produce)',
      'NOR-10 · AL FINAL: N 5 → 9 (predicho 5 → 10 → 14) · contradicciones a la vista 2 → 1 · ⚠️ BAJAN en el análisis 2 · la de FIN-01: ninguna',
    ]);
  }, 60_000);

  it('los avisos de antes: en la nube, fuera del corpus, sin huella, dos que casan, un predicho que falta', async () => {
    await montar({ nube11: true, estado11: 'en_revision', sinHash10: true, sinWeb01: true });
    expect(await lineas()).toEqual([
      CABECERA,
      'NOR-11 · ANTES: el del corpus se llama «NOR-11 Documento.docx» (sube el fichero con ESE nombre) · ⚠️ no está en el corpus (estado en_revision) · ⚠️ tiene original en la nube: «Reanalizar» no lo excluiría · con huella · rápidos de la subida del chat con este texto: 0 (con la cola: 0) · filas de la tabla con este texto y la plantilla: 0',
      'NOR-11 · AL FINAL: N ningún análisis con la cola (predicho 5 → 10 → 12) · contradicciones a la vista — · la de FIN-01: ninguna (predicho: desde el 2)',
      'NOR-10 · ANTES: el del corpus se llama «NOR-10 Documento.docx» (sube el fichero con ESE nombre) · en el corpus · sin original en la nube · ⚠️ SIN HUELLA (content_hash): no subas; la subida no saldría como duplicado y se compararía consigo mismo · rápidos de la subida del chat con este texto: 0 (con la cola: 0) · filas de la tabla con este texto y la plantilla: 0',
      '⚠️ el predicho WEB-01 casa con 0 documentos (tiene que ser uno): su línea no se puede comparar',
      'NOR-10 · AL FINAL: N ningún análisis con la cola (predicho 5 → 10 → 14) · contradicciones a la vista — · la de FIN-01: ninguna',
    ]);
    await montar({ dosNor11: true });
    const l = await lineas();
    expect(l[1]).toBe('NOR-11 · ANTES: ⚠️ 2 documentos empiezan por NOR-11: tiene que ser uno');
    expect(l.some(x => x.startsWith('NOR-11 · AL FINAL'))).toBe(false);
    expect(l).toContain('⚠️ el predicho NOR-11 casa con 2 documentos (tiene que ser uno): su línea no se puede comparar');
  }, 60_000);

  it('con dos pertenencias no lee nada', async () => {
    await montar();
    await db.exec(`INSERT INTO public.memberships VALUES ('${USUARIO}', '${OTRA}');`);
    expect(await lineas()).toEqual(['⚠️ el usuario tiene 2 pertenencias (tiene que ser una): no se lee nada']);
  }, 60_000);
});
