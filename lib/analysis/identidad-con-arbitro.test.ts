import { describe, expect, it } from 'vitest';
import { huellaDeLaCita } from './identidad-de-hallazgos';
import { HUELLA_DE_LA_PREGUNTA } from './enunciado-del-arbitro';
import { recordar, type Contradiccion, type PasadaRecordada } from './memoria-de-hallazgos';
import { recordarConArbitro } from './recordar-con-arbitro';
import type { LlamarAlArbitro } from './preguntar-al-arbitro';

/**
 * EL IDENTIFICADOR CON EL ÁRBITRO (fase 2, 14/12/2026), CON UN ÁRBITRO FALSO: nunca se llama al modelo. Textos inventados:
 * una fila de palabras de 6 letras, y cada tarjeta cita el mismo tramo en los dos lados. Tres palabras compartidas son
 * 20 caracteres normalizados: pasan la puerta; dos, no. El árbitro falso reparte por el título: lo que va antes de «·»
 * es el dato. Así cada prueba elige lo que contesta.
 */
const PALABRAS = Array.from({ length: 200 }, (_, i) => `voz${String(i).padStart(3, '0')}`);
const TEXTO = PALABRAS.join(' ');
const CLI = 'cli';
const tramo = (desde: number, hasta: number) => PALABRAS.slice(desde, hasta).join(' ');
const tarjeta = (topic: string, desde: number, hasta: number, extra: Partial<Contradiccion> = {}): Contradiccion =>
  ({ topic, newDocSays: tramo(desde, hasta), existingDocSays: tramo(desde, hasta), existingDocument: 'CLI.docx', existingDocumentId: CLI, confirmedBy: 'juicio', ...extra });
const pasada = (creado: string, ...discrepancias: Contradiccion[]): PasadaRecordada => ({ creado, discrepancias });
const ids = () => { let n = 0; return () => `id-${++n}`; };
const AHORA = '2026-12-14T17:00:00.000Z';

/** El árbitro falso: agrupa por el dato del título. `modo` cambia lo que hace en la llamada número n. */
function arbitro(modo: (n: number) => 'bien' | 'falla' | 'ilegible' | 'todas_separadas' | 'todas_juntas' = () => 'bien') {
  const prompts: string[] = [];
  const llamar: LlamarAlArbitro = async prompt => {
    prompts.push(prompt);
    const m = modo(prompts.length);
    if (m === 'falla') throw new Error('red');
    const tarjetas = [...prompt.matchAll(/^\[([A-Z])\] Título: «([^»]*)»/gm)].map(x => ({ l: x[1], dato: x[2].split('·')[0] }));
    let errores: string[][];
    if (m === 'todas_separadas') errores = tarjetas.map(t => [t.l]);
    else if (m === 'todas_juntas') errores = [tarjetas.map(t => t.l)];
    else {
      const por = new Map<string, string[]>();
      for (const t of tarjetas) por.set(t.dato, [...(por.get(t.dato) ?? []), t.l]);
      errores = [...por.values()];
    }
    const json = JSON.stringify({ G1: errores });
    return m === 'ilegible' ? `Aquí va mi respuesta:\n${json}` : json;
  };
  return { llamar, prompts };
}

const apagado = (memoria: PasadaRecordada[], nuevas: Contradiccion[] = [], nuevoId = ids()) =>
  recordar({ nuevas, memoria, documento: 'nor', analizado: TEXTO, candidatos: new Map([[CLI, TEXTO]]), ahora: AHORA, nuevoId });
const encendido = (memoria: PasadaRecordada[], llamar: LlamarAlArbitro, o: { nuevas?: Contradiccion[]; descartadas?: (ts: Contradiccion[]) => Promise<boolean[]>; nuevoId?: () => string } = {}) =>
  recordarConArbitro({
    nuevas: o.nuevas ?? [], memoria, documento: 'nor', analizado: TEXTO, candidatos: new Map([[CLI, TEXTO]]), ahora: AHORA,
    nuevoId: o.nuevoId ?? ids(), llamar, descartadas: o.descartadas ?? (async ts => ts.map(() => false)),
  });
