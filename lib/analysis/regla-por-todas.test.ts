import { describe, expect, it } from 'vitest';
import { HUELLA_DE_LA_PREGUNTA } from './enunciado-del-arbitro';
import { recordar, type Contradiccion, type PasadaRecordada } from './memoria-de-hallazgos';
import { recordarConArbitro } from './recordar-con-arbitro';
import type { LlamarAlArbitro } from './preguntar-al-arbitro';

/**
 * LA REGLA ENTRE DOS IDS POR TODAS SUS TARJETAS, Y LA AMBIGUA (a, 15/12/2026), y LOS ABSORBIDOS DE TODA LA VENTANA (d).
 * Árbitro falso, como en `variante-en-el-encendido.test.ts`: agrupa por el dato del título (lo de antes de «·»).
 * EL COMITÉ, el caso con que lo decidió el director: el analizado dice lo mismo en las tres (palabras 0–12); el candidato,
 * «se reúne cada trimestre» (R, 20–30) y «el plan lo aprueba la dirección» (P, 40–50), y la ANCHA (A) cita las dos frases
 * (20–50). A es variante de R y de P; R y P no lo son entre sí. El árbitro pone A con R (su dato) y R ≠ P.
 */
const PALABRAS = Array.from({ length: 200 }, (_, i) => `voz${String(i).padStart(3, '0')}`);
const TEXTO = PALABRAS.join(' ');
const CLI = 'cli';
const tramo = (desde: number, hasta: number) => PALABRAS.slice(desde, hasta).join(' ');
const tarjeta = (topic: string, a: [number, number], c: [number, number]): Contradiccion =>
  ({ topic, newDocSays: tramo(...a), existingDocSays: tramo(...c), existingDocument: 'CLI.docx', existingDocumentId: CLI, confirmedBy: 'juicio' });
const pasada = (creado: string, ...discrepancias: Contradiccion[]): PasadaRecordada => ({ creado, discrepancias });
const ids = (p: string) => { let n = 0; return () => `${p}-${++n}`; };
const R = tarjeta('reunion·trimestre', [0, 12], [20, 30]);
const P = tarjeta('plan·direccion', [0, 12], [40, 50]);
const A = tarjeta('reunion·ancha', [0, 12], [20, 50]);
const T7 = tarjeta('residuos·t7', [0, 12], [100, 112]);
const V = tarjeta('residuos·v', [2, 12], [100, 112]);

function arbitro() {
  const prompts: string[] = [];
  const llamar: LlamarAlArbitro = async prompt => {
    prompts.push(prompt);
    const ts = [...prompt.matchAll(/^\[([A-Z])\] Título: «([^»]*)»/gm)].map(x => ({ l: x[1], dato: x[2].split('·')[0] }));
    const por = new Map<string, string[]>();
    for (const t of ts) por.set(t.dato, [...(por.get(t.dato) ?? []), t.l]);
    return JSON.stringify({ G1: [...por.values()] });
  };
  return { llamar, prompts };
}
const hora = (n: number) => `2026-12-15T${String(10 + n).padStart(2, '0')}:00:00.000Z`;
const apagado = (memoria: PasadaRecordada[], nuevas: Contradiccion[] = [], n = 0, nuevoId = ids(`a${n}`)) =>
  recordar({ nuevas, memoria, documento: 'nor', analizado: TEXTO, candidatos: new Map([[CLI, TEXTO]]), ahora: hora(n), nuevoId });
const encendido = (memoria: PasadaRecordada[], nuevas: Contradiccion[], n: number, o: { descartados?: string[] } = {}) => {
  const a = arbitro();
  return recordarConArbitro({
    nuevas, memoria, documento: 'nor', analizado: TEXTO, candidatos: new Map([[CLI, TEXTO]]), ahora: hora(n),
    nuevoId: ids(`e${n}`), llamar: a.llamar, descartadas: async ts => ts.map(t => (o.descartados ?? []).includes(t.topic)),
  }).then(r => ({ ...r, prompts: a.prompts }));
};
const conId = (d: Contradiccion, p: string) => apagado([pasada('2026-12-13T08:00:00.000Z', d)], [], 0, ids(p)).discrepancies[0];
const lineas = (ds: Contradiccion[]) => ds.map(d => d.topic).sort();

