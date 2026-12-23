import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  candidatosDeLaTanda, cerrarLaCola, comparadasDeHoy, decidirLaTanda, esLaMismaVersion, INTERRUPTOR_DE_LA_COLA,
  interruptorDeLaCola, laColaDeLaPasada, ordenPorMejorParecido, prepararLaCola, TAMANO_DE_LA_TANDA, type FilaComparada,
} from './cola-de-parejas';
import { CONTADORES_DE_LA_COLA } from './contadores-de-la-cola';
import { separarLoTraido } from './lo-ya-comparado';
import { huellaDelTexto, TABLA_DE_LAS_PAREJAS } from './comparaciones-de-parejas';
import { mergeCounters } from './counters';
import { huellaDeLaPlantilla, INTERRUPTOR_PAREJA_ENTERA } from './judge';
import type { CandidateDocument } from './types';

/**
 * LA COLA (21/12/2026, commit 3b): la tanda son los primeros de la cola de la criba sin comparar con este texto y este
 * juez; lo comparado se lee de `comparaciones_de_parejas`. Supabase, simulado con lo justo.
 */
const H = (c: string) => c.repeat(64);
const fila = (id: string, o: Partial<FilaComparada> = {}): FilaComparada =>
  ({ candidato_document_id: id, candidato_hash: H(id[0]), candidato_generacion: null, estado: 'leida', analysis_result_id: `an-${id}`, created_at: '2026-12-21T09:00:00Z', ...o });
/** Dónde se comparó, para los mapas de las pruebas puras. */
const en = (estado: 'leida' | 'cortada', analisis = 'an', creado = '2026-12-21T09:00:00Z') => ({ estado, analisis, creado });
const cand = (id: string): CandidateDocument => ({
  documentId: id, documentName: `${id}.docx`, source: 'manual', maxScore: 0.9,
  fragments: [{ text: `texto de ${id}`, documentId: id, documentName: `${id}.docx`, source: 'manual', score: 0.9, chunkIndex: 0 }],
});

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); });

describe('la versión del candidato: con content_hash, por la huella; sin él, por la generación', () => {
  it.each([
    ['misma huella', fila('a'), { hash: H('a'), generacion: 3 }, true],
    ['otra huella', fila('a'), { hash: H('b'), generacion: 3 }, false],
    ['sin huella hoy, la fila con huella', fila('a'), { hash: null, generacion: 3 }, false],
    ['sin huella, misma generación', fila('a', { candidato_hash: null, candidato_generacion: 3 }), { hash: null, generacion: 3 }, true],
    ['sin huella, otra generación', fila('a', { candidato_hash: null, candidato_generacion: 2 }), { hash: null, generacion: 3 }, false],
    ['sin huella y sin generación en la fila (de antes)', fila('a', { candidato_hash: null }), { hash: null, generacion: null }, false],
    ['el candidato no está (borrado)', fila('a'), undefined, false],
  ] as const)('%s', (_n, f, v, esperado) => {
    expect(esLaMismaVersion(f, v)).toBe(esperado);
  });

  it('comparadasDeHoy: la leída gana a la cortada en cualquier orden; la de otra versión no cuenta', () => {
    const v = new Map([['a', { hash: H('a'), generacion: 1 }], ['b', { hash: H('b'), generacion: 1 }], ['c', { hash: H('c'), generacion: 1 }]]);
    const r = comparadasDeHoy([fila('a', { estado: 'cortada', analysis_result_id: 'a1' }), fila('a', { analysis_result_id: 'a2' }),
      fila('b', { analysis_result_id: 'b1' }), fila('b', { estado: 'cortada', analysis_result_id: 'b2' }),
      fila('c', { estado: 'cortada', analysis_result_id: 'c1' }), fila('d')], v);
    expect([...r].map(([id, d]) => [id, d.estado, d.analisis])).toEqual([['a', 'leida', 'a2'], ['b', 'leida', 'b1'], ['c', 'cortada', 'c1']]);
  });

  it('comparadasDeHoy (3c): con el mismo estado, dónde se comparó es la fila más reciente, en cualquier orden', () => {
    const v = new Map([['a', { hash: H('a'), generacion: 1 }]]);
    const vieja = fila('a', { analysis_result_id: 'viejo', created_at: '2026-12-20T10:00:00Z' });
    const nueva = fila('a', { analysis_result_id: 'nuevo', created_at: '2026-12-21T10:00:00Z' });
    expect(comparadasDeHoy([vieja, nueva], v).get('a')).toEqual({ estado: 'leida', analisis: 'nuevo', creado: '2026-12-21T10:00:00Z' });
    expect(comparadasDeHoy([nueva, vieja], v).get('a')?.analisis).toBe('nuevo');
    // La leída gana aunque la cortada sea más reciente.
    const cortadaNueva = fila('a', { estado: 'cortada', analysis_result_id: 'cortada', created_at: '2026-12-22T10:00:00Z' });
    expect(comparadasDeHoy([vieja, cortadaNueva], v).get('a')?.analisis).toBe('viejo');
  });
});

