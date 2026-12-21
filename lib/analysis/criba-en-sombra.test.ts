import { describe, it, expect, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  calcularLaCriba,
  cerrarLaCriba,
  interruptorDeLaCribaEnSombra,
  INTERRUPTOR_DE_LA_CRIBA_EN_SOMBRA,
  TOPE_DE_LA_COLA_GUARDADA,
  type PasajeDeUnaConsulta,
  type EstadoDeLaCriba,
} from './criba-en-sombra';
import { mergeCounters } from './counters';

const p = (documentId: string, chunkIndex: number, score: number): PasajeDeUnaConsulta => ({ documentId, chunkIndex, score });

function congelar<T>(x: T): T {
  if (x && typeof x === 'object') {
    for (const v of Object.values(x as object)) congelar(v);
    Object.freeze(x);
  }
  return x;
}

function calcular(porConsulta: PasajeDeUnaConsulta[][], afines: string[] = [], topK = 5) {
  return calcularLaCriba({ porConsulta, afines: new Set(afines), topK, msBusqueda: 42, consultasDelPreambulo: 0, documentosEnElCorpus: 8 });
}

describe('calcularLaCriba — el mejor pasaje de cada documento, por consulta', () => {
  it('un documento con varios trozos en UNA consulta cuenta un trozo del analizado y una pareja (la mejor)', () => {
    const c = calcular([[p('A', 3, 0.8), p('A', 7, 0.9), p('A', 1, 0.7)]]);
    expect(c.cola).toHaveLength(1);
    expect(c.cola[0]).toMatchObject({ documentId: 'A', trozos: 1, mejorScore: 0.9 });
    expect(c.cola[0].parejas).toEqual([{ consulta: 0, trozo: 7, score: 0.9 }]);
  });

  it('trozos = consultas que lo encuentran; parejas = las tres mejores, una por consulta, por score', () => {
    const c = calcular([
      [p('A', 0, 0.71)],
      [p('A', 1, 0.75), p('A', 2, 0.74)],
      [p('A', 5, 0.90)],
      [p('A', 9, 0.80)],
    ]);
    expect(c.cola[0].trozos).toBe(4);
    expect(c.cola[0].parejas).toEqual([
      { consulta: 2, trozo: 5, score: 0.9 },
      { consulta: 3, trozo: 9, score: 0.8 },
      { consulta: 1, trozo: 1, score: 0.75 },
    ]);
  });

  it('LA COLA VA POR EL MEJOR PASAJE, NO POR CUÁNTOS: una sola frase muy parecida pasa delante del que tapa', () => {
    // T llena las consultas 0 y 1 con sus trozos (el que tapa); X aparece una vez, con el mejor pasaje de todos.
    const c = calcular([
      [p('T', 0, 0.85), p('T', 1, 0.84), p('T', 2, 0.83)],
      [p('T', 3, 0.84), p('T', 4, 0.83), p('T', 5, 0.82)],
      [p('X', 7, 0.91), p('T', 6, 0.80)],
    ]);
    expect(c.cola.map(d => [d.documentId, d.puesto, d.trozos])).toEqual([['X', 1, 1], ['T', 2, 3]]);
    // Las dos consultas que T llena encuentran UN documento cada una.
    expect(c.documentosPorTrozo.slice(0, 3)).toEqual([0, 2, 1]);
  });

  it('desempates: mismo mejor pasaje → más trozos delante; después, el id', () => {
    const c = calcular([
      [p('B', 0, 0.8), p('C', 0, 0.8), p('A', 0, 0.8)],
      [p('C', 1, 0.7)],
    ]);
    expect(c.cola.map(d => d.documentId)).toEqual(['C', 'A', 'B']);
    expect(c.cola.map(d => d.puesto)).toEqual([1, 2, 3]);
  });

  it('el trozo de RELLENO: una consulta que encuentra a todos va al cubo alto del histograma', () => {
    const relleno = ['A', 'B', 'C', 'D', 'E'].map((d, i) => p(d, i, 0.75));
    const c = calcular([relleno, [p('A', 9, 0.9)], []]);
    expect(c.documentosPorTrozo).toEqual([1, 1, 0, 0, 0, 1]);
    expect(c.documentosPorTrozo).toHaveLength(6); // topK + 1
    expect(c.consultas).toBe(3);
  });

  it('el histograma no se sale de su longitud aunque una consulta traiga más documentos que topK', () => {
    const c = calcular([['A', 'B', 'C', 'D'].map((d, i) => p(d, i, 0.8))], [], 2);
    expect(c.documentosPorTrozo).toEqual([0, 0, 1]);
  });

  it('un score que no es un número no cuenta', () => {
    const c = calcular([[p('A', 0, Number.NaN), p('B', 0, 0.8)]]);
    expect(c.cola.map(d => d.documentId)).toEqual(['B']);
    expect(c.documentosPorTrozo[1]).toBe(1);
  });

  it('afín = pasó el corte de la recuperación', () => {
    const c = calcular([[p('A', 0, 0.9), p('B', 0, 0.8)]], ['B']);
    expect(c.cola.map(d => [d.documentId, d.afin])).toEqual([['A', false], ['B', true]]);
  });

  it('es PURA: con la entrada congelada no lanza y no la toca', () => {
    const entrada = congelar([[p('A', 0, 0.9), p('B', 1, 0.8)], [p('A', 2, 0.7)]]);
    const copia = JSON.stringify(entrada);
    expect(() => calcularLaCriba({ porConsulta: entrada, afines: new Set(['A']), topK: 5, msBusqueda: 1, consultasDelPreambulo: 1, documentosEnElCorpus: null })).not.toThrow();
    expect(JSON.stringify(entrada)).toBe(copia);
  });
});

