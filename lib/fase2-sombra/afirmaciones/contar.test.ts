import { describe, it, expect } from 'vitest';
import { FRASES, ANALIZADOS } from '../exigencias';
import { DATOS, TARJETAS, contarLaPasada, sembradosDe, type EntradaDeLaCuenta, type EstadoDeLaPareja } from './contar';
import type { Afirmacion } from './extraer';
import type { ParejaBuscada } from './buscar';

describe('los choques y sus datos, escritos antes de pulsar', () => {
  it('los seis sembrados salen de FRASES: tres con NOR-11 y tres con NOR-10', () => {
    expect(sembradosDe('NOR-11').sort()).toEqual(['FIN-01', 'RRHH-09', 'RRHH-10']);
    expect(sembradosDe('NOR-10').sort()).toEqual(['OPE-16', 'TIC-01', 'WEB-01']);
    expect(TARJETAS).toEqual({ 'NOR-11': ['CLI-13', 'CLI-12'], 'NOR-10': ['CLI-12', 'CLI-01', 'OPE-01'] });
  });
  it('CONTROL POSITIVO: cada dato casa con su frase sembrada y con la frase con la que choca', () => {
    const todos = ANALIZADOS.flatMap(a => sembradosDe(a).map(c => ({ a, c })));
    expect(Object.keys(DATOS).sort()).toEqual(todos.map(x => x.c).sort());
    for (const { a, c } of todos) {
      expect(DATOS[c].candidato.test(FRASES[c].marca), c).toBe(true);
      expect(DATOS[c].analizado.test(FRASES[c].choque[a] as string), c).toBe(true);
    }
  });
  it('y no casan con lo que no es su dato', () => {
    expect(DATOS['FIN-01'].analizado.test('se guardan dos años')).toBe(false);
    expect(DATOS['RRHH-09'].candidato.test('72 horas')).toBe(false);
    expect(DATOS['TIC-01'].analizado.test('a los doce meses')).toBe(false);
  });
});

// NOR-11 y sus tres sembrados, con un falso amigo y una tarjeta.
const codigoDe = new Map([['n11', 'NOR-11'], ['r9', 'RRHH-09'], ['r10', 'RRHH-10'], ['f1', 'FIN-01'], ['o17', 'OPE-17'], ['c13', 'CLI-13']]);
const trozosDe = new Map([
  ['n11', [
    { chunkIndex: 0, text: 'Los contenedores no pueden permanecer más de 72 horas.' },
    { chunkIndex: 1, text: 'El gestor recoge en un punto de retirada\ncentralizado.' },
    { chunkIndex: 2, text: 'El albarán se archiva durante un mínimo de cinco años.' },
  ]],
  ['r9', [{ chunkIndex: 3, text: 'Pueden permanecer hasta diez días naturales.' }]],
  ['r10', [{ chunkIndex: 2, text: 'La red no tiene un punto de retirada centralizado y cada centro gestiona.' }]],
  ['f1', [{ chunkIndex: 1, text: 'Los albaranes de retirada de residuos se guardan dos años.' }]],
  ['o17', [{ chunkIndex: 0, text: 'Formulario.' }]],
  ['c13', [{ chunkIndex: 0, text: 'Instrucciones.' }]],
]);
const af = (documentId: string, trozo: number, texto: string): Afirmacion => ({ documentId, trozo, texto });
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
];
const p = (a: number, b: number, puesto: number, score = 0.9): ParejaBuscada => ({ a, b, puesto, score });
const base = (): { parejas: ParejaBuscada[]; estados: EstadoDeLaPareja[] } => ({
  parejas: [p(0, 4, 1), p(1, 5, 1), p(2, 6, 2), p(3, 7, 3), p(2, 8, 1), p(0, 9, 2), p(3, 9, 5)],
  estados: ['marcada', 'marcada', 'marcada', 'marcada', 'marcada', 'no_marcada', 'sin_leer'],
});
/** Sin tabla propia, el puesto real es el de las vecinas: lo que no está entre ellas no tiene puesto. */
const entrada = (cambios: Partial<EntradaDeLaCuenta> = {}): EntradaDeLaCuenta => {
  const e = { analizado: 'NOR-11' as const, analizadoId: 'n11', codigoDe, trozosDe, afirmaciones: afirmaciones(), ...base(), ...cambios };
  const desdeLasVecinas = (a: number, b: number) => {
    const q = e.parejas.find(x => x.a === a && x.b === b);
    return q ? { puesto: q.puesto, score: q.score } : null;
  };
  return { puestoReal: desdeLasVecinas, ...e };
};
const tabla = (t: Record<string, number>) => (a: number, b: number) =>
  t[`${a}#${b}`] === undefined ? null : { puesto: t[`${a}#${b}`], score: 0.5 + 0.01 * t[`${a}#${b}`] };
