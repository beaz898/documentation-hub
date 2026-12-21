import { readFileSync } from 'node:fs';
import { describe, it, expect, vi, afterEach } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { escribirLasParejas, estadoDeLaPareja, filasDeLasParejas, huellaDelTexto, prepararLasParejas, TABLA_DE_LAS_PAREJAS } from './comparaciones-de-parejas';
import { CONTADORES_DE_LAS_PAREJAS } from './contadores-de-las-parejas';
import { generateContentHash } from './hash-check';
import { mergeCounters } from './counters';
import { judgeAllDocuments, type ObtenerRespuestaDelJuez } from './judge';
import type { DocumentJudgment, LecturaDeLaPareja } from './types';

/**
 * LAS PAREJAS COMPARADAS (17/12/2026, fase 1, commit 2b; atadas al análisis guardado el 18/12): con la sombra encendida,
 * cada pareja que el juez comparó se prepara en el pipeline y se escribe en `comparaciones_de_parejas` después de
 * guardar el análisis, con su id. Nadie la lee; si no se puede escribir, el análisis sigue y queda un código en el registro. Supabase va simulado con lo justo (`from().select().eq().in()` y `from().insert()`).
 */

const H16 = '0123456789abcdef';
const lectura = (documentId: string, o: Partial<LecturaDeLaPareja> = {}): LecturaDeLaPareja => ({
  documentId, regimen: 'pareja_entera',
  analizado: { caracteres: 100, mostrados: 100, dejoFuera: false },
  candidato: { caracteres: 80, mostrados: 80, dejoFuera: false },
  presupuesto: 150000, modelo: 'claude-haiku-4-5-20251001', huellaDelPrompt: H16, ...o,
});
const juicio = (documentId: string, contradicciones: number, solapes: number): DocumentJudgment => ({
  documentId, documentName: `${documentId}.docx`, source: 'manual', overlapPercent: 0, verdict: 'sin_relacion',
  contradictions: Array.from({ length: contradicciones }, () => ({}) as DocumentJudgment['contradictions'][number]),
  overlappingContent: Array.from({ length: solapes }, () => ({}) as DocumentJudgment['overlappingContent'][number]),
  uniqueToNewDoc: [],
});

describe('la huella del analizado: la misma expresión que content_hash', () => {
  it('es generateContentHash del texto sin marcas, y el marcador cuenta como un salto de párrafo', () => {
    expect(huellaDelTexto('Hola\n\nmundo')).toBe(generateContentHash('Hola\n\nmundo'));
    // El marcador de segmentación (U+241E, lib/chunking.ts) se quita como '\n\n', igual que al guardar content_hash.
    expect(huellaDelTexto('Hola␞mundo')).toBe(generateContentHash('Hola\n\nmundo'));
    expect(huellaDelTexto('Hola␞mundo')).not.toBe(generateContentHash('Hola␞mundo'));
    expect(huellaDelTexto('x')).toMatch(/^[0-9a-f]{64}$/);
  });

  it('arquitectura: todos los que escriben content_hash usan la misma expresión', () => {
    const escritores = ['app/api/ingest/route.ts', 'app/api/drive/sync/route.ts', 'app/api/index-text/route.ts', 'lib/documents/reparar.ts'];
    for (const f of escritores) expect(readFileSync(f, 'utf8')).toContain('generateContentHash(stripSegmentationMarkers(');
    expect(readFileSync('lib/analysis/comparaciones-de-parejas.ts', 'utf8')).toContain('return generateContentHash(stripSegmentationMarkers(texto));');
  });
});

describe('estadoDeLaPareja', () => {
  it.each([
    ['fallida gana a todo', lectura('a', { analizado: { caracteres: 1, mostrados: 0, dejoFuera: true } }), true, 'fallida'],
    ['el analizado cortado', lectura('a', { analizado: { caracteres: 9, mostrados: 6, dejoFuera: true } }), false, 'cortada'],
    ['el candidato cortado', lectura('a', { candidato: { caracteres: 9, mostrados: 6, dejoFuera: true } }), false, 'cortada'],
    ['el candidato sin trozos: no consta, cuenta como cortada', lectura('a', { candidato: { caracteres: null, mostrados: 6, dejoFuera: null } }), false, 'cortada'],
    ['los dos enteros', lectura('a'), false, 'leida'],
  ] as const)('%s', (_n, l, fallida, esperado) => {
    expect(estadoDeLaPareja(l, fallida)).toBe(esperado);
  });
});

