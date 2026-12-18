import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { COUNTER_CATALOGUE } from './counters';
import { CONTADORES_DEL_ARBITRO, lineaDelArbitro } from './contadores-del-arbitro';
import { HUELLA_DE_LA_PREGUNTA } from './enunciado-del-arbitro';
import { descartadasParaElArbitro, leerTextosOLanzar } from './descartes-para-el-arbitro';
import { SIN_DESCARTES } from './marcar-descartes-del-rapido';
import { recordar, recordarSinTumbar, type Contradiccion, type PasadaRecordada } from './memoria-de-hallazgos';
import type { LlamarAlArbitro } from './preguntar-al-arbitro';
import type { FinalAnalysis } from './tipos-del-analisis-publicado';

/**
 * EL ÁRBITRO EN `recordarSinTumbar` (fase 2, 14/12/2026): apagado, lo de hoy más `arbitro.encendido: 0`; encendido, sus
 * contadores; si lanza, lo de apagado con `arbitro.fallo: 1`. Y el lector de los descartes, que falla cerrado. Con un
 * árbitro falso: nunca se llama al modelo. Los textos, como en `identidad-con-arbitro.test.ts`.
 */
const PALABRAS = Array.from({ length: 200 }, (_, i) => `voz${String(i).padStart(3, '0')}`);
const TEXTO = PALABRAS.join(' ');
const CLI = 'cli';
const tramo = (desde: number, hasta: number) => PALABRAS.slice(desde, hasta).join(' ');
const tarjeta = (topic: string, desde: number, hasta: number): Contradiccion =>
  ({ topic, newDocSays: tramo(desde, hasta), existingDocSays: tramo(desde, hasta), existingDocument: 'CLI.docx', existingDocumentId: CLI, confirmedBy: 'juicio' });
const pasada = (creado: string, ...discrepancias: Contradiccion[]): PasadaRecordada => ({ creado, discrepancias });
const AHORA = '2026-12-14T17:00:00.000Z';
const ids = () => { let n = 0; return () => `id-${++n}`; };
const X = tarjeta('lugar·x', 0, 10);
const Y = tarjeta('lugar·y', 7, 20);
const Z = tarjeta('lugar·z', 17, 40);
const ventana = () => [pasada('2026-12-14T08:00:00.000Z', ...recordar({ nuevas: [], memoria: [pasada('2026-12-13T08:00:00.000Z', X, Y, Z)], documento: 'nor', analizado: TEXTO, candidatos: new Map([[CLI, TEXTO]]), ahora: AHORA, nuevoId: ids() }).discrepancies)];
const analisis = (d: Contradiccion[]) => ({ discrepancies: d, isDuplicate: false, pipelineCounters: {} }) as unknown as FinalAnalysis;
const juntaTodo: LlamarAlArbitro = async p => JSON.stringify({ G1: [[...p.matchAll(/^\[([A-Z])\] Título/gm)].map(m => m[1])] });
const correr = (arbitro?: Parameters<typeof recordarSinTumbar>[1]['arbitro'], nuevas: Contradiccion[] = [], nuevoId = ids()) =>
  recordarSinTumbar(analisis(nuevas), {
    documento: 'nor', leerMemoria: async () => ventana(), leerCandidatos: async () => new Map([[CLI, TEXTO]]),
    analizado: TEXTO, ahora: AHORA, nuevoId, arbitro,
  });

