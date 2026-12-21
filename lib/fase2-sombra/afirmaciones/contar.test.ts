import { describe, it, expect } from 'vitest';
import { FRASES, ANALIZADOS } from '../exigencias';
import {
  APARTE, DATOS, SEPTIMO, TARJETAS, casosDe, contarLaPasada, sembradosDe, type EntradaDeLaCuenta, type EstadoDeLaPareja,
} from './contar';
import { MANERAS, REGLAS, clave, type Buscador, type Manera, type Regla } from './buscar';
import type { Afirmacion } from './extraer';

describe('los casos y sus datos, escritos antes de pulsar', () => {
  it('los seis sembrados salen de FRASES; con NOR-11 va además el séptimo, aparte, y TIC-01 va aparte', () => {
    expect(sembradosDe('NOR-11').sort()).toEqual(['FIN-01', 'RRHH-09', 'RRHH-10']);
    expect(sembradosDe('NOR-10').sort()).toEqual(['OPE-16', 'TIC-01', 'WEB-01']);
    expect(casosDe('NOR-11').map(c => [c.codigo, c.candidato, c.aparte])).toEqual([
      ['RRHH-09', 'RRHH-09', false], ['RRHH-10', 'RRHH-10', false], ['FIN-01', 'FIN-01', false], [SEPTIMO.codigo, 'CLI-12', true],
    ]);
    expect(casosDe('NOR-10').filter(c => c.aparte).map(c => c.codigo)).toEqual([APARTE]);
    expect(APARTE).toBe('TIC-01');
    expect(TARJETAS).toEqual({ 'NOR-11': ['CLI-13', 'CLI-12'], 'NOR-10': ['CLI-12', 'CLI-01', 'OPE-01'] });
  });
  it('CONTROL POSITIVO: cada dato casa con su frase sembrada y con la frase con la que choca; también el séptimo', () => {
    const todos = ANALIZADOS.flatMap(a => sembradosDe(a).map(c => ({ a, c })));
    expect(Object.keys(DATOS).sort()).toEqual(todos.map(x => x.c).sort());
    for (const { a, c } of todos) {
      expect(DATOS[c].candidato.test(FRASES[c].marca), c).toBe(true);
      expect(DATOS[c].analizado.test(FRASES[c].choque[a] as string), c).toBe(true);
    }
    expect(SEPTIMO.datos.analizado.test(SEPTIMO.frases.analizado)).toBe(true);
    expect(SEPTIMO.datos.candidato.test(SEPTIMO.frases.candidato)).toBe(true);
  });
  it('y no casan con lo que no es su dato', () => {
    expect(DATOS['FIN-01'].analizado.test('se guardan dos años')).toBe(false);
    expect(DATOS['RRHH-09'].candidato.test('72 horas')).toBe(false);
    expect(DATOS['TIC-01'].analizado.test('a los doce meses')).toBe(false);
    expect(SEPTIMO.datos.candidato.test('el coordinador de calidad de cada clínica revisa')).toBe(false);
  });
});

