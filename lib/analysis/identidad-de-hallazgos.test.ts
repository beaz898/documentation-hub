import { describe, expect, it } from 'vitest';
import { huellaDeLaCita, TOPE_DE_ALIAS } from './identidad-de-hallazgos';
import { armar, decidirSinIds, prepararLoRecordado } from './lo-recordado';
import { recordar, recordarSinTumbar, type Contradiccion, type PasadaRecordada } from './memoria-de-hallazgos';
import type { FinalAnalysis } from './tipos-del-analisis-publicado';

/**
 * EL IDENTIFICADOR DEL HALLAZGO, FASE 1 (13/12/2026), con textos inventados: una fila de palabras distintas, y cada
 * tarjeta cita el mismo tramo en los dos lados (el analizado y el candidato son el mismo texto). Así «casan» se decide
 * por cuánto se solapan los tramos, que es lo que mide la regla del 40 %.
 */
const PALABRAS = Array.from({ length: 120 }, (_, i) => `voz${String(i).padStart(3, '0')}`);
const TEXTO = PALABRAS.join(' ');
const CLI = 'cli';
const tramo = (desde: number, hasta: number) => PALABRAS.slice(desde, hasta).join(' ');
const tarjeta = (topic: string, desde: number, hasta: number, extra: Partial<Contradiccion> = {}): Contradiccion =>
  ({ topic, newDocSays: tramo(desde, hasta), existingDocSays: tramo(desde, hasta), existingDocument: 'CLI.docx', existingDocumentId: CLI, confirmedBy: 'juicio', ...extra });

const ids = () => { let n = 0; return () => `id-${++n}`; };
const correr = (memoria: PasadaRecordada[], nuevas: Contradiccion[] = [], texto = TEXTO, nuevoId = ids()) =>
  recordar({ nuevas, memoria, documento: 'nor', analizado: texto, candidatos: new Map([[CLI, texto]]), ahora: '2026-12-13T12:00:00.000Z', nuevoId });
/** Lo que habría salido sin identificador, sobre la misma ventana. */
const sinIds = (memoria: PasadaRecordada[], nuevas: Contradiccion[] = [], texto = TEXTO) => {
  const prep = prepararLoRecordado({ memoria, documento: 'nor', analizado: texto, candidatos: new Map([[CLI, texto]]) });
  const d = decidirSinIds(prep, nuevas, '2026-12-13T12:00:00.000Z');
  return armar(d.lineas, d.nuevas);
};
const pasada = (creado: string, ...discrepancias: Contradiccion[]): PasadaRecordada => ({ creado, discrepancias });
const temas = (ds: Contradiccion[]) => ds.map(d => d.topic);
const idDe = (ds: Contradiccion[], topic: string) => ds.find(d => d.topic === topic)?.hallazgo?.id;

// La deuda del 11/12: a casa con c, c con b y b con d; largos c > a > d > b; a, la más vieja.
const A = tarjeta('a', 0, 21);
const C = tarjeta('c', 0, 28);
const B = tarjeta('b', 23, 31);
const D = tarjeta('d', 27, 41);
const VENTANA = [pasada('2026-12-04T10:00:00.000Z', D), pasada('2026-12-03T10:00:00.000Z', B), pasada('2026-12-02T10:00:00.000Z', C), pasada('2026-12-01T10:00:00.000Z', A)];

