import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AVISO_DEL_LIMITE, marcarLimiteDeLongitud } from './limite-de-longitud';
import { problemasDelAnalisis } from './puerta-de-la-cola';
import { conLosHallazgos, fraseDeLosHallazgos, lineaDelResumen, resultadoDelJob } from './resumen-de-los-hallazgos';
import { markIncompleteAnalysis, synthesizeFinalAnalysis } from './synthesize';
import type { FinalAnalysis } from './tipos-del-analisis-publicado';

type Punto = Partial<FinalAnalysis['discrepancies'][number]> & { dismissed?: boolean; grupo?: { id: string } };
/** Lo que dice la síntesis cuando se equivoca: INDEXAR, y dos textos que niegan lo encontrado. */
const analisis = (o: { d?: Punto[]; s?: number } & Partial<Omit<FinalAnalysis, 'discrepancies' | 'overlaps'>> = {}): FinalAnalysis => {
  const { d = [], s = 0, ...resto } = o;
  return {
    isDuplicate: false, duplicateOf: null, duplicateConfidence: 0, recommendation: 'INDEXAR', judgments: [],
    summary: 'Puede indexarse sin conflicto.', newInformation: 'Todo es nuevo.', ...resto,
    discrepancies: d, overlaps: Array.from({ length: s }, () => ({ existingDocument: 'x' })),
  } as unknown as FinalAnalysis;
};
const servido = (a: FinalAnalysis) => conLosHallazgos(a).analysis;

describe('fraseDeLosHallazgos', () => {
  it.each([
    [1, 0, 'Hay 1 contradicción con tus documentos. Revísala antes de decidir.'],
    [24, 0, 'Hay 24 contradicciones con tus documentos. Revísalas antes de decidir.'],
    [0, 1, 'Hay 1 solapamiento con tus documentos. Revísalo antes de decidir.'],
    [0, 3, 'Hay 3 solapamientos con tus documentos. Revísalos antes de decidir.'],
    [1, 3, 'Hay 1 contradicción y 3 solapamientos con tus documentos. Revísalos antes de decidir.'],
    [2, 1, 'Hay 2 contradicciones y 1 solapamiento con tus documentos. Revísalos antes de decidir.'],
    [1, 1, 'Hay 1 contradicción y 1 solapamiento con tus documentos. Revísalos antes de decidir.'],
    [0, 0, null],
  ])('%i y %i', (c, s, frase) => { expect(fraseDeLosHallazgos(c, s)).toBe(frase); });
});