describe('filasDeLasParejas (pura)', () => {
  it('una fila por lectura, en su orden; hallazgos del juicio; la fallida, a 0; sin huella, fuera y contada', () => {
    const r = filasDeLasParejas({
      orgId: 'o', analizadoHash: 'h'.repeat(64), analizadoDocumentId: null,
      lecturas: [lectura('b', { regimen: 'corte_honesto' }), lectura('c'), lectura('d', { huellaDelPrompt: undefined }), lectura('e', { modelo: undefined })],
      juicios: [juicio('c', 2, 1), juicio('b', 1, 0)],
      fallidas: new Set(['c']),
      versionesDeLosCandidatos: new Map([['b', { hash: 'f'.repeat(64), generacion: 3 }]]),
    });
    expect(r.sinHuellaDelPrompt).toBe(2);
    expect(r.filas.map(f => [f.candidato_document_id, f.lectura, f.estado, f.hallazgos, f.candidato_hash, f.candidato_generacion])).toEqual([
      ['b', 'corte_honesto', 'leida', 1, 'f'.repeat(64), 3],
      ['c', 'pareja_entera', 'fallida', 0, null, null],
    ]);
    expect(r.filas[0]).toMatchObject({ org_id: 'o', analizado_hash: 'h'.repeat(64), analizado_document_id: null, modelo_del_juez: 'claude-haiku-4-5-20251001', huella_del_prompt: H16 });
  });

  it('sin juicio de esa pareja, 0 hallazgos', () => {
    const r = filasDeLasParejas({ orgId: 'o', analizadoHash: 'x', analizadoDocumentId: 'n', lecturas: [lectura('z')], juicios: [], fallidas: new Set(), versionesDeLosCandidatos: new Map() });
    expect(r.filas[0].hallazgos).toBe(0);
    expect(r.filas[0].analizado_document_id).toBe('n');
  });

  it('commit 3a: la huella de la plantilla viene de la lectura (null si no la trae); la generación, de la versión del candidato', () => {
    const r = filasDeLasParejas({
      orgId: 'o', analizadoHash: 'x', analizadoDocumentId: null,
      lecturas: [lectura('b', { huellaDeLaPlantilla: 'fedcba9876543210' }), lectura('c')],
      juicios: [], fallidas: new Set(),
      versionesDeLosCandidatos: new Map([['b', { hash: null, generacion: 2 }], ['c', { hash: 'c'.repeat(64), generacion: null }]]),
    });
    expect(r.filas.map(f => [f.huella_de_la_plantilla, f.candidato_hash, f.candidato_generacion])).toEqual([
      ['fedcba9876543210', null, 2],
      [null, 'c'.repeat(64), null],
    ]);
  });
});

