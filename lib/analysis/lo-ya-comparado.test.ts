import { readFileSync } from 'node:fs';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { extractSegments, joinSegments, stripSegmentationMarkers } from '@/lib/chunking';
import type { DondeSeComparo } from './cola-de-parejas';
import { leerMemoriaPorHuella, recordarSinTumbar, type Contradiccion, type PasadaRecordada } from './memoria-de-hallazgos';
import {
  juntarLasPasadas, juntarLoTraido, leerLosAnalisis, separarLoTraido, sinLaMemoria, traerLoComparado, type AnalisisGuardado,
} from './lo-ya-comparado';
import type { FinalAnalysis } from './tipos-del-analisis-publicado';
import type { GrupoDeTablas } from './types';

/**
 * LO YA COMPARADO NO SE PIERDE (21/12/2026, commit 3c). Las piezas puras con objetos sintéticos; la memoria, con las
 * citas literales de NOR-10 y CLI-12 del corpus (las de `memoria-de-hallazgos.test.ts`), porque «la misma tarjeta» la
 * decide la memoria con su regla sobre los textos de verdad.
 */
afterEach(() => { vi.restoreAllMocks(); });

const donde = (analisis: string, estado: 'leida' | 'cortada' = 'leida'): DondeSeComparo => ({ estado, analisis, creado: '2026-12-21T09:00:00Z' });
const c = (cand: string, topic: string, extra: Partial<Contradiccion> = {}): Contradiccion => ({
  topic, newDocSays: `n ${topic}`, existingDocSays: `e ${topic}`, existingDocument: `${cand}.docx`, existingDocumentId: cand, confirmedBy: 'juicio', ...extra,
});
const sol = (cand: string, description: string): FinalAnalysis['overlaps'][number] =>
  ({ existingDocument: `${cand}.docx`, existingDocumentId: cand, description, severity: 'media', overlapPercent: 40 });
const menor = (cand: string, topic: string) => ({ topic, newDocSays: 'n', existingDocSays: 'e', existingDocument: `${cand}.docx`, existingDocumentId: cand });
const tabla = (cand: string, groupId: string) => ({ groupId, documentoExistenteId: cand }) as unknown as GrupoDeTablas;
const guardado = (id: string, o: Partial<AnalisisGuardado> = {}): AnalisisGuardado =>
  ({ id, creado: '2026-12-20T10:00:00.000Z', discrepancias: [], solapamientos: [], menores: [], tablas: [], ...o });

describe('separarLoTraido (pura): de cada análisis, lo de SUS candidatos comparados', () => {
  it('reparte: lo recordable a la memoria; tablas, «posibles», solapamientos, menores y grupos, a la vista', () => {
    const fila = c('x', 'fila de tabla', { origen: 'diff_tabular', confirmedBy: 'estructura', memoria: { encontradaPorElJuez: true, desde: '2026-12-19T00:00:00.000Z' } });
    const posible = c('x', 'posible', { confidence: 'posible' });
    const g = guardado('A1', {
      discrepancias: [c('x', 'prosa'), fila, posible, c('t', 'de la tanda de entonces, no comparada antes')],
      solapamientos: [sol('x', 'sx'), sol('t', 'st')], menores: [menor('x', 'mx'), menor('t', 'mt')], tablas: [tabla('x', 'gx'), tabla('t', 'gt')],
    });
    const { traido, contadores } = separarLoTraido([g], new Map([['x', donde('A1')]]));
    expect(traido.pasadas).toEqual([{ id: 'A1', creado: '2026-12-20T10:00:00.000Z', discrepancias: [c('x', 'prosa')] }]);
    expect(traido.aLaVista.discrepancies.map(d => [d.topic, d.memoria])).toEqual([
      ['fila de tabla', { encontradaPorElJuez: false, desde: '2026-12-19T00:00:00.000Z' }],
      ['posible', { encontradaPorElJuez: false, desde: '2026-12-20T10:00:00.000Z' }],
    ]);
    expect(traido.aLaVista.overlaps.map(o => o.description)).toEqual(['sx']);
    expect(traido.aLaVista.minorInconsistencies.map(m => m.topic)).toEqual(['mx']);
    expect(traido.aLaVista.tableDiffs.map(t => t.groupId)).toEqual(['gx']);
    expect(contadores).toEqual({
      'cola.traidas_a_la_memoria': 1, 'cola.traidas_a_la_vista': 2, 'cola.traidos_solapamientos': 1, 'cola.traidas_menores': 1,
      'cola.traidos_grupos_de_tablas': 1, 'cola.traidas_sin_analisis': 0, 'cola.fallo_al_traer': 0,
    });
  });

  it('cada candidato, de SU análisis: lo de x en el análisis de y no se trae', () => {
    const g1 = guardado('A1', { discrepancias: [c('x', 'x en A1'), c('y', 'y en A1')] });
    const g2 = guardado('A2', { discrepancias: [c('x', 'x en A2'), c('y', 'y en A2')] });
    const { traido } = separarLoTraido([g1, g2], new Map([['x', donde('A1')], ['y', donde('A2')]]));
    expect(traido.pasadas.flatMap(p => p.discrepancias.map(d => d.topic))).toEqual(['x en A1', 'y en A2']);
  });

  it('dos candidatos del mismo análisis, una pasada; el análisis repetido en la lectura, una vez', () => {
    const g = guardado('A1', { discrepancias: [c('x', 'x'), c('y', 'y')] });
    const { traido } = separarLoTraido([g, g], new Map([['x', donde('A1')], ['y', donde('A1', 'cortada')]]));
    expect(traido.pasadas).toHaveLength(1);
    expect(traido.pasadas[0].discrepancias.map(d => d.topic)).toEqual(['x', 'y']);
  });

  it('lo que no lleva el id del candidato no se trae; un análisis que no llegó se cuenta por candidato', () => {
    const sinId = { ...c('x', 'sin id'), existingDocumentId: undefined };
    const { traido, contadores } = separarLoTraido([guardado('A1', { discrepancias: [sinId] })],
      new Map([['x', donde('A1')], ['y', donde('B')], ['z', donde('B')]]));
    expect(traido.pasadas).toEqual([]);
    expect(traido.aLaVista.discrepancies).toEqual([]);
    expect(contadores['cola.traidas_sin_analisis']).toBe(2);
  });

  it('un análisis que no se pidió no aporta nada', () => {
    expect(separarLoTraido([guardado('OTRO', { discrepancias: [c('x', 'x')] })], new Map([['x', donde('A1')]])).traido.pasadas).toEqual([]);
  });
});