describe('decidirLaTanda (pura)', () => {
  const orden = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  it('los primeros sin comparar con candidato, hasta el tamaño; cuenta lo de antes y lo que no se puede comparar', () => {
    const d = decidirLaTanda({
      orden: [...orden, 'a'], disponibles: new Set(['a', 'b', 'c', 'e', 'f', 'g', 'h']),
      comparadas: new Map([['b', en('leida', 'an-b')], ['c', en('cortada', 'an-c')], ['z', en('leida', 'fuera')]]), tamano: 3, lecturaFallida: false,
    });
    expect(d).toEqual({
      tanda: ['a', 'e', 'f'], conIndicios: 8, comparadasAntes: 2, leidasEnParteAntes: 1, sinCandidato: 1, lecturaFallida: false,
      // 3c: de dónde se traen las comparadas de la cola; una comparada que no está en la cola (z) no se trae.
      traerDe: new Map([['b', en('leida', 'an-b')], ['c', en('cortada', 'an-c')]]),
    });
  });
  it('un documento repetido en el orden entra una vez', () => {
    const d = decidirLaTanda({ orden: ['a', 'a', 'b'], disponibles: new Set(['a', 'b']), comparadas: new Map(), tamano: 5, lecturaFallida: false });
    expect(d.tanda).toEqual(['a', 'b']);
    expect(d.conIndicios).toBe(2);
  });
  it('todo comparado: tanda vacía', () => {
    const d = decidirLaTanda({ orden: ['a', 'b'], disponibles: new Set(['a', 'b']), comparadas: new Map([['a', en('leida')], ['b', en('leida')]]), tamano: 5, lecturaFallida: false });
    expect(d.tanda).toEqual([]);
    expect(d.comparadasAntes).toBe(2);
  });
  it('el tamaño de hoy es 5, y el orden de hoy es el de la criba tal cual', () => {
    expect(TAMANO_DE_LA_TANDA).toBe(5);
    expect(ordenPorMejorParecido([{ documentId: 'z' }, { documentId: 'a' }])).toEqual(['z', 'a']);
  });
});