describe('prepararLasParejas: las filas sin escribir nada, y sus contadores', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  /** Lo justo de Supabase. `huellas`: las filas de documents, 'error' o 'lanza'; `insercion`: 'ok', 'error' o 'lanza'. */
  function supabase(o: { huellas: Array<{ id: string; content_hash: string | null; active_generation?: number | null }> | 'error' | 'lanza'; insercion: 'ok' | 'error' | 'lanza' }) {
    const insertadas: unknown[] = [];
    const pedidas: Array<{ tabla: string; org?: string; ids?: string[]; columnas?: string }> = [];
    const cliente = {
      from: (tabla: string) => ({
        select: (columnas: string) => ({
          eq: (_c: string, org: string) => ({
            in: async (_c2: string, ids: string[]) => {
              if (o.huellas === 'lanza') throw new Error('caída');
              pedidas.push({ tabla, org, ids, columnas });
              return o.huellas === 'error' ? { data: null, error: { message: 'red' } } : { data: o.huellas.filter(f => ids.includes(f.id)), error: null };
            },
          }),
        }),
        insert: async (filas: unknown[]) => {
          if (o.insercion === 'lanza') throw new Error('caída');
          pedidas.push({ tabla });
          if (o.insercion === 'error') return { error: { message: 'relation "public.comparaciones_de_parejas" does not exist' } };
          insertadas.push(...filas);
          return { error: null };
        },
      }),
    } as unknown as SupabaseClient;
    return { cliente, insertadas, pedidas };
  }
  const args = (cliente: SupabaseClient, lecturas = [lectura('b'), lectura('c')]) => ({
    supabase: cliente, orgId: 'org', textoDelAnalizado: 'texto', documentoDelAnalizado: 'n',
    lecturas, juicios: [juicio('b', 1, 1)], fallidas: new Set<string>(),
  });

  it('bien: prepara las filas sin escribir; las huellas, de la organización', async () => {
    const s = supabase({ huellas: [{ id: 'b', content_hash: 'b'.repeat(64), active_generation: 4 }, { id: 'c', content_hash: null }], insercion: 'ok' });
    const r = await prepararLasParejas(args(s.cliente));
    expect(r.contadores).toEqual({ 'parejas.preparadas': 2, 'parejas.sin_huella_del_prompt': 0, 'parejas.candidatos_sin_huella': 1, 'parejas.fallo_al_preparar': 0 });
    expect(s.pedidas).toEqual([{ tabla: 'documents', org: 'org', ids: ['b', 'c'], columnas: 'id, content_hash, active_generation' }]);
    expect(s.insertadas).toEqual([]);
    expect(r.filas).toHaveLength(2);
    expect(r.filas[0]).toMatchObject({ analizado_hash: huellaDelTexto('texto'), analizado_document_id: 'n', hallazgos: 2, candidato_hash: 'b'.repeat(64), candidato_generacion: 4 });
    expect(r.filas[1]).toMatchObject({ candidato_hash: null, candidato_generacion: null });
    expect(Object.keys(r.filas[0])).not.toContain('analysis_result_id');
  });

  it('una lectura sin huella del prompt no se prepara: preparadas cuenta filas, no lecturas', async () => {
    const s = supabase({ huellas: [], insercion: 'ok' });
    const r = await prepararLasParejas(args(s.cliente, [lectura('b'), lectura('c', { huellaDelPrompt: undefined })]));
    expect(r.filas.map(f => f.candidato_document_id)).toEqual(['b']);
    expect(r.contadores).toMatchObject({ 'parejas.preparadas': 1, 'parejas.sin_huella_del_prompt': 1 });
  });

  it('la lectura de las huellas falla: prepara igual, sin huella del candidato, y lo cuenta', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const r = await prepararLasParejas(args(supabase({ huellas: 'error', insercion: 'ok' }).cliente));
    expect(r.contadores).toEqual({ 'parejas.preparadas': 2, 'parejas.sin_huella_del_prompt': 0, 'parejas.candidatos_sin_huella': 2, 'parejas.fallo_al_preparar': 0 });
  });

  it('la preparación lanza: ninguna fila, fallo 1, no lanza', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await prepararLasParejas(args(supabase({ huellas: 'lanza', insercion: 'ok' }).cliente));
    expect(r).toEqual({ filas: [], contadores: { 'parejas.preparadas': 0, 'parejas.sin_huella_del_prompt': 0, 'parejas.candidatos_sin_huella': 0, 'parejas.fallo_al_preparar': 1 } });
    expect(String(error.mock.calls[0][0])).toContain('codigo=PAREJAS_FALLO_AL_PREPARAR');
  });

  it('sin parejas: ni lee ni escribe, y los cuatro a cero', async () => {
    const s = supabase({ huellas: [], insercion: 'ok' });
    const r = await prepararLasParejas(args(s.cliente, []));
    expect(r.contadores).toEqual({ 'parejas.preparadas': 0, 'parejas.sin_huella_del_prompt': 0, 'parejas.candidatos_sin_huella': 0, 'parejas.fallo_al_preparar': 0 });
    expect(s.pedidas).toEqual([]);
  });

  it('los cuatro contadores están en el catálogo y viajan', () => {
    const todos = Object.fromEntries(CONTADORES_DE_LAS_PAREJAS.map(k => [k, 1]));
    expect(mergeCounters(todos)).toEqual(todos);
  });

  describe('escribirLasParejas: después de guardar, atadas al análisis guardado; si no, no escribe', () => {
    const preparadas = filasDeLasParejas({
      orgId: 'org', analizadoHash: 'h'.repeat(64), analizadoDocumentId: null, lecturas: [lectura('b'), lectura('c')],
      juicios: [], fallidas: new Set(), versionesDeLosCandidatos: new Map(),
    }).filas;

    it('bien: cada fila con el id del análisis, en su tabla', async () => {
      const s = supabase({ huellas: [], insercion: 'ok' });
      expect(await escribirLasParejas({ supabase: s.cliente, orgId: 'org', analisisGuardado: 'an-1', filas: preparadas })).toBe('escritas');
      expect(s.pedidas).toEqual([{ tabla: TABLA_DE_LAS_PAREJAS }]);
      expect(s.insertadas).toEqual(preparadas.map(f => ({ ...f, analysis_result_id: 'an-1' })));
    });

    it('el análisis no se guardó: no escribe, y deja su código', async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      const s = supabase({ huellas: [], insercion: 'ok' });
      expect(await escribirLasParejas({ supabase: s.cliente, orgId: 'org', analisisGuardado: null, filas: preparadas })).toBe('sin_analisis_guardado');
      expect(s.pedidas).toEqual([]);
      expect(String(error.mock.calls[0][0])).toContain('codigo=PAREJAS_SIN_ANALISIS_GUARDADO');
    });

    it('sin filas: no escribe ni avisa', async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      const s = supabase({ huellas: [], insercion: 'ok' });
      expect(await escribirLasParejas({ supabase: s.cliente, orgId: 'org', analisisGuardado: 'an-1', filas: [] })).toBe('sin_filas');
      expect(await escribirLasParejas({ supabase: s.cliente, orgId: 'org', analisisGuardado: null, filas: [] })).toBe('sin_filas');
      expect(s.pedidas).toEqual([]);
      expect(error).not.toHaveBeenCalled();
    });

    it.each(['error', 'lanza'] as const)('la escritura falla (%s): no lanza, y deja su código con el análisis', async modo => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      const s = supabase({ huellas: [], insercion: modo });
      expect(await escribirLasParejas({ supabase: s.cliente, orgId: 'org', analisisGuardado: 'an-1', filas: preparadas })).toBe('fallo');
      expect(String(error.mock.calls[0][0])).toContain('codigo=PAREJAS_FALLO_AL_ESCRIBIR | org=org | analisis=an-1 | n=2');
    });
  });
});

