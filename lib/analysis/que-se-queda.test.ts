import { describe, expect, it } from 'vitest';
import { recordar, type Contradiccion, type PasadaRecordada } from './memoria-de-hallazgos';

/**
 * QUÉ SE QUEDA AL FUNDIR (corrección de la C, director, 11/12/2026): el mayor número de tarjetas distintas entre sí.
 * Primero la que casa con menos de las que quedan; a igualdad, la de citas más largas; y si sigue el empate, algo que
 * no depende del orden de la lista. Textos inventados: una ANCHA que, en los dos lados, contiene dos ESTRECHAS que no
 * comparten nada entre sí (dos errores distintos).
 */
const X = 'los contenedores se retiran cada setenta y dos horas como máximo';
const Y = 'la retirada la firma siempre el coordinador de calidad del centro';
const P = 'los contenedores se retiran cada cuarenta y ocho horas como máximo';
const Q = 'la retirada la firma siempre el director clínico de la clínica';
const ANALIZADO = `Primera parte del protocolo. ${X}, y además ${Y}. Fin del protocolo.`;
const CANDIDATO = `Manual de la red. ${P}, y además ${Q}. Fin del manual.`;
const CLI = 'cli';

const contra = (topic: string, n: string, e: string): Contradiccion =>
  ({ topic, newDocSays: n, existingDocSays: e, existingDocument: 'CLI.docx', existingDocumentId: CLI, confirmedBy: 'juicio' });

const ANCHA = contra('Ancha', `${X}, y además ${Y}`, `${P}, y además ${Q}`);
const PLAZO = contra('Plazo', X, P);
const FIRMA = contra('Firma', Y, Q);
const PLAZO_RECORTE = contra('Plazo, recorte', X.slice(4), P); // «contenedores se retiran…»: el mismo que PLAZO

const fechas = ['2026-12-05T10:00:00.000Z', '2026-12-04T10:00:00.000Z', '2026-12-03T10:00:00.000Z', '2026-12-02T10:00:00.000Z'];
/** Cada tarjeta en su propia pasada, la primera la más reciente. */
const correr = (tarjetas: Contradiccion[], nuevas: Contradiccion[] = []) =>
  recordar({
    nuevas, documento: 'nor', analizado: ANALIZADO, candidatos: new Map([[CLI, CANDIDATO]]), ahora: '2026-12-11T10:00:00.000Z',
    memoria: tarjetas.map((d, i): PasadaRecordada => ({ creado: fechas[i], discrepancias: [d] })),
  });
const quedan = (tarjetas: Contradiccion[]) => correr(tarjetas).discrepancies.map(d => d.topic).sort();

function permutaciones<T>(xs: T[]): T[][] {
  if (xs.length <= 1) return [xs];
  return xs.flatMap((x, i) => permutaciones([...xs.slice(0, i), ...xs.slice(i + 1)]).map(r => [x, ...r]));
}