describe('el identificador: la primera vez y la deuda', () => {
  it('la primera vez enseña lo de siempre, y cada tarjeta que se queda lleva un id y las huellas de las fundidas', () => {
    const r = correr(VENTANA);
    expect(temas(r.discrepancies)).toEqual(temas(sinIds(VENTANA)));
    expect(temas(r.discrepancies).sort()).toEqual(['a', 'd']);
    const a = r.discrepancies.find(d => d.topic === 'a')!;
    expect(a.hallazgo).toEqual({ id: expect.any(String), alias: [huellaDeLaCita(A), huellaDeLaCita(C)], por: 'reglas' });
    expect(r.discrepancies.find(d => d.topic === 'd')!.hallazgo!.alias).toEqual([huellaDeLaCita(D), huellaDeLaCita(B)]);
    expect(r.contadores['memoria.ids_nuevos']).toBe(2);
    expect(r.contadores['memoria.ids_lineas_de_mas']).toBe(0);
    expect(JSON.stringify(a.hallazgo)).not.toContain('voz'); // huellas, no texto
  });

  it('LA DEUDA: cuando b sale de la ventana, sin id se quedarían c y d; con id se siguen enseñando a y d, con sus ids', () => {
    const r1 = correr(VENTANA);
    const s1 = pasada('2026-12-05T10:00:00.000Z', ...r1.discrepancies);
    const sinB = [s1, VENTANA[0], VENTANA[2], VENTANA[3]];
    expect(temas(sinIds(sinB)).sort()).toEqual(['c', 'd']); // el caso existe
    const r2 = correr(sinB);
    expect(temas(r2.discrepancies).sort()).toEqual(['a', 'd']);
    expect(idDe(r2.discrepancies, 'a')).toBe(idDe(r1.discrepancies, 'a'));
    expect(idDe(r2.discrepancies, 'd')).toBe(idDe(r1.discrepancies, 'd'));
    expect(r2.contadores['memoria.ids_nuevos']).toBe(0);
    expect(r2.contadores['memoria.ids_cambio_por_edicion']).toBe(0);
  });

  it('la segunda pasada enseña las mismas tarjetas, en el mismo orden, con los mismos ids', () => {
    const r1 = correr(VENTANA);
    const r2 = correr([pasada('2026-12-05T10:00:00.000Z', ...r1.discrepancies), ...VENTANA]);
    expect(r2.discrepancies.map(d => [d.topic, d.hallazgo?.id])).toEqual(r1.discrepancies.map(d => [d.topic, d.hallazgo?.id]));
    expect(r2.contadores['memoria.ids_nuevos']).toBe(0);
  });
});

describe('lo que queda distinto de hoy EN LA MISMA PASADA (pregunta del arquitecto, 13/12, 11:30): se cuenta, no se arregla', () => {
  it('UNA LÍNEA MÁS: donde hoy se enseñaría la variante, la que casa sólo con ella sale aparte', () => {
    const r1 = correr(VENTANA);
    const sinB = [pasada('2026-12-05T10:00:00.000Z', ...r1.discrepancies), VENTANA[0], VENTANA[2], VENTANA[3]];
    const N = tarjeta('n', 19, 29); // casa con c (fundida en el id de a), no con a ni con d
    expect(temas(sinIds(sinB, [N])).sort()).toEqual(['c', 'd']); // hoy: se enseña c y N se reencuentra en ella
    const r = correr(sinB, [N]);
    expect(temas(r.discrepancies).sort()).toEqual(['a', 'd', 'n']);
    expect(r.contadores['memoria.ids_lineas_de_mas']).toBe(1);
  });

  it('UNA LÍNEA MENOS: dos estrechas de una pasada vieja sin ids que casan con la ancha que se enseña van a su id', () => {
    const ANCHA = tarjeta('ancha', 0, 40);
    const E1 = tarjeta('e1', 0, 10);
    const E2 = tarjeta('e2', 30, 40);
    const ventana = [pasada('2026-12-05T10:00:00.000Z', { ...ANCHA, hallazgo: { id: 'X', alias: [huellaDeLaCita(ANCHA)], por: 'reglas' } }), pasada('2026-11-01T10:00:00.000Z', E1, E2)];
    expect(temas(sinIds(ventana)).sort()).toEqual(['e1', 'e2']); // hoy: las dos estrechas, y la ancha fundida
    const r = correr(ventana);
    expect(r.discrepancies.map(d => [d.topic, d.hallazgo?.id])).toEqual([['ancha', 'X']]);
    expect(r.contadores['memoria.ids_lineas_de_menos']).toBe(1);
  });
});