describe('recordarSinTumbar con y sin árbitro', () => {
  it('apagado: lo de hoy, con `arbitro.encendido: 0` y nada más del árbitro', async () => {
    const r = await correr();
    expect(r.discrepancies).toHaveLength(3);
    const c = r.pipelineCounters!;
    expect(c['arbitro.encendido']).toBe(0);
    expect(Object.keys(c).filter(k => k.startsWith('arbitro.'))).toEqual(['arbitro.encendido']);
    expect(c['memoria.ids_fallo']).toBe(0);
  });

  it('encendido: el lugar en una línea, todos los `arbitro.*` (también a cero), y ningún `memoria.ids_*`', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const r = await correr({ llamar: juntaTodo, descartadas: async ts => ts.map(() => false) });
    expect(r.discrepancies).toHaveLength(1);
    const c = r.pipelineCounters!;
    expect(Object.keys(c).filter(k => k.startsWith('arbitro.')).sort()).toEqual([...CONTADORES_DEL_ARBITRO].sort());
    expect(c).toMatchObject({ 'arbitro.encendido': 1, 'arbitro.fallo': 0, 'arbitro.llamadas': 3, 'arbitro.ids_juntados': 2, 'arbitro.lineas_de_menos': 2, 'arbitro.lineas_de_mas': 0, 'memoria.fallo': 0, 'memoria.recordados': 1 });
    expect(Object.keys(c).filter(k => k.startsWith('memoria.ids_'))).toEqual([]);
    const linea = log.mock.calls.map(x => String(x[0])).find(x => x.startsWith('[arbitro]'))!;
    expect(linea).toContain('llamadas=3');
    expect(linea).not.toContain('voz'); // sin texto del cliente
    log.mockRestore();
  });

  it('encendido y el árbitro lanza: sale lo de apagado, con `arbitro.fallo: 1`, y no lanza', async () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    // La nueva del juez saca un id en lo de apagado (la llamada 1) y otro en lo de encendido (la 2): ésa lanza.
    let n = 0;
    const nuevoId = () => { n += 1; if (n === 2) throw new Error('roto'); return `id-n${n}`; };
    const r = await correr({ llamar: juntaTodo, descartadas: async ts => ts.map(() => false) }, [tarjeta('suelta·s', 150, 160)], nuevoId);
    expect(r.discrepancies).toHaveLength(4);
    expect(r.pipelineCounters).toMatchObject({ 'arbitro.encendido': 1, 'arbitro.fallo': 1, 'memoria.fallo': 0, 'memoria.ids_fallo': 0 });
    expect(Object.keys(r.pipelineCounters!).filter(k => k.startsWith('arbitro.'))).toHaveLength(2);
    aviso.mockRestore();
  });

  it('SQL_CHG_17 lee exactamente los contadores del árbitro y la huella de la pregunta del código', () => {
    const sql = readFileSync('SQL_CHG_17_el_arbitro_NOR-11.sql', 'utf8').replace(/\r\n/g, '\n');
    const lista = sql.slice(sql.indexOf('FROM unnest(ARRAY['), sql.indexOf('WITH ORDINALITY x(k, o)'));
    expect([...lista.matchAll(/'(arbitro\.[a-z0-9_]+)'/g)].map(m => m[1])).toEqual([...CONTADORES_DEL_ARBITRO]);
    expect(sql).toContain(`'${HUELLA_DE_LA_PREGUNTA}'::text AS huella_de_la_pregunta`);
  });

  it('la ruta pasa el árbitro SÓLO con su interruptor, y los descartes con las lecturas que lanzan', () => {
    const ruta = readFileSync('app/api/analyze-v2/route.ts', 'utf8').replace(/\r\n/g, '\n');
    const i = ruta.indexOf('const recordado = await recordarSinTumbar(delPipeline, {');
    const llamada = ruta.slice(i, ruta.indexOf('\n    });', i));
    expect(i).toBeGreaterThan(0);
    expect(llamada).toMatch(/arbitro: interruptorDelArbitro\(\) \? \{\s*llamar: llamarAlModelo,\s*descartadas: descartadasParaElArbitro\(\{/);
    expect(llamada).toContain('leerTextos: ids => leerTextosOLanzar(supabase, orgId, ids),');
    expect(llamada).toContain('leerDescartes: () => leerDescartesConCitas(supabase, orgId),');
    expect(llamada).toContain('documentoEnRevision: descartesDe.documento,');
    expect(llamada).toMatch(/\} : undefined,$/);
  });

  it('los nombres del árbitro están en el catálogo, y la línea del registro no lleva más que cuentas', () => {
    for (const n of CONTADORES_DEL_ARBITRO) expect(COUNTER_CATALOGUE as readonly string[]).toContain(n);
    expect(lineaDelArbitro({ 'arbitro.encendido': 0 })).toBe('[arbitro] apagado');
    expect(lineaDelArbitro({ 'arbitro.encendido': 1, 'arbitro.fallo': 1 })).toBe('[arbitro] fallo=1 (salió lo de apagado)');
  });
});