describe('cerrarLaCriba — lo que se añade al análisis', () => {
  it('APAGADA: ni campo ni contadores, y fundir no cambia nada', () => {
    const r = cerrarLaCriba({ estado: 'apagada' }, new Set(['A']));
    expect('campo' in r).toBe(false);
    expect(r.contadores).toEqual({});
    const previos = { 'seleccion.candidatos_recuperados': 3 } as const;
    expect(mergeCounters(previos, r.contadores)).toEqual(mergeCounters(previos));
  });

  it('FALLO: sólo criba.fallo, sin campo', () => {
    const r = cerrarLaCriba({ estado: 'fallo' }, new Set());
    expect(r.campo).toBeUndefined();
    expect(r.contadores).toEqual({ 'criba.fallo': 1 });
  });

  it('calculada: marca quién fue al juez y cuenta los no comparados sobre la cola ENTERA, también más allá del tope', () => {
    const n = TOPE_DE_LA_COLA_GUARDADA + 20;
    const consulta = Array.from({ length: n }, (_, i) => p(`d${String(i).padStart(4, '0')}`, 0, 0.9 - i / 10000));
    const estado: EstadoDeLaCriba = { estado: 'calculada', criba: calcular([consulta], [], n) };
    const r = cerrarLaCriba(estado, new Set(['d0001', 'd0110']));
    expect(r.campo?.cola).toHaveLength(TOPE_DE_LA_COLA_GUARDADA);
    expect(r.campo?.documentosConIndicios).toBe(n);
    expect(r.campo?.cola[1]).toMatchObject({ documentId: 'd0001', alJuez: true });
    expect(r.campo?.cola[0].alJuez).toBe(false);
    expect(r.contadores).toEqual({
      'criba.documentos_con_indicios': n,
      'criba.con_indicios_no_comparados': n - 2,
      'criba.al_juez_fuera_de_la_cola': 0,
      'criba.pasajes_recortados': 0,
      'criba.corpus_sin_contar': 0,
    });
    expect(r.campo).toMatchObject({ version: 2, consultas: 1, topK: n, msBusqueda: 42, topeDeLaColaGuardada: TOPE_DE_LA_COLA_GUARDADA });
  });

  it('un documento juzgado que no está en la cola se cuenta (esperado cero)', () => {
    const estado: EstadoDeLaCriba = { estado: 'calculada', criba: calcular([[p('A', 0, 0.9)]]) };
    expect(cerrarLaCriba(estado, new Set(['Z'])).contadores['criba.al_juez_fuera_de_la_cola']).toBe(1);
  });

  it('cero indicios: los cinco contadores, a cero, y el campo con la cola vacía', () => {
    const r = cerrarLaCriba({ estado: 'calculada', criba: calcular([[], []]) }, new Set());
    expect(r.contadores).toEqual({
      'criba.documentos_con_indicios': 0, 'criba.con_indicios_no_comparados': 0, 'criba.al_juez_fuera_de_la_cola': 0,
      'criba.pasajes_recortados': 0, 'criba.corpus_sin_contar': 0,
    });
    expect(r.campo?.cola).toEqual([]);
    expect(r.campo?.documentosPorTrozo[0]).toBe(2);
  });

  it('lo guardado no comparte objetos con lo calculado', () => {
    const criba = calcular([[p('A', 0, 0.9)]]);
    const r = cerrarLaCriba({ estado: 'calculada', criba }, new Set());
    r.campo!.cola[0].parejas[0].score = 0;
    r.campo!.documentosPorTrozo[0] = 99;
    expect(criba.cola[0].parejas[0].score).toBe(0.9);
    expect(criba.documentosPorTrozo[0]).toBe(0);
  });

  it('los seis contadores viajan: están en el catálogo', () => {
    const todos = {
      'criba.documentos_con_indicios': 1, 'criba.con_indicios_no_comparados': 1, 'criba.al_juez_fuera_de_la_cola': 1,
      'criba.pasajes_recortados': 1, 'criba.corpus_sin_contar': 1, 'criba.fallo': 1,
    };
    expect(mergeCounters(todos)).toEqual(todos);
  });
});

