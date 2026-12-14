import { describe, expect, it } from 'vitest';
import { contadoresDelEncendido } from './contadores-del-arbitro';
import { HUELLA_DE_LA_PREGUNTA } from './enunciado-del-arbitro';
import { huellaDeLaCita } from './identidad-de-hallazgos';
import { recordar, type Contradiccion, type PasadaRecordada } from './memoria-de-hallazgos';
import { recordarConArbitro } from './recordar-con-arbitro';
import type { LlamarAlArbitro } from './preguntar-al-arbitro';

/**
 * LA VARIANTE POR REGLA EN EL CAMINO ENCENDIDO (a′, 14/12/2026, 19:45). Con un árbitro falso: nunca se llama al modelo.
 * Los textos, como en `identidad-con-arbitro.test.ts`: palabras de 6 letras, tres seguidas pasan la puerta.
 * T7 cita las palabras 0–12 en los dos lados; su variante V, 2–12 en el analizado y 0–12 en el candidato (el caso de las
 * 19:17: el mismo candidato, y al analizado de V le falta el principio). W se solapa con T7 sin estar dentro: no es variante.
 */
const PALABRAS = Array.from({ length: 200 }, (_, i) => `voz${String(i).padStart(3, '0')}`);
const TEXTO = PALABRAS.join(' ');
const CLI = 'cli';
const tramo = (desde: number, hasta: number) => PALABRAS.slice(desde, hasta).join(' ');
const tarjeta = (topic: string, a: [number, number], c: [number, number]): Contradiccion =>
  ({ topic, newDocSays: tramo(...a), existingDocSays: tramo(...c), existingDocument: 'CLI.docx', existingDocumentId: CLI, confirmedBy: 'juicio' });
const pasada = (creado: string, ...discrepancias: Contradiccion[]): PasadaRecordada => ({ creado, discrepancias });
const ids = (p: string) => { let n = 0; return () => `${p}-${++n}`; };
const AHORA = '2026-12-14T20:00:00.000Z';
const T7 = tarjeta('residuos·t7', [0, 12], [0, 12]);
const V = tarjeta('residuos·v', [2, 12], [0, 12]);
const W = tarjeta('plazo·w', [9, 30], [9, 30]);

/** El árbitro falso: agrupa por el dato del título (lo de antes de «·»); `modo(n)` cambia la llamada n. */
function arbitro(modo: (n: number) => 'bien' | 'separadas' | 'juntas' = () => 'bien') {
  const prompts: string[] = [];
  const llamar: LlamarAlArbitro = async prompt => {
    prompts.push(prompt);
    const ts = [...prompt.matchAll(/^\[([A-Z])\] Título: «([^»]*)»/gm)].map(x => ({ l: x[1], dato: x[2].split('·')[0] }));
    const m = modo(prompts.length);
    if (m === 'separadas') return JSON.stringify({ G1: ts.map(t => [t.l]) });
    if (m === 'juntas') return JSON.stringify({ G1: [ts.map(t => t.l)] });
    const por = new Map<string, string[]>();
    for (const t of ts) por.set(t.dato, [...(por.get(t.dato) ?? []), t.l]);
    return JSON.stringify({ G1: [...por.values()] });
  };
  return { llamar, prompts };
}
const apagado = (memoria: PasadaRecordada[], nuevas: Contradiccion[] = [], nuevoId = ids('id')) =>
  recordar({ nuevas, memoria, documento: 'nor', analizado: TEXTO, candidatos: new Map([[CLI, TEXTO]]), ahora: AHORA, nuevoId });
const encendido = (memoria: PasadaRecordada[], llamar: LlamarAlArbitro, o: { nuevas?: Contradiccion[]; descartadas?: (ts: Contradiccion[]) => Promise<boolean[]> } = {}) =>
  recordarConArbitro({
    nuevas: o.nuevas ?? [], memoria, documento: 'nor', analizado: TEXTO, candidatos: new Map([[CLI, TEXTO]]), ahora: AHORA,
    nuevoId: ids('nuevo'), llamar, descartadas: o.descartadas ?? (async ts => ts.map(() => false)),
  });
const linea = (ds: Contradiccion[]) => ds.map(d => [d.topic, d.hallazgo?.id]);

/** Una tarjeta con su id de la fase 1, sola (juntas, la regla del tramo las habría juntado). */
const conId = (d: Contradiccion, p: string) => apagado([pasada('2026-12-13T08:00:00.000Z', d)], [], ids(p)).discrepancies[0];
/** La pasada de las 19:17: T7 y V con sus ids, y el árbitro los declaró distintos. */
const laDeE = () => {
  const [t7, v] = [conId(T7, 't7'), conId(V, 'v')];
  const marca = (d: Contradiccion, otro: string): Contradiccion => ({ ...d, hallazgo: { ...d.hallazgo!, por: 'arbitro', enunciado: HUELLA_DE_LA_PREGUNTA, distintos: [otro] } });
  return pasada('2026-12-14T19:17:00.000Z', marca(t7, 'v-1'), marca(v, 't7-1'));
};