/** Varias pasadas encendidas seguidas: cada una recuerda lo guardado por las anteriores. */
async function pasadas(inicio: PasadaRecordada[], llegan: Contradiccion[][]) {
  const memoria = [...inicio];
  const salidas = [];
  for (const [n, nuevas] of llegan.entries()) {
    const r = await encendido(memoria, nuevas, n + 1);
    salidas.push(r);
    memoria.unshift(pasada(hora(n + 1), ...r.discrepancies));
  }
  return { salidas, memoria };
}

describe('EL COMITÉ: dos líneas que ya existen no se juntan por la regla a través de la ancha', () => {
  it('sin ids, las tres a la vez: 2 líneas en la primera pasada y 2 en la segunda, sin anular el «distintos»', async () => {
    const { salidas } = await pasadas([], [[R, P, A], []]);
    for (const s of salidas) {
      expect(lineas(s.discrepancies)).toEqual(['plan·direccion', 'reunion·ancha']);
      expect(s.cuentas.distintosAnulados).toBe(0);
    }
    expect(salidas[0].cuentas).toMatchObject({ varianteAmbigua: 1, juntadasPorVariante: 0, llamadas: 3 });
    expect(salidas[1].cuentas).toMatchObject({ varianteAmbigua: 0, juntadasPorVariante: 0, llamadas: 0 });
  });

  it('con ids, y la ancha llegando la última, sin id: 2 y 2, y la ancha la decide el árbitro', async () => {
    const inicio = [pasada('2026-12-15T09:00:00.000Z', conId(R, 'r'), conId(P, 'p'))];
    const { salidas } = await pasadas(inicio, [[A], [A], []]);
    for (const s of salidas) {
      expect(lineas(s.discrepancies)).toEqual(['plan·direccion', 'reunion·trimestre']);
      expect(s.cuentas.distintosAnulados).toBe(0);
    }
    expect(salidas[0].cuentas).toMatchObject({ varianteAmbigua: 1, juntadasPorVariante: 0, aliasPorArbitro: 1, llamadas: 3 });
    const r = salidas[0].discrepancies.find(d => d.topic === 'reunion·trimestre')!.hallazgo!;
    expect(r.id).toBe('r-1');
    expect(r.absorbidas!.map(x => [x.tarjeta.topic, x.regla ?? 'árbitro'])).toEqual([['reunion·ancha', 'árbitro']]);
    expect(salidas[1].prompts).toHaveLength(0); // la segunda vez, por la cita exacta
  });

  it('sin ids, y la ancha llegando la última: 2, 2 y 2', async () => {
    const { salidas } = await pasadas([], [[R, P], [A], []]);
    for (const s of salidas) {
      expect(s.discrepancies).toHaveLength(2);
      expect(s.cuentas.distintosAnulados).toBe(0);
    }
    expect(salidas[1].cuentas.varianteAmbigua).toBe(1);
  });

  it('LA TRAMPA DE ANTES, CERRADA: la línea enseña la ancha (sin ids), y en la siguiente su absorbida la separa del otro', async () => {
    const { salidas } = await pasadas([], [[R, P, A], [], []]);
    expect(salidas.map(s => s.discrepancies.length)).toEqual([2, 2, 2]);
    const x = salidas[0].discrepancies.find(d => d.topic === 'reunion·ancha')!.hallazgo!;
    expect(x.absorbidas!.map(a => a.tarjeta.topic)).toEqual(['reunion·trimestre']);
    expect(salidas.map(s => s.cuentas.distintosAnulados)).toEqual([0, 0, 0]);
  });

  it('Y TRAS APAGAR (la apagada no guarda absorbidas): la del encendido de antes sigue contando', async () => {
    const { memoria } = await pasadas([], [[R, P, A]]);
    const ap = apagado(memoria, [], 2);
    expect(ap.discrepancies.every(d => d.hallazgo?.absorbidas === undefined)).toBe(true);
    const otra = await encendido([pasada(hora(2), ...ap.discrepancies), ...memoria], [], 3);
    expect(lineas(otra.discrepancies)).toEqual(['plan·direccion', 'reunion·ancha']);
    expect(otra.cuentas).toMatchObject({ distintosAnulados: 0, juntadasPorVariante: 0, idsJuntados: 0 });
  });

  it('UN JUNTADO DE DENTRO también cuenta: X enseña la ancha y lleva a R juntada; con P no se junta y el «distintos» se queda', async () => {
    const x = conId(A, 'x');
    const p = conId(P, 'p');
    const conX = { ...x, hallazgo: { ...x.hallazgo!, por: 'arbitro' as const, enunciado: HUELLA_DE_LA_PREGUNTA, distintos: ['p-1'],
      juntados: [{ id: 'r-1', alias: [], desde: hora(0), cuando: hora(0), tarjeta: R, regla: 'variante' as const }] } };
    const conP = { ...p, hallazgo: { ...p.hallazgo!, por: 'arbitro' as const, enunciado: HUELLA_DE_LA_PREGUNTA, distintos: ['x-1'] } };
    const r = await encendido([pasada(hora(0), conX, conP)], [], 1);
    expect(lineas(r.discrepancies)).toEqual(['plan·direccion', 'reunion·ancha']);
    expect(r.cuentas).toMatchObject({ distintosAnulados: 0, juntadasPorVariante: 0, llamadas: 0 });
  });

  it('UNA DE DENTRO DE OTRO CANDIDATO no es variante de nada de éste, aunque sus citas caigan en el mismo sitio', async () => {
    const otro = { ...T7, existingDocumentId: 'otro', existingDocument: 'OTRO.docx' };
    const t7 = conId(T7, 't7');
    const conT7 = { ...t7, hallazgo: { ...t7.hallazgo!, absorbidas: [{ huella: 'o', cuando: hora(0), tarjeta: otro }] } };
    const v = conId({ ...V, topic: 'otra·v' }, 'v');
    const a = arbitro();
    const r = await recordarConArbitro({
      nuevas: [], memoria: [pasada(hora(0), conT7, v)], documento: 'nor', analizado: TEXTO, candidatos: new Map([[CLI, TEXTO], ['otro', TEXTO]]),
      ahora: hora(1), nuevoId: ids('e'), llamar: a.llamar, descartadas: async ts => ts.map(() => false),
    });
    expect(r.cuentas).toMatchObject({ juntadasPorVariante: 0, llamadas: 3 });
    expect(r.discrepancies).toHaveLength(2);
  });

  it('D2 CON LA AMBIGUA: si no se junta por la regla, los descartes se miran (antes de a′, igual)', async () => {
    const inicio = [pasada('2026-12-15T09:00:00.000Z', conId(R, 'r'), conId(P, 'p'))];
    const r = await encendido(inicio, [A], 1, { descartados: ['reunion·ancha'] });
    expect(r.cuentas.noJuntaPorDescarte).toBeGreaterThanOrEqual(2);
    expect(r.discrepancies).toHaveLength(3);
  });
});