describe('juntarLoTraido, juntarLasPasadas y sinLaMemoria (puras)', () => {
  const base = { discrepancies: [c('t', 'de hoy')], overlaps: [sol('t', 'de hoy')], isDuplicate: false } as unknown as FinalAnalysis;
  it('lo traído va detrás de lo de esta pasada; sin menores ni tablas, no aparecen los campos', () => {
    const a = juntarLoTraido(base, { discrepancies: [c('x', 'traída')], overlaps: [sol('x', 'traído')], minorInconsistencies: [], tableDiffs: [] });
    expect(a.discrepancies.map(d => d.topic)).toEqual(['de hoy', 'traída']);
    expect(a.overlaps.map(o => o.description)).toEqual(['de hoy', 'traído']);
    expect('minorInconsistencies' in a).toBe(false);
    expect('tableDiffs' in a).toBe(false);
    const b = juntarLoTraido({ ...base, minorInconsistencies: [menor('t', 'm0')] }, { discrepancies: [], overlaps: [], minorInconsistencies: [menor('x', 'm1')], tableDiffs: [tabla('x', 'g')] });
    expect(b.minorInconsistencies!.map(m => m.topic)).toEqual(['m0', 'm1']);
    expect(b.tableDiffs!.map(t => t.groupId)).toEqual(['g']);
  });
  it('las pasadas: un análisis que ya está en la ventana no entra dos veces (gana el de la ventana); el orden, de la más reciente', () => {
    const p = (id: string | undefined, creado: string, topic: string): PasadaRecordada => ({ id, creado, discrepancias: [c('x', topic)] });
    const ventana = [p('A3', '2026-12-21T10:00:00.000Z', 'ventana A3'), p('A1', '2026-12-19T10:00:00.000Z', 'ventana A1')];
    const r = juntarLasPasadas(ventana, [p('A1', '2026-12-19T10:00:00.000Z', 'traída A1'), p('A2', '2026-12-20T10:00:00.000Z', 'traída A2'), p('A0', '2026-12-01T10:00:00.000Z', 'traída A0')]);
    expect(r.map(x => x.discrepancias[0].topic)).toEqual(['ventana A3', 'traída A2', 'ventana A1', 'traída A0']);
    expect(juntarLasPasadas(ventana, [])).toEqual(ventana);
  });
  it('sin la memoria: con su marca y sin repetir la misma cita', () => {
    const r = sinLaMemoria([{ creado: '2026-12-20T10:00:00.000Z', discrepancias: [c('x', 'a'), c('x', 'a')] }, { creado: '2026-12-19T10:00:00.000Z', discrepancias: [c('y', 'b')] }]);
    expect(r.map(d => [d.topic, d.memoria])).toEqual([
      ['a', { encontradaPorElJuez: false, desde: '2026-12-20T10:00:00.000Z' }], ['b', { encontradaPorElJuez: false, desde: '2026-12-19T10:00:00.000Z' }],
    ]);
  });
});

