import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { extractSegments, joinSegments, stripSegmentationMarkers } from '@/lib/chunking';
import { INV, N10, N11, type GrupoDelExamen, type Tarjeta } from './casos-del-arbitro';
import { LISTAS_ENTERAS } from './casos-de-la-lista';
import {
  ANCHA_EN_LOS_DOS, COLOCAR_POR_GRUPO, DOCUMENTOS_INVENTADOS, ENTERA, GRUPOS, GRUPOS_REALES, INVENTADOS, LISTAS_DEL_14_12, REPARTIR_POR_GRUPO, SEMIRREAL, colocarEn, erroresDe,
} from './casos-de-la-puerta';
import { TRAMO_DE_CADA_UNA } from './inventados-de-la-puerta';
import { MINIMO_DE_LA_PUERTA, enCadaLado, gruposDe } from './la-puerta';
import { normalize } from '@/lib/analysis/normalize';
import { H11, P11 } from './tarjetas-del-arbitro';

/**
 * LOS GRUPOS DEL EXAMEN, VIGILADOS (director, 14/12/2026, 12:54): los grupos reales escritos en `casos-de-la-puerta.ts`
 * tienen que ser los que da la puerta sobre los textos de corpus-pruebas/, lista a lista (pasada + candidato,
 * `LISTAS_ENTERAS`, cuya procedencia comprueba `casos-de-la-lista.test.ts`); y cada inventado, un solo grupo en sus
 * dos documentos.
 */
const DOC = {
  'NOR-11': 'NOR-11_gestion-de-residuos-sanitarios.docx', 'NOR-10': 'NOR-10_protocolo-esterilizacion-instrumental.docx',
  'CLI-12': 'CLI-12_manual-calidad-clinica.docx', 'CLI-13': 'CLI-13_instrucciones-clinicas-residuos.docx',
};
type Doc = keyof typeof DOC;
const TEXTOS = new Map<string, string>();
beforeAll(async () => {
  for (const [k, n] of Object.entries(DOC)) TEXTOS.set(k, stripSegmentationMarkers(joinSegments(await extractSegments(readFileSync(`corpus-pruebas/${n}`), n))));
}, 60_000);
const ids = (ts: Tarjeta[]) => ts.map(t => t.id).join('+');
const enConjunto = (xs: Tarjeta[][]) => xs.map(ids).sort();
/** Los dos textos de una lista: «NOR-11 contra CLI-13, del 10/12». */
const textosDe = (lista: string): [string, string] => [TEXTOS.get(lista.slice(0, 6) as Doc)!, TEXTOS.get(/contra (CLI-1\d)/.exec(lista)![1] as Doc)!];
const tarjeta = (id: string, analizado: string, candidato: string): Tarjeta => ({ ...ENTERA, id, analizado, candidato });

