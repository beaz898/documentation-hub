import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { StoredChunk } from '@/lib/read-chunks';
import type { FinalAnalysis } from './types';
import { generateContentHash } from './hash-check';
import { candidatosConCitas, conPosiciones, type TextoDeUnLado } from './posicion-de-las-citas';
import { conLaPosicionDeLasCitas, type AnalyzePipelineInput } from './pipeline';

/**
 * Paso 2 de los descartes por tramo (director, 06/12/2026, opción C): la posición de cada cita publicada.
 * Cada estado tiene su caso, y cada caso lo tumba un cambio concreto (anotado en el test).
 */

const TEXTO_NUEVO = 'Introducción.\n\nEl autoclave se revisa CADA semana. Nota: el autoclave se revisa cada semana.';
const TEXTO_CAND = '# 2. Responsables\n\nLa revisión la firma el Director Clínico.\n\n' +
  '[Hoja "Cobertura"] Responsable: Dra. Marta Gil | Clínica: Chamberí | Turno: Mañana | Jornada semanal: 35';

const COLUMNAS = ['Responsable', 'Clínica', 'Turno', 'Jornada semanal'];
const trozo = (c: Partial<StoredChunk> & Pick<StoredChunk, 'chunkIndex' | 'chunkType' | 'text'>): StoredChunk =>
  ({ sheetName: null, tableId: null, rowIndex: null, cells: null, columnOrder: null, ...c });
const TROZOS_CAND: StoredChunk[] = [
  // el título pegado delante del cuerpo, como hace `subdivideSection`
  trozo({ chunkIndex: 0, chunkType: 'text', text: '# 2. Responsables ## 2.1. Firma\n\nLa revisión la firma el Director Clínico.' }),
  trozo({ chunkIndex: 1, chunkType: 'table_summary', text: '[Hoja "Cobertura"] Tabla con 1 filas y 4 columnas. Columnas: Responsable, Clínica, Turno, Jornada semanal.', sheetName: 'Cobertura', tableId: 't1', columnOrder: COLUMNAS }),
  trozo({
    chunkIndex: 2, chunkType: 'table_row', sheetName: 'Cobertura', tableId: 't1', rowIndex: 0,
    text: '[Hoja "Cobertura"] Responsable: Dra. Marta Gil | Clínica: Chamberí | Turno: Mañana | Jornada semanal: 35',
    cells: { Responsable: 'Dra. Marta Gil', 'Clínica': 'Chamberí', Turno: 'Mañana', 'Jornada semanal': '35' },
  }),
];

const FILA = 'Dra. Marta Gil | Chamberí | Mañana | 35';
const CON_TITULO = '2.1. Firma La revisión la firma el Director Clínico';

function analisis(p: Partial<FinalAnalysis>): FinalAnalysis {
  return {
    isDuplicate: false, duplicateOf: null, duplicateConfidence: 0, overlaps: [], discrepancies: [],
    newInformation: '', recommendation: 'INDEXAR', summary: '', ...p,
  } as FinalAnalysis;
}
const contradiccion = (nuevo: string, existente: string, existingDocumentId?: string) =>
  ({ topic: 't', newDocSays: nuevo, existingDocSays: existente, existingDocument: 'CAND.docx', ...(existingDocumentId ? { existingDocumentId } : {}) });

const ANALIZADO: TextoDeUnLado = { texto: TEXTO_NUEVO, trozos: [] };
const CANDIDATOS = new Map<string, TextoDeUnLado>([['cand', { texto: TEXTO_CAND, trozos: TROZOS_CAND }]]);

