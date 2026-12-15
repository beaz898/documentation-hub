import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TOPE_DE_ABSORBIDAS } from './absorbidas';
import { deshacerLoJuntado } from './deshacer-lo-juntado';
import { huellaDeLaCita } from './identidad-de-hallazgos';
import type { AbsorbidaPorElHallazgo } from './identidad-del-hallazgo';
import { recordar, type Contradiccion, type PasadaRecordada } from './memoria-de-hallazgos';
import { recordarConArbitro } from './recordar-con-arbitro';
import type { LlamarAlArbitro } from './preguntar-al-arbitro';

/**
 * LAS ABSORBIDAS (e, 15/12/2026). Con un árbitro falso, como `variante-en-el-encendido.test.ts`: palabras de 6 letras,
 * tres seguidas pasan la puerta. T7 cita 0–12 en los dos lados; V, su variante, 2–12 y 0–12 (dentro de T7); X, 0–12 y
 * 5–20: pasa la puerta y no es variante, así que la decide el árbitro (el mismo dato que T7, así que la junta).
 */
const PALABRAS = Array.from({ length: 200 }, (_, i) => `voz${String(i).padStart(3, '0')}`);
const TEXTO = PALABRAS.join(' ');
const CLI = 'cli';
const tramo = (desde: number, hasta: number) => PALABRAS.slice(desde, hasta).join(' ');
const tarjeta = (topic: string, a: [number, number], c: [number, number]): Contradiccion =>
  ({ topic, newDocSays: tramo(...a), existingDocSays: tramo(...c), existingDocument: 'CLI.docx', existingDocumentId: CLI, confirmedBy: 'juicio' });
const pasada = (creado: string, ...discrepancias: Contradiccion[]): PasadaRecordada => ({ creado, discrepancias });
const ids = (p: string) => { let n = 0; return () => `${p}-${++n}`; };
const AHORA = '2026-12-15T17:00:00.000Z';
const T7 = tarjeta('residuos·t7', [0, 12], [0, 12]);
const V = tarjeta('residuos·v', [2, 12], [0, 12]);
const X = tarjeta('residuos·x', [0, 12], [5, 20]);

const llamar: LlamarAlArbitro = async prompt => {
  const ts = [...prompt.matchAll(/^\[([A-Z])\] Título: «([^»]*)»/gm)].map(x => ({ l: x[1], dato: x[2].split('·')[0] }));
  const por = new Map<string, string[]>();
  for (const t of ts) por.set(t.dato, [...(por.get(t.dato) ?? []), t.l]);
  return JSON.stringify({ G1: [...por.values()] });
};
const apagado = (memoria: PasadaRecordada[], nuevas: Contradiccion[] = [], nuevoId = ids('id')) =>
  recordar({ nuevas, memoria, documento: 'nor', analizado: TEXTO, candidatos: new Map([[CLI, TEXTO]]), ahora: AHORA, nuevoId });
const encendido = (memoria: PasadaRecordada[], nuevas: Contradiccion[] = [], ahora = AHORA) =>
  recordarConArbitro({
    nuevas, memoria, documento: 'nor', analizado: TEXTO, candidatos: new Map([[CLI, TEXTO]]), ahora,
    nuevoId: ids('nuevo'), llamar, descartadas: async ts => ts.map(() => false),
  });
const conId = (d: Contradiccion, p: string) => apagado([pasada('2026-12-13T08:00:00.000Z', d)], [], ids(p)).discrepancies[0];
const resumen = (as: AbsorbidaPorElHallazgo[] | undefined) => (as ?? []).map(a => [a.huella, a.regla ?? 'árbitro', a.tarjeta.topic, a.cuando]);