describe('T7 sigue igual, y d): tras una pasada apagada el absorbido por la variante ya no vuelve', () => {
  it('T7 y V con id, «distintos» guardado: la regla los junta (cada id, una tarjeta), y lo anula', async () => {
    const marca = (d: Contradiccion, otro: string): Contradiccion => ({ ...d, hallazgo: { ...d.hallazgo!, por: 'arbitro', enunciado: HUELLA_DE_LA_PREGUNTA, distintos: [otro] } });
    const r = await encendido([pasada(hora(0), marca(conId(T7, 't7'), 'v-1'), marca(conId(V, 'v'), 't7-1'))], [], 1);
    expect(lineas(r.discrepancies)).toEqual(['residuos·t7']);
    expect(r.cuentas).toMatchObject({ distintosAnulados: 1, juntadasPorVariante: 1, varianteAmbigua: 0, llamadas: 0 });
  });

  it('encendida, apagada y encendida otra vez: alias_en_dos 0, ids_juntados 0, juntadas_por_variante 0', async () => {
    const t7 = conId(T7, 't7');
    const v = conId(V, 'v');
    const vieja = pasada(hora(0), t7, v);
    const e1 = await encendido([vieja], [], 1);
    expect(e1.cuentas).toMatchObject({ idsJuntados: 1, juntadasPorVariante: 1 });
    const m1 = [pasada(hora(1), ...e1.discrepancies), vieja];
    const ap = apagado(m1, [], 2);
    expect(ap.discrepancies.map(d => d.hallazgo?.id)).toEqual(['t7-1']);
    const e3 = await encendido([pasada(hora(2), ...ap.discrepancies), ...m1], [], 3);
    expect(lineas(e3.discrepancies)).toEqual(['residuos·t7']);
    expect(e3.cuentas).toMatchObject({ aliasEnDos: 0, idsJuntados: 0, juntadasPorVariante: 0, llamadas: 0 });
  });
});
