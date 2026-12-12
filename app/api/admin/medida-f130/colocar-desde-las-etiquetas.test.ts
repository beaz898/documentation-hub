import { describe, expect, it } from 'vitest';
import { COLOCAR, N10, REPARTIR, type CasoDeColocar, type Tarjeta } from './casos-del-arbitro';
import { COLOCAR_EN_LA_LISTA, LISTAS_ENTERAS, REPARTIR_LA_LISTA } from './casos-de-la-lista';
import {
  COLOCAR_TODOS, COLOCAR_TODOS_EN_LA_LISTA, NO_PUNTUAN, casosDe, UNIVERSOS_DE_LA_LISTA, UNIVERSOS_POR_PROBLEMA, type Universo,
} from './colocar-desde-las-etiquetas';
import { REPETICIONES, contar, leerColocacion, prepararColocar, veredicto, type Respuesta } from './examen-del-arbitro';

/** Las etiquetas, preguntadas a quien las decidió: los grupos de repartir y las listas enteras (no se recalculan). */
type Etiqueta = 'igual' | 'distinto' | 'no puntúa';
const en = (ps: readonly (readonly [string, string])[], a: string, b: string) => ps.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
function enLaLista(a: string, b: string): Etiqueta | undefined {
  const g = REPARTIR_LA_LISTA.map(c => c.grupos[0]).find(x => x.tarjetas.some(t => t.id === a) && x.tarjetas.some(t => t.id === b));
  if (!g) return undefined;
  return en(g.iguales, a, b) ? 'igual' : en(g.distintos, a, b) ? 'distinto' : 'no puntúa';
}
/** Por problema: dentro de un grupo, su etiqueta; entre grupos de la misma consulta, problemas distintos. Y si las dos
 *  están en una misma lista entera, la de la lista tiene que decir lo mismo. */
function enLaConsulta(a: string, b: string): Etiqueta {
  const c = REPARTIR.find(x => x.grupos.some(g => g.tarjetas.some(t => t.id === a)))!;
  const ga = c.grupos.find(g => g.tarjetas.some(t => t.id === a))!;
  const gb = c.grupos.find(g => g.tarjetas.some(t => t.id === b));
  if (!gb) throw new Error(`${b} no está en la consulta de ${a}`);
  const e: Etiqueta = ga !== gb ? 'distinto' : en(ga.iguales, a, b) ? 'igual' : en(ga.distintos, a, b) ? 'distinto' : 'no puntúa';
  const l = enLaLista(a, b);
  if (l !== undefined && l !== e) throw new Error(`${a} ${b}: la consulta dice ${e} y la lista ${l}`);
  return e;
}
function comprobar(casos: CasoDeColocar[], etiqueta: (a: string, b: string) => Etiqueta | undefined) {
  for (const c of casos) {
    expect(c.conocidos.length, c.nombre).toBeGreaterThan(0);
    c.conocidos.forEach((x, k) => c.conocidos.slice(k + 1).forEach(y => expect(etiqueta(x.id, y.id), `${c.nombre}: ${x.id} ${y.id}`).toBe('distinto')));
    for (const x of c.conocidos) expect(etiqueta(c.llega.id, x.id), `${c.nombre}: ${x.id}`).toBe(x.id === c.esperado ? 'igual' : 'distinto');
    if (c.esperado !== 'nuevo') expect(c.conocidos.map(t => t.id), c.nombre).toContain(c.esperado);
  }
}
const huella = (c: CasoDeColocar) => `${c.llega.id}|${c.conocidos.map(t => t.id).sort().join()}`;
const clases = (cs: CasoDeColocar[]) => [cs.filter(c => c.esperado !== 'nuevo').length, cs.filter(c => c.esperado === 'nuevo').length];