/** Lo justo de Supabase para `analysis_results`: guarda los filtros y responde al final de la cadena. */
function base(o: { data: unknown[] | 'error'; fin: 'in' | 'limit' }) {
  const filtros: Array<[string, unknown]> = [];
  const respuesta = () => Promise.resolve(o.data === 'error' ? { data: null, error: { code: '57014' } } : { data: o.data, error: null });
  const q: Record<string, (...a: unknown[]) => unknown> = {};
  for (const m of ['select', 'eq', 'is', 'in', 'order', 'limit']) {
    q[m] = (...a: unknown[]) => { filtros.push([m, a]); return m === o.fin ? respuesta() : q; };
  }
  return { cliente: { from: (t: string) => { filtros.push(['from', t]); return q; } } as unknown as SupabaseClient, filtros };
}

describe('las lecturas', () => {
  it('leerLosAnalisis: de la organización, por id, con las cuatro listas; un error LANZA', async () => {
    const s = base({ data: [{ id: 'A1', created_at: '2026-12-20T10:00:00+00:00', discrepancias: [c('x', 'a')], solapamientos: null, menores: null, tablas: null }], fin: 'in' });
    const r = await leerLosAnalisis(s.cliente, 'org', ['A1']);
    expect(r).toEqual([guardado('A1', { discrepancias: [c('x', 'a')] })]);
    expect(s.filtros).toEqual([
      ['from', 'analysis_results'],
      ['select', ['id, created_at, discrepancias:analysis->discrepancies, solapamientos:analysis->overlaps, menores:analysis->minorInconsistencies, tablas:analysis->tableDiffs']],
      ['eq', ['org_id', 'org']], ['in', ['id', ['A1']]],
    ]);
    await expect(leerLosAnalisis(base({ data: 'error', fin: 'in' }).cliente, 'org', ['A1'])).rejects.toThrow('código 57014');
  });

  it('traerLoComparado: sin nada que traer no lee; si la lectura falla no lanza, no trae nada y lo cuenta', async () => {
    const s = base({ data: [], fin: 'in' });
    const vacio = await traerLoComparado({ supabase: s.cliente, orgId: 'org', traerDe: new Map() });
    expect(s.filtros).toEqual([]);
    expect(vacio.contadores['cola.fallo_al_traer']).toBe(0);
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await traerLoComparado({ supabase: base({ data: 'error', fin: 'in' }).cliente, orgId: 'org', traerDe: new Map([['x', donde('A1')], ['y', donde('A1')]]) });
    expect(r.traido.pasadas).toEqual([]);
    expect(r.contadores).toMatchObject({ 'cola.fallo_al_traer': 1, 'cola.traidas_a_la_memoria': 0, 'cola.traidas_sin_analisis': 0 });
    expect(String(error.mock.calls[0][0])).toContain('codigo=COLA_FALLO_AL_TRAER');
    expect(String(error.mock.calls[0][0])).toContain('error=LecturaDeLoComparadoFallida');
  });

  it('traerLoComparado: pide cada análisis una vez', async () => {
    const s = base({ data: [{ id: 'A1', created_at: '2026-12-20T10:00:00Z', discrepancias: [c('x', 'a'), c('y', 'b')] }], fin: 'in' });
    const r = await traerLoComparado({ supabase: s.cliente, orgId: 'org', traerDe: new Map([['x', donde('A1')], ['y', donde('A1')]]) });
    expect(s.filtros).toContainEqual(['in', ['id', ['A1']]]);
    expect(r.contadores['cola.traidas_a_la_memoria']).toBe(2);
  });

  it('leerMemoriaPorHuella: rápidos de la organización SIN documento con esa huella, los más recientes, con tope; un error LANZA', async () => {
    const s = base({ data: [{ id: 'A1', created_at: '2026-12-20T10:00:00Z', discrepancias: [c('x', 'a')] }], fin: 'limit' });
    const r = await leerMemoriaPorHuella(s.cliente, 'org', 'h'.repeat(64));
    expect(r).toEqual([{ id: 'A1', creado: '2026-12-20T10:00:00.000Z', discrepancias: [c('x', 'a')] }]);
    expect(s.filtros).toEqual([
      ['from', 'analysis_results'], ['select', ['id, created_at, discrepancias:analysis->discrepancies']],
      ['eq', ['org_id', 'org']], ['is', ['document_id', null]], ['eq', ['analysis->>huellaDelAnalizado', 'h'.repeat(64)]],
      ['eq', ['analysis_type', 'quick']], ['order', ['created_at', { ascending: false }]], ['limit', [50]],
    ]);
    await expect(leerMemoriaPorHuella(base({ data: 'error', fin: 'limit' }).cliente, 'org', 'h')).rejects.toThrow('código 57014');
  });
});

