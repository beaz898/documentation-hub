import { describe, it, expect } from 'vitest';
import { contarLaPulsacion, type DocumentoDeLaColaGuardada, type EstadoDeUnaPareja, type EstadoDeLaPareja } from './cuenta';
import { listaDeMarcadas, listaDeInvalidas, resumenDeLasPasadas, type AnalizadoDeLaPasada, type SalidaDeLaPasada } from './pasadas';
import { estadosDeLosLotes } from './estados';
import { repartirEnLotes } from './lotes';

const doc = (codigo: string, puesto: number, pasajes: [number, number][]): DocumentoDeLaColaGuardada => ({
  documentId: `id-${codigo}`, codigo, puesto, mejorScore: 0.9, afin: true, alJuez: false,
  pasajes: pasajes.map(([consulta, trozo]) => ({ consulta, trozo, score: 0.9 })),
});
const estado = (codigo: string, consulta: number, trozo: number, e: EstadoDeLaPareja): EstadoDeUnaPareja =>
  ({ documentId: `id-${codigo}`, consulta, trozo, estado: e });

// NOR-11 con sus tres parejas del choque (FIN-01 9→2, RRHH-09 2→2, RRHH-10 8→2) y un falso amigo.
const cola = [doc('OPE-17', 1, [[0, 0]]), doc('FIN-01', 2, [[9, 2]]), doc('RRHH-09', 3, [[2, 2]]), doc('RRHH-10', 4, [[8, 2]])];
const pasada = (rrhh09: EstadoDeLaPareja, rrhh10: EstadoDeLaPareja, dolares: number): SalidaDeLaPasada => {
  const estados = [estado('OPE-17', 0, 0, 'marcada'), estado('FIN-01', 9, 2, 'marcada'), estado('RRHH-09', 2, 2, rrhh09), estado('RRHH-10', 8, 2, rrhh10)];
  const cuenta = contarLaPulsacion('NOR-11', cola, estados);
  const a: AnalizadoDeLaPasada = {
    ...cuenta, marcadas: listaDeMarcadas(estados, cuenta.cola), invalidas: [],
    lotes: { total: 1, fallidos: {}, consultasSinRespuesta: 0 },
  };
  return { estadoHttp: 200, duracionMs: 1000, porAnalizado: [a], coste: { tokens: { entrada: 10, salida: 5 }, dolares }, peticiones: { total: 1, reintentos: 0, noOk: 0 } };
};

describe('las listas de una pasada', () => {
  it('las marcadas, «consulta → documento · trozo», por consulta y sin las no marcadas', () => {
    const e = [estado('FIN-01', 9, 2, 'marcada'), estado('RRHH-09', 2, 2, 'no_marcada'), estado('OPE-17', 0, 0, 'marcada'), estado('RRHH-10', 8, 2, 'sin_leer')];
    const c = contarLaPulsacion('NOR-11', cola, e).cola;
    expect(listaDeMarcadas(e, c)).toEqual(['0 → OPE-17 · trozo 0', '9 → FIN-01 · trozo 2']);
  });

  it('una marca inválida dice qué número marcó y, si es un pasaje de otra consulta del lote, cuál', () => {
    const [lote] = repartirEnLotes([
      { consulta: 0, texto: 'a', pasajes: [{ documentId: 'id-OPE-17', trozo: 0, score: 0.9, texto: 'p' }] },
      { consulta: 9, texto: 'b', pasajes: [{ documentId: 'id-FIN-01', trozo: 2, score: 0.9, texto: 'q' }] },
    ], 1_000_000);
    const e = estadosDeLosLotes([{ lote, lectura: { ok: true, marcadas: [], contestadas: [0, 9], sinRespuesta: [], invalidas: [
      { consulta: 9, marca: 1, motivo: 'pasaje_fuera_de_la_consulta' },
      { consulta: 9, marca: 7, motivo: 'pasaje_fuera_de_la_consulta' },
      { consulta: 5, marca: null, motivo: 'consulta_fuera_del_lote' },
    ] } }]);
    expect(listaDeInvalidas(e.invalidas, contarLaPulsacion('NOR-11', cola, []).cola)).toEqual([
      { consulta: 9, marca: 1, motivo: 'pasaje_fuera_de_la_consulta', pasajeDelLote: 'OPE-17 · trozo 0' },
      { consulta: 9, marca: 7, motivo: 'pasaje_fuera_de_la_consulta', pasajeDelLote: null },
      { consulta: 5, marca: null, motivo: 'consulta_fuera_del_lote', pasajeDelLote: null },
    ]);
    expect(e.marcasInvalidas).toEqual({ pasaje_fuera_de_la_consulta: 2, consulta_fuera_del_lote: 1 });
  });
});

describe('el resumen de las tres pasadas', () => {
  it('por pareja exigida, en cuántas quedó marcada; encontrar, en cuántas se cumple; la que falla no cuenta y no corre la numeración', () => {
    const r = resumenDeLasPasadas('lote-bajo', [
      pasada('marcada', 'no_marcada', 0.01),
      { estadoHttp: 504, error: 'tiempo' },
      pasada('marcada', 'marcada', 0.02),
    ]);
    expect(r.pasadas).toBe('2 de 3 leídas');
    expect(r.fallidas).toEqual([{ pasada: 2, estadoHttp: 504, error: 'tiempo' }]);
    const n = r.porAnalizado[0];
    expect(n.analizado).toBe('NOR-11');
    expect(n.encontrar.cumpleEn).toBe('1 de 2');
    expect(n.encontrar.parejas.map(p => `${p.pareja}: ${p.marcadaEn}`)).toEqual([
      '9 → FIN-01 · trozo 2: 2 de 2', '2 → RRHH-09 · trozo 2: 2 de 2', '8 → RRHH-10 · trozo 2: 1 de 2',
    ]);
    expect(n.encontrar.parejas[2].estados).toEqual(['no_marcada', 'marcada']);
    expect(n.porPasada.map(p => p.pasada)).toEqual([1, 3]);
    expect(n.porPasada.map(p => p.encontrar)).toEqual([false, true]);
    expect(n.porPasada[0].marcas).toBe('3 de 4 leídas (75,0 %)');
    expect(n.porPasada[0].falsosAmigos).toContain('OPE-17: 1 de 1, 1.º');
    expect(n.porPasada[0].marcadas).toEqual(['0 → OPE-17 · trozo 0', '2 → RRHH-09 · trozo 2', '9 → FIN-01 · trozo 2']);
    expect(r.porPasada.map(p => p.pasada)).toEqual([1, 3]);
    expect(r.dolares).toBe(0.03);
  });

  it('una pareja sin leer no cuenta como marcada', () => {
    const r = resumenDeLasPasadas('lote-bajo', [pasada('sin_leer', 'marcada', 0.01)]);
    expect(r.porAnalizado[0].encontrar.parejas.map(p => p.marcadaEn)).toEqual(['1 de 1', '0 de 1', '1 de 1']);
    expect(r.porAnalizado[0].encontrar.parejas[1].estados).toEqual(['sin_leer']);
  });

  it('sin ninguna pasada buena, no inventa analizados', () => {
    const r = resumenDeLasPasadas('consulta-medio', [{ estadoHttp: 0, error: 'red' }]);
    expect(r).toMatchObject({ pasadas: '0 de 1 leídas', porAnalizado: [], porPasada: [], dolares: 0 });
  });
});