describe('cerrarLaCola (pura): N de M, las leídas en parte y los contadores', () => {
  const d = { tanda: ['a', 'b', 'c', 'd'], conIndicios: 12, comparadasAntes: 5, leidasEnParteAntes: 1, sinCandidato: 1, lecturaFallida: false, traerDe: new Map() };
  it('cuenta la tanda: leída y cortada son comparadas; fallida o sin estado, no', () => {
    const r = cerrarLaCola(d, new Map([['a', 'leida'], ['b', 'cortada'], ['c', 'fallida']]));
    expect(r.campo).toEqual({
      version: 1, tamanoDeLaTanda: 5, conIndicios: 12, comparadas: 7, leidasEnParte: 2, comparadasAntes: 5, enLaTanda: 4,
      fallidasEnLaTanda: 2, pendientes: 5, sinCandidato: 1, lecturaFallida: false,
    });
    expect(r.contadores).toEqual({
      'cola.en_la_tanda': 4, 'cola.fallidas_en_la_tanda': 2, 'cola.comparadas_antes': 5, 'cola.leidas_en_parte': 2,
      'cola.pendientes': 5, 'cola.sin_candidato': 1, 'cola.fallo_al_leer': 0, 'cola.sin_requisitos': 0,
    });
  });
  it('con la lectura fallida, lo dice', () => {
    expect(cerrarLaCola({ ...d, lecturaFallida: true }, new Map()).contadores['cola.fallo_al_leer']).toBe(1);
  });
  it('los contadores están todos en el catálogo y viajan', () => {
    const todos = Object.fromEntries(CONTADORES_DE_LA_COLA.map(k => [k, 1]));
    expect(mergeCounters(todos)).toEqual(todos);
    // Los de cerrar la cola y los de lo traído (3c) son, juntos, el catálogo entero.
    const juntos = { ...cerrarLaCola(d, new Map()).contadores, ...separarLoTraido([], new Map()).contadores };
    expect(Object.keys(juntos).sort()).toEqual([...CONTADORES_DE_LA_COLA].sort());
  });
});

it('candidatosDeLaTanda: en el orden de la tanda, con sus fragmentos, sin valoración', () => {
  const r = candidatosDeLaTanda(['c', 'x', 'a'], [cand('a'), cand('b'), cand('c')]);
  expect(r.map(c => [c.documentId, c.rerankConfidence, c.rerankReason])).toEqual([['c', 'sin_declarar', 'Cola: 1.º de la tanda'], ['a', 'sin_declarar', 'Cola: 3.º de la tanda']]);
  expect(r[0].fragments).toEqual(cand('c').fragments);
});

/** Lo justo de Supabase: la tabla de parejas con sus filtros, y `documents`. */
function supabase(o: { filas: FilaComparada[] | 'error'; versiones: Array<{ id: string; content_hash: string | null; active_generation: number }> | 'error' }) {
  const filtros: Array<[string, string, unknown]> = [];
  const columnas: Array<[string, string]> = [];
  const cadena = (tabla: string) => {
    const q = {
      select: (c: string) => { columnas.push([tabla, c]); return q; },
      eq: (c: string, v: unknown) => { filtros.push([tabla, `eq:${c}`, v]); return q; },
      in: (c: string, v: unknown) => {
        filtros.push([tabla, `in:${c}`, v]);
        if (tabla === 'documents') {
          return Promise.resolve(o.versiones === 'error' ? { data: null, error: { message: 'red' } }
            : { data: o.versiones.filter(f => (v as string[]).includes(f.id)), error: null });
        }
        return c === 'lectura' ? Promise.resolve(o.filas === 'error' ? { data: null, error: { code: '42703' } } : { data: o.filas, error: null }) : q;
      },
    };
    return q;
  };
  return { cliente: { from: cadena } as unknown as SupabaseClient, filtros, columnas };
}