const linea = (ds: Contradiccion[]) => ds.map(d => [d.topic, d.hallazgo?.id]);

// El lugar: tres tarjetas que pasan la puerta encadenadas (3 palabras entre X e Y, y entre Y y Z) y que NO casan por el
// 40 % ni por la opción C: la fase 1 les da tres ids. Z es la de citas más largas.
const X = tarjeta('lugar·x', 0, 10);
const Y = tarjeta('lugar·y', 7, 20);
const Z = tarjeta('lugar·z', 17, 40);
const OTRA = tarjeta('plazo·o', 100, 112); // lejos: fuera de la puerta
/** La primera pasada con ids de la fase 1: tres ids para el lugar, uno para el plazo. */
const conIds = () => pasada('2026-12-14T08:00:00.000Z', ...apagado([pasada('2026-12-13T08:00:00.000Z', X, Y, Z, OTRA)]).discrepancies);

describe('el árbitro junta lo que pasa la puerta y nada más', () => {
  it('el caso: la fase 1 deja tres ids en el lugar, y no por el 40 % ni por la C', () => {
    const p = conIds();
    expect(p.discrepancias.map(d => d.topic).sort()).toEqual(['lugar·x', 'lugar·y', 'lugar·z', 'plazo·o']);
    expect(new Set(p.discrepancias.map(d => d.hallazgo!.id)).size).toBe(4);
  });

  it('la primera pasada encendida: un grupo, 3 llamadas, el lugar en un id; se enseña Z y sobrevive su id', async () => {
    const antes = conIds();
    const idDe = (t: string) => antes.discrepancias.find(d => d.topic === t)!.hallazgo!.id;
    const a = arbitro();
    const r = await encendido([antes], a.llamar);
    expect(a.prompts).toHaveLength(3);
    expect(linea(r.discrepancies)).toEqual([['lugar·z', idDe('lugar·z')], ['plazo·o', idDe('plazo·o')]]);
    const h = r.discrepancies[0].hallazgo!;
    expect(h.por).toBe('arbitro');
    expect(h.enunciado).toBe(HUELLA_DE_LA_PREGUNTA);
    expect(h.juntados!.map(j => [j.id, j.tarjeta.topic])).toEqual([[idDe('lugar·x'), 'lugar·x'], [idDe('lugar·y'), 'lugar·y']]);
    expect(h.alias[0]).toBe(huellaDeLaCita(Z));
    expect(h.alias).toEqual(expect.arrayContaining([huellaDeLaCita(X), huellaDeLaCita(Y)]));
    expect(r.discrepancies[1].hallazgo!.por).toBe('reglas'); // el plazo no pasó por ningún reparto
    expect(r.cuentas).toMatchObject({ gruposDeLaPuerta: 1, gruposPreguntados: 1, llamadas: 3, idsJuntados: 2, paresIguales: 3, paresDistintos: 0, tarjetasMiradas: 4 });
  });

  it('el prompt no lleva ni el id ni el nombre del documento, y la de fuera de la puerta no va', async () => {
    const a = arbitro();
    await encendido([conIds()], a.llamar);
    for (const p of a.prompts) {
      expect(p).not.toMatch(/id-\d/);
      expect(p).not.toContain('CLI.docx');
      expect(p).not.toContain('plazo·o');
      expect(p.match(/^\[[A-Z]\] Título/gm)).toHaveLength(3);
    }
  });

  it('la segunda pasada encendida: 0 llamadas y lo mismo', async () => {
    const r1 = await encendido([conIds()], arbitro().llamar);
    const a2 = arbitro();
    const r2 = await encendido([pasada('2026-12-14T09:00:00.000Z', ...r1.discrepancies), conIds()], a2.llamar);
    expect(a2.prompts).toHaveLength(0);
    expect(linea(r2.discrepancies)).toEqual(linea(r1.discrepancies));
    expect(r2.discrepancies[0].hallazgo!.juntados).toHaveLength(2);
  });

  it('APAGAR DESHACE: vuelven las cuatro tarjetas con sus ids de antes; y ENCENDER OTRA VEZ junta sin llamar', async () => {
    const antes = conIds();
    const r1 = await encendido([antes], arbitro().llamar);
    const p1 = pasada('2026-12-14T09:00:00.000Z', ...r1.discrepancies);
    const off = apagado([p1, antes]);
    expect(linea(off.discrepancies).sort()).toEqual(linea(antes.discrepancias).sort());
    expect(off.discrepancies.every(d => d.hallazgo!.por === 'reglas' && !d.hallazgo!.juntados && !d.hallazgo!.distintos)).toBe(true);
    // Los alias de Z vuelven a ser los suyos: los de X e Y salen con ellos.
    const alias = (ds: Contradiccion[]) => ds.map(d => [d.topic, d.hallazgo!.alias]).sort();
    expect(alias(off.discrepancies)).toEqual(alias(antes.discrepancias));
    expect(off.contadores['memoria.ids_alias_en_dos']).toBe(0);
    const a = arbitro();
    const otraVez = await encendido([pasada('2026-12-14T10:00:00.000Z', ...off.discrepancies), p1, antes], a.llamar);
    expect(a.prompts).toHaveLength(0);
    expect(linea(otraVez.discrepancies)).toEqual(linea(r1.discrepancies));
  });

  it('APAGAR DESHACE AUNQUE LA PASADA DE ANTES YA NO ESTÉ EN LA VENTANA: X e Y vuelven de los `juntados` (D1 (a))', async () => {
    const antes = conIds();
    const r1 = await encendido([antes], arbitro().llamar);
    const off = apagado([pasada('2026-12-14T09:00:00.000Z', ...r1.discrepancies)]);
    expect(linea(off.discrepancies).sort()).toEqual(linea(antes.discrepancias).sort());
    expect(off.discrepancies.map(d => [d.topic, d.newDocSays, d.existingDocSays]).sort()).toEqual(antes.discrepancias.map(d => [d.topic, d.newDocSays, d.existingDocSays]).sort());
  });

  it('si dice distintos, se quedan los tres, se apunta, y no se vuelve a preguntar', async () => {
    const r1 = await encendido([conIds()], arbitro(() => 'todas_separadas').llamar);
    expect(r1.discrepancies).toHaveLength(4);
    const z = r1.discrepancies.find(d => d.topic === 'lugar·z')!.hallazgo!;
    expect(z.por).toBe('arbitro');
    expect(z.distintos).toHaveLength(2); // el grupo es encadenado (X–Y, Y–Z): el reparto decide también X–Z
    expect(r1.cuentas).toMatchObject({ paresDistintos: 3, paresIguales: 0 });
    const a2 = arbitro(() => 'todas_juntas');
    const r2 = await encendido([pasada('2026-12-14T09:00:00.000Z', ...r1.discrepancies), conIds()], a2.llamar);
    expect(a2.prompts).toHaveLength(0);
    expect(linea(r2.discrepancies)).toEqual(linea(r1.discrepancies));
  });

  it('se junta sólo lo que juntan las tres: con dos que juntan y una que separa, no se junta (y queda decidido)', async () => {
    const r = await encendido([conIds()], arbitro(n => (n === 2 ? 'todas_separadas' : 'todas_juntas')).llamar);
    expect(r.discrepancies).toHaveLength(4);
    expect(r.cuentas.paresDistintos).toBe(3);
  });

  it('UNA FALLIDA O UNA ILEGIBLE: no se junta nada, no se apunta nada, y a la pasada siguiente se pregunta otra vez', async () => {
    for (const malo of ['falla', 'ilegible'] as const) {
      const r1 = await encendido([conIds()], arbitro(n => (n === 3 ? malo : 'todas_juntas')).llamar);
      expect(r1.discrepancies).toHaveLength(4);
      expect(r1.discrepancies.every(d => !d.hallazgo!.distintos && d.hallazgo!.por === 'reglas')).toBe(true);
      expect(r1.cuentas).toMatchObject({ gruposSinRespuesta: 1, paresIguales: 0, paresDistintos: 0, [malo === 'falla' ? 'fallidas' : 'ilegibles']: 1 });
      const a2 = arbitro();
      const r2 = await encendido([pasada('2026-12-14T09:00:00.000Z', ...r1.discrepancies), conIds()], a2.llamar);
      expect(a2.prompts).toHaveLength(3);
      expect(r2.discrepancies).toHaveLength(2);
    }
  });

  it('UN PAR DECIDIDO NO CAMBIA: X e Y distintos siguen distintos aunque llegue otra y el árbitro diga que todo es uno', async () => {
    const r1 = await encendido([conIds()], arbitro(() => 'todas_separadas').llamar);
    const N = tarjeta('lugar·n', 8, 19); // nueva del juez: pasa la puerta con X y con Y
    const a2 = arbitro(() => 'todas_juntas');
    const r2 = await encendido([pasada('2026-12-14T09:00:00.000Z', ...r1.discrepancies), conIds()], a2.llamar, { nuevas: [N] });
    expect(a2.prompts).toHaveLength(3);
    const idsDelLugar = new Set(r2.discrepancies.filter(d => d.topic.startsWith('lugar')).map(d => d.hallazgo!.id));
    expect(idsDelLugar.size).toBe(3); // X, Y y Z, cada uno el suyo; N, alias de uno de ellos
    expect(r2.cuentas.contraLoRecordado).toBeGreaterThan(0);
  });

  it('y LO JUNTADO NO SE SEPARA: llega otra, el árbitro dice que todo es distinto, y el lugar sigue en un id', async () => {
    const r1 = await encendido([conIds()], arbitro().llamar);
    const N = tarjeta('otro·n', 35, 60);
    const a2 = arbitro(() => 'todas_separadas');
    const r2 = await encendido([pasada('2026-12-14T09:00:00.000Z', ...r1.discrepancies), conIds()], a2.llamar, { nuevas: [N] });
    expect(a2.prompts).toHaveLength(3);
    expect(r2.discrepancies.filter(d => d.topic.startsWith('lugar'))).toHaveLength(1);
    expect(r2.discrepancies.map(d => d.topic)).toContain('otro·n');
  });
});

