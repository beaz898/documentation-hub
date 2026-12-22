import { describe, expect, it } from 'vitest';
import type { ReviewAnalysisSummary } from '@/hooks/review/useReviewList';
import type { CifrasDeLaCola } from '@/lib/analysis/frase-de-la-cola';
import { textoDeContradicciones, textoDeLaVersionRetenida } from './texto-de-la-version-retenida';

/** 4b (arquitecto, 22/12/2026, 14:45, punto 3.1): la fila de la bandeja de una versión nueva que el portero no activó. */
const resumen = (o: {
  contradicciones?: number; problemas?: number | null; duplicados?: number; solapamientos?: number; estilo?: number;
  recomendacion?: ReviewAnalysisSummary['recommendation']; cola?: CifrasDeLaCola | null;
}): ReviewAnalysisSummary => ({
  hasDetail: true,
  recommendation: o.recomendacion === undefined ? 'INDEXAR' : o.recomendacion,
  analyzedAt: '2026-12-22T10:00:00.000Z',
  counts: {
    contradictions: o.contradicciones ?? 0, contradictionsConfirmed: 0, minorInconsistencies: 0,
    duplicates: o.duplicados ?? 0, overlaps: o.solapamientos ?? 0, styleProblems: o.estilo ?? 0,
    ...(o.problemas !== undefined ? { problems: o.problemas } : {}),
  },
  ...(o.cola !== undefined ? { cola: o.cola } : {}),
});
const cola = (comparadas: number, conIndicios: number, sinCandidato = 0): CifrasDeLaCola => ({ comparadas, conIndicios, sinCandidato });

describe('la fila de una versión retenida', () => {
  const TABLA: Array<[string, ReviewAnalysisSummary, string]> = [
    ['sólo la cola, quedan',
      resumen({ cola: cola(5, 13) }),
      'Versión nueva sin activar: Comparado a fondo con 5 de 13 documentos con indicios. Quedan 8.'],
    ['sólo la cola, queda 1 y 1 sin comparar',
      resumen({ cola: cola(11, 13, 1) }),
      'Versión nueva sin activar: Comparado a fondo con 11 de 13 documentos con indicios. Queda 1. 1 no se ha podido comparar.'],
    ['sólo la cola, Y = 0 y X > 0 (N < M: el portero la retiene igual)',
      resumen({ cola: cola(11, 13, 2) }),
      'Versión nueva sin activar: Comparado a fondo con 11 de 13 documentos con indicios. 2 no se han podido comparar.'],
    ['hallazgos y la cola',
      resumen({ problemas: 1, solapamientos: 2, cola: cola(5, 13) }),
      'Versión nueva con hallazgos: 1 contradicción · 2 solapamientos · Comparado a fondo con 5 de 13 documentos con indicios. Quedan 8.'],
    ['hallazgos con N = M: sin frase',
      resumen({ problemas: 2, cola: cola(13, 13) }),
      'Versión nueva con hallazgos: 2 contradicciones'],
    ['un duplicado y la cola',
      resumen({ duplicados: 1, cola: cola(0, 1) }),
      'Versión nueva con hallazgos: 1 duplicado · Comparado a fondo con 0 de 1 documento con indicios. Queda 1.'],
    ['retenida por la recomendación, con la cola',
      resumen({ recomendacion: 'REVISAR', cola: cola(5, 13) }),
      'Versión nueva con hallazgos: hallazgos en el corpus · Comparado a fondo con 5 de 13 documentos con indicios. Quedan 8.'],
    ['el estilo no retiene: con la cola, sin activar',
      resumen({ estilo: 4, cola: cola(5, 13) }),
      'Versión nueva sin activar: Comparado a fondo con 5 de 13 documentos con indicios. Quedan 8.'],
    ['M = 0: como hoy',
      resumen({ problemas: 1, cola: cola(0, 0) }),
      'Versión nueva con hallazgos: 1 contradicción'],
    ['sin la cola (null): como hoy',
      resumen({ contradicciones: 3, cola: null }),
      'Versión nueva con hallazgos: 3 contradicciones'],
    ['servidor anterior (sin el campo): como hoy',
      resumen({ contradicciones: 0 }),
      'Versión nueva con hallazgos: hallazgos en el corpus'],
    ['problemas manda sobre contradicciones (descartadas)',
      resumen({ contradicciones: 3, problemas: 0, cola: cola(2, 3) }),
      'Versión nueva sin activar: Comparado a fondo con 2 de 3 documentos con indicios. Queda 1.'],
    ['problemas null: la cifra de siempre',
      resumen({ contradicciones: 2, problemas: null, cola: cola(2, 3) }),
      'Versión nueva con hallazgos: 2 contradicciones · Comparado a fondo con 2 de 3 documentos con indicios. Queda 1.'],
  ];
  it.each(TABLA)('%s', (_caso, a, esperado) => {
    expect(textoDeLaVersionRetenida(a)).toBe(esperado);
  });
});

/** 4b (arquitecto, 22/12/2026, 16:55, punto 2a): con tilde en singular. La usan las dos líneas de la fila. */
describe('las contradicciones de la fila', () => {
  const counts = (contradictions: number, problems?: number | null): ReviewAnalysisSummary['counts'] => ({
    ...resumen({}).counts, contradictions, ...(problems !== undefined ? { problems } : {}),
  });
  it('1 contradicción; 2 contradicciones; con 0, nada', () => {
    expect(textoDeContradicciones(counts(1))).toBe('1 contradicción');
    expect(textoDeContradicciones(counts(2))).toBe('2 contradicciones');
    expect(textoDeContradicciones(counts(0))).toBeNull();
  });
  it('por problema y sin lo descartado cuando viene; si no, la de siempre', () => {
    expect(textoDeContradicciones(counts(5, 1))).toBe('1 contradicción');
    expect(textoDeContradicciones(counts(5, 0))).toBeNull();
    expect(textoDeContradicciones(counts(2, null))).toBe('2 contradicciones');
  });
});