describe('el lector de los descartes para el árbitro: FALLA CERRADO', () => {
  const lector = (o: Partial<Parameters<typeof descartadasParaElArbitro>[0]> = {}) => descartadasParaElArbitro({
    documentoEnRevision: 'nor', leerDescartes: async () => ({ huellas: new Set(), conCitas: [] }), leerTextos: async () => new Map(), ...o,
  });
  it('sin descartes que leer (`SIN_DESCARTES`, lo que devuelve la lectura de la pantalla si falla), lanza', async () => {
    await expect(lector({ leerDescartes: async () => SIN_DESCARTES })(ventana()[0].discrepancias)).rejects.toThrow('descartes');
  });
  it('si fallan los textos que hacen falta para el tramo, lanza (la pantalla seguiría sin tramo)', async () => {
    const conCitas = [{ huella: 'h', doc_a: 'nor', cita_a: tramo(0, 10), doc_b: CLI, cita_b: tramo(0, 10) }];
    const l = lector({ leerDescartes: async () => ({ huellas: new Set(), conCitas }), leerTextos: async () => { throw new Error('base'); } });
    await expect(l(ventana()[0].discrepancias)).rejects.toThrow('textos');
  });
  it('CONTROL POSITIVO: un descarte guardado con las citas de X la marca por tramo, y sólo a ella', async () => {
    const conCitas = [{ huella: 'h', doc_a: 'nor', cita_a: X.newDocSays, doc_b: CLI, cita_b: X.existingDocSays }];
    const l = lector({ leerDescartes: async () => ({ huellas: new Set(), conCitas }), leerTextos: async () => new Map([[CLI, TEXTO]]), analizado: { id: 'nor', texto: TEXTO } });
    const ts = ventana()[0].discrepancias;
    expect(await l(ts)).toEqual(ts.map(t => t.topic === 'lugar·x'));
  });
  it('D2 DE PUNTA A PUNTA: con X descartada por tramo, encendido no la junta; las tarjetas guardadas sin posición se marcan con la de ahora', async () => {
    const conCitas = [{ huella: 'h', doc_a: 'nor', cita_a: X.newDocSays, doc_b: CLI, cita_b: X.existingDocSays }];
    const sinPosicion = ventana().map(p => ({ ...p, discrepancias: p.discrepancias.map(({ posicion: _p, ...d }) => d as Contradiccion) }));
    const r = await recordarSinTumbar(analisis([]), {
      documento: 'nor', leerMemoria: async () => sinPosicion, leerCandidatos: async () => new Map([[CLI, TEXTO]]), analizado: TEXTO, ahora: AHORA, nuevoId: ids(),
      arbitro: { llamar: juntaTodo, descartadas: lector({ leerDescartes: async () => ({ huellas: new Set(), conCitas }), leerTextos: async () => new Map([[CLI, TEXTO]]), analizado: { id: 'nor', texto: TEXTO } }) },
    });
    expect(r.pipelineCounters).toMatchObject({ 'arbitro.no_junta_por_descarte': 2, 'arbitro.ids_juntados': 1 });
    expect(r.discrepancies.map(d => d.topic).sort()).toEqual(['lugar·x', 'lugar·z']);
  });
  it('la lectura de los textos para el árbitro lanza si la base devuelve error (la de la pantalla devolvería vacío)', async () => {
    const base = { from: () => ({ select: () => ({ eq: () => ({ in: async () => ({ data: null, error: { code: 'XX000' } }) }) }) }) } as unknown as Parameters<typeof leerTextosOLanzar>[0];
    await expect(leerTextosOLanzar(base, 'org', ['a'])).rejects.toThrow('textos XX000');
    const bien = { from: () => ({ select: () => ({ eq: () => ({ in: async () => ({ data: [{ id: 'a', full_text: 'hola' }, { id: 'b', full_text: ' ' }], error: null }) }) }) }) } as unknown as Parameters<typeof leerTextosOLanzar>[0];
    expect([...(await leerTextosOLanzar(bien, 'org', ['a', 'b']))]).toEqual([['a', 'hola']]);
  });
  it('sin descartes en la organización, ninguna descartada (control: el lector sabe decir que no)', async () => {
    expect(await lector()(ventana()[0].discrepancias)).toEqual([false, false, false]);
  });
});