describe('qué se queda al fundir: el mayor número de tarjetas distintas entre sí', () => {
  it('las citas están en los textos, y las dos estrechas no son la misma', () => {
    expect(quedan([PLAZO, FIRMA])).toEqual(['Firma', 'Plazo']);
  });

  it('ancha + dos estrechas distintas dentro: quedan las dos estrechas', () => {
    expect(correr([ANCHA, PLAZO, FIRMA]).discrepancies.map(d => d.topic)).toEqual(['Plazo', 'Firma']);
    // La ancha casa con las dos; cada estrecha, sólo con la ancha. A igualdad, la de citas más largas: PLAZO (64 + 66)
    // frente a FIRMA (65 + 62). PLAZO se lleva la ancha, y con ella su fecha, la más antigua.
    const r = correr([FIRMA, PLAZO, ANCHA]);
    expect(r.discrepancies.map(d => [d.topic, d.memoria?.desde])).toEqual([['Firma', fechas[0]], ['Plazo', fechas[2]]]);
    expect(r.contadores['memoria.recordados']).toBe(2);
  });

  it('ancha + una sola estrecha dentro: queda la ancha', () => {
    const r = correr([PLAZO, ANCHA]);
    expect(r.discrepancies.map(d => d.topic)).toEqual(['Ancha']);
    // Al fundir, la fecha más antigua (la de ANCHA) y el sitio en la lista de la primera (PLAZO): la única tarjeta.
    expect(r.discrepancies[0].memoria?.desde).toBe(fechas[1]);
  });

  it('ancha + tres estrechas, dos de ellas iguales entre sí: quedan dos', () => {
    expect(quedan([ANCHA, PLAZO, PLAZO_RECORTE, FIRMA])).toEqual(['Firma', 'Plazo']);
  });

  it('el mismo resultado barajando la lista, en los 24 órdenes', () => {
    for (const orden of permutaciones([ANCHA, PLAZO, PLAZO_RECORTE, FIRMA])) {
      expect(quedan(orden)).toEqual(['Firma', 'Plazo']);
    }
    for (const orden of permutaciones([ANCHA, PLAZO, FIRMA])) expect(quedan(orden)).toEqual(['Firma', 'Plazo']);
    for (const orden of permutaciones([ANCHA, PLAZO])) expect(quedan(orden)).toEqual(['Ancha']);
  });

  it('a igual número y largo, decide la cita y no el orden de la lista', () => {
    // Dos tarjetas que son la misma, con el mismo largo: un recorte por delante y otro por detrás de X, de 63 cada uno.
    const delante = contra('Delante', X.slice(0, -1), P);
    const detras = contra('Detrás', X.slice(1), P);
    expect(quedan([delante, detras])).toEqual(quedan([detras, delante]));
    expect(quedan([delante, detras])).toHaveLength(1);
  });

  it('el sitio en la lista y el grupo son los de la primera de la lista entre las fundidas', () => {
    const g = (id: string) => ({ id, tamano: 1 }) as unknown as Contradiccion['grupo'];
    const r = correr([{ ...FIRMA, grupo: g('el-de-firma') }, { ...ANCHA, grupo: g('el-de-la-ancha') }, { ...PLAZO, grupo: g('el-de-plazo') }]);
    expect(r.discrepancies.map(d => [d.topic, d.grupo?.id])).toEqual([['Firma', 'el-de-firma'], ['Plazo', 'el-de-la-ancha']]);
  });

  it('lo que trae el juez y casa con dos recordadas marca reencontrada la de citas más largas', () => {
    // FIRMA no casa con nadie y se coloca primero; PLAZO (más larga) se coloca después, con su recorte dentro.
    const r = correr([FIRMA, PLAZO, PLAZO_RECORTE], [ANCHA]);
    expect(r.discrepancies.map(d => [d.topic, d.memoria?.encontradaPorElJuez])).toEqual([['Firma', false], ['Plazo', true]]);
    expect(r.contadores['memoria.nuevos']).toBe(0);
  });
});

describe('«con menos DE LAS QUE QUEDAN»: lo que ya se fundió no cuenta', () => {
  // Seis tarjetas en cadena sobre dos textos de letras (cada una, el mismo tramo en los dos lados):
  // K–R–U–V–W–X, cada una casa sólo con sus vecinas. Largos: K 120, R 80, U 120, V 70, W 100, X 60.
  let s = 7;
  const letras = (n: number) => Array.from({ length: n }, () => 'abcdefghijklmnopqrstuvwxyz'[(s = (s * 48271) % 2147483647) % 26]).join('');
  const TN = letras(360);
  const TE = letras(360);
  const tramo = (topic: string, a: number, b: number) => contra(topic, TN.slice(a, b), TE.slice(a, b));
  const CADENA = [tramo('K', 0, 120), tramo('R', 70, 150), tramo('U', 110, 230), tramo('V', 180, 250), tramo('W', 220, 320), tramo('X', 280, 340)];
  const enCadena = (tarjetas: Contradiccion[]) =>
    recordar({
      nuevas: [], documento: 'nor', analizado: TN, candidatos: new Map([[CLI, TE]]), ahora: '2026-12-11T10:00:00.000Z',
      memoria: [{ creado: fechas[0], discrepancias: tarjetas }],
    }).discrepancies.map(d => d.topic).sort();

  it('se quedan K, U y W: tras fundir R en K, U casa con una sola de las que quedan', () => {
    // Contando contra todas, U casaría con dos (R y V) y X se colocaría antes: K, U y X.
    expect(enCadena(CADENA)).toEqual(['K', 'U', 'W']);
    expect(enCadena([...CADENA].reverse())).toEqual(['K', 'U', 'W']);
  });
});