describe('los casos de colocar, generados desde las etiquetas', () => {
  it('cuántos: por problema 15 «el mismo» y 11 «nuevo»; la lista entera (sólo el 10/12) 11 y 19', () => {
    expect(clases(COLOCAR_TODOS)).toEqual([15, 11]);
    expect(clases(COLOCAR_TODOS_EN_LA_LISTA)).toEqual([11, 19]);
    expect(UNIVERSOS_POR_PROBLEMA.map(u => u.errores.map(e => e.length))).toEqual([[7, 4, 2], [1, 1, 1, 1], [2, 3, 1]]);
    expect(UNIVERSOS_DE_LA_LISTA.map(u => u.errores.map(e => e.length))).toEqual([[1, 7, 4, 1], [2, 1], Array(12).fill(1)]);
  });

  it('los seis de antes, delante y tal cual; ningún caso repetido', () => {
    expect(COLOCAR_TODOS.slice(0, 6)).toEqual(COLOCAR);
    expect(COLOCAR_TODOS_EN_LA_LISTA.slice(0, 6)).toEqual(COLOCAR_EN_LA_LISTA);
    for (const cs of [COLOCAR_TODOS, COLOCAR_TODOS_EN_LA_LISTA]) {
      expect(new Set(cs.map(huella)).size).toBe(cs.length);
      expect(new Set(cs.map(c => c.nombre)).size).toBe(cs.length);
    }
  });

  it('cada caso, con sus etiquetas: los conocidos, distintos entre sí; con la que llega, igual sólo el esperado', () => {
    comprobar(COLOCAR_TODOS, enLaConsulta);
    comprobar(COLOCAR_TODOS_EN_LA_LISTA, enLaLista);
  });

  it('las que no puntúan ni llegan ni hacen de conocidas (salvo T9 en el caso de antes, que llega)', () => {
    const fuera = new Set(NO_PUNTUAN.map(t => t.id));
    for (const cs of [COLOCAR_TODOS, COLOCAR_TODOS_EN_LA_LISTA]) for (const c of cs.slice(6)) {
      expect([c.llega, ...c.conocidos].filter(t => fuera.has(t.id)), c.nombre).toEqual([]);
    }
    for (const u of [...UNIVERSOS_POR_PROBLEMA, ...UNIVERSOS_DE_LA_LISTA]) expect(u.errores.flat().filter(t => fuera.has(t.id)), u.nombre).toEqual([]);
  });

  it('dejando uno fuera: cada error llega como «nuevo» y cada tarjeta que no hace de conocida llega como «el mismo»', () => {
    const cubre = (u: Universo, cs: CasoDeColocar[]) => {
      const conocidas = u.errores.map(e => e[0]);
      const esta = (llega: Tarjeta, conocidos: Tarjeta[]) => cs.some(c => huella(c) === huella({ nombre: '', llega, conocidos, esperado: '' }));
      u.errores.forEach((e, i) => {
        expect(esta(e[0], conocidas.filter((_, k) => k !== i)), `${u.nombre}: «nuevo» ${e[0].id}`).toBe(true);
        for (const t of e.slice(1)) expect(esta(t, conocidas), `${u.nombre}: «el mismo» ${t.id}`).toBe(true);
      });
    };
    for (const u of UNIVERSOS_POR_PROBLEMA) cubre(u, COLOCAR_TODOS);
    for (const u of UNIVERSOS_DE_LA_LISTA) cubre(u, COLOCAR_TODOS_EN_LA_LISTA);
    // la lista entera, sin las de hoy; el examen por problema, con ellas
    expect(UNIVERSOS_DE_LA_LISTA.map(u => u.nombre)).toEqual(LISTAS_ENTERAS.filter(l => l.nombre.endsWith('del 10/12')).map(l => l.nombre));
    expect(UNIVERSOS_POR_PROBLEMA.map(u => u.nombre)).toEqual(['NOR-11 del 10/12', 'NOR-10 del 10/12', 'NOR-11 del 11/12']);
  });

  it('un universo de un solo error no da «nuevo» (no habría con quién compararla); con dos tarjetas, un «el mismo»', () => {
    expect(casosDe({ nombre: 'x', errores: [[N10.T1]] })).toEqual([]);
    expect(casosDe({ nombre: 'x', errores: [[N10.T1, N10.T2]] }).map(c => [c.llega.id, c.esperado])).toEqual([[N10.T2.id, N10.T1.id]]);
  });

  it('el contenedor del 10/12: conocida T3, llegan T4, T6 y T14, en las dos formas', () => {
    for (const cs of [COLOCAR_TODOS, COLOCAR_TODOS_EN_LA_LISTA]) {
      const llegan = cs.filter(c => c.esperado === 'N11-T3').map(c => c.llega.id).sort();
      expect(llegan).toEqual(['N11-T14', 'N11-T4', 'N11-T6']);
    }
  });
});