describe('prepararLaCola: lee lo comparado de este texto con este juez', () => {
  const cola = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(documentId => ({ documentId }));
  const candidatos = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(cand);
  const versiones = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(id => ({ id, content_hash: H(id), active_generation: 1 }));
  const args = (cliente: SupabaseClient) => ({ supabase: cliente, orgId: 'org', textoDelAnalizado: 'texto', cola, candidatos, modelo: 'm', plantilla: 'p' });

  it('bien: filtra por organización, texto, modelo, plantilla, estado y régimen; salta lo comparado', async () => {
    const s = supabase({ filas: [fila('a'), fila('c', { estado: 'cortada' }), fila('d', { candidato_hash: H('x') })], versiones });
    const d = await prepararLaCola(args(s.cliente));
    expect(d).toEqual({
      tanda: ['b', 'd', 'e', 'f', 'g'], conIndicios: 7, comparadasAntes: 2, leidasEnParteAntes: 1, sinCandidato: 0, lecturaFallida: false,
      traerDe: new Map([['a', en('leida', 'an-a')], ['c', en('cortada', 'an-c')]]),
    });
    expect(s.filtros.filter(f => f[0] === TABLA_DE_LAS_PAREJAS)).toEqual([
      [TABLA_DE_LAS_PAREJAS, 'eq:org_id', 'org'], [TABLA_DE_LAS_PAREJAS, 'eq:analizado_hash', huellaDelTexto('texto')],
      [TABLA_DE_LAS_PAREJAS, 'eq:modelo_del_juez', 'm'], [TABLA_DE_LAS_PAREJAS, 'eq:huella_de_la_plantilla', 'p'],
      [TABLA_DE_LAS_PAREJAS, 'in:estado', ['leida', 'cortada']], [TABLA_DE_LAS_PAREJAS, 'in:lectura', ['pareja_entera', 'corte_honesto']],
    ]);
    expect(s.filtros.filter(f => f[0] === 'documents')).toEqual([['documents', 'eq:org_id', 'org'], ['documents', 'in:id', ['a', 'b', 'c', 'd', 'e', 'f', 'g']]]);
    // 3c: de cada fila, también dónde y cuándo se comparó.
    expect(s.columnas).toContainEqual([TABLA_DE_LAS_PAREJAS, 'candidato_document_id, candidato_hash, candidato_generacion, estado, analysis_result_id, created_at']);
  });

  it.each([['la tabla', { filas: 'error' as const, versiones }], ['las versiones', { filas: [fila('a')], versiones: 'error' as const }]])(
    'si falla %s, nada cuenta como comparado: la primera tanda otra vez, y lo dice', async (_n, o) => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      const d = await prepararLaCola(args(supabase(o).cliente));
      expect(d.tanda).toEqual(['a', 'b', 'c', 'd', 'e']);
      expect(d.lecturaFallida).toBe(true);
      expect(String(error.mock.calls[0][0])).toContain('codigo=COLA_FALLO_AL_LEER');
      expect(String(error.mock.calls[0][0])).toContain('error=LecturaDeLaColaFallida');
    });
});

describe('COLA_SIN_CANDIDATO: la línea del registro, sólo cifras', () => {
  const cola = ['a', 'b', 'c'].map(documentId => ({ documentId }));
  const versiones = ['a', 'b', 'c'].map(id => ({ id, content_hash: H(id), active_generation: 1 }));
  const con = (candidatos: string[]) => prepararLaCola({
    supabase: supabase({ filas: [], versiones }).cliente, orgId: 'org', textoDelAnalizado: 'texto', cola, candidatos: candidatos.map(cand), modelo: 'm', plantilla: 'p',
  });
  it('con uno sin candidato, sale una vez con X y M', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect((await con(['a', 'c'])).sinCandidato).toBe(1);
    expect(warn.mock.calls).toEqual([['[cola] codigo=COLA_SIN_CANDIDATO | org=org | x=1 | m=3']]);
  });
  it('con X = 0, no sale', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect((await con(['a', 'b', 'c'])).sinCandidato).toBe(0);
    expect(warn).not.toHaveBeenCalled();
  });
});