describe('lo que no se pregunta', () => {
  it('D2: un par con una descartada y otra no, no se pregunta ni se junta; si es el único par, cero llamadas', async () => {
    const X2 = tarjeta('lugar·x', 0, 10);
    const Y2 = tarjeta('lugar·y', 7, 20);
    const p = pasada('2026-12-14T08:00:00.000Z', ...apagado([pasada('2026-12-13T08:00:00.000Z', X2, Y2)]).discrepancies);
    const a = arbitro();
    const r = await encendido([p], a.llamar, { descartadas: async ts => ts.map(t => t.topic === 'lugar·x') });
    expect(a.prompts).toHaveLength(0);
    expect(r.discrepancies).toHaveLength(2);
    expect(r.cuentas.noJuntaPorDescarte).toBe(1);
  });

  it('sin poder leer los descartes, no se pregunta en esa pasada (falla cerrado), y se cuenta', async () => {
    const a = arbitro();
    const r = await encendido([conIds()], a.llamar, { descartadas: async () => { throw new Error('base'); } });
    expect(a.prompts).toHaveLength(0);
    expect(r.discrepancies).toHaveLength(4);
    expect(r.cuentas.sinDescartes).toBe(1);
  });

  it('fuera de la puerta (2 palabras compartidas, 13 caracteres) no se pregunta', async () => {
    const A2 = tarjeta('lugar·a', 0, 10);
    const B2 = tarjeta('lugar·b', 8, 20);
    const p = pasada('2026-12-14T08:00:00.000Z', ...apagado([pasada('2026-12-13T08:00:00.000Z', A2, B2)]).discrepancies);
    const a = arbitro();
    const r = await encendido([p], a.llamar);
    expect(a.prompts).toHaveLength(0);
    expect(r.discrepancies).toHaveLength(2);
    expect(r.cuentas.gruposDeLaPuerta).toBe(0);
  });

  it('de candidatos distintos no van nunca en la misma pregunta, aunque citen el mismo tramo', async () => {
    const Y3 = tarjeta('lugar·y', 7, 20, { existingDocumentId: 'otro', existingDocument: 'OTRO.docx' });
    const candidatos = new Map([[CLI, TEXTO], ['otro', TEXTO]]);
    const p0 = recordar({ nuevas: [], memoria: [pasada('2026-12-13T08:00:00.000Z', X, Y3)], documento: 'nor', analizado: TEXTO, candidatos, ahora: AHORA, nuevoId: ids() });
    expect(p0.discrepancies).toHaveLength(2); // las dos llegan a la puerta
    const a = arbitro();
    const r = await recordarConArbitro({
      nuevas: [], memoria: [pasada('2026-12-14T08:00:00.000Z', ...p0.discrepancies)], documento: 'nor', analizado: TEXTO, candidatos, ahora: AHORA,
      nuevoId: ids(), llamar: a.llamar, descartadas: async ts => ts.map(() => false),
    });
    expect(r.cuentas.tarjetasMiradas).toBe(2);
    expect(a.prompts).toHaveLength(0);
  });

  it('la cita idéntica del juez no se pregunta: es el mismo id', async () => {
    const r1 = await encendido([conIds()], arbitro().llamar);
    const a2 = arbitro();
    const r2 = await encendido([pasada('2026-12-14T09:00:00.000Z', ...r1.discrepancies), conIds()], a2.llamar, { nuevas: [tarjeta('otro título', 0, 10)] });
    expect(a2.prompts).toHaveLength(0);
    expect(r2.cuentas.porCitaExacta).toBe(1);
    expect(linea(r2.discrepancies)).toEqual(linea(r1.discrepancies));
  });

  it('como mucho 4 grupos por pasada (12 llamadas); con 5, el quinto va a la siguiente', async () => {
    const grupos = Array.from({ length: 5 }, (_, g) => [tarjeta(`d${g}·a`, g * 30, g * 30 + 10), tarjeta(`d${g}·b`, g * 30 + 7, g * 30 + 20)]);
    const p = pasada('2026-12-14T08:00:00.000Z', ...apagado([pasada('2026-12-13T08:00:00.000Z', ...grupos.flat())]).discrepancies);
    const a = arbitro();
    const r1 = await encendido([p], a.llamar);
    expect(a.prompts).toHaveLength(12);
    expect(r1.cuentas).toMatchObject({ gruposDeLaPuerta: 5, gruposPreguntados: 4, gruposSinLanzarPorTope: 1 });
    expect(r1.discrepancies).toHaveLength(6);
    const a2 = arbitro();
    const r2 = await encendido([pasada('2026-12-14T09:00:00.000Z', ...r1.discrepancies), p], a2.llamar);
    expect(a2.prompts).toHaveLength(3);
    expect(r2.discrepancies).toHaveLength(5);
  });
});