describe('el identificador: lo que llega después', () => {
  const S = tarjeta('s', 0, 20);
  const W = tarjeta('w', 2, 22);
  const conId = (d: Contradiccion, id: string, alias = [huellaDeLaCita(d)]) => ({ ...d, hallazgo: { id, alias, por: 'reglas' as const } });

  it('la cita exacta de un alias hereda sin preguntar, y no se enseña', () => {
    const r = correr([pasada('2026-12-05T10:00:00.000Z', conId(S, 'X', [huellaDeLaCita(S), huellaDeLaCita(W)]))], [W]);
    expect(r.discrepancies.map(d => [d.topic, d.hallazgo?.id, d.memoria?.encontradaPorElJuez])).toEqual([['s', 'X', true]]);
    expect(r.contadores['memoria.ids_por_cita_exacta']).toBe(1);
  });

  it('la que casa sólo con una variante (no con la que se enseña) NO hereda: sale aparte con id propio (13/12, 11:30)', () => {
    const W2 = tarjeta('w2', 10, 30); // la mitad de S
    const N = tarjeta('n', 20, 40); // la mitad de W2, y nada de S
    const ventana = [pasada('2026-12-05T10:00:00.000Z', conId(S, 'X', [huellaDeLaCita(S), huellaDeLaCita(W2)])), pasada('2026-12-04T10:00:00.000Z', W2)];
    expect(temas(sinIds(ventana, [N]))).toEqual(['s', 'n']); // sin identificador, N sale aparte
    const r = correr(ventana, [N]);
    expect(r.discrepancies.map(d => [d.topic, d.hallazgo?.id])).toEqual([['s', 'X'], ['n', 'id-1']]);
    expect(r.discrepancies[0].hallazgo!.alias).toEqual([huellaDeLaCita(S), huellaDeLaCita(W2)]);
    expect([r.contadores['memoria.ids_lineas_de_menos'], r.contadores['memoria.ids_lineas_de_mas'], r.contadores['memoria.ids_por_regla']]).toEqual([0, 0, 0]);
  });

  it('lo mismo con una recordada de una pasada vieja sin ids: no hereda por la variante', () => {
    const W2 = tarjeta('w2', 10, 30);
    const N = tarjeta('n', 20, 40);
    const ventana = [pasada('2026-12-05T10:00:00.000Z', conId(S, 'X', [huellaDeLaCita(S), huellaDeLaCita(W2)])), pasada('2026-12-04T10:00:00.000Z', W2), pasada('2026-11-01T10:00:00.000Z', N)];
    expect(correr(ventana).discrepancies.map(d => [d.topic, d.hallazgo?.id])).toEqual([['s', 'X'], ['n', 'id-1']]);
  });

  it('una ancha fundida y dos estrechas distintas que llegan después, de una en una: salen las dos', () => {
    const ANCHA = tarjeta('ancha', 10, 60); // casa con S; no se enseña
    const E1 = tarjeta('e1', 30, 40); // dentro de la ancha, nada de S
    const E2 = tarjeta('e2', 45, 55); // dentro de la ancha, nada de S ni de E1
    let ventana = [pasada('2026-12-05T10:00:00.000Z', conId(S, 'X', [huellaDeLaCita(S), huellaDeLaCita(ANCHA)])), pasada('2026-12-04T10:00:00.000Z', ANCHA)];
    const r1 = correr(ventana, [E1], TEXTO, () => 'E1');
    expect(r1.discrepancies.map(d => [d.topic, d.hallazgo?.id])).toEqual([['s', 'X'], ['e1', 'E1']]);
    ventana = [pasada('2026-12-06T10:00:00.000Z', ...r1.discrepancies), ...ventana];
    const r2 = correr(ventana, [E2], TEXTO, () => 'E2');
    expect(r2.discrepancies.map(d => [d.topic, d.hallazgo?.id])).toEqual([['s', 'X'], ['e1', 'E1'], ['e2', 'E2']]);
  });

  it('la que no casa con ningún conocido lleva un id nuevo', () => {
    const r = correr([pasada('2026-12-05T10:00:00.000Z', conId(S, 'X'))], [tarjeta('otra', 60, 80)]);
    expect(r.discrepancies.map(d => [d.topic, d.hallazgo?.id])).toEqual([['s', 'X'], ['otra', 'id-1']]);
    expect(r.contadores['memoria.ids_nuevos']).toBe(1);
  });

  it('si casa con dos ids hereda el de citas más largas, y los dos ids no se funden', () => {
    const U = tarjeta('u', 28, 53);
    const r = correr([pasada('2026-12-05T10:00:00.000Z', conId(S, 'X'), conId(U, 'Y'))], [tarjeta('n', 10, 40)]);
    expect(r.discrepancies.map(d => [d.topic, d.hallazgo?.id, d.memoria?.encontradaPorElJuez])).toEqual([['s', 'X', false], ['u', 'Y', true]]);
  });

  it('dos conocidos que casan no se funden (lo decidido no se vuelve a repartir), y se cuenta la línea de más', () => {
    const r = correr([pasada('2026-12-05T10:00:00.000Z', conId(S, 'X'), conId(W, 'Y'))]);
    expect(r.discrepancies.map(d => d.hallazgo?.id)).toEqual(['X', 'Y']);
    expect(r.contadores['memoria.ids_lineas_de_mas']).toBe(1);
  });

  it('una tarjeta de una pasada vieja sin ids se coloca entre los conocidos; una que no casa, id nuevo', () => {
    const ventana = [pasada('2026-12-05T10:00:00.000Z', conId(S, 'X')), pasada('2026-11-01T10:00:00.000Z', W, tarjeta('vieja', 60, 80))];
    const r = correr(ventana);
    expect(r.discrepancies.map(d => [d.topic, d.hallazgo?.id])).toEqual([['s', 'X'], ['vieja', 'id-1']]);
    expect(r.discrepancies[0].hallazgo!.alias).toEqual([huellaDeLaCita(S), huellaDeLaCita(W)]);
    expect(r.contadores['memoria.ids_por_regla']).toBe(1);
  });

  it('de cada id se enseña la tarjeta de la pasada MÁS RECIENTE que lo trae', () => {
    const r = correr([pasada('2026-12-06T10:00:00.000Z', conId(W, 'X', [huellaDeLaCita(S), huellaDeLaCita(W)])), pasada('2026-12-05T10:00:00.000Z', conId(S, 'X', [huellaDeLaCita(S), huellaDeLaCita(W)]))]);
    expect(r.discrepancies.map(d => [d.topic, d.hallazgo?.id])).toEqual([['w', 'X']]);
  });

  it('dos ids para la misma tarjeta (dos rápidos a la vez): manda el de la pasada más reciente, y se cuenta', () => {
    const r = correr([pasada('2026-12-05T10:00:01.000Z', conId(S, 'NUEVO')), pasada('2026-12-05T10:00:00.000Z', conId(S, 'VIEJO'))]);
    expect(r.discrepancies.map(d => d.hallazgo?.id)).toEqual(['NUEVO']);
    expect(r.contadores['memoria.ids_alias_en_dos']).toBe(1);
  });
});