// NOR-11, sus tres sembrados, el séptimo, un falso amigo y una tarjeta.
const codigoDe = new Map([['n11', 'NOR-11'], ['r9', 'RRHH-09'], ['r10', 'RRHH-10'], ['f1', 'FIN-01'], ['o17', 'OPE-17'], ['c13', 'CLI-13'], ['c12', 'CLI-12']]);
const trozosDe = new Map([
  ['n11', [
    { chunkIndex: 0, text: 'Los contenedores no pueden permanecer más de 72 horas.' },
    { chunkIndex: 1, text: 'El gestor recoge en un punto de retirada\ncentralizado.' },
    { chunkIndex: 2, text: 'El albarán se archiva durante un mínimo de cinco años.' },
    { chunkIndex: 13, text: 'El Coordinador de Calidad de cada clínica revisa trimestralmente el cumplimiento.' },
  ]],
  ['r9', [{ chunkIndex: 3, text: 'Pueden permanecer hasta diez días naturales.' }]],
  ['r10', [{ chunkIndex: 2, text: 'La red no tiene un punto de retirada centralizado y cada centro gestiona.' }]],
  ['f1', [{ chunkIndex: 1, text: 'Los albaranes de retirada de residuos se guardan dos años.' }]],
  ['o17', [{ chunkIndex: 0, text: 'Formulario.' }]],
  ['c13', [{ chunkIndex: 0, text: 'Instrucciones.' }]],
  ['c12', [{ chunkIndex: 13, text: 'Las auditorías internas las realiza siempre personal ajeno al área auditada.' }]],
]);
const af = (documentId: string, trozo: number, texto: string): Afirmacion => ({ documentId, trozo, texto, asunto: `asunto de ${texto}` });
const afirmaciones = (): Afirmacion[] => [
  af('n11', 0, 'Los contenedores del grupo III no pueden permanecer más de 72 horas en el almacén.'), // 0
  af('n11', 0, 'El personal anota la hora en la etiqueta.'), // 1: mismo trozo, sin el dato
  af('n11', 1, 'El gestor recoge los residuos en un punto de retirada centralizado.'), // 2
  af('n11', 2, 'El albarán de retirada se archiva un mínimo de cinco años.'), // 3
  af('r9', 3, 'Los contenedores cerrados pueden permanecer hasta diez días naturales.'), // 4
  af('r9', 3, 'Recepción solicita la retirada.'), // 5: mismo trozo, sin el dato
  af('r10', 2, 'La red no tiene un punto de retirada centralizado.'), // 6
  af('f1', 1, 'Los albaranes de retirada se guardan dos años.'), // 7
  af('o17', 0, 'El gestor firma el formulario de retirada.'), // 8
  af('c13', 0, 'Los residuos se separan en origen.'), // 9
  af('n11', 13, 'El Coordinador de Calidad de cada clínica revisa el cumplimiento cada trimestre.'), // 10
  af('c12', 13, 'Las auditorías las hace personal ajeno al área auditada.'), // 11
];
const N = 12;
const k = (a: number, b: number, n = N) => clave(a, b, n);

/** Un buscador de mentira: los puestos, de una tabla «manera:desde>hacia»; el parecido dice qué pareja es. */
const falso = (puestos: Record<string, number> = {}): Buscador => ({
  parecido: (_m, a, b) => (100 * a + b) / 10_000,
  orden: () => [],
  puesto: (m, d, h) => puestos[`${m}:${d}>${h}`] ?? null,
});
type Reglas = Partial<Record<Manera, Partial<Record<Regla, number[]>>>>;
const comoReglas = (r: Reglas) => new Map(MANERAS.map(m => [m, new Map(REGLAS.map(g => [g, new Set(r[m]?.[g] ?? [])]))]));

const reglasBase = (): Reglas => ({ frase: { '5': [k(0, 4), k(2, 6), k(3, 7), k(2, 8), k(0, 9), k(10, 11)] } });
const estadosBase = (): [number, EstadoDeLaPareja][] => [
  [k(0, 4), 'marcada'], [k(2, 6), 'marcada'], [k(3, 7), 'marcada'], [k(2, 8), 'marcada'], [k(0, 9), 'no_marcada'],
];
type Cambios = { reglas?: Reglas; estados?: [number, EstadoDeLaPareja][]; puestos?: Record<string, number> }
  & Partial<Pick<EntradaDeLaCuenta, 'afirmaciones' | 'trozosDe' | 'codigoDe'>>;
const entrada = ({ reglas, estados, puestos, ...resto }: Cambios = {}): EntradaDeLaCuenta => ({
  analizado: 'NOR-11', analizadoId: 'n11', codigoDe, trozosDe, afirmaciones: afirmaciones(),
  buscador: falso(puestos), ...resto,
  reglas: comoReglas(reglas ?? reglasBase()), estados: new Map(estados ?? estadosBase()),
});
const caso = (e: EntradaDeLaCuenta, codigo: string) => contarLaPasada(e).casos.find(x => x.codigo === codigo);

