import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { extractSegments, joinSegments, stripSegmentationMarkers } from '@/lib/chunking';
import { INV, N10, N11, type GrupoDelExamen, type Tarjeta } from './casos-del-arbitro';
import { LISTAS_ENTERAS } from './casos-de-la-lista';
import {
  COLOCAR_POR_SITIO, DOCUMENTOS_INVENTADOS, ENTERA, INVENTADOS, LISTAS_DEL_14_12, REPARTIR_POR_SITIO, REPETIDOS_DEL_14_12, SEMIRREAL, SITIOS, SITIOS_REALES, colocarEn, erroresDe,
} from './casos-por-sitio';
import { MINIMO_DEL_SITIO, sitiosDe } from './la-regla-del-sitio';
import { H11 } from './tarjetas-del-arbitro';

/**
 * LOS SITIOS DEL EXAMEN, VIGILADOS (director, 14/12/2026): los sitios reales escritos en `casos-por-sitio.ts` tienen que
 * ser los que da la regla sobre los textos de corpus-pruebas/, lista a lista (pasada + candidato, `LISTAS_ENTERAS`, cuya
 * procedencia comprueba `casos-de-la-lista.test.ts`); y cada inventado, un solo sitio en su documento.
 */
const DOC = { 'NOR-11': 'NOR-11_gestion-de-residuos-sanitarios.docx', 'NOR-10': 'NOR-10_protocolo-esterilizacion-instrumental.docx' };
const TEXTOS = new Map<string, string>();
beforeAll(async () => {
  for (const [k, n] of Object.entries(DOC)) TEXTOS.set(k, stripSegmentationMarkers(joinSegments(await extractSegments(readFileSync(`corpus-pruebas/${n}`), n))));
}, 60_000);
const ids = (ts: Tarjeta[]) => ts.map(t => t.id).join('+');
const enConjunto = (xs: Tarjeta[][]) => xs.map(ids).sort();

describe('la regla del sitio', () => {
  it('el caso decisivo del mínimo: 20 caracteres compartidos por posición juntan; 19, no', () => {
    const doc = 'uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce';
    const q1 = doc.slice(0, 36);
    const veinte = { ...ENTERA, id: 'veinte', analizado: doc.slice(36 - MINIMO_DEL_SITIO, 60) };
    const diecinueve = { ...ENTERA, id: 'diecinueve', analizado: doc.slice(36 - MINIMO_DEL_SITIO + 1, 60) };
    const una = { ...ENTERA, id: 'una', analizado: q1 };
    expect(MINIMO_DEL_SITIO).toBe(20);
    expect(sitiosDe([una, veinte], doc).sitios).toHaveLength(1);
    expect(sitiosDe([una, diecinueve], doc).sitios).toHaveLength(2);
  });
  it('por POSICIÓN, no por texto: el mismo texto en dos sitios del documento no junta', () => {
    const frase = 'se depositan en el contenedor de su color';
    const doc = `Los papeles ${frase}. Los envases, en cambio, ${frase}.`;
    const corta = { ...ENTERA, id: 'corta', analizado: `Los papeles ${frase}` };
    const otra = { ...ENTERA, id: 'otra', analizado: `en cambio, ${frase}` };
    expect(sitiosDe([corta, otra], doc).sitios).toHaveLength(2);
  });
  it('encadena: la ancha une dos que no se pisan; sin ella, son dos sitios', () => {
    const g = INVENTADOS.find(x => x.nombre.startsWith('a)'))!;
    const doc = DOCUMENTOS_INVENTADOS[g.nombre];
    expect(sitiosDe([INV.plazo, INV.firma], doc).sitios).toHaveLength(2);
    expect(sitiosDe([INV.plazo, INV.firma, INV.ancha], doc).sitios).toHaveLength(1);
  });
  it('una cita que no está en el texto queda sola y se dice', () => {
    const fuera = { ...ENTERA, id: 'fuera', analizado: 'esto no está en ningún documento del corpus' };
    const r = sitiosDe([N11.T5, fuera, N11.T9], TEXTOS.get('NOR-11')!);
    expect(enConjunto(r.sitios)).toEqual(['N11-T5+N11-T9', 'fuera'].sort());
    expect(r.sinUbicar).toEqual([fuera]);
  });
});