describe('el identificador: editar', () => {
  const S = tarjeta('s', 0, 20);
  const W = tarjeta('w', 2, 22);
  const ventana = [pasada('2026-12-05T10:00:00.000Z', { ...S, hallazgo: { id: 'X', alias: [huellaDeLaCita(S), huellaDeLaCita(W)], por: 'reglas' } }), pasada('2026-12-04T10:00:00.000Z', W)];

  it('tras editar, la que casa con la NUEVA enseñada (y no con la vieja) hereda', () => {
    const V = tarjeta('v', 10, 30);
    const M = tarjeta('m', 20, 40); // casa con V, nada de S
    const ventana2 = [pasada('2026-12-05T10:00:00.000Z', { ...S, hallazgo: { id: 'X', alias: [huellaDeLaCita(S), huellaDeLaCita(V)], por: 'reglas' } }), pasada('2026-12-04T10:00:00.000Z', V)];
    expect(correr(ventana2, [M]).discrepancies.map(d => [d.topic, d.hallazgo?.id])).toEqual([['s', 'X'], ['m', 'id-1']]); // sin editar, aparte
    const r = correr(ventana2, [M], TEXTO.replace('voz000', 'cambiado'));
    expect(r.discrepancies.map(d => [d.topic, d.hallazgo?.id, d.memoria?.encontradaPorElJuez])).toEqual([['v', 'X', true]]);
    expect(r.contadores['memoria.ids_cambio_por_edicion']).toBe(1);
  });

  it('si desaparece la cita de la que se enseña y queda otra variante: mismo id, se enseña la otra', () => {
    const editado = TEXTO.replace('voz000', 'cambiado');
    const r = correr(ventana, [], editado);
    expect(r.discrepancies.map(d => [d.topic, d.hallazgo?.id])).toEqual([['w', 'X']]);
    expect(r.contadores['memoria.ids_cambio_por_edicion']).toBe(1);
  });

  it('si no queda ninguna, el error deja de salir; si el texto vuelve, vuelve con su id', () => {
    const editado = TEXTO.replace('voz005', 'cambiado');
    const r = correr(ventana, [], editado);
    expect(r.discrepancies).toEqual([]);
    const vuelve = correr([pasada('2026-12-06T10:00:00.000Z'), ...ventana]);
    expect(vuelve.discrepancies.map(d => [d.topic, d.hallazgo?.id])).toEqual([['s', 'X']]);
  });
});