describe('las nuevas del juez, encendido', () => {
  it('una nueva que pasa la puerta con un conocido y el árbitro dice que es él: alias, y la tarjeta que se enseña no cambia', async () => {
    const r1 = await encendido([conIds()], arbitro().llamar);
    const N = tarjeta('lugar·n', 30, 60); // pasa con Z; más larga que Z
    const r2 = await encendido([pasada('2026-12-14T09:00:00.000Z', ...r1.discrepancies), conIds()], arbitro().llamar, { nuevas: [N] });
    expect(linea(r2.discrepancies)).toEqual(linea(r1.discrepancies));
    expect(r2.discrepancies[0].hallazgo!.alias).toContain(huellaDeLaCita(N));
    expect(r2.discrepancies[0].memoria!.encontradaPorElJuez).toBe(true);
  });

  it('una nueva sola, fuera de toda puerta: id nuevo sin preguntar, `por: reglas`', async () => {
    const a = arbitro();
    const r = await encendido([conIds()], a.llamar, { nuevas: [tarjeta('suelta·s', 150, 160)], nuevoId: () => 'id-nuevo' });
    const s = r.discrepancies.find(d => d.topic === 'suelta·s')!;
    expect(s.hallazgo).toEqual({ id: 'id-nuevo', alias: [huellaDeLaCita(s)], por: 'reglas' });
    expect(s.memoria).toEqual({ encontradaPorElJuez: true, desde: AHORA });
  });
});