describe('posición de cada cita, un estado por caso', () => {
  const { analysis, contadores } = conPosiciones(analisis({
    discrepancies: [
      contradiccion('el autoclave se revisa cada semana', FILA, 'cand'),
      contradiccion('«…»', CON_TITULO, 'cand'),
      contradiccion('Una frase que el usuario cambió.', 'La revisión la firma', 'borrado'),
      contradiccion('Introducción', 'Director Clínico'),
    ],
  }), ANALIZADO, CANDIDATOS);
  const [d1, d2, d3, d4] = analysis.discrepancies;

  it('ubicada: TODAS las apariciones, en el texto normalizado y en el original, con la huella de SU texto', () => {
    // Tumba: quedarse con la primera aparición; la huella del otro lado; coordenadas sólo normalizadas.
    expect(d1.posicion!.nuevo).toEqual({
      estado: 'ubicada',
      huellaDelTexto: generateContentHash(TEXTO_NUEVO),
      apariciones: [
        { normalizado: { inicio: 13, fin: 47 }, original: { inicio: 15, fin: 49 } },
        { normalizado: { inicio: 53, fin: 87 }, original: { inicio: 57, fin: 91 } },
      ],
    });
    expect(TEXTO_NUEVO.slice(15, 49)).toBe('El autoclave se revisa CADA semana');
    expect(TEXTO_NUEVO.slice(57, 91)).toBe('el autoclave se revisa cada semana');
  });

  it('fila de tabla: no está en el texto (que guarda «Columna: valor») y la puerta la reconoce como fila', () => {
    // Tumba: no preguntar a la puerta (saldría no_encontrada); tomar por fila cualquier trozo.
    expect(d1.posicion!.existente).toEqual({ estado: 'fila_de_tabla', huellaDelTexto: generateContentHash(TEXTO_CAND) });
  });

  it('no encontrada: está en un trozo de PROSA (el del título pegado) pero no en el texto; eso no es una fila', () => {
    // Tumba: `fila?.chunk != null` en vez de exigir `table_row`.
    expect(d2.posicion!.existente).toEqual({ estado: 'no_encontrada', huellaDelTexto: generateContentHash(TEXTO_CAND) });
    expect(d3.posicion!.nuevo).toEqual({ estado: 'no_encontrada', huellaDelTexto: generateContentHash(TEXTO_NUEVO) });
  });

  it('cita vacía: se mira antes que el texto; sin texto en que buscar, sin_texto', () => {
    // Tumba: mirar el texto primero (la vacía de un lado sin texto saldría sin_texto).
    expect(d2.posicion!.nuevo).toEqual({ estado: 'cita_vacia' });
    expect(conPosiciones(analisis({ discrepancies: [contradiccion('…', '«»')] }), null, new Map())
      .analysis.discrepancies[0].posicion).toEqual({ nuevo: { estado: 'cita_vacia' }, existente: { estado: 'cita_vacia' } });
    expect(d3.posicion!.existente).toEqual({ estado: 'sin_texto' });     // el candidato no volvió
    expect(d4.posicion!.existente).toEqual({ estado: 'sin_texto' });     // el hallazgo no tiene id
    expect(conPosiciones(analisis({ discrepancies: [contradiccion('Introducción', 'x', 'cand')] }), null, CANDIDATOS)
      .analysis.discrepancies[0].posicion!.nuevo).toEqual({ estado: 'sin_texto' });
  });

  it('los cinco contadores, por CITA y cada una en uno; a cero también', () => {
    expect(contadores).toEqual({
      'ubicacion.citas_ubicadas': 2,        // d1 nuevo, d4 nuevo
      'ubicacion.citas_fila_de_tabla': 1,   // d1 existente
      'ubicacion.citas_no_encontradas': 2,  // d2 existente, d3 nuevo
      'ubicacion.citas_vacias': 1,          // d2 nuevo
      'ubicacion.citas_sin_texto': 2,       // d3 y d4 existentes
    });
    expect(conPosiciones(analisis({}), ANALIZADO, CANDIDATOS).contadores).toEqual({
      'ubicacion.citas_ubicadas': 0, 'ubicacion.citas_fila_de_tabla': 0, 'ubicacion.citas_no_encontradas': 0,
      'ubicacion.citas_vacias': 0, 'ubicacion.citas_sin_texto': 0,
    });
  });
});

describe('qué hallazgos la llevan', () => {
  const entrada = analisis({
    discrepancies: [contradiccion('Introducción', 'Director Clínico', 'cand')],
    minorInconsistencies: [contradiccion('Introducción', 'Director Clínico', 'cand')],
    overlaps: [
      { existingDocument: 'CAND.docx', existingDocumentId: 'cand', description: 'd', severity: 'media', overlapPercent: 40,
        puntos: [{ descripcion: 'p', citaNuevo: 'Introducción', citaExistente: 'Director Clínico' }] },
      { existingDocument: 'OTRO.docx', existingDocumentId: 'otro', description: 'sin puntos', severity: 'baja', overlapPercent: 10 },
    ],
  });
  const { analysis, contadores } = conPosiciones(entrada, ANALIZADO, CANDIDATOS);

  it('contradicciones, inconsistencias menores y puntos de solapamiento; la tarjeta sin puntos, intacta', () => {
    for (const p of [analysis.discrepancies[0].posicion, analysis.minorInconsistencies![0].posicion, analysis.overlaps[0].puntos![0].posicion]) {
      expect(p!.nuevo.estado).toBe('ubicada');
      expect(p!.existente.estado).toBe('ubicada');
    }
    expect(analysis.overlaps[1]).toBe(entrada.overlaps[1]);
    expect(contadores['ubicacion.citas_ubicadas']).toBe(6);
  });

  it('sin inconsistencias menores, no aparece la clave; y no muta lo que recibe', () => {
    expect('minorInconsistencies' in conPosiciones(analisis({}), ANALIZADO, CANDIDATOS).analysis).toBe(false);
    expect(entrada.discrepancies[0]).not.toHaveProperty('posicion');
  });

  it('candidatosConCitas: los de un hallazgo con citas; ni la tarjeta sin puntos ni el hallazgo sin id', () => {
    const conSinId = { ...entrada, discrepancies: [...entrada.discrepancies, contradiccion('a', 'b')] };
    expect(candidatosConCitas(conSinId)).toEqual(['cand']);
  });
});