describe('el identificador: el tope de alias', () => {
  const S = tarjeta('s', 0, 20);
  const falsas = (n: number) => Array.from({ length: n }, (_, i) => `f${String(i).padStart(15, '0')}`);
  const con = (n: number) => [pasada('2026-12-05T10:00:00.000Z', { ...S, hallazgo: { id: 'X', alias: [huellaDeLaCita(S), ...falsas(n)], por: 'reglas' } })];
  const N = tarjeta('n', 1, 21);

  it(`con ${TOPE_DE_ALIAS} no se quita ninguna`, () => {
    const r = correr(con(TOPE_DE_ALIAS - 2), [N]);
    expect(r.discrepancies[0].hallazgo!.alias).toHaveLength(TOPE_DE_ALIAS);
    expect(r.contadores['memoria.ids_en_el_tope']).toBe(0);
  });

  it('al pasarse, sale la que entró antes, nunca la de la tarjeta que se enseña, y se cuenta', () => {
    const r = correr(con(TOPE_DE_ALIAS - 1), [N]);
    const alias = r.discrepancies[0].hallazgo!.alias;
    expect(alias).toHaveLength(TOPE_DE_ALIAS);
    expect(alias[0]).toBe(huellaDeLaCita(S));
    expect(alias).not.toContain(falsas(1)[0]);
    expect(alias[alias.length - 1]).toBe(huellaDeLaCita(N));
    expect(r.discrepancies.map(d => d.topic)).toEqual(['s']);
    expect([r.contadores['memoria.ids_en_el_tope'], r.contadores['memoria.ids_alias_recortados']]).toEqual([1, 1]);
  });
});

describe('el identificador: el orden y los fallos', () => {
  it('el id de cada tarjeta no depende del orden en que llegan', () => {
    const una = correr([pasada('2026-12-04T10:00:00.000Z', D, B, C, A)]);
    const otra = correr([pasada('2026-12-04T10:00:00.000Z', A, C, B, D)]);
    const porTema = (ds: Contradiccion[]) => Object.fromEntries(ds.map(d => [d.topic, d.hallazgo?.id]));
    expect(porTema(una.discrepancies)).toEqual(porTema(otra.discrepancies));
  });

  it('si el identificador falla, sale lo de antes, sin ids, y se cuenta; recordar no lanza', () => {
    const r = correr(VENTANA, [], TEXTO, () => { throw new Error('roto'); });
    expect(temas(r.discrepancies)).toEqual(temas(sinIds(VENTANA)));
    expect(r.discrepancies.every(d => d.hallazgo === undefined)).toBe(true);
    expect(r.contadores['memoria.ids_fallo']).toBe(1);
    expect(r.contadores['memoria.ids_nuevos']).toBeUndefined();
  });

  it('recordarSinTumbar pasa el nuevoId y no lanza', async () => {
    const analysis = { discrepancies: [], pipelineCounters: {} } as unknown as FinalAnalysis;
    const r = await recordarSinTumbar(analysis, {
      documento: 'nor', analizado: TEXTO, ahora: '2026-12-13T12:00:00.000Z', nuevoId: ids(),
      leerMemoria: async () => VENTANA, leerCandidatos: async () => new Map([[CLI, TEXTO]]),
    });
    expect(r.discrepancies.map(d => d.hallazgo?.id).sort()).toEqual(['id-1', 'id-2']);
    expect(r.pipelineCounters?.['memoria.fallo']).toBe(0);
  });
});
