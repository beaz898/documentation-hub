import { COLOCAR, N10, REPARTIR, type CasoDeColocar, type Par, type Tarjeta } from './casos-del-arbitro';
import { COLOCAR_EN_LA_LISTA, LISTAS_ENTERAS } from './casos-de-la-lista';
import { H11 } from './tarjetas-del-arbitro';

/**
 * MÁS CASOS DE COLOCAR, GENERADOS DESDE LAS ETIQUETAS (arquitecto, 12/12/2026), TEMPORAL como toda la carpeta. Colocar
 * es lo que hará el producto con cada tarjeta nueva. Con seis casos por forma (3 «el mismo» y 3 «nuevo»), un caso flojo
 * tumbaba el 90 %, y el cero de fusiones al colocar sólo tenía 30 intentos detrás. Se generan dejando uno fuera:
 * - «nuevo»: para cada error, los conocidos son todos los DEMÁS errores de su universo (una tarjeta por error) y llega
 *   una tarjeta suya;
 * - «el mismo»: para cada error con dos tarjetas o más, los conocidos son TODOS los errores (una tarjeta por error) y
 *   llegan, una a una, todas las suyas que no hacen de conocida.
 * La tarjeta que hace de conocida es la primera de su error, en el orden de los casos.
 * El universo: en el examen por problema, una consulta de repartir (sus grupos son los problemas de una pasada); en la
 * lista entera, una lista. Los inventados no forman universo: sus grupos son escenarios sueltos, y entre uno y otro no
 * hay etiqueta («a» y «b» discuten el mismo plazo).
 * NI LLEGAN NI HACEN DE CONOCIDAS las tarjetas que no puntúan: T9, T12 y T15 del 2.1 y la segunda de la etiqueta de
 * hoy. Las de NOR-10 de hoy (T9, T12, T15 y T3, que con T6 no puntúa) no están porque su lista no entra: el día que
 * entre, se añaden, o las pruebas de las etiquetas se ponen rojas. Los seis casos de antes siguen
 * dentro, delante, y lo generado que repite uno de ellos (la misma que llega, los mismos conocidos) no se añade.
 * LA LISTA ENTERA, SÓLO CON LAS LISTAS DEL 10/12: con las de hoy, la pulsación no cabe con margen antes de que la ruta
 * deje de lanzar llamadas (el cálculo, en el informe del 12/12). El examen por problema lleva también las de hoy.
 */
export const NO_PUNTUAN: Tarjeta[] = [N10.T9, N10.T12, N10.T15, H11.T11];

export interface Universo { nombre: string; errores: Tarjeta[][] }

/** Los errores de unas tarjetas: las iguales, juntas, en el orden de las tarjetas; las que no puntúan, fuera. */
export function errores(tarjetas: Tarjeta[], iguales: readonly Par[]): Tarjeta[][] {
  const fuera = new Set(NO_PUNTUAN.map(t => t.id));
  const suyas = tarjetas.filter(t => !fuera.has(t.id));
  const raiz = new Map(suyas.map(t => [t.id, t.id]));
  const buscar = (x: string): string => (raiz.get(x) === x ? x : buscar(raiz.get(x)!));
  for (const [a, b] of iguales) if (raiz.has(a) && raiz.has(b)) raiz.set(buscar(b), buscar(a));
  const porRaiz = new Map<string, Tarjeta[]>();
  for (const t of suyas) porRaiz.set(buscar(t.id), [...(porRaiz.get(buscar(t.id)) ?? []), t]);
  return [...porRaiz.values()];
}

export const UNIVERSOS_POR_PROBLEMA: Universo[] = REPARTIR.filter(c => c.nombre !== 'inventados')
  .map(c => ({ nombre: c.nombre, errores: c.grupos.flatMap(g => errores(g.tarjetas, g.iguales)) }));

export const UNIVERSOS_DE_LA_LISTA: Universo[] = LISTAS_ENTERAS.filter(l => l.nombre.endsWith('del 10/12'))
  .map(l => ({ nombre: l.nombre, errores: errores(l.problemas.flat(), l.iguales) }));

export function casosDe(u: Universo): CasoDeColocar[] {
  const conocidas = u.errores.map(e => e[0]);
  const nombre = (n: number, t: Tarjeta, esperado: string) => `${u.nombre}: ${n} conocidos; llega ${t.id} → ${esperado}`;
  const nuevos = u.errores.map((e, i) => ({ conocidos: conocidas.filter((_, k) => k !== i), llega: e[0] }))
    .filter(c => c.conocidos.length > 0)
    .map(c => ({ ...c, nombre: nombre(c.conocidos.length, c.llega, 'nuevo'), esperado: 'nuevo' }));
  const mismos = u.errores.flatMap(e => e.slice(1).map(t => ({
    nombre: nombre(conocidas.length, t, `el de ${e[0].id}`), conocidos: conocidas, llega: t, esperado: e[0].id,
  })));
  return [...nuevos, ...mismos];
}

const huella = (c: CasoDeColocar) => `${c.llega.id}|${c.conocidos.map(t => t.id).sort().join()}`;
function juntar(seis: CasoDeColocar[], generados: CasoDeColocar[]): CasoDeColocar[] {
  const vistas = new Set(seis.map(huella));
  return [...seis, ...generados.filter(c => !vistas.has(huella(c)) && vistas.add(huella(c)))];
}

export const COLOCAR_TODOS = juntar(COLOCAR, UNIVERSOS_POR_PROBLEMA.flatMap(casosDe));
export const COLOCAR_TODOS_EN_LA_LISTA = juntar(COLOCAR_EN_LA_LISTA, UNIVERSOS_DE_LA_LISTA.flatMap(casosDe));