describe('con la memoria: una identidad (citas literales de NOR-10 y CLI-12)', () => {
  const CLI = 'cli-12';
  let NOR = '';
  let CLI_TXT = '';
  beforeAll(async () => {
    const texto = async (nombre: string) => stripSegmentationMarkers(joinSegments(await extractSegments(readFileSync(`corpus-pruebas/${nombre}`), nombre)));
    NOR = await texto('NOR-10_protocolo-esterilizacion-instrumental.docx');
    CLI_TXT = await texto('CLI-12_manual-calidad-clinica.docx');
  }, 60_000);
  const contra = (topic: string, n: string, e: string, extra: Partial<Contradiccion> = {}): Contradiccion =>
    ({ topic, newDocSays: n, existingDocSays: e, existingDocument: 'CLI-12_manual-calidad-clinica.docx', existingDocumentId: CLI, confirmedBy: 'juicio', ...extra });
  const C1 = contra('Responsable último',
    'El responsable último del cumplimiento de este protocolo en cada centro es el Director Clínico de la clínica correspondiente.',
    'El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico.');
  const C3 = contra('Periodicidad del control biológico',
    'El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora, mediante indicador biológico',
    'El control biológico del autoclave se realiza con periodicidad mensual, el primer día laborable de cada mes, mediante indicador biológico');
  const C12 = contra('Objetivo del indicador', 'con un objetivo interno de red del 98 % o superior', 'con un objetivo interno de red del 100 %');
  const T0 = '2026-12-01T10:00:00.000Z';
  const T1 = '2026-12-02T10:00:00.000Z';
  const AHORA = '2026-12-21T12:00:00.000Z';
  const analisis = (d: Contradiccion[], extra: Partial<FinalAnalysis> = {}) =>
    ({ discrepancies: d, isDuplicate: false, pipelineCounters: {}, ...extra }) as unknown as FinalAnalysis;
  const comun = () => ({ leerMemoria: async () => [] as PasadaRecordada[], leerCandidatos: async () => new Map([[CLI, CLI_TXT]]), ahora: AHORA, analizado: NOR, nuevoId: () => 'id-nuevo' });

  it('la misma tarjeta en la ventana y traída de otro análisis: sale una vez, con el id que ya tenía', async () => {
    const conId = { ...C1, hallazgo: { id: 'h1', alias: [], por: 'reglas' as const } };
    const a = await recordarSinTumbar(analisis([C12]), {
      ...comun(), documento: 'nor-10', leerMemoria: async () => [{ id: 'A2', creado: T1, discrepancias: [conId] }],
      traidas: [{ id: 'A0', creado: T0, discrepancias: [conId] }],
    });
    expect(a.discrepancies.map(d => [d.topic, d.hallazgo?.id, d.memoria?.encontradaPorElJuez])).toEqual([
      ['Responsable último', 'h1', false], ['Objetivo del indicador', 'id-nuevo', true],
    ]);
  });

  it('traída de un análisis fuera de la ventana: la memoria la recuerda con su id y su fecha, y no la da por encontrada', async () => {
    const C3conId = { ...C3, hallazgo: { id: 'h3', alias: [], por: 'reglas' as const } };
    const a = await recordarSinTumbar(analisis([]), {
      ...comun(), documento: 'nor-10', leerMemoria: async () => [{ id: 'A2', creado: T1, discrepancias: [C1] }],
      traidas: [{ id: 'A0', creado: T0, discrepancias: [C3conId] }],
    });
    const c3 = a.discrepancies.find(d => d.topic === C3.topic);
    expect(c3?.hallazgo?.id).toBe('h3');
    expect(c3?.memoria).toEqual({ encontradaPorElJuez: false, desde: T0 });
    expect(a.discrepancies).toHaveLength(2);
    expect(a.pipelineCounters).toMatchObject({ 'memoria.recordados': 2, 'memoria.fallo': 0 });
  });

  it('sin documento, por la huella: lee por la huella y recuerda', async () => {
    const leidas: string[] = [];
    const a = await recordarSinTumbar(analisis([C12]), {
      ...comun(), documento: null, porHuella: { huella: 'hh', leer: async h => { leidas.push(h); return [{ id: 'A1', creado: T1, discrepancias: [C1] }]; } },
    });
    expect(leidas).toEqual(['hh']);
    expect(a.discrepancies.map(d => d.topic)).toEqual(['Responsable último', 'Objetivo del indicador']);
    expect(a.pipelineCounters).toMatchObject({ 'memoria.recordados': 1, 'memoria.fallo': 0 });
  });

  it('con documento, la memoria es la del documento aunque llegue una huella', async () => {
    const leidas: string[] = [];
    await recordarSinTumbar(analisis([C12]), {
      ...comun(), documento: 'nor-10', leerMemoria: async d => { leidas.push(`doc:${d}`); return []; },
      porHuella: { huella: 'hh', leer: async h => { leidas.push(`huella:${h}`); return []; } },
    });
    expect(leidas).toEqual(['doc:nor-10']);
  });

  it('sin documento ni huella, la memoria no corre (como antes), y lo traído sale igual, sin contadores de memoria', async () => {
    const a0 = analisis([C12]);
    expect(await recordarSinTumbar(a0, { ...comun(), documento: null })).toBe(a0);
    const a = await recordarSinTumbar(analisis([C12]), { ...comun(), documento: null, traidas: [{ id: 'A0', creado: T0, discrepancias: [C1] }] });
    expect(a.discrepancies.map(d => [d.topic, d.memoria?.encontradaPorElJuez])).toEqual([['Objetivo del indicador', undefined], ['Responsable último', false]]);
    expect(a.pipelineCounters).toEqual({});
  });

  it('si la memoria falla, lo traído sale igual; con un duplicado, nada', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const roto = async (): Promise<never> => { throw new Error('x'); };
    const a = await recordarSinTumbar(analisis([C12]), { ...comun(), documento: 'nor-10', leerMemoria: roto, traidas: [{ id: 'A0', creado: T0, discrepancias: [C1] }] });
    expect(a.discrepancies.map(d => d.topic)).toEqual(['Objetivo del indicador', 'Responsable último']);
    expect(a.pipelineCounters).toEqual({ 'memoria.fallo': 1 });
    const dup = analisis([], { isDuplicate: true });
    expect(await recordarSinTumbar(dup, { ...comun(), documento: 'nor-10', traidas: [{ id: 'A0', creado: T0, discrepancias: [C1] }] })).toBe(dup);
  });
});