describe('la puerta', () => {
  it('el caso decisivo del mínimo, en cada lado: 20 caracteres compartidos por posición abren; 19, no', () => {
    const doc = 'uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce';
    const [q, veinte, diecinueve] = [doc.slice(0, 36), doc.slice(36 - MINIMO_DE_LA_PUERTA, 60), doc.slice(36 - MINIMO_DE_LA_PUERTA + 1, 60)];
    expect(MINIMO_DE_LA_PUERTA).toBe(20);
    expect(gruposDe([tarjeta('a', q, q), tarjeta('b', veinte, veinte)], doc, doc).grupos).toHaveLength(1);
    expect(gruposDe([tarjeta('a', q, q), tarjeta('b', diecinueve, veinte)], doc, doc).grupos).toHaveLength(2);
    expect(gruposDe([tarjeta('a', q, q), tarjeta('b', veinte, diecinueve)], doc, doc).grupos).toHaveLength(2);
  });
  it('LOS DOS LADOS: la misma cita del analizado contra dos frases distintas del otro documento no abre', () => {
    const [an, ca] = ['El curso dura tres semanas y media.', 'El curso dura dos semanas. Nadie lo termina antes de un mes entero.'];
    const r = gruposDe([tarjeta('a', 'El curso dura tres semanas y media', 'El curso dura dos semanas'), tarjeta('b', 'El curso dura tres semanas y media', 'Nadie lo termina antes de un mes entero')], an, ca);
    expect(r.grupos).toHaveLength(2);
  });
  it('por POSICIÓN, no por texto: el mismo texto en dos sitios de un documento no abre', () => {
    const frase = 'se depositan en el contenedor de su color';
    const doc = `Los papeles ${frase}. Los envases, en cambio, ${frase}.`;
    expect(gruposDe([tarjeta('a', `Los papeles ${frase}`, `Los papeles ${frase}`), tarjeta('b', `en cambio, ${frase}`, `en cambio, ${frase}`)], doc, doc).grupos).toHaveLength(2);
  });
  it('encadena: la ancha une dos que no se pisan; sin ella, dos grupos', () => {
    const d = DOCUMENTOS_INVENTADOS['a) una ancha con dos estrechas distintas'];
    expect(gruposDe([INV.plazo, INV.firma], d.analizado, d.candidato).grupos).toHaveLength(2);
    expect(gruposDe([INV.plazo, INV.firma, INV.ancha], d.analizado, d.candidato).grupos).toHaveLength(1);
  });
  it('una cita que no está en su texto queda sola y se dice', () => {
    const [an, ca] = textosDe('NOR-11 contra CLI-13, del 10/12');
    const fuera = tarjeta('fuera', N11.T5.analizado, 'esto no está en ningún documento del corpus');
    const r = gruposDe([N11.T5, fuera, N11.T9], an, ca);
    expect(enConjunto(r.grupos)).toEqual(['N11-T5+N11-T9', 'fuera'].sort());
    expect(r.sinUbicar).toEqual([fuera]);
  });
});

describe('los grupos reales, calculados con la puerta', () => {
  const listas = () => [...LISTAS_ENTERAS.map(l => ({ nombre: l.nombre, tarjetas: l.problemas.flat() })), ...LISTAS_DEL_14_12];
  it('lista a lista, los grupos de dos tarjetas o más son los escritos, ni más ni menos; ninguna cita sin ubicar', () => {
    for (const l of listas()) {
      const r = gruposDe(l.tarjetas, ...textosDe(l.nombre));
      expect(r.sinUbicar, l.nombre).toEqual([]);
      const escritos = GRUPOS_REALES.filter(s => s.lista === l.nombre).map(s => s.grupo.tarjetas);
      expect(enConjunto(r.grupos.filter(s => s.length > 1)), l.nombre).toEqual(enConjunto(escritos));
    }
    expect(GRUPOS_REALES.every(s => listas().some(l => l.nombre === s.lista))).toBe(true);
    expect(GRUPOS_REALES.map(s => ids(s.grupo.tarjetas))).toEqual([
      'N11-T2+N11-T5+N11-T8+N11-T9+N11-T12+N11-T13+N11-T15', 'N11-T3+N11-T14', 'H11-T2+H11-T5', 'P11-T2+P11-T5+P11-T12',
    ]);
  });
  it('la etiqueta, la retirada de NOR-10 y quién revisa citan frases distintas del otro documento: comparten el analizado y no el candidato', () => {
    const casos: [string, Tarjeta, Tarjeta][] = [
      ['NOR-11 contra CLI-13, del 11/12', H11.T10, H11.T11], ['NOR-11 contra CLI-13, del 14/12', P11.T10, P11.T11],
      ['NOR-10 contra CLI-12, del 10/12', N10.T2, N10.T9], ['NOR-10 contra CLI-12, del 10/12', N10.T2, N10.T15], ['NOR-10 contra CLI-12, del 10/12', N10.T9, N10.T15],
      ['NOR-11 contra CLI-12, del 10/12', N11.T7, N11.T10], ['NOR-11 contra CLI-12, del 11/12', H11.T7, H11.T8],
    ];
    for (const [l, x, y] of casos) {
      const r = enCadaLado(x, y, ...textosDe(l))!;
      expect(r.analizado, `${x.id}-${y.id}`).toBeGreaterThanOrEqual(MINIMO_DE_LA_PUERTA);
      expect(r.candidato, `${x.id}-${y.id}`).toBe(0);
    }
    // N10.T12 comparte 12 caracteres del candidato con T2 («quien decide»): tampoco abre
    expect(enCadaLado(N10.T2, N10.T12, ...textosDe('NOR-10 contra CLI-12, del 10/12'))).toEqual({ analizado: 133, candidato: 12 });
  });
  it('las etiquetas del director: cada grupo real, un error', () => {
    for (const s of GRUPOS_REALES) expect([erroresDe(s.grupo).length, s.grupo.distintos.length, s.grupo.aparte.length], s.grupo.nombre).toEqual([1, 0, 0]);
  });
});