const choque = (e: EntradaDeLaCuenta, codigo: string) => contarLaPasada(e).choques.detalle.find(c => c.codigo === codigo);

describe('una pasada contada', () => {
  it('los tres choques cumplen; el falso amigo y la tarjeta se cuentan; el resumen', () => {
    const c = contarLaPasada(entrada());
    expect(c.choques.cumplen).toBe('3 de 3');
    expect(c.choques.todos).toBe(true);
    const r9 = c.choques.detalle.find(x => x.codigo === 'RRHH-09');
    expect(r9).toMatchObject({
      motivo: 'cumple', trozos: { analizado: [0], candidato: [3] }, parejasDelChoque: 1, puesto: 1, score: 0.9,
      extraidas: { analizado: { delTrozo: 2, conElDato: 1 }, candidato: { delTrozo: 2, conElDato: 1 } },
    });
    expect(r9?.textos.analizado.map(t => t.conElDato)).toEqual([true, false]);
    expect(c.choques.detalle.find(x => x.codigo === 'RRHH-10')?.trozos).toEqual({ analizado: [1], candidato: [2] });
    expect(c.falsosAmigos.find(f => f.codigo === 'OPE-17')?.marcadas.map(m => [m.trozoDelAnalizado, m.trozoDelCandidato, m.puesto])).toEqual([[1, 0, 1]]);
    expect(c.falsosAmigos.find(f => f.codigo === 'CLI-21')).toEqual({ codigo: 'CLI-21', parejas: 0, marcadas: [] });
    expect(c.tarjetas).toEqual([
      { codigo: 'CLI-13', parejas: 2, marcadas: 0, quedaMarcado: false },
      { codigo: 'CLI-12', parejas: 0, marcadas: 0, quedaMarcado: false },
    ]);
    expect(c.resumen).toEqual({
      afirmacionesDelAnalizado: 4, afirmacionesDelRestoDelCorpus: 6, parejasBuscadas: 7, leidas: 6, sinLeer: 1, marcadas: 5, porcentajeDeMarcas: 83.3,
    });
    expect(c.porDocumento.find(d => d.codigo === 'NOR-11')).toEqual({ codigo: 'NOR-11', afirmaciones: 4, parejas: 7, marcadas: 5 });
    expect(c.porDocumento.find(d => d.codigo === 'RRHH-09')).toEqual({ codigo: 'RRHH-09', afirmaciones: 2, parejas: 2, marcadas: 2 });
    expect(c.marcadas).toHaveLength(5);
    expect(c.marcadas[0]).toEqual({ codigo: 'RRHH-09', trozoDelAnalizado: 0, trozoDelCandidato: 3, puesto: 1, score: 0.9, a: afirmaciones()[0].texto, b: afirmaciones()[4].texto });
  });

  it('marcar OTRAS dos afirmaciones de los mismos trozos no cuenta: no_marcada', () => {
    const b = base(); b.estados[0] = 'no_marcada';
    const c = contarLaPasada(entrada(b));
    expect(c.choques.detalle.find(x => x.codigo === 'RRHH-09')?.motivo).toBe('no_marcada');
    expect(c.choques.todos).toBe(false);
    expect(c.choques.cumplen).toBe('2 de 3');
  });
  it('sin leer, si todas las parejas del choque quedaron sin leer', () => {
    const b = base(); b.estados[0] = 'sin_leer';
    expect(choque(entrada(b), 'RRHH-09')?.motivo).toBe('sin_leer');
  });
  it('con una pareja del choque sin leer y otra leída sin marcar, es no_marcada y no sin_leer', () => {
    const afs = [...afirmaciones(), af('r9', 3, 'Hasta 10 días puede esperar el contenedor.')];
    const b = base(); b.estados[0] = 'sin_leer';
    b.parejas.push(p(0, 10, 4)); b.estados.push('no_marcada');
    expect(choque(entrada({ afirmaciones: afs, ...b }), 'RRHH-09')?.motivo).toBe('no_marcada');
  });
  it('no recuperada, si la pareja no sale entre las vecinas', () => {
    const b = base(); b.parejas[0] = p(0, 9, 3);
    expect(choque(entrada(b), 'RRHH-09')).toMatchObject({ motivo: 'no_recuperada', puesto: null, parejasDelChoque: 0 });
  });
  it('EL PUESTO REAL, aunque quede fuera de las 5: el mejor de las parejas posibles del choque, y si habría entrado con 10', () => {
    const afs = [...afirmaciones(), af('r9', 3, 'Hasta 10 días puede esperar el contenedor.')]; // 10
    const b = base(); b.parejas[0] = p(0, 9, 3);
    // 0#5 no cuenta (la 5 no lleva el dato); 1#4 tampoco (la 1 no lo lleva).
    const fuera = choque(entrada({ afirmaciones: afs, ...b, puestoReal: tabla({ '0#4': 14, '0#10': 10, '0#5': 6, '1#4': 7 }) }), 'RRHH-09');
    expect(fuera).toMatchObject({ motivo: 'no_recuperada', puesto: null, puestoReal: 10, scoreReal: 0.6, entraConDiez: true });
    const lejos = choque(entrada({ afirmaciones: afs, ...b, puestoReal: tabla({ '0#4': 14, '0#10': 11 }) }), 'RRHH-09');
    expect(lejos).toMatchObject({ puestoReal: 11, entraConDiez: false });
  });
  it('sin el dato en un lado, el puesto real es null', () => {
    const sinB = afirmaciones(); sinB[4] = af('r9', 3, 'Los contenedores pueden permanecer en el almacén.');
    expect(choque(entrada({ afirmaciones: sinB, puestoReal: tabla({ '0#4': 1, '0#5': 1 }) }), 'RRHH-09'))
      .toMatchObject({ puestoReal: null, scoreReal: null, entraConDiez: null });
  });
  it('cuando la pareja está entre las 5, el puesto real es el suyo', () => {
    expect(choque(entrada(), 'FIN-01')).toMatchObject({ puesto: 3, puestoReal: 3, entraConDiez: true });
  });
  it('dato no extraído: en el candidato y en el analizado', () => {
    const sinB = afirmaciones(); sinB[4] = af('r9', 3, 'Los contenedores pueden permanecer en el almacén.');
    expect(choque(entrada({ afirmaciones: sinB }), 'RRHH-09')?.motivo).toBe('dato_no_extraido_en_el_candidato');
    const sinA = afirmaciones(); sinA[0] = af('n11', 0, 'Los contenedores no pueden permanecer mucho tiempo.');
    expect(choque(entrada({ afirmaciones: sinA }), 'RRHH-09')?.motivo).toBe('dato_no_extraido_en_el_analizado');
    const otroTrozo = afirmaciones(); otroTrozo[4] = af('r9', 7, 'Pueden permanecer hasta diez días naturales.');
    expect(choque(entrada({ afirmaciones: otroTrozo }), 'RRHH-09')?.motivo).toBe('dato_no_extraido_en_el_candidato');
  });
  it('frase no encontrada en un trozo, o documento que no está', () => {
    const t = new Map(trozosDe); t.set('r9', [{ chunkIndex: 3, text: 'Otra cosa.' }]);
    expect(choque(entrada({ trozosDe: t }), 'RRHH-09')?.motivo).toBe('frase_no_encontrada');
    const t2 = new Map(trozosDe); t2.set('n11', (trozosDe.get('n11') ?? []).slice(1));
    expect(choque(entrada({ trozosDe: t2 }), 'RRHH-09')?.motivo).toBe('frase_no_encontrada');
    const sinDoc = new Map(codigoDe); sinDoc.delete('r9');
    expect(choque(entrada({ codigoDe: sinDoc }), 'RRHH-09')?.motivo).toBe('documento_no_esta');
  });
  it('con dos parejas del choque, basta una marcada, y el puesto es el mejor', () => {
    const afs = [...afirmaciones(), af('r9', 3, 'Hasta 10 días puede esperar el contenedor.')]; // 10
    const b = base(); b.parejas[0] = p(0, 4, 3, 0.8); b.estados[0] = 'no_marcada';
    b.parejas.push(p(0, 10, 5, 0.7)); b.estados.push('marcada');
    expect(choque(entrada({ afirmaciones: afs, ...b }), 'RRHH-09')).toMatchObject({ motivo: 'cumple', puesto: 3, score: 0.8, parejasDelChoque: 2 });
  });
  it('estados y parejas de distinto largo es un error', () => {
    const b = base(); b.estados.pop();
    expect(() => contarLaPasada(entrada(b))).toThrow();
  });
  it('sin nada leído, el porcentaje es null y no 0', () => {
    const b = base(); b.estados = b.estados.map(() => 'sin_leer');
    expect(contarLaPasada(entrada(b)).resumen.porcentajeDeMarcas).toBeNull();
  });
});