describe('conLosHallazgos', () => {
  it('con hallazgos: la frase, REVISAR y sin «Información nueva»; una copia, y lo demás, igual', () => {
    const a = analisis({ d: [{}, {}], s: 1, analysisMode: 'quick' });
    const antes = structuredClone(a);
    const r = conLosHallazgos(a);
    expect(r).toMatchObject({ contradicciones: 2, solapamientos: 1, deIndexarARevisar: true });
    expect(r.analysis).toEqual({
      ...antes, recommendation: 'REVISAR', newInformation: '',
      summary: 'Hay 2 contradicciones y 1 solapamiento con tus documentos. Revísalos antes de decidir.',
    });
    expect(a).toEqual(antes);
  });

  it('las contradicciones, como las cuenta la ventana: por problema, sin las descartadas y sin las «posible»', () => {
    const g = (id: string) => ({ grupo: { id } });
    const d = [g('a'), g('a'), { ...g('b'), dismissed: true }, { dismissed: true }, { confidence: 'posible' as const }, {}] as Punto[];
    expect(conLosHallazgos(analisis({ d })).contradicciones).toBe(2);
  });

  it('REVISAR y NO_INDEXAR se quedan; la frase va igual', () => {
    for (const recommendation of ['REVISAR', 'NO_INDEXAR'] as const) {
      const r = conLosHallazgos(analisis({ s: 1, recommendation }));
      expect(r.analysis.recommendation).toBe(recommendation);
      expect(r.analysis.summary).toBe('Hay 1 solapamiento con tus documentos. Revísalo antes de decidir.');
      expect(r.deIndexarARevisar).toBe(false);
    }
  });

  it('sin hallazgos que contar, el MISMO objeto', () => {
    for (const d of [[], [{ dismissed: true }], [{ confidence: 'posible' as const }]] as Punto[][]) {
      const a = analisis({ d });
      expect(conLosHallazgos(a)).toEqual({ analysis: a, contradicciones: 0, solapamientos: 0, deIndexarARevisar: false });
      expect(servido(a)).toBe(a);
    }
  });

  it('el duplicado exacto no cambia, ni con hallazgos de la memoria; el que no es exacto no sale INDEXAR', () => {
    const exacto = analisis({ d: [{}], isDuplicate: true, duplicateConfidence: 100, recommendation: 'NO_INDEXAR' });
    expect(servido(exacto)).toBe(exacto);
    const parecido = servido(analisis({ isDuplicate: true, duplicateConfidence: 90 }));
    expect(parecido).toMatchObject({ recommendation: 'REVISAR', summary: 'Puede indexarse sin conflicto.' });
  });

  it('el análisis incompleto conserva su aviso, y el del límite va delante de la frase', () => {
    const incompleto = markIncompleteAnalysis(analisis({ d: [{}] }), [{ stage: 'judge' }] as never);
    expect(servido(incompleto)).toMatchObject({ summary: incompleto.summary, recommendation: 'REVISAR', newInformation: '' });
    const cortado = marcarLimiteDeLongitud(analisis({ d: [{}] }), [{ stage: 'judge' }] as never);
    expect(cortado.summary).toContain('Puede indexarse');
    expect(servido(cortado).summary).toBe(`${AVISO_DEL_LIMITE} Hay 1 contradicción con tus documentos. Revísala antes de decidir.`);
    const losDos = marcarLimiteDeLongitud(incompleto, [{ stage: 'judge' }] as never);
    expect(servido(losDos).summary).toBe(incompleto.summary);
  });

  it('lo que no tiene forma de análisis sale igual, y las entradas que no son objetos no cuentan', () => {
    for (const x of [null, undefined, 'texto', { summary: 'x' }, { discrepancies: 'no', overlaps: 3 }]) {
      expect(conLosHallazgos(x).analysis).toBe(x);
    }
    expect(conLosHallazgos({ discrepancies: [null, 3, {}], overlaps: [null, {}] })).toMatchObject({ contradicciones: 1, solapamientos: 1 });
  });

  it('la línea del registro, sólo números', () => {
    expect(lineaDelResumen('analyze-v2', 'x1', conLosHallazgos(analisis({ d: [{}], s: 2 }))))
      .toBe('[analyze-v2] resumen | analisis=x1 | contradicciones=1 | solapamientos=2 | de_indexar_a_revisar=1');
    expect(lineaDelResumen('analyze-v2', 'x1', conLosHallazgos(analisis())))
      .toBe('[analyze-v2] resumen | analisis=x1 | contradicciones=0 | solapamientos=0 | de_indexar_a_revisar=0');
  });
});

describe('sin hallazgos sin descartar, sale lo que escribió la síntesis, campo a campo', () => {
  const escritos: [string, FinalAnalysis][] = [
    ['nada encontrado', analisis()],
    ['todo descartado', analisis({ d: [{ dismissed: true }, { dismissed: true, grupo: { id: 'a' } }] as Punto[] })],
    ['REVISAR de la síntesis', analisis({ recommendation: 'REVISAR', summary: 'Mírelo.', newInformation: '' })],
    ['con el aviso del límite', marcarLimiteDeLongitud(analisis(), [{ stage: 'judge' }] as never)],
    ['incompleto', markIncompleteAnalysis(analisis(), [{ stage: 'judge' }] as never)],
    ['con la cola pendiente', { ...analisis(), cola: { comparadas: 5, total: 9 } } as unknown as FinalAnalysis],
  ];
  it.each(escritos)('%s', (_n, a) => {
    const { summary, recommendation, newInformation } = structuredClone(a);
    expect(servido(a)).toMatchObject({ summary, recommendation, newInformation });
    expect(servido(a)).toEqual(a);
  });
  it('y la tanda vacía, con el texto fijo de la síntesis de verdad', async () => {
    const vacia = await synthesizeFinalAnalysis({ newDocumentName: 'geranios', judgments: [] });
    const antes = structuredClone(vacia);
    expect(servido(vacia)).toEqual(antes);
  });
});