describe('los sitios reales, calculados con la regla', () => {
  it('lista a lista, los sitios de dos tarjetas o más son los escritos, ni más ni menos; ninguna cita sin ubicar', () => {
    for (const l of LISTAS_ENTERAS) {
      const doc = l.nombre.slice(0, 6) as keyof typeof DOC;
      const r = sitiosDe(l.problemas.flat(), TEXTOS.get(doc)!);
      expect(r.sinUbicar, l.nombre).toEqual([]);
      const escritos = SITIOS_REALES.filter(s => s.lista === l.nombre).map(s => s.grupo.tarjetas);
      expect(enConjunto(r.sitios.filter(s => s.length > 1)), l.nombre).toEqual(enConjunto(escritos));
    }
    const nombres = [...LISTAS_ENTERAS, ...LISTAS_DEL_14_12].map(l => l.nombre);
    expect(SITIOS_REALES.every(s => nombres.includes(s.lista))).toBe(true);
  });
  it('la pasada del 14/12 (arquitecto, 14/12, 11:00): T12 cae en el sitio del lugar con T2 y T5; los otros sitios son los del 11/12, letra por letra', () => {
    for (const l of LISTAS_DEL_14_12) {
      const r = sitiosDe(l.tarjetas, TEXTOS.get(l.nombre.slice(0, 6) as keyof typeof DOC)!);
      expect(r.sinUbicar, l.nombre).toEqual([]);
      const escritos = [...SITIOS_REALES.filter(s => s.lista === l.nombre).map(s => s.grupo.tarjetas),
        ...REPETIDOS_DEL_14_12.filter(x => l.tarjetas.includes(x.sitio[0])).map(x => x.sitio)];
      expect(enConjunto(r.sitios.filter(s => s.length > 1)), l.nombre).toEqual(enConjunto(escritos));
    }
    expect(ids(SITIOS_REALES.find(s => s.grupo.nombre === 'NOR-11 del 14/12 · el lugar')!.grupo.tarjetas)).toBe('P11-T2+P11-T5+P11-T12');
    for (const x of REPETIDOS_DEL_14_12) {
      const viejo = SITIOS_REALES.find(s => s.grupo.nombre === x.igualQue)!.grupo.tarjetas;
      expect(x.sitio.map(t => [t.titulo, t.analizado, t.candidato]), x.igualQue).toEqual(viejo.map(t => [t.titulo, t.analizado, t.candidato]));
    }
    // las doce tarjetas de la salida archivada, y sólo T12 es nueva respecto al 11/12
    expect(LISTAS_DEL_14_12.flatMap(l => l.tarjetas)).toHaveLength(12);
    const nuevas = LISTAS_DEL_14_12.flatMap(l => l.tarjetas).filter(t => !Object.values(H11).some(h => h.titulo === t.titulo && h.analizado === t.analizado && h.candidato === t.candidato));
    expect(nuevas.map(t => t.id)).toEqual(['P11-T12']);
  });
  it('las etiquetas del director: el lugar, quién revisa y T3 con T14, un error; la retirada y la etiqueta, aparte; T4 y T6, fuera', () => {
    const g = (n: string) => SITIOS_REALES.find(s => s.grupo.nombre === n)!.grupo;
    expect(erroresDe(g('NOR-11 del 10/12 · el lugar'))).toHaveLength(1);
    expect(g('NOR-11 del 10/12 · el lugar').tarjetas).toHaveLength(7);
    expect(ids(g('NOR-11 del 10/12 · el contenedor, la frase de T3').tarjetas)).toBe('N11-T3+N11-T14');
    for (const n of ['NOR-11 del 10/12 · quién revisa', 'NOR-11 del 11/12 · el lugar', 'NOR-11 del 14/12 · el lugar', 'NOR-11 del 11/12 · quién revisa']) expect(erroresDe(g(n)), n).toHaveLength(1);
    for (const n of ['NOR-10 del 10/12 · la retirada', 'NOR-10 del 11/12 · la retirada', 'NOR-11 del 11/12 · la etiqueta']) {
      expect([g(n).iguales.length, g(n).distintos.length, erroresDe(g(n)).length], n).toEqual([0, 0, 0]);
      expect(g(n).aparte.length, n).toBe((g(n).tarjetas.length * (g(n).tarjetas.length - 1)) / 2);
    }
    const todas = SITIOS.flatMap(s => s.tarjetas);
    for (const t of [N11.T4, N11.T6, H11.T3, H11.T4, H11.T6, N10.T1, N10.T6]) expect(todas, t.id).not.toContain(t);
  });
});