describe('el semirreal y los inventados', () => {
  it('el semirreal: con la cita del candidato de T12, T2 no pasa la puerta; con la ancha en los dos lados, un grupo', () => {
    const [an, ca] = textosDe('NOR-10 contra CLI-12, del 10/12');
    for (const t of [ENTERA, ANCHA_EN_LOS_DOS]) {
      expect(an.includes(t.analizado), t.id).toBe(true);
      expect(ca.includes(t.candidato), t.id).toBe(true);
    }
    expect(enConjunto(gruposDe([ENTERA, N10.T3, N10.T2], an, ca).grupos)).toEqual(['SR-entera+N10-T3', 'N10-T2'].sort());
    expect(enConjunto(gruposDe(SEMIRREAL.tarjetas, an, ca).grupos)).toEqual([ids(SEMIRREAL.tarjetas)]);
    expect(erroresDe(SEMIRREAL)).toEqual([[N10.T3], [N10.T2]]);
  });
  it('cada inventado: sus citas, en sus dos documentos, y la puerta lo deja en un solo grupo', () => {
    for (const g of INVENTADOS) {
      const d = DOCUMENTOS_INVENTADOS[g.nombre];
      for (const t of g.tarjetas) expect([d.analizado.includes(t.analizado), d.candidato.includes(t.candidato)], `${g.nombre}: ${t.id}`).toEqual([true, true]);
      const r = gruposDe(g.tarjetas, d.analizado, d.candidato);
      expect([r.grupos.length, r.sinUbicar.length], g.nombre).toEqual([1, 0]);
    }
  });
  it('al menos ocho de dos datos, con y sin ancha y con valores que coinciden; sin ancha, las dos se pisan en los dos lados', () => {
    const dosDatos = INVENTADOS.filter(g => g.nombre.startsWith('inventado · dos datos'));
    expect(dosDatos.length).toBeGreaterThanOrEqual(8);
    for (const g of dosDatos) expect([g.iguales.length, g.distintos.length, erroresDe(g).length], g.nombre).toEqual([0, 1, 2]);
    expect([dosDatos.filter(g => g.nombre.includes('sin ancha')).length, dosDatos.filter(g => g.nombre.includes('con ancha')).length]).toEqual([5, 4]);
    expect(dosDatos.filter(g => g.nombre.includes('el mismo valor')).length).toBeGreaterThanOrEqual(2);
    for (const g of dosDatos) {
      const d = DOCUMENTOS_INVENTADOS[g.nombre];
      const estrechas = g.tarjetas.slice(-2);
      if (g.nombre.includes('sin ancha')) expect(gruposDe(estrechas, d.analizado, d.candidato).grupos.length, g.nombre).toBe(1);
      else expect(g.tarjetas.length, g.nombre).toBe(3);
    }
  });
  it('al menos cuatro de iguales: recortes de la misma pareja de frases, con títulos distintos', () => {
    const iguales = INVENTADOS.filter(g => g.nombre.startsWith('inventado · iguales'));
    expect(iguales.length).toBeGreaterThanOrEqual(4);
    for (const g of iguales) {
      expect([g.distintos.length, erroresDe(g).length], g.nombre).toEqual([0, 1]);
      expect(new Set(g.tarjetas.map(t => t.titulo)).size, g.nombre).toBe(g.tarjetas.length);
      expect(new Set(g.tarjetas.map(t => t.analizado)).size, g.nombre).toBe(g.tarjetas.length);
    }
  });
  it('CADA UNA CON SU DATO (director, 14/12, 14:25): seis o más, distintas; se pisan por un tramo sin dato, cada una lleva su dato fuera y ninguna cita está dentro de la otra', () => {
    const casos = INVENTADOS.filter(g => g.nombre.startsWith('inventado · cada una con su dato'));
    expect(casos.length).toBeGreaterThanOrEqual(6);
    expect(Object.keys(TRAMO_DE_CADA_UNA).sort()).toEqual(casos.map(g => g.nombre).sort());
    expect(new Set(Object.values(TRAMO_DE_CADA_UNA)).size).toBe(casos.length);
    const mismoValor = (g: GrupoDelExamen) => g.nombre.includes('el mismo valor');
    expect(casos.filter(mismoValor).length).toBeGreaterThanOrEqual(2);
    for (const g of casos) {
      const d = DOCUMENTOS_INVENTADOS[g.nombre];
      const tramo = normalize(TRAMO_DE_CADA_UNA[g.nombre]);
      expect([g.tarjetas.length, g.iguales.length, g.distintos.length, erroresDe(g).length], g.nombre).toEqual([2, 0, 1, 2]);
      // el tramo está en los dos documentos, así que no lleva ningún valor que los contradiga
      expect([normalize(d.analizado).includes(tramo), normalize(d.candidato).includes(tramo), tramo.length >= MINIMO_DE_LA_PUERTA], g.nombre).toEqual([true, true, true]);
      // lo que comparten por posición, en cada lado, es el tramo y nada más: pasan la puerta
      const [x, y] = g.tarjetas;
      expect(enCadaLado(x, y, d.analizado, d.candidato), g.nombre).toEqual({ analizado: tramo.length, candidato: tramo.length });
      const restos: string[] = [];
      for (const lado of ['analizado', 'candidato'] as const) {
        const [cx, cy] = [normalize(x[lado]), normalize(y[lado])];
        expect([cx.includes(cy), cy.includes(cx)], `${g.nombre}, ${lado}: ninguna dentro de la otra`).toEqual([false, false]);
        for (const [suya, otra] of [[cx, cy], [cy, cx]]) {
          expect(suya.includes(tramo), `${g.nombre}, ${lado}`).toBe(true);
          const resto = suya.replace(tramo, '').trim();
          expect([resto.length > 0, otra.includes(resto)], `${g.nombre}, ${lado}: «${resto}», fuera del tramo y no en la otra`).toEqual([true, false]);
          if (lado === 'analizado') restos.push(resto);
        }
      }
      // el mismo valor en los dos datos: las dos primeras palabras del dato de la primera salen en el de la segunda
      expect(restos[1].includes(restos[0].split(' ').slice(0, 2).join(' ')), `${g.nombre}: el mismo valor`).toBe(mismoValor(g));
    }
  });
  it('los de «la misma frase contra dos del otro», retirados; a), b) y c), dentro', () => {
    for (const fuera of ['museo', 'gimnasio', 'teletrabajo']) expect(GRUPOS.some(g => g.nombre.includes(fuera)), fuera).toBe(false);
    for (const n of ['a)', 'b)', 'c)']) expect(INVENTADOS.filter(g => g.nombre.startsWith(n)), n).toHaveLength(1);
  });
});

