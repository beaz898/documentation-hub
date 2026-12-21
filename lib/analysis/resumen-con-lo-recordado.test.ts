import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  conLoRecordado, fraseDeLoRecordado, lineaDeLoRecordado, problemasQueElJuezNoHaVueltoAVer, type PuntoRecordado,
} from './resumen-con-lo-recordado';

const recordado = (extra: Partial<PuntoRecordado> = {}): PuntoRecordado => ({ memoria: { encontradaPorElJuez: false }, ...extra });
const visto = (extra: Partial<PuntoRecordado> = {}): PuntoRecordado => ({ memoria: { encontradaPorElJuez: true }, ...extra });
const g = (id: string) => ({ grupo: { id } });

describe('problemasQueElJuezNoHaVueltoAVer', () => {
  it('cuenta las tarjetas sueltas recordadas, una por tarjeta', () => {
    expect(problemasQueElJuezNoHaVueltoAVer([recordado(), recordado(), visto()])).toBe(2);
  });

  it('un grupo con UN punto reencontrado está visto entero, aunque los demás no', () => {
    expect(problemasQueElJuezNoHaVueltoAVer([recordado(g('a')), visto(g('a')), recordado(g('a'))])).toBe(0);
  });

  it('un grupo recordado entero cuenta UNO, no uno por punto', () => {
    expect(problemasQueElJuezNoHaVueltoAVer([recordado(g('a')), recordado(g('a')), recordado(g('b'))])).toBe(2);
  });

  it('lo descartado no cuenta: un grupo con todo descartado no, uno con algo sin descartar sí', () => {
    const lista = [
      recordado({ ...g('a'), dismissed: true }), recordado({ ...g('a'), dismissed: true }),
      recordado({ ...g('b'), dismissed: true }), recordado(g('b')),
      recordado({ dismissed: true }),
    ];
    expect(problemasQueElJuezNoHaVueltoAVer(lista)).toBe(1);
  });

  it('un punto reencontrado y descartado sigue haciendo visto su grupo', () => {
    expect(problemasQueElJuezNoHaVueltoAVer([visto({ ...g('a'), dismissed: true }), recordado(g('a'))])).toBe(0);
  });

  it('sin marca de memoria es de esta pasada: visto (el exhaustivo, lo guardado antes del 07/12)', () => {
    expect(problemasQueElJuezNoHaVueltoAVer([{}, { ...g('a') }, recordado(g('a'))])).toBe(0);
  });

  it('las «posible» ni cuentan ni hacen visto su grupo', () => {
    expect(problemasQueElJuezNoHaVueltoAVer([recordado({ confidence: 'posible' })])).toBe(0);
    expect(problemasQueElJuezNoHaVueltoAVer([visto({ ...g('a'), confidence: 'posible' }), recordado(g('a'))])).toBe(1);
  });
});

describe('fraseDeLoRecordado', () => {
  it('singular y plural, sin «puntos»', () => {
    expect(fraseDeLoRecordado(1)).toBe('Sigue 1 problema encontrado en análisis anteriores.');
    expect(fraseDeLoRecordado(5)).toBe('Siguen 5 problemas encontrados en análisis anteriores.');
  });
});