describe('laColaDeLaPasada: sólo el rápido, con su interruptor, la criba calculada y la pareja entera', () => {
  const calculada = { estado: 'calculada' as const, criba: { cola: [{ documentId: 'a' }] } } as unknown as Parameters<typeof laColaDeLaPasada>[0]['criba'];
  const base = (o: Partial<Parameters<typeof laColaDeLaPasada>[0]> = {}) => ({
    exhaustivo: false, criba: calculada, supabase: supabase({ filas: [], versiones: [{ id: 'a', content_hash: H('a'), active_generation: 1 }] }).cliente,
    orgId: 'org', textoDelAnalizado: 't', candidatos: [cand('a')], ...o,
  });
  it('apagada: sin el interruptor, o con otro valor (y lo avisa)', async () => {
    expect(await laColaDeLaPasada(base())).toEqual({ estado: 'apagada' });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubEnv(INTERRUPTOR_DE_LA_COLA, 'si');
    expect(await laColaDeLaPasada(base())).toEqual({ estado: 'apagada' });
    expect(String(warn.mock.calls[0][0])).toContain('APAGADO');
  });
  it('el exhaustivo no lee el interruptor', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubEnv(INTERRUPTOR_DE_LA_COLA, 'si');
    expect(await laColaDeLaPasada(base({ exhaustivo: true }))).toEqual({ estado: 'apagada' });
    expect(warn).not.toHaveBeenCalled();
  });
  it('encendida sin la pareja entera o sin la criba calculada: sin requisitos', async () => {
    vi.stubEnv(INTERRUPTOR_DE_LA_COLA, '1');
    expect(await laColaDeLaPasada(base())).toEqual({ estado: 'sin_requisitos' });
    vi.stubEnv(INTERRUPTOR_PAREJA_ENTERA, '1');
    expect(await laColaDeLaPasada(base({ criba: { estado: 'fallo' } }))).toEqual({ estado: 'sin_requisitos' });
    expect(await laColaDeLaPasada(base({ criba: { estado: 'apagada' } }))).toEqual({ estado: 'sin_requisitos' });
  });
  it('encendida con todo: decidida, con el juez de hoy (modelo y plantilla)', async () => {
    vi.stubEnv(INTERRUPTOR_DE_LA_COLA, '1');
    vi.stubEnv(INTERRUPTOR_PAREJA_ENTERA, '1');
    const s = supabase({ filas: [], versiones: [{ id: 'a', content_hash: H('a'), active_generation: 1 }] });
    const r = await laColaDeLaPasada(base({ supabase: s.cliente }));
    expect(r).toEqual({ estado: 'decidida', decision: { tanda: ['a'], conIndicios: 1, comparadasAntes: 0, leidasEnParteAntes: 0, sinCandidato: 0, lecturaFallida: false, traerDe: new Map() } });
    expect(s.filtros).toContainEqual([TABLA_DE_LAS_PAREJAS, 'eq:modelo_del_juez', 'claude-haiku-4-5-20251001']);
    expect(s.filtros).toContainEqual([TABLA_DE_LAS_PAREJAS, 'eq:huella_de_la_plantilla', huellaDeLaPlantilla()]);
  });
  it('el interruptor: sólo «1»', () => {
    vi.stubEnv(INTERRUPTOR_DE_LA_COLA, '1');
    expect(interruptorDeLaCola()).toBe(true);
  });
});

describe('arquitectura: en el pipeline, la cola sustituye al rerank y sale en las dos salidas con juez o sin tanda', () => {
  const p = readFileSync('lib/analysis/pipeline.ts', 'utf8').replace(/\r\n/g, '\n');
  it('se decide una vez, antes del rerank; el rerank sólo corre si no hay decisión', () => {
    expect(p.split('laColaDeLaPasada(').length - 1).toBe(1);
    expect(p.split('await rerankCandidates(').length - 1).toBe(1);
    const decide = p.indexOf('laColaDeLaPasada('), si = p.indexOf('  if (decisionDeLaCola) {'), sino = p.indexOf('  } else {\n  const delRerank = await rerankCandidates(');
    expect(decide).toBeGreaterThan(0);
    expect(si).toBeGreaterThan(decide);
    expect(sino).toBeGreaterThan(si);
    expect(p).toContain("  if (laCola.estado === 'sin_requisitos') counters['cola.sin_requisitos'] = 1;");
    expect(p).toContain('reranked = candidatosDeLaTanda(decisionDeLaCola.tanda, todosLosCandidatos);');
  });
  it('se cierra en la salida sin tanda y después del juez, y la cobertura sólo sale con reparto', () => {
    expect(p.split('cerrarLaCola(').length - 1).toBe(2);
    expect(p.indexOf('cerrarLaCola(decisionDeLaCola, new Map())')).toBeLessThan(p.indexOf('await judgeAllDocuments({'));
    expect(p.lastIndexOf('cerrarLaCola(')).toBeGreaterThan(p.indexOf('await judgeAllDocuments({'));
    expect(p.split('{ cola: colaCerrada.campo }').length - 1).toBe(2);
    expect(p).toContain('const cobertura = reparto ? {');
    expect(p).toContain('...(cobertura ? { coberturaDeCandidatos: cobertura } : {}),');
  });
});