describe('resultadoDelJob: el exhaustivo recién terminado no se pierde', () => {
  const lineas: string[] = [];
  beforeEach(() => {
    lineas.length = 0;
    for (const x of ['log', 'warn'] as const) vi.spyOn(console, x).mockImplementation((...a) => { lineas.push(a.join(' ')); });
  });
  it('un análisis: la frase y REVISAR, con su línea', () => {
    expect(resultadoDelJob('j1', analisis({ d: [{}] }))).toMatchObject({
      recommendation: 'REVISAR', summary: 'Hay 1 contradicción con tus documentos. Revísala antes de decidir.',
    });
    expect(lineas).toEqual(['[analysis-jobs] resumen | analisis=j1 | contradicciones=1 | solapamientos=0 | de_indexar_a_revisar=1']);
  });
  it.each([
    ['nulo', null], ['ausente', undefined], ['texto', 'secreto'], ['sin solapamientos', { discrepancies: [{}], summary: 'secreto' }],
    ['sin contradicciones', { overlaps: [{}], summary: 'secreto' }],
  ])('%s: el mismo, y al registro sólo el id', (_n, x) => {
    expect(resultadoDelJob('j1', x)).toBe(x);
    expect(lineas).toEqual(['[analysis-jobs] codigo=RESUMEN_SIN_APLICAR | job=j1 | motivo=sin_forma']);
  });
  it('si algo lanza: el mismo, y al registro sólo el id', () => {
    const roto = { ...analisis({ d: [{}] }), get isDuplicate(): boolean { throw new Error('secreto'); } };
    expect(resultadoDelJob('j1', roto)).toBe(roto);
    expect(lineas).toEqual(['[analysis-jobs] codigo=RESUMEN_SIN_APLICAR | job=j1 | motivo=fallo']);
  });
});

describe('LA REGLA: la pantalla no recomienda con más optimismo que la puerta', () => {
  const casos: FinalAnalysis[] = [];
  for (const d of [[], [{}], [{}, { dismissed: true }]] as Punto[][]) {
    for (const s of [0, 1]) for (const isDuplicate of [false, true]) for (const recommendation of ['INDEXAR', 'REVISAR', 'NO_INDEXAR'] as const) {
      casos.push(analisis({ d, s, isDuplicate, recommendation }));
    }
  }
  it('en las 36 combinaciones: si los hallazgos de corpus cierran la puerta, no sale INDEXAR; con cuentas, tampoco los textos del modelo', () => {
    expect(casos).toHaveLength(36);
    let cerradas = 0;
    for (const a of casos) {
      if (!problemasDelAnalisis(a).hasCorpusIssues) { expect(servido(a)).toBe(a); continue; }
      cerradas++;
      expect(servido(a).recommendation).not.toBe('INDEXAR');
      if (a.discrepancies.length + a.overlaps.length > 0) {
        expect(servido(a).summary).toMatch(/^Hay .* antes de decidir\.$/);
        expect(servido(a).newInformation).toBe('');
      }
    }
    expect(cerradas).toBe(35);
  });

  it('la tanda vacía, con nuestro texto fijo y una contradicción de antes', async () => {
    const vacia = await synthesizeFinalAnalysis({ newDocumentName: 'geranios', judgments: [] });
    expect(vacia).toMatchObject({ recommendation: 'INDEXAR', summary: expect.stringContaining('puede indexarse sin conflicto') });
    expect(servido(vacia)).toBe(vacia);
    const conLaDeAntes = servido({ ...vacia, discrepancies: [{}] as FinalAnalysis['discrepancies'] });
    expect(conLaDeAntes).toMatchObject({
      recommendation: 'REVISAR', newInformation: '', summary: 'Hay 1 contradicción con tus documentos. Revísala antes de decidir.',
    });
  });

  it('LO QUE QUEDA FUERA, escrito para que se vea si cambia: la puerta cierra y sale INDEXAR', () => {
    const fuera = [
      analisis({ d: [{ dismissed: true }] }), analisis({ d: [{ confidence: 'posible' }] }),
      analisis({ styleProblems: [{}] as FinalAnalysis['styleProblems'] }),
    ];
    for (const a of fuera) {
      expect(problemasDelAnalisis(a).hasIssues).toBe(true);
      expect(servido(a).recommendation).toBe('INDEXAR');
    }
  });
});

describe('el cableado (se lee el código)', () => {
  const leer = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  it('el rápido le pasa todo lo que mira, y sirve los tres campos que cambian', () => {
    const ruta = leer('app/api/analyze-v2/route.ts');
    const llamada = ruta.slice(ruta.indexOf('const resumen = conLosHallazgos({'), ruta.indexOf('console.log(lineaDelResumen('));
    for (const campo of ['...analysis,', 'discrepancies: marcado.discrepancies,']) expect(llamada).toContain(campo);
    for (const campo of ['newInformation', 'recommendation', 'summary']) expect(ruta).toContain(`${campo}: resumen.analysis.${campo},`);
  });
  it('las dos que releen, sobre el análisis ya marcado; y el exhaustivo recién hecho', () => {
    expect(leer('app/api/analysis-results/[id]/route.ts')).toMatch(/conLosHallazgos\(\n\s+await marcarAnalisisGuardado\(/);
    expect(leer('app/api/documents/[id]/analysis/route.ts')).toContain('conLosHallazgos(await marcarAnalisisGuardado(');
    expect(leer('app/api/analysis-jobs/[id]/route.ts')).toContain('? resultadoDelJob(job.id, job.result) : null,');
  });
});