describe('el semirreal y los inventados', () => {
  it('la frase entera del 2.1 está en NOR-10, y la regla la junta con la firma y la retirada; el responsable y las excepciones, aparte', () => {
    const n10 = TEXTOS.get('NOR-10')!;
    expect(n10.includes(ENTERA.analizado)).toBe(true);
    const r = sitiosDe([N10.T1, ENTERA, N10.T3, N10.T2, N10.T6], n10);
    expect(enConjunto(r.sitios)).toEqual(['N10-T1', 'SR-entera+N10-T3+N10-T2', 'N10-T6'].sort());
    expect(SEMIRREAL.distintos).toEqual([[N10.T3.id, N10.T2.id]]);
    expect(erroresDe(SEMIRREAL)).toEqual([[N10.T3], [N10.T2]]);
  });
  it('cada inventado: sus citas, en su documento, y la regla lo deja en un solo sitio', () => {
    for (const g of INVENTADOS) {
      const doc = DOCUMENTOS_INVENTADOS[g.nombre];
      for (const t of g.tarjetas) expect(doc.includes(t.analizado), `${g.nombre}: ${t.id}`).toBe(true);
      const r = sitiosDe(g.tarjetas, doc);
      expect([r.sitios.length, r.sinUbicar.length], g.nombre).toEqual([1, 0]);
    }
  });
  it('al menos cinco de dos datos (con y sin ancha), distintos; al menos tres de la misma frase contra dos del otro, iguales', () => {
    const dosDatos = INVENTADOS.filter(g => g.nombre.startsWith('inventado · dos datos'));
    expect(dosDatos.length).toBeGreaterThanOrEqual(5);
    for (const g of dosDatos) expect([g.iguales.length, g.distintos.length, erroresDe(g).length], g.nombre).toEqual([0, 1, 2]);
    expect(dosDatos.filter(g => g.nombre.includes('con ancha')).length).toBeGreaterThan(0);
    // sin ancha, las dos se pisan (si no, serían dos sitios y no se preguntarían); con ancha, las estrechas no se pisan
    for (const g of dosDatos) {
      const doc = DOCUMENTOS_INVENTADOS[g.nombre];
      const estrechas = g.tarjetas.slice(-2);
      expect(sitiosDe(estrechas, doc).sitios.length, g.nombre).toBe(g.nombre.includes('sin ancha') ? 1 : 2);
    }
    const misma = INVENTADOS.filter(g => g.nombre.startsWith('inventado · la misma frase'));
    expect(misma.length).toBeGreaterThanOrEqual(3);
    for (const g of misma) {
      expect([g.iguales.length, g.distintos.length, erroresDe(g).length], g.nombre).toEqual([1, 0, 1]);
      expect(g.tarjetas[0].candidato, g.nombre).not.toBe(g.tarjetas[1].candidato);
    }
  });
});