describe('el juez dice qué pareja falló, sin tocar la lectura que se guarda', () => {
  it('una pareja que lanza sale en parejasFallidas; su lectura no lleva marca nueva', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const obtenerRespuesta: ObtenerRespuestaDelJuez = async prompt => {
      if (prompt.includes('MALO.docx')) throw new Error('500');
      return { overlapPercent: 0, verdict: 'sin_relacion', contradictions: [], overlappingContent: [], uniqueToNewDoc: [] };
    };
    const cand = (id: string, nombre: string) => ({ documentId: id, documentName: nombre, source: 'manual' as const, rerankReason: '', rerankConfidence: 'alta' as const,
      fragments: [{ text: `texto de ${id}`, documentId: id, documentName: nombre, source: 'manual' as const, score: 0.9, chunkIndex: 0 }] });
    const r = await judgeAllDocuments({
      newDocumentName: 'A.docx', newDocumentSample: 'texto del analizado',
      candidates: [cand('bueno', 'BUENO.docx'), cand('malo', 'MALO.docx')], obtenerRespuesta,
    });
    expect(r.parejasFallidas).toEqual(['malo']);
    for (const l of r.lecturaDeLasParejas) expect(Object.keys(l)).not.toContain('fallida');
    expect((await judgeAllDocuments({ newDocumentName: 'A', newDocumentSample: 't', candidates: [] })).parejasFallidas).toEqual([]);
  });
});

describe('arquitectura: se preparan tras el juez con la sombra encendida; se escriben tras guardar', () => {
  // Sin depender del final de línea: en Windows la copia de trabajo puede ir en CRLF.
  const p = readFileSync('lib/analysis/pipeline.ts', 'utf8').replace(/\r\n/g, '\n');
  const ruta = readFileSync('app/api/analyze-v2/route.ts', 'utf8').replace(/\r\n/g, '\n');
  it('el pipeline prepara una vez, preguntándole a la criba si estuvo encendida, y entrega las filas', () => {
    expect(p.split('prepararLasParejas(').length - 1).toBe(1);
    expect(p).toContain('  if (laSombraEstaEncendida(cribaEnSombra)) {\n    const preparadas = await prepararLasParejas({');
    expect(p).toContain('documentoDelAnalizado: input.documentoPropietario ?? null,');
    expect(p).toContain('    Object.assign(counters, preparadas.contadores);\n    input.alPrepararLasParejas?.(preparadas.filas);\n  }');
    expect(p.indexOf('prepararLasParejas(')).toBeGreaterThan(p.indexOf('await judgeAllDocuments({'));
    expect(p).not.toContain('escribirLasParejas(');
  });
  it('la ruta del rápido pasa el propietario y recoge las filas; las escribe UNA vez, DESPUÉS de guardar, con su id', () => {
    // 21/12 (3c): detrás va la recogida de lo traído (`lo-ya-comparado.test.ts`).
    expect(ruta).toContain('        documentoPropietario,\n        alPrepararLasParejas: filas => { parejasPreparadas = filas; },\n        alTraerLoComparado: t => { loTraido = t; },\n      })\n    );');
    expect(ruta.split('escribirLasParejas(').length - 1).toBe(1);
    expect(ruta).toContain('await escribirLasParejas({ supabase, orgId, analisisGuardado: saveResult.ok ? saveResult.id : null, filas: parejasPreparadas });');
    const guardar = ruta.indexOf('const saveResult = await saveAnalysisResult(supabase, {');
    expect(guardar).toBeGreaterThan(0);
    expect(ruta.indexOf('escribirLasParejas(')).toBeGreaterThan(guardar);
    // Antes de responder: la escritura va antes del primer return que lleva `guardado`.
    expect(ruta.indexOf('escribirLasParejas(')).toBeLessThan(ruta.indexOf('guardado: saveResult.ok'));
  });
  it('nadie más escribe en la tabla', () => {
    expect(readFileSync('lib/analysis/comparaciones-de-parejas.ts', 'utf8').split('.insert(').length - 1).toBe(1);
  });
});
