import { readFileSync } from 'node:fs';
import { describe, it, expect, vi, afterEach } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { estadoDeLaPareja, filasDeLasParejas, huellaDelTexto, registrarLasParejas, TABLA_DE_LAS_PAREJAS } from './comparaciones-de-parejas';
import { CONTADORES_DE_LAS_PAREJAS } from './contadores-de-las-parejas';
import { generateContentHash } from './hash-check';
import { mergeCounters } from './counters';
import { judgeAllDocuments, type ObtenerRespuestaDelJuez } from './judge';
import type { DocumentJudgment, LecturaDeLaPareja } from './types';

/**
 * LAS PAREJAS COMPARADAS (17/12/2026, fase 1, commit 2b): con la sombra encendida, cada pareja que el juez comparó deja
 * una fila en `comparaciones_de_parejas`. Nadie la lee; si no se puede escribir, el análisis sigue y lo dicen los
 * contadores. Supabase va simulado con lo justo (`from().select().eq().in()` y `from().insert()`).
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
      huellasDeLosCandidatos: new Map([['b', 'f'.repeat(64)]]),
    });
    expect(r.sinHuellaDelPrompt).toBe(2);
    expect(r.filas.map(f => [f.candidato_document_id, f.lectura, f.estado, f.hallazgos, f.candidato_hash])).toEqual([
      ['b', 'corte_honesto', 'leida', 1, 'f'.repeat(64)],
      ['c', 'pareja_entera', 'fallida', 0, null],
    ]);
    expect(r.filas[0]).toMatchObject({ org_id: 'o', analizado_hash: 'h'.repeat(64), analizado_document_id: null, modelo_del_juez: 'claude-haiku-4-5-20251001', huella_del_prompt: H16 });
  });

  it('sin juicio de esa pareja, 0 hallazgos', () => {
    const r = filasDeLasParejas({ orgId: 'o', analizadoHash: 'x', analizadoDocumentId: 'n', lecturas: [lectura('z')], juicios: [], fallidas: new Set(), huellasDeLosCandidatos: new Map() });
    expect(r.filas[0].hallazgos).toBe(0);
    expect(r.filas[0].analizado_document_id).toBe('n');
  });
});

describe('registrarLasParejas: escribe, y si no puede, el análisis sigue y lo dice', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  /** Lo justo de Supabase. `huellas`: las filas de documents o 'error'; `insercion`: 'ok', 'error' o 'lanza'. */
  function supabase(o: { huellas: Array<{ id: string; content_hash: string | null }> | 'error'; insercion: 'ok' | 'error' | 'lanza' }) {
    const insertadas: unknown[] = [];
    const pedidas: Array<{ tabla: string; org?: string; ids?: string[] }> = [];
    const cliente = {
      from: (tabla: string) => ({
        select: () => ({
          eq: (_c: string, org: string) => ({
            in: async (_c2: string, ids: string[]) => {
              pedidas.push({ tabla, org, ids });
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

  it('bien: escribe las filas en su tabla y lo cuenta; las huellas, de la organización', async () => {
    const s = supabase({ huellas: [{ id: 'b', content_hash: 'b'.repeat(64) }, { id: 'c', content_hash: null }], insercion: 'ok' });
    const c = await registrarLasParejas(args(s.cliente));
    expect(c).toEqual({ 'parejas.escritas': 2, 'parejas.fallo_al_escribir': 0, 'parejas.sin_huella_del_prompt': 0, 'parejas.candidatos_sin_huella': 1 });
    expect(s.pedidas).toEqual([{ tabla: 'documents', org: 'org', ids: ['b', 'c'] }, { tabla: TABLA_DE_LAS_PAREJAS }]);
    expect(s.insertadas).toHaveLength(2);
    expect(s.insertadas[0]).toMatchObject({ analizado_hash: huellaDelTexto('texto'), analizado_document_id: 'n', hallazgos: 2 });
  });

  it('la tabla no existe: 0 escritas, fallo 1, no lanza', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const s = supabase({ huellas: [], insercion: 'error' });
    const c = await registrarLasParejas(args(s.cliente));
    expect(c['parejas.escritas']).toBe(0);
    expect(c['parejas.fallo_al_escribir']).toBe(1);
    expect(c['parejas.candidatos_sin_huella']).toBe(2);
  });

  it('la escritura lanza: lo mismo, no lanza', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const c = await registrarLasParejas(args(supabase({ huellas: [], insercion: 'lanza' }).cliente));
    expect(c).toMatchObject({ 'parejas.escritas': 0, 'parejas.fallo_al_escribir': 1 });
  });

  it('la lectura de las huellas falla: escribe igual, sin huella del candidato, y lo cuenta', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const s = supabase({ huellas: 'error', insercion: 'ok' });
    const c = await registrarLasParejas(args(s.cliente));
    expect(c).toEqual({ 'parejas.escritas': 2, 'parejas.fallo_al_escribir': 0, 'parejas.sin_huella_del_prompt': 0, 'parejas.candidatos_sin_huella': 2 });
  });

  it('sin parejas: ni lee ni escribe, y los cuatro a cero', async () => {
    const s = supabase({ huellas: [], insercion: 'ok' });
    const c = await registrarLasParejas(args(s.cliente, []));
    expect(c).toEqual({ 'parejas.escritas': 0, 'parejas.fallo_al_escribir': 0, 'parejas.sin_huella_del_prompt': 0, 'parejas.candidatos_sin_huella': 0 });
    expect(s.pedidas).toEqual([]);
  });

  it('los cuatro contadores están en el catálogo y viajan', () => {
    const todos = Object.fromEntries(CONTADORES_DE_LAS_PAREJAS.map(k => [k, 1]));
    expect(mergeCounters(todos)).toEqual(todos);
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

describe('arquitectura: sólo con la sombra encendida, después del juez y con el propietario', () => {
  // Sin depender del final de línea: en Windows la copia de trabajo puede ir en CRLF.
  const p = readFileSync('lib/analysis/pipeline.ts', 'utf8').replace(/\r\n/g, '\n');
  it('el pipeline escribe una vez, preguntándole a la criba si estuvo encendida', () => {
    expect(p.split('registrarLasParejas(').length - 1).toBe(1);
    expect(p).toContain('  if (laSombraEstaEncendida(cribaEnSombra)) {\n    Object.assign(counters, await registrarLasParejas({');
    expect(p).toContain('documentoDelAnalizado: input.documentoPropietario ?? null,');
    expect(p.indexOf('registrarLasParejas(')).toBeGreaterThan(p.indexOf('await judgeAllDocuments({'));
  });
  it('el rápido pasa el propietario (no el excluido); nadie más escribe en la tabla', () => {
    expect(readFileSync('app/api/analyze-v2/route.ts', 'utf8').replace(/\r\n/g, '\n')).toContain('        documentoPropietario,\n      })\n    );');
    expect(readFileSync('lib/analysis/comparaciones-de-parejas.ts', 'utf8').split('.insert(').length - 1).toBe(1);
  });
});