describe('los casos', () => {
  const clase = (g: GrupoDelExamen, a: string, b: string) => {
    const en = (ps: readonly (readonly [string, string])[]) => ps.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
    return en(g.iguales) ? 'igual' : en(g.distintos) ? 'distinto' : en(g.aparte) ? 'aparte' : 'no puntúa';
  };
  it('cuántos: 22 sitios, una llamada cada uno; 32 iguales, 8 distintos, 14 aparte y 10 que no puntúan; colocar 16 «el mismo» y 16 «nuevo»', () => {
    expect(REPARTIR_POR_SITIO.map(c => c.grupos.length)).toEqual(SITIOS.map(() => 1));
    expect(SITIOS).toHaveLength(22);
    const pares = SITIOS.reduce((s, g) => s + (g.tarjetas.length * (g.tarjetas.length - 1)) / 2, 0);
    const [i, d, a] = [SITIOS.flatMap(g => g.iguales).length, SITIOS.flatMap(g => g.distintos).length, SITIOS.flatMap(g => g.aparte).length];
    expect([i, d, a, pares - i - d - a]).toEqual([32, 8, 14, 10]);
    expect([COLOCAR_POR_SITIO.filter(c => c.esperado !== 'nuevo').length, COLOCAR_POR_SITIO.filter(c => c.esperado === 'nuevo').length]).toEqual([16, 16]);
    expect(new Set(SITIOS.map(g => g.nombre)).size).toBe(SITIOS.length);
    for (const g of SITIOS) expect(new Set(g.tarjetas).size, g.nombre).toBe(g.tarjetas.length);
  });
  it('colocar: los conocidos y la que llega, del mismo sitio; los conocidos, distintos entre sí; con la que llega, igual sólo el esperado', () => {
    for (const c of COLOCAR_POR_SITIO) {
      const g = SITIOS.find(x => c.nombre.startsWith(`${x.nombre}:`))!;
      expect(c.conocidos.length, c.nombre).toBeGreaterThan(0);
      for (const x of c.conocidos) expect(g.tarjetas, c.nombre).toContain(x);
      c.conocidos.forEach((x, k) => c.conocidos.slice(k + 1).forEach(y => expect(clase(g, x.id, y.id), c.nombre).toBe('distinto')));
      for (const x of c.conocidos) expect(clase(g, c.llega.id, x.id), `${c.nombre}: ${x.id}`).toBe(x.id === c.esperado ? 'igual' : 'distinto');
    }
  });
  it('las que no puntúan ni llegan ni hacen de conocidas: la entera, las anchas, la retirada, la etiqueta y c)', () => {
    const usadas = new Set(COLOCAR_POR_SITIO.flatMap(c => [...c.conocidos, c.llega].map(t => t.id)));
    const fuera = [ENTERA, INV.ancha, INV.plazoC, INV.firmaC, N10.T9, N10.T12, N10.T15, H11.T10, H11.T11, ...INVENTADOS.flatMap(g => g.tarjetas.filter(t => t.id.endsWith('-ancha')))];
    for (const t of fuera) expect(usadas.has(t.id), t.id).toBe(false);
    // y N10.T2 sí llega, pero sólo en el semirreal, donde puntúa
    expect(COLOCAR_POR_SITIO.filter(c => c.llega === N10.T2).map(c => SITIOS.find(g => g.tarjetas.includes(c.llega) && g.distintos.length)?.nombre)).toEqual([SEMIRREAL.nombre]);
  });
  it('un sitio de un solo error no da «nuevo»; con dos errores, cada uno llega como «nuevo» con el otro de conocido', () => {
    const lugar = SITIOS_REALES[0].grupo;
    expect(colocarEn(lugar).map(c => [c.llega.id, c.esperado, c.conocidos.length])).toEqual(lugar.tarjetas.slice(1).map(t => [t.id, N11.T2.id, 1]));
    expect(colocarEn(SEMIRREAL).map(c => [c.llega.id, c.esperado, ids(c.conocidos)])).toEqual([[N10.T3.id, 'nuevo', N10.T2.id], [N10.T2.id, 'nuevo', N10.T3.id]]);
  });
});