describe('la cuenta de colocar con los casos nuevos, con respuestas falsas', () => {
  /** Un colocador que dice «nuevo» donde era T14 → T3 en las veces que se le den; lo demás, bien. */
  function tanda(casos: CasoDeColocar[], fallaT14En: number[]): Respuesta[] {
    const r: Respuesta[] = [];
    for (let vez = 1; vez <= REPETICIONES; vez++) casos.forEach((c, i) => {
      const p = prepararColocar(c, vez, i, 'B');
      const mal = c.llega.id === 'N11-T14' && fallaT14En.includes(vez);
      const resp = c.esperado === 'nuevo' || mal ? 'nuevo' : [...p.etiquetas].find(([, id]) => id === c.esperado)![0];
      const l = leerColocacion(JSON.stringify({ respuesta: resp }), p);
      r.push(l.ok ? { vez, forma: 'colocar', nombre: c.nombre, ok: true, colocada: l.valor } : { vez, forma: 'colocar', nombre: c.nombre, ok: false, motivo: l.motivo });
    });
    return r;
  }

  it('una respuesta ilegible en un «el mismo» cuenta como no acertada, y también sale en los flojos', () => {
    const r = tanda(COLOCAR_TODOS, []);
    const suyas = r.filter(x => x.nombre === 'NOR-11: conocidos T2, T3 y T7; llega T14').slice(0, 3);
    for (const x of suyas) r[r.indexOf(x)] = { vez: x.vez, forma: 'colocar', nombre: x.nombre, ok: false, motivo: 'no_es_un_objeto_json_con_respuesta' };
    expect(contar([], COLOCAR_TODOS, r).mismosFlojos).toEqual([{ caso: 'NOR-11: conocidos T2, T3 y T7; llega T14', aciertos: 7, de: 10 }]);
  });

  it('el perfecto: 150 y 110 intentos por problema, 110 y 190 en la lista; cero fusiones; ningún flojo', () => {
    for (const [casos, mismos, nuevos] of [[COLOCAR_TODOS, 150, 110], [COLOCAR_TODOS_EN_LA_LISTA, 110, 190]] as const) {
      const c = contar([], casos, tanda(casos, []));
      expect(c.porForma.colocar.iguales).toEqual({ total: mismos, aciertos: mismos });
      expect(c.porForma.colocar.distintos).toEqual({ total: nuevos, fusiones: 0, sinEvaluar: 0 });
      expect(c.mismosFlojos).toEqual([]);
      expect(veredicto(c)).toEqual({ veredicto: 'APRUEBA', motivos: [] });
    }
  });

  it('los «el mismo» con menos de 8 de 10 salen en su lista, y 8 de 10 no; la lista no es un motivo del veredicto', () => {
    const tres = contar([], COLOCAR_TODOS, tanda(COLOCAR_TODOS, [2, 5, 9]));
    // T14 llega en dos casos por problema (el de antes, con T2, T3 y T7, y el generado es el mismo: no se repite)
    expect(tres.mismosFlojos).toEqual([{ caso: 'NOR-11: conocidos T2, T3 y T7; llega T14', aciertos: 7, de: 10 }]);
    expect(veredicto(tres).motivos.join()).not.toContain('NOR-11: conocidos');
    expect(contar([], COLOCAR_TODOS, tanda(COLOCAR_TODOS, [2, 5])).mismosFlojos).toEqual([]);
    const lista = contar([], COLOCAR_TODOS_EN_LA_LISTA, tanda(COLOCAR_TODOS_EN_LA_LISTA, [1, 2, 3]));
    expect(lista.mismosFlojos).toEqual([{ caso: 'lista NOR-11/CLI-13: llega T14', aciertos: 7, de: 10 }]);
  });
});