describe('los casos', () => {
  const clase = (g: GrupoDelExamen, a: string, b: string) => {
    const en = (ps: readonly (readonly [string, string])[]) => ps.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
    return en(g.iguales) ? 'igual' : en(g.distintos) ? 'distinto' : en(g.aparte) ? 'aparte' : 'no puntúa';
  };
  it('cuántos: 27 grupos, una llamada cada uno; 39 iguales, 17 distintos, 1 aparte y 15 que no puntúan; colocar 19 «el mismo» y 34 «nuevo»', () => {
    expect(REPARTIR_POR_GRUPO.map(c => c.grupos.length)).toEqual(GRUPOS.map(() => 1));
    expect(GRUPOS).toHaveLength(27);
    const pares = GRUPOS.reduce((s, g) => s + (g.tarjetas.length * (g.tarjetas.length - 1)) / 2, 0);
    const [i, d, a] = [GRUPOS.flatMap(g => g.iguales).length, GRUPOS.flatMap(g => g.distintos).length, GRUPOS.flatMap(g => g.aparte).length];
    expect([i, d, a, pares - i - d - a]).toEqual([39, 17, 1, 15]);
    expect([COLOCAR_POR_GRUPO.filter(c => c.esperado !== 'nuevo').length, COLOCAR_POR_GRUPO.filter(c => c.esperado === 'nuevo').length]).toEqual([19, 34]);
    // los que ya había, en el mismo sitio: los seis nuevos van al final
    expect(GRUPOS.slice(0, 21).some(g => g.nombre.includes('cada una con su dato'))).toBe(false);
    expect(new Set(GRUPOS.map(g => g.nombre)).size).toBe(GRUPOS.length);
    for (const g of GRUPOS) expect(new Set(g.tarjetas).size, g.nombre).toBe(g.tarjetas.length);
  });
  it('colocar: los conocidos y la que llega, del mismo grupo; los conocidos, distintos entre sí; con la que llega, igual sólo el esperado', () => {
    for (const c of COLOCAR_POR_GRUPO) {
      const g = GRUPOS.find(x => c.nombre.startsWith(`${x.nombre}:`))!;
      expect(c.conocidos.length, c.nombre).toBeGreaterThan(0);
      for (const x of c.conocidos) expect(g.tarjetas, c.nombre).toContain(x);
      c.conocidos.forEach((x, k) => c.conocidos.slice(k + 1).forEach(y => expect(clase(g, x.id, y.id), c.nombre).toBe('distinto')));
      for (const x of c.conocidos) expect(clase(g, c.llega.id, x.id), `${c.nombre}: ${x.id}`).toBe(x.id === c.esperado ? 'igual' : 'distinto');
    }
  });
  it('las que no puntúan ni llegan ni hacen de conocidas: la entera, las anchas y c)', () => {
    const usadas = new Set(COLOCAR_POR_GRUPO.flatMap(c => [...c.conocidos, c.llega].map(t => t.id)));
    const fuera = [ENTERA, ANCHA_EN_LOS_DOS, INV.ancha, INV.plazoC, INV.firmaC, ...INVENTADOS.flatMap(g => g.tarjetas.filter(t => t.id.endsWith('-ancha')))];
    for (const t of fuera) expect(usadas.has(t.id), t.id).toBe(false);
  });
  it('un grupo de un solo error no da «nuevo»; con dos errores, cada uno llega como «nuevo» con el otro de conocido', () => {
    const lugar = GRUPOS_REALES[0].grupo;
    expect(colocarEn(lugar).map(c => [c.llega.id, c.esperado, c.conocidos.length])).toEqual(lugar.tarjetas.slice(1).map(t => [t.id, N11.T2.id, 1]));
    expect(colocarEn(SEMIRREAL).map(c => [c.llega.id, c.esperado, ids(c.conocidos)])).toEqual([[N10.T3.id, 'nuevo', N10.T2.id], [N10.T2.id, 'nuevo', N10.T3.id]]);
  });
});