describe('las absorbidas', () => {
  it('una sin id que junta la variante queda ENTERA, con su huella, la marca de la variante y cuándo; sin su identidad ni su posición', async () => {
    const r = await encendido([pasada('2026-12-14T08:00:00.000Z', conId(T7, 't7'))], [V]);
    const h = r.discrepancies[0].hallazgo!;
    expect(resumen(h.absorbidas)).toEqual([[huellaDeLaCita(V), 'variante', 'residuos·v', AHORA]]);
    expect(h.absorbidas![0].tarjeta).toEqual(V);
    expect(Object.keys(h.absorbidas![0].tarjeta)).not.toContain('hallazgo');
    expect(r.cuentas).toMatchObject({ juntadasPorVariante: 1, absorbidasRecortadas: 0, absorbidasMasAnchas: 0 });
  });

  it('una sin id que junta el árbitro queda también, sin la marca de la variante', async () => {
    const r = await encendido([pasada('2026-12-14T08:00:00.000Z', conId(T7, 't7'))], [X]);
    expect(r.discrepancies).toHaveLength(1);
    expect(resumen(r.discrepancies[0].hallazgo!.absorbidas)).toEqual([[huellaDeLaCita(X), 'árbitro', 'residuos·x', AHORA]]);
    expect(r.cuentas).toMatchObject({ aliasPorArbitro: 1, llamadas: 3 });
  });

  it('se arrastran de pasada en pasada, con su fecha, y la misma cita no entra dos veces', async () => {
    const primera = await encendido([pasada('2026-12-14T08:00:00.000Z', conId(T7, 't7'))], [V]);
    const memoria = [pasada(AHORA, ...primera.discrepancies)];
    for (const nuevas of [[], [V]]) {
      const r = await encendido(memoria, nuevas, '2026-12-15T18:00:00.000Z');
      expect(resumen(r.discrepancies[0].hallazgo!.absorbidas)).toEqual([[huellaDeLaCita(V), 'variante', 'residuos·v', AHORA]]);
    }
  });

  it('un id nuevo: se enseña la de citas más largas y las demás quedan dentro', async () => {
    const r = await encendido([], [V, T7]);
    expect(r.discrepancies.map(d => [d.topic, d.hallazgo?.id])).toEqual([['residuos·t7', 'nuevo-1']]);
    expect(resumen(r.discrepancies[0].hallazgo!.absorbidas)).toEqual([[huellaDeLaCita(V), 'variante', 'residuos·v', AHORA]]);
  });

  it('LAS MÁS ANCHAS: la que contiene a la que se enseña cuenta; la que está dentro, no', async () => {
    const r = await encendido([pasada('2026-12-14T08:00:00.000Z', conId(V, 'v'))], [T7]);
    expect(r.discrepancies.map(d => [d.topic, d.hallazgo?.id])).toEqual([['residuos·v', 'v-1']]);
    expect(resumen(r.discrepancies[0].hallazgo!.absorbidas)).toEqual([[huellaDeLaCita(T7), 'variante', 'residuos·t7', AHORA]]);
    expect(r.cuentas.absorbidasMasAnchas).toBe(1);
    const otra = await encendido([pasada('2026-12-14T08:00:00.000Z', conId(T7, 't7'))], [V, X]);
    expect(otra.cuentas.absorbidasMasAnchas).toBe(0);
  });

  it(`EL TOPE (${TOPE_DE_ABSORBIDAS}): fuera las que entraron antes, y se cuentan`, async () => {
    const t7 = conId(T7, 't7');
    const viejas: AbsorbidaPorElHallazgo[] = Array.from({ length: TOPE_DE_ABSORBIDAS }, (_, i) =>
      ({ huella: `f${i}`, cuando: '2026-12-14T08:00:00.000Z', tarjeta: tarjeta(`residuos·f${i}`, [100 + i, 110 + i], [100 + i, 110 + i]) }));
    const r = await encendido([pasada('2026-12-14T08:00:00.000Z', { ...t7, hallazgo: { ...t7.hallazgo!, absorbidas: viejas } })], [V]);
    const as = r.discrepancies[0].hallazgo!.absorbidas!;
    expect(as).toHaveLength(TOPE_DE_ABSORBIDAS);
    expect(as[0].huella).toBe('f1');
    expect(as.at(-1)!.huella).toBe(huellaDeLaCita(V));
    expect(r.cuentas.absorbidasRecortadas).toBe(1);
  });

  it('APAGAR: se van los alias de las del árbitro, no los de la variante; el campo se va y la tarjeta no vuelve', async () => {
    const r = await encendido([pasada('2026-12-14T08:00:00.000Z', conId(T7, 't7'))], [V, X]);
    const h = r.discrepancies[0].hallazgo!;
    expect(resumen(h.absorbidas).map(a => a[1])).toEqual(['variante', 'árbitro']);
    expect(h.alias).toEqual([huellaDeLaCita(T7), huellaDeLaCita(V), huellaDeLaCita(X)]);
    const memoria = [pasada(AHORA, ...r.discrepancies)];
    const d = deshacerLoJuntado(memoria);
    expect(d.memoria).not.toBe(memoria);
    expect(d.deshechos).toBe(0);
    expect(d.memoria[0].discrepancias).toHaveLength(1);
    const hd = d.memoria[0].discrepancias[0].hallazgo!;
    expect(hd.alias).toEqual([huellaDeLaCita(T7), huellaDeLaCita(V)]);
    expect(hd.absorbidas).toBeUndefined();
    const fase1 = apagado(memoria, [X]).discrepancies;
    expect(fase1.every(x => x.hallazgo?.absorbidas === undefined)).toBe(true);
  });

  it('UNA VEZ CADA HUELLA: al juntar dos ids que llevaban la misma, y si la que llega ya estaba dentro sin su alias', async () => {
    const z: AbsorbidaPorElHallazgo = { huella: 'z', cuando: '2026-12-14T08:00:00.000Z', tarjeta: { ...T7, topic: 'residuos·z' } };
    const con = (d: Contradiccion, as: AbsorbidaPorElHallazgo[]): Contradiccion => ({ ...d, hallazgo: { ...d.hallazgo!, absorbidas: as } });
    const dos = await encendido([pasada('2026-12-14T08:00:00.000Z', con(conId(T7, 't7'), [z]), con(conId(V, 'v'), [z]))]);
    expect(dos.discrepancies).toHaveLength(1);
    expect(resumen(dos.discrepancies[0].hallazgo!.absorbidas).map(a => a[0])).toEqual(['z']);
    const vieja: AbsorbidaPorElHallazgo = { huella: huellaDeLaCita(V), cuando: '2026-12-14T08:00:00.000Z', tarjeta: V };
    const r = await encendido([pasada('2026-12-14T08:00:00.000Z', con(conId(T7, 't7'), [vieja]))], [V]);
    expect(resumen(r.discrepancies[0].hallazgo!.absorbidas)).toEqual([[huellaDeLaCita(V), 'árbitro', 'residuos·v', '2026-12-14T08:00:00.000Z']]);
  });

  it('la tarjeta se guarda sin su memoria ni su posición; y la que se enseña no se queda dentro de sí misma', async () => {
    const t7 = conId(T7, 't7');
    const conTodo: Contradiccion = { ...V, memoria: { encontradaPorElJuez: true, desde: AHORA }, posicion: t7.posicion };
    const a = await encendido([pasada('2026-12-14T08:00:00.000Z', t7)], [conTodo]);
    expect(a.discrepancies[0].hallazgo!.absorbidas![0].tarjeta).toEqual(V);
    const yo: AbsorbidaPorElHallazgo = { huella: huellaDeLaCita(T7), cuando: '2026-12-14T08:00:00.000Z', tarjeta: T7 };
    const r = await encendido([pasada('2026-12-14T08:00:00.000Z', { ...t7, hallazgo: { ...t7.hallazgo!, absorbidas: [yo] } })]);
    expect(r.discrepancies[0].hallazgo!.absorbidas).toBeUndefined();
  });

  it(`SQL_CHG_18 lee el mismo tope (${TOPE_DE_ABSORBIDAS}) en sus dos gemelos`, () => {
    for (const doc of ['NOR-11', 'NOR-10']) {
      expect(readFileSync(`SQL_CHG_18_las_absorbidas_${doc}.sql`, 'utf8')).toContain(`         ${TOPE_DE_ABSORBIDAS} AS tope `);
    }
  });

  it('APAGAR, sin absorbidas ni juntados en la ventana: las mismas pasadas, el mismo objeto', () => {
    const memoria = [pasada(AHORA, conId(T7, 't7'))];
    expect(deshacerLoJuntado(memoria).memoria).toBe(memoria);
  });
});