describe('en el pipeline: conLaPosicionDeLasCitas', () => {
  /** Lo justo de Supabase para `fetchFallbackFullTexts`: from('documents').select(..).in('id', ids). */
  const supabase = (filas: Array<{ id: string; full_text: string | null }> | 'lanza', pedidos: string[][] = []) => ({
    from: (tabla: string) => ({
      select: () => ({
        in: async (_col: string, ids: string[]) => {
          if (filas === 'lanza') throw new Error('red');
          expect(tabla).toBe('documents');
          pedidos.push(ids);
          return { data: filas.filter(f => ids.includes(f.id)), error: null };
        },
      }),
    }),
  }) as unknown as SupabaseClient;
  const input = (s: SupabaseClient): AnalyzePipelineInput =>
    ({ newDocumentText: TEXTO_NUEVO, newDocumentName: 'N.docx', sampleTexts: [], orgId: 'o', supabase: s, newDocumentChunks: [] });
  const entrada = analisis({
    discrepancies: [contradiccion('Introducción', FILA, 'cand')],
    pipelineCounters: { 'verificador.confirmados': 3 },
  });

  it('lee el full_text de los candidatos citados, usa los trozos de la recuperación y suma sus contadores a los que había', async () => {
    const pedidos: string[][] = [];
    const r = await conLaPosicionDeLasCitas(entrada, input(supabase([{ id: 'cand', full_text: TEXTO_CAND }], pedidos)),
      new Map([['cand', TROZOS_CAND]]));
    expect(pedidos).toEqual([['cand']]);
    expect(r.discrepancies[0].posicion!.existente.estado).toBe('fila_de_tabla');   // sin los trozos: no_encontrada
    expect(r.pipelineCounters).toMatchObject({ 'verificador.confirmados': 3, 'ubicacion.citas_ubicadas': 1, 'ubicacion.citas_fila_de_tabla': 1 });
  });

  it('si la lectura lanza, el análisis sale tal cual: sin posiciones y sin sus contadores', async () => {
    const r = await conLaPosicionDeLasCitas(entrada, input(supabase('lanza')), new Map());
    expect(r).toBe(entrada);
  });
});

describe('el enganche, en el código (como `registro-en-el-pipeline.test.ts`: el pipeline entero no corre en la suite)', () => {
  const fuente = readFileSync('lib/analysis/pipeline.ts', 'utf8');
  const cuerpo = (cabecera: string): string => {
    const i = fuente.indexOf(cabecera);
    if (i < 0) throw new Error(`no encuentro ${cabecera}`);
    let j = fuente.indexOf('{', fuente.indexOf(')', i)), profundidad = 0;
    for (let k = j; k < fuente.length; k++) {
      if (fuente[k] === '{') profundidad++;
      else if (fuente[k] === '}' && --profundidad === 0) { j = k; break; }
    }
    return fuente.slice(i, j + 1);
  };

  for (const nombre of ['runAnalysisPipeline', 'runExhaustiveAnalysisPipeline']) {
    it(`${nombre} pone la posición sobre el resultado montado, con los trozos que le dejó el núcleo`, () => {
      const c = cuerpo(`export async function ${nombre}(`);
      expect(c).toMatch(/await conLaPosicionDeLasCitas\(resultado, input, trozos\)/);
    });
  }
  it('las dos entradas le pasan al núcleo el mapa de trozos, y el núcleo lo llena con los de la recuperación', () => {
    expect(cuerpo('export async function runAnalysisPipeline(')).toMatch(/runCorePipeline\(input, \{ exhaustive: false \}, 'pipeline-v2', trozos\)/);
    expect(cuerpo('async function runExhaustivePipelineInner(')).toMatch(/runCorePipeline\(input, \{ exhaustive: true \}, 'pipeline-exhaustive', trozos\)/);
    expect(cuerpo('async function runCorePipeline(')).toMatch(/for \(const \[id, trozos\] of chunksFromRetrieval\) trozosDeLosCandidatos\.set\(id, trozos\);/);
  });
});