describe('la variante en el encendido', () => {
  it('LA PRIMERA VEZ: el juez trae V; se junta a T7 sin preguntar, sale T7 con su id, y la huella de V es alias', async () => {
    const a = arbitro();
    const r = await encendido([pasada('2026-12-14T08:00:00.000Z', conId(T7, 't7'))], a.llamar, { nuevas: [V] });
    expect(a.prompts).toHaveLength(0);
    expect(linea(r.discrepancies)).toEqual([['residuos·t7', 't7-1']]);
    expect(r.discrepancies[0].hallazgo!.alias).toContain(huellaDeLaCita(V));
    expect(r.cuentas).toMatchObject({ juntadasPorVariante: 1, aliasPorArbitro: 0, llamadas: 0, idsNuevos: 0 });
  });

  it('MANDA SOBRE UN «DISTINTOS» GUARDADO (T7 y su variante de las 19:17): una línea, el id de T7, 0 llamadas', async () => {
    const a = arbitro();
    const e = laDeE();
    const r = await encendido([e], a.llamar);
    expect(a.prompts).toHaveLength(0);
    expect(linea(r.discrepancies)).toEqual([['residuos·t7', 't7-1']]);
    const h = r.discrepancies[0].hallazgo!;
    expect(h.juntados!.map(j => [j.id, j.regla, j.tarjeta.topic])).toEqual([['v-1', 'variante', 'residuos·v']]);
    expect(h.distintos).toBeUndefined(); // el «distintos» con V se va con ella
    expect(h.alias).toContain(huellaDeLaCita(V));
    expect(r.cuentas).toMatchObject({ juntadasPorVariante: 1, distintosAnulados: 1, idsJuntados: 1, contraLoRecordado: 0 });
    // La pasada siguiente: lo mismo, y ya no hay nada que anular.
    const r2 = await encendido([pasada('2026-12-14T20:10:00.000Z', ...r.discrepancies), e], a.llamar);
    expect(a.prompts).toHaveLength(0);
    expect(linea(r2.discrepancies)).toEqual([['residuos·t7', 't7-1']]);
    expect(r2.cuentas).toMatchObject({ distintosAnulados: 0 });
  });

  it('APAGAR NO LO DESHACE: apagado sigue en una línea, con el id de T7 y la huella de V entre sus alias', async () => {
    const e = laDeE();
    const r = await encendido([e], arbitro().llamar);
    const p = pasada('2026-12-14T20:10:00.000Z', ...r.discrepancies);
    const off = apagado([p, e]);
    expect(linea(off.discrepancies)).toEqual([['residuos·t7', 't7-1']]);
    expect(off.discrepancies[0].hallazgo!.alias).toContain(huellaDeLaCita(V));
    // Y encender otra vez: lo mismo, sin llamar.
    const a = arbitro();
    const otra = await encendido([pasada('2026-12-14T20:20:00.000Z', ...off.discrepancies), p, e], a.llamar);
    expect(a.prompts).toHaveLength(0);
    expect(linea(otra.discrepancies)).toEqual([['residuos·t7', 't7-1']]);
  });

  it('D2 VALE: con T7 descartada y V no, no se juntan', async () => {
    const r = await encendido([laDeE()], arbitro().llamar, { descartadas: async ts => ts.map(t => t.topic === 'residuos·t7') });
    expect(linea(r.discrepancies).sort()).toEqual([['residuos·t7', 't7-1'], ['residuos·v', 'v-1']]);
    expect(r.cuentas).toMatchObject({ juntadasPorVariante: 0, noJuntaPorDescarte: 1 });
  });

  it('CON UNA SIN ID NO MIRA LOS DESCARTES, como la cita exacta: T7 descartada, V del juez, se junta', async () => {
    const r = await encendido([pasada('2026-12-14T08:00:00.000Z', conId(T7, 't7'))], arbitro().llamar,
      { nuevas: [V], descartadas: async ts => ts.map(t => t.topic === 'residuos·t7') });
    expect(linea(r.discrepancies)).toEqual([['residuos·t7', 't7-1']]);
    expect(r.cuentas).toMatchObject({ juntadasPorVariante: 1, noJuntaPorDescarte: 0 });
  });

  it('SIN LOS DESCARTES no junta dos ids, y sí una del juez con un id', async () => {
    const lanza = async () => { throw new Error('caído'); };
    const r = await encendido([laDeE()], arbitro().llamar, { descartadas: lanza });
    expect(r.discrepancies).toHaveLength(2);
    const r2 = await encendido([pasada('2026-12-14T08:00:00.000Z', conId(T7, 't7'))], arbitro().llamar, { nuevas: [V], descartadas: lanza });
    expect(linea(r2.discrepancies)).toEqual([['residuos·t7', 't7-1']]);
  });

  it('AL ÁRBITRO LE LLEGA YA JUNTADO: con W en la puerta, pregunta T7 y W (dos tarjetas), y no V', async () => {
    const a = arbitro(() => 'separadas');
    const w = conId(W, 'w');
    const e = laDeE();
    const r = await encendido([pasada(e.creado, ...e.discrepancias, w)], a.llamar);
    expect(a.prompts).toHaveLength(3);
    for (const p of a.prompts) {
      expect(p.match(/^\[[A-Z]\] Título: «([^»]*)»/gm)!.map(x => x.split('«')[1].slice(0, -1)).sort()).toEqual(['plazo·w', 'residuos·t7']);
    }
    expect(linea(r.discrepancies).sort()).toEqual([['plazo·w', 'w-1'], ['residuos·t7', 't7-1']]);
    expect(r.cuentas).toMatchObject({ juntadasPorVariante: 1, paresDistintos: 1, votos: [1, 0, 0, 0] });
  });

  it('LOS VOTOS: cuántas de las tres juntaron cada par preguntado', async () => {
    const w = conId(W, 'w');
    const t7 = conId(T7, 't7');
    const conW = (d: Contradiccion) => ({ ...d, topic: 'residuos·w' }); // mismo dato: el árbitro bueno los junta
    const una = await encendido([pasada('2026-12-14T08:00:00.000Z', t7, conW(w))], arbitro(n => (n === 1 ? 'juntas' : 'separadas')).llamar);
    expect(una.cuentas.votos).toEqual([0, 1, 0, 0]);
    expect(una.discrepancies).toHaveLength(2);
    const tres = await encendido([pasada('2026-12-14T08:00:00.000Z', t7, conW(w))], arbitro().llamar);
    expect(tres.cuentas.votos).toEqual([0, 0, 0, 1]);
    expect(tres.discrepancies).toHaveLength(1);
    const c = contadoresDelEncendido(tres.cuentas, { encendido: 1, apagado: 2 });
    expect([c['arbitro.votos_0'], c['arbitro.votos_1'], c['arbitro.votos_2'], c['arbitro.votos_3']]).toEqual([0, 0, 0, 1]);
  });

  it('LA MARCA: lo que el árbitro ya juntó, tras una pasada apagada, vuelve a juntarse POR EL ÁRBITRO y con su pregunta', async () => {
    const w = { ...conId(W, 'w'), topic: 'residuos·w' };
    const antes = pasada('2026-12-14T08:00:00.000Z', conId(T7, 't7'), w);
    const r1 = await encendido([antes], arbitro().llamar);
    const p1 = pasada('2026-12-14T09:00:00.000Z', ...r1.discrepancies);
    const off = apagado([p1, antes]);
    expect(off.discrepancies).toHaveLength(2);
    const a = arbitro();
    const otra = await encendido([pasada('2026-12-14T10:00:00.000Z', ...off.discrepancies), p1, antes], a.llamar);
    expect(a.prompts).toHaveLength(0);
    expect(otra.discrepancies).toHaveLength(1);
    expect(otra.discrepancies[0].hallazgo).toMatchObject({ por: 'arbitro', enunciado: HUELLA_DE_LA_PREGUNTA });
    expect(otra.discrepancies[0].hallazgo!.juntados!.every(j => j.regla === undefined)).toBe(true);
  });

  it('LA MARCA QUE YA QUEDÓ MAL GUARDADA (la de las 19:17: juntados del árbitro, `por reglas` y sin pregunta) se corrige', async () => {
    const w = { ...conId(W, 'w'), topic: 'residuos·w' };
    const antes = pasada('2026-12-14T08:00:00.000Z', conId(T7, 't7'), w);
    const r1 = await encendido([antes], arbitro().llamar);
    const p1 = pasada('2026-12-14T09:00:00.000Z', ...r1.discrepancies);
    const { enunciado: _e, ...sinPregunta } = r1.discrepancies[0].hallazgo!;
    const mal = pasada('2026-12-14T19:17:00.000Z', { ...r1.discrepancies[0], hallazgo: { ...sinPregunta, por: 'reglas' } });
    const a = arbitro();
    const r = await encendido([mal, p1, antes], a.llamar);
    expect(a.prompts).toHaveLength(0);
    expect(r.discrepancies).toHaveLength(1);
    expect(r.discrepancies[0].hallazgo).toMatchObject({ por: 'arbitro', enunciado: HUELLA_DE_LA_PREGUNTA });
  });
});