describe('el interruptor ANALYSIS_CRIBA_SOMBRA — falla cerrado', () => {
  afterEach(() => { vi.unstubAllEnvs(); });
  it.each([
    [undefined, false], ['1', true], ['0', false], ['true', false], [' 1', false], ['', false],
  ])('%s → %s', (valor, esperado) => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    if (valor === undefined) delete process.env[INTERRUPTOR_DE_LA_CRIBA_EN_SOMBRA];
    else vi.stubEnv(INTERRUPTOR_DE_LA_CRIBA_EN_SOMBRA, valor);
    expect(interruptorDeLaCribaEnSombra()).toBe(esperado);
  });
});

describe('arquitectura: la sombra sólo AÑADE', () => {
  const leer = (f: string) => fs.readFileSync(path.join(process.cwd(), f), 'utf8');

  it('se calcula en un solo sitio, sólo en el rápido y con el interruptor', () => {
    const r = leer('lib/analysis/retrieval.ts');
    expect(r.split('calcularLaCriba(').length - 1).toBe(1);
    expect(r).toContain('if (!isExhaustive && interruptorDeLaCribaEnSombra()) {');
  });

  it('en el pipeline nadie la lee salvo la cola: se recibe, se cierra en las tres salidas, se le pregunta si estuvo encendida y se le da a la cola', () => {
    const t = leer('lib/analysis/pipeline.ts');
    // 17/12/2026 (fase 1, commit 2b): la quinta, la pregunta de las parejas comparadas (`laSombraEstaEncendida`).
    // 21/12/2026 (commit 3b): la sexta, la cola, que la LEE detrás de su interruptor (`laColaDeLaPasada`).
    expect(t.split('cribaEnSombra').length - 1).toBe(6);
    expect(t.split('criba: cribaEnSombra,').length - 1).toBe(1);
    expect(t.indexOf('criba: cribaEnSombra,')).toBeGreaterThan(t.indexOf('const laCola = await laColaDeLaPasada({'));
    expect(t.split('laSombraEstaEncendida(cribaEnSombra)').length - 1).toBe(1);
    expect(t.split('cerrarLaCriba(cribaEnSombra, ').length - 1).toBe(3);
    // Las dos salidas tempranas no juzgan a nadie; la final, a los que eligió el rerank.
    expect(t.split('cerrarLaCriba(cribaEnSombra, new Set()),').length - 1).toBe(2);
    expect(t.split('cerrarLaCriba(cribaEnSombra, new Set(reranked.map(c => c.documentId)))').length - 1).toBe(1);
  });

  it('withCounters funde sus contadores y añade el campo sólo si lo hay', () => {
    const t = leer('lib/analysis/pipeline.ts');
    expect(t).toContain('pipelineCounters: mergeCounters(counters, criba.contadores),');
    expect(t).toContain('...(criba.campo !== undefined ? { criba: criba.campo } : {}),');
  });

  it('ningún otro fichero de lib/, app/ ni worker/ la calcula o la cierra', () => {
    const permitidos = new Set(['lib/analysis/retrieval.ts', 'lib/analysis/pipeline.ts', 'lib/analysis/criba-en-sombra.ts']);
    const fuera: string[] = [];
    const recorrer = (dir: string) => {
      for (const e of fs.readdirSync(path.join(process.cwd(), dir), { withFileTypes: true })) {
        const rel = `${dir}/${e.name}`;
        if (e.isDirectory()) { if (e.name !== 'node_modules') recorrer(rel); continue; }
        if (!/\.tsx?$/.test(e.name) || /\.test\.tsx?$/.test(e.name) || permitidos.has(rel)) continue;
        if (/calcularLaCriba|cerrarLaCriba/.test(leer(rel))) fuera.push(rel);
      }
    };
    for (const d of ['lib', 'app', 'worker/src']) recorrer(d);
    expect(fuera).toEqual([]);
  });
});