describe('el cableado (se lee el código)', () => {
  const p = readFileSync('lib/analysis/pipeline.ts', 'utf8').replace(/\r\n/g, '\n');
  const ruta = readFileSync('app/api/analyze-v2/route.ts', 'utf8').replace(/\r\n/g, '\n');
  it('el pipeline trae una vez, con la cola decidida y antes del juez, y se lo da a la ruta', () => {
    expect(p.split('await traerLoComparado(').length - 1).toBe(1);
    const si = p.indexOf('  if (decisionDeLaCola) {'), trae = p.indexOf('await traerLoComparado('), sino = p.indexOf('  } else {\n  const delRerank');
    expect(trae).toBeGreaterThan(si);
    expect(trae).toBeLessThan(sino);
    expect(p).toContain('traerDe: decisionDeLaCola.traerDe });\n    Object.assign(counters, traido.contadores);\n    input.alTraerLoComparado?.(traido.traido);');
  });
  it('la ruta: la memoria por huella sólo con la cola y sin documento; lo traído a la memoria y lo demás antes de los grupos', () => {
    expect(ruta).toContain('alTraerLoComparado: t => { loTraido = t; },');
    expect(ruta).toContain('const huellaDeLaCola = delPipeline.cola && !documentoPropietario ? delPipeline.huellaDelAnalizado : undefined;');
    expect(ruta).toContain('porHuella: huellaDeLaCola ? { huella: huellaDeLaCola, leer: h => leerMemoriaPorHuella(supabase, orgId, h) } : undefined,\n      traidas: loTraido.pasadas,');
    expect(ruta).toContain('const analysis = await agruparSinTumbar(juntarLoTraido(recordado, loTraido.aLaVista), {');
    expect(ruta.indexOf('juntarLoTraido(recordado')).toBeLessThan(ruta.indexOf('const marcado = await marcarSinTumbar('));
  });
});