describe('conLoRecordado', () => {
  it('INDEXAR pasa a REVISAR y el resumen termina con la frase', () => {
    const r = conLoRecordado({ recommendation: 'INDEXAR', summary: 'Sin contradicciones.  ', discrepancies: [recordado()] });
    expect(r.analysis.recommendation).toBe('REVISAR');
    expect(r.analysis.summary).toBe('Sin contradicciones. Sigue 1 problema encontrado en análisis anteriores.');
    expect(r.sinVer).toBe(1);
    expect(r.deIndexarARevisar).toBe(true);
  });

  it('REVISAR y NO_INDEXAR no se tocan, pero la frase va igual', () => {
    for (const rec of ['REVISAR', 'NO_INDEXAR']) {
      const r = conLoRecordado({ recommendation: rec, summary: 'Hay cosas.', discrepancies: [recordado(), recordado()] });
      expect(r.analysis.recommendation).toBe(rec);
      expect(r.analysis.summary).toBe('Hay cosas. Siguen 2 problemas encontrados en análisis anteriores.');
      expect(r.deIndexarARevisar).toBe(false);
    }
  });

  it('sin resumen, el resumen es la frase', () => {
    expect(conLoRecordado<{ recommendation: string; summary?: string; discrepancies: PuntoRecordado[] }>(
      { recommendation: 'INDEXAR', discrepancies: [recordado()] },
    ).analysis.summary)
      .toBe('Sigue 1 problema encontrado en análisis anteriores.');
  });

  it('con N = 0 devuelve el MISMO objeto: INDEXAR se queda', () => {
    const a = { recommendation: 'INDEXAR', summary: 'Bien.', discrepancies: [visto(), recordado({ dismissed: true })] };
    const r = conLoRecordado(a);
    expect(r.analysis).toBe(a);
    expect(r).toMatchObject({ sinVer: 0, deIndexarARevisar: false });
  });

  it('no toca lo que recibe: devuelve una copia', () => {
    const lista = [recordado()];
    const a = { recommendation: 'INDEXAR', summary: 'Bien.', discrepancies: lista, otro: 7 };
    const r = conLoRecordado(a);
    expect(a.recommendation).toBe('INDEXAR');
    expect(a.summary).toBe('Bien.');
    expect(r.analysis).not.toBe(a);
    expect(r.analysis.discrepancies).toBe(lista);
    expect(r.analysis.otro).toBe(7);
  });

  it('lo que no tiene forma de análisis sale igual', () => {
    for (const x of [null, undefined, 'texto', { summary: 'x' }, { discrepancies: 'no' }]) {
      expect(conLoRecordado(x)).toEqual({ analysis: x, sinVer: 0, deIndexarARevisar: false });
    }
  });

  it('la línea del registro, sólo números', () => {
    const r = conLoRecordado({ recommendation: 'INDEXAR', discrepancies: [recordado()] });
    expect(lineaDeLoRecordado('analyze-v2', 'x1', r)).toBe('[analyze-v2] resumen | analisis=x1 | sin_ver=1 | de_indexar_a_revisar=1');
    expect(lineaDeLoRecordado('analyze-v2', 'x1', conLoRecordado({ discrepancies: [] }))).toBe('[analyze-v2] resumen | analisis=x1 | sin_ver=0 | de_indexar_a_revisar=0');
  });

  describe('con la cola: la recomendación se decide con todo lo que se enseña (arquitecto, 21/12, 12:55)', () => {
    const cola = { comparadas: 5, total: 9 };

    it('una contradicción de ESTA tanda con INDEXAR pasa a REVISAR, y el resumen no cambia', () => {
      const a = { recommendation: 'INDEXAR', summary: 'Puede indexarse.', discrepancies: [visto()], cola };
      const r = conLoRecordado(a);
      expect(r.analysis.recommendation).toBe('REVISAR');
      expect(r.analysis.summary).toBe('Puede indexarse.');
      expect(r).toMatchObject({ sinVer: 0, deIndexarARevisar: true });
      expect(a.recommendation).toBe('INDEXAR');
    });

    it('sin resumen, no se inventa uno', () => {
      const r = conLoRecordado<Record<string, unknown>>({ recommendation: 'INDEXAR', discrepancies: [{}], cola });
      expect(r.analysis.recommendation).toBe('REVISAR');
      expect('summary' in r.analysis).toBe(false);
    });

    it('lo traído o recordado, igual que sin la cola: REVISAR y la frase', () => {
      const r = conLoRecordado({ recommendation: 'INDEXAR', summary: 'Bien.', discrepancies: [recordado()], cola });
      expect(r.analysis).toMatchObject({ recommendation: 'REVISAR', summary: 'Bien. Sigue 1 problema encontrado en análisis anteriores.' });
    });

    it('todo descartado, o sólo «posible», o la lista vacía: INDEXAR se queda y el objeto es el mismo', () => {
      for (const discrepancies of [[visto({ dismissed: true })], [visto({ confidence: 'posible' })], []]) {
        const a = { recommendation: 'INDEXAR', summary: 'Bien.', discrepancies, cola };
        const r = conLoRecordado(a);
        expect(r.analysis).toBe(a);
        expect(r.deIndexarARevisar).toBe(false);
      }
    });

    it('REVISAR y NO_INDEXAR no se tocan', () => {
      for (const rec of ['REVISAR', 'NO_INDEXAR']) {
        const a = { recommendation: rec, summary: 'x', discrepancies: [visto()], cola };
        expect(conLoRecordado(a).analysis).toBe(a);
      }
    });

    it('SIN la cola (o con cola nula), una contradicción de esta tanda deja INDEXAR como antes', () => {
      for (const extra of [{}, { cola: null }, { cola: undefined }]) {
        const a = { recommendation: 'INDEXAR', summary: 'Bien.', discrepancies: [visto()], ...extra };
        expect(conLoRecordado(a).analysis).toBe(a);
      }
    });

    it('la ruta del rápido le pasa la cola', () => {
      const ruta = readFileSync('app/api/analyze-v2/route.ts', 'utf8');
      const llamada = ruta.slice(ruta.indexOf('const resumen = conLoRecordado({'), ruta.indexOf('console.log(lineaDeLoRecordado('));
      expect(llamada).toContain('cola: analysis.cola,');
    });
  });

  it('ignora entradas de la lista que no son objetos', () => {
    expect(conLoRecordado({ recommendation: 'INDEXAR', discrepancies: [null, 3, recordado()] }).sinVer).toBe(1);
  });
});