describe('una pasada contada', () => {
  it('por manera y regla: los casos, las parejas, lo leído, lo marcado y los documentos vigilados', () => {
    const c = contarLaPasada(entrada());
    expect(c.porManera.frase['5']).toEqual({
      parejas: 6, leidas: 5, sinLeer: 1, marcadas: 4, porcentajeDeMarcas: 80,
      casos: { 'RRHH-09': 'cumple', 'RRHH-10': 'cumple', 'FIN-01': 'cumple', [SEPTIMO.codigo]: 'sin_leer' },
      marcadasPorDocumento: { 'RRHH-09': '1 de 1', 'RRHH-10': '1 de 1', 'FIN-01': '1 de 1', 'OPE-17': '1 de 1', 'OPE-18': '0 de 0', 'CLI-21': '0 de 0', 'CLI-13': '0 de 1', 'CLI-12': '0 de 1' },
      documentosQueChocanMarcados: ['RRHH-09', 'RRHH-10', 'FIN-01'],
    });
    expect(c.porManera.asunto['5'].casos['RRHH-09']).toBe('no_recuperada');
    expect(c.porManera.frase['20']).toMatchObject({ parejas: 0, porcentajeDeMarcas: null, documentosQueChocanMarcados: [] });
    expect(c.afirmaciones).toEqual({ delAnalizado: 5, delRestoDelCorpus: 7 });
  });
  it('el caso, con sus trozos, lo extraído de cada lado (frase y asunto) y sus parejas', () => {
    const r9 = caso(entrada(), 'RRHH-09');
    expect(r9).toMatchObject({
      candidato: 'RRHH-09', aparte: false, previo: null, trozos: { analizado: [0], candidato: [3] }, parejasDelCaso: 1,
      extraidas: { analizado: { delTrozo: 2, conElDato: 1 }, candidato: { delTrozo: 2, conElDato: 1 } },
    });
    expect(r9?.textos.analizado.map(t => [t.conElDato, t.asunto])).toEqual([[true, `asunto de ${afirmaciones()[0].texto}`], [false, `asunto de ${afirmaciones()[1].texto}`]]);
    expect(caso(entrada(), SEPTIMO.codigo)).toMatchObject({ candidato: 'CLI-12', aparte: true, trozos: { analizado: [13], candidato: [13] }, parejasDelCaso: 1 });
  });
  it('POR DOCUMENTO: otra pareja marcada del mismo documento cuenta para el documento y no para el caso', () => {
    const c = contarLaPasada(entrada({ reglas: { asunto: { '10': [k(1, 5)] } }, estados: [[k(1, 5), 'marcada']] }));
    expect(c.porManera.asunto['10'].casos['RRHH-09']).toBe('no_recuperada');
    expect(c.porManera.asunto['10'].documentosQueChocanMarcados).toEqual(['RRHH-09']);
  });
  it('el séptimo no entra en el paso por documento aunque CLI-12 quede marcado', () => {
    const c = contarLaPasada(entrada({ reglas: { mejor: { mutua: [k(10, 11)] } }, estados: [[k(10, 11), 'marcada']] }));
    expect(c.porManera.mejor.mutua.casos[SEPTIMO.codigo]).toBe('cumple');
    expect(c.porManera.mejor.mutua.documentosQueChocanMarcados).toEqual([]);
  });
  it('EL PUESTO DESDE LOS DOS LADOS, por manera: el mejor de las parejas del caso, y cada lado puede ser otra pareja', () => {
    const afs = [...afirmaciones(), af('r9', 3, 'Hasta 10 días puede esperar el contenedor.')]; // 12
    const n = afs.length;
    const r9 = caso(entrada({
      afirmaciones: afs, reglas: {}, estados: [],
      puestos: { 'asunto:0>4': 3, 'asunto:4>0': 12, 'asunto:0>12': 2, 'asunto:12>0': 30, 'frase:0>5': 1, 'frase:1>4': 1 },
    }), 'RRHH-09');
    expect(r9?.parejasDelCaso).toBe(2);
    expect(r9?.porManera.asunto.desdeElAnalizado).toEqual({ puesto: 2, score: 0.0012 });
    expect(r9?.porManera.asunto.desdeElCandidato).toEqual({ puesto: 12, score: 0.0004 });
    // 0>5 y 1>4 no son del caso (la 5 y la 1 no llevan el dato).
    expect(r9?.porManera.frase).toMatchObject({ desdeElAnalizado: null, desdeElCandidato: null });
    expect(n).toBe(13);
  });
  it('no_marcada si alguna pareja del caso en la regla se leyó y ninguna se marcó; sin_leer si ninguna se leyó', () => {
    const afs = [...afirmaciones(), af('r9', 3, 'Hasta 10 días puede esperar el contenedor.')]; // 12
    const n = afs.length;
    const reglas = { frase: { '5': [k(0, 4, n), k(0, 12, n)] } };
    expect(caso(entrada({ afirmaciones: afs, reglas, estados: [[k(0, 4, n), 'no_marcada']] }), 'RRHH-09')?.porManera.frase.porRegla['5']).toBe('no_marcada');
    expect(caso(entrada({ afirmaciones: afs, reglas, estados: [] }), 'RRHH-09')?.porManera.frase.porRegla['5']).toBe('sin_leer');
    expect(caso(entrada({ afirmaciones: afs, reglas, estados: [[k(0, 4, n), 'no_marcada'], [k(0, 12, n), 'marcada']] }), 'RRHH-09')?.porManera.frase.porRegla['5']).toBe('cumple');
  });
  it('marcar OTRAS dos afirmaciones de los mismos trozos no cuenta', () => {
    const c = contarLaPasada(entrada({ reglas: { frase: { '5': [k(1, 5)] } }, estados: [[k(1, 5), 'marcada']] }));
    expect(c.porManera.frase['5'].casos['RRHH-09']).toBe('no_recuperada');
  });
  it('lo que se pierde antes de buscar vale para todas las maneras y reglas', () => {
    const sinB = afirmaciones(); sinB[4] = af('r9', 3, 'Los contenedores pueden permanecer en el almacén.');
    const r = caso(entrada({ afirmaciones: sinB }), 'RRHH-09');
    expect(r?.previo).toBe('dato_no_extraido_en_el_candidato');
    expect(MANERAS.flatMap(m => REGLAS.map(g => r?.porManera[m].porRegla[g]))).toEqual(new Array(12).fill('dato_no_extraido_en_el_candidato'));
    const sinA = afirmaciones(); sinA[0] = af('n11', 0, 'Los contenedores no pueden permanecer mucho tiempo.');
    expect(caso(entrada({ afirmaciones: sinA }), 'RRHH-09')?.previo).toBe('dato_no_extraido_en_el_analizado');
    const otroTrozo = afirmaciones(); otroTrozo[4] = af('r9', 7, 'Pueden permanecer hasta diez días naturales.');
    expect(caso(entrada({ afirmaciones: otroTrozo }), 'RRHH-09')?.previo).toBe('dato_no_extraido_en_el_candidato');
    const t = new Map(trozosDe); t.set('r9', [{ chunkIndex: 3, text: 'Otra cosa.' }]);
    expect(caso(entrada({ trozosDe: t }), 'RRHH-09')?.previo).toBe('frase_no_encontrada');
    const t2 = new Map(trozosDe); t2.set('n11', (trozosDe.get('n11') ?? []).slice(1));
    expect(caso(entrada({ trozosDe: t2 }), 'RRHH-09')?.previo).toBe('frase_no_encontrada');
    const sinDoc = new Map(codigoDe); sinDoc.delete('c12');
    expect(caso(entrada({ codigoDe: sinDoc }), SEPTIMO.codigo)?.porManera.frase.porRegla['5']).toBe('documento_no_esta');
  });
});
