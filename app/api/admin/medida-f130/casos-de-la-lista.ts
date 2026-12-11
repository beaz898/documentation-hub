import { N10, N11, todosLosPares, type CasoDeColocar, type ConsultaDeRepartir, type Par, type Tarjeta } from './casos-del-arbitro';
import { H10, H11, N10_MAS, N11_MAS } from './tarjetas-del-arbitro';

/**
 * LA LISTA ENTERA (idea del director, 11/12/2026; encargo del arquitecto de esa tarde), TEMPORAL como toda la carpeta.
 * Se mide al lado del examen por problema, no lo sustituye. Un grupo es TODA la lista de tarjetas de prosa del analizado
 * contra UN MISMO candidato; las de candidatos distintos no van juntas nunca (eso lo siguen decidiendo las reglas). Una
 * lista de una sola tarjeta no se pregunta.
 * Las etiquetas: dentro de un problema (los guardados en la pasada, `problema Pn` de `SQL_CHG_15`), las del examen por
 * problema, y en las listas de hoy por el DATO, no por el número. ENTRE problemas distintos, todos los pares son
 * «distintos» y puntúan, también los de las tarjetas dudosas del 2.1.
 * Colocar: los mismos seis casos, con TODOS los errores conocidos de esa lista (una tarjeta por error) en vez de sólo
 * los de su problema. Un error que no puntúa con la tarjeta que llega, o entre sí, no se enseña (T9 con T1 o T2 del
 * 2.1; T12 y T15 nunca). La cuenta va aparte de la del examen por problema; no se suman.
 */
export interface ListaEntera {
  nombre: string;
  /** Los problemas de la pasada, en ids; todas sus tarjetas, contra el mismo candidato. */
  problemas: Tarjeta[][];
  iguales: Par[];
  /** Los pares DENTRO de un problema que son distintos; los de problemas distintos se añaden solos. */
  distintosDentro: Par[];
  aparte: Par[];
}

const ids = (ts: Tarjeta[]) => ts.map(t => t.id);
const entre = (problemas: Tarjeta[][]): Par[] =>
  problemas.flatMap((p, i) => problemas.slice(i + 1).flatMap(q => p.flatMap(a => q.map(b => [a.id, b.id] as const))));

/** El 2.1 de NOR-10 con sus etiquetas: responsable, retirada (contra «quien decide…»), firma y excepciones, cuatro
 *  errores distintos; «prevalece…», distinto de la firma y de las excepciones y sin puntuar con los otros dos; las otras
 *  dos de la retirada (contra «…y quien decide» y contra «El responsable último…») no puntúan dentro del 2.1. */
function el21(t: { T1: Tarjeta; T2: Tarjeta; T3: Tarjeta; T6: Tarjeta; T9: Tarjeta; T12: Tarjeta; T15: Tarjeta }, sinPuntuar: Par[] = []) {
  const fuera = (p: Par) => sinPuntuar.some(([a, b]) => (a === p[0] && b === p[1]) || (a === p[1] && b === p[0]));
  return {
    problema: [t.T1, t.T2, t.T3, t.T6, t.T9, t.T12, t.T15],
    distintos: ([...todosLosPares(ids([t.T1, t.T2, t.T3, t.T6])), [t.T9.id, t.T3.id], [t.T9.id, t.T6.id]] as Par[]).filter(p => !fuera(p)),
  };
}
const n10 = el21(N10);
// T3 de hoy mezcla la firma y las excepciones en el título y en la cita del candidato, como T12: con T6 (las
// excepciones) NO PUNTÚA (arquitecto, 11/12, 15:30). Con T1, T2 y T9 sigue siendo distinta.
const h10 = el21(H10, [[H10.T3.id, H10.T6.id]]);
const iguales = (ts: Tarjeta[]) => todosLosPares(ids(ts));

const LUGAR_10 = [N11.T2, N11.T5, N11.T8, N11.T9, N11.T12, N11.T13, N11.T15];
const CONTENEDOR_10 = [N11.T3, N11.T4, N11.T6, N11.T14];
const SUELTAS_N10 = [N10_MAS.T4, N10_MAS.T5, N10_MAS.T7, N10_MAS.T10, N10_MAS.T11, N10_MAS.T13, N10_MAS.T14, N10_MAS.T16];
const SUELTAS_H10 = [H10.T4, H10.T5, H10.T7, H10.T10, H10.T11, H10.T13, H10.T14, H10.T16];

export const LISTAS_ENTERAS: ListaEntera[] = [
  { nombre: 'NOR-11 contra CLI-13, del 10/12',
    problemas: [[N11_MAS.T1], LUGAR_10, CONTENEDOR_10, [N11_MAS.T16]],
    iguales: [...iguales(LUGAR_10), ...iguales(CONTENEDOR_10)], distintosDentro: [], aparte: [] },
  { nombre: 'NOR-11 contra CLI-12, del 10/12',
    problemas: [[N11.T7, N11.T10], [N11_MAS.T11]], iguales: [[N11.T7.id, N11.T10.id]], distintosDentro: [], aparte: [] },
  { nombre: 'NOR-10 contra CLI-12, del 10/12',
    problemas: [n10.problema, ...SUELTAS_N10.map(t => [t])], iguales: [], distintosDentro: n10.distintos, aparte: [] },
  { nombre: 'NOR-11 contra CLI-13, del 11/12',
    problemas: [[H11.T1], [H11.T2, H11.T5], [H11.T3, H11.T4, H11.T6], [H11.T10, H11.T11]],
    iguales: [[H11.T2.id, H11.T5.id], ...iguales([H11.T3, H11.T4, H11.T6])], distintosDentro: [],
    aparte: [[H11.T10.id, H11.T11.id]] },
  { nombre: 'NOR-11 contra CLI-12, del 11/12',
    problemas: [[H11.T7, H11.T8], [H11.T9]], iguales: [[H11.T7.id, H11.T8.id]], distintosDentro: [], aparte: [] },
  { nombre: 'NOR-10 contra CLI-12, del 11/12',
    problemas: [h10.problema, ...SUELTAS_H10.map(t => [t])], iguales: [], distintosDentro: h10.distintos, aparte: [] },
];

/** Cada lista, una llamada con un solo grupo. Los pares entre problemas distintos, «distintos». */
export const REPARTIR_LA_LISTA: ConsultaDeRepartir[] = LISTAS_ENTERAS.map(l => ({
  nombre: l.nombre,
  grupos: [{ nombre: l.nombre, tarjetas: l.problemas.flat(), iguales: l.iguales, distintos: [...l.distintosDentro, ...entre(l.problemas)], aparte: l.aparte }],
}));

/** Los seis de colocar, con todos los errores conocidos de su lista del 10/12. T7 (contra CLI-12) sale del tercero:
 *  en la lista de CLI-13 no está. */
export const COLOCAR_EN_LA_LISTA: CasoDeColocar[] = [
  { nombre: 'lista NOR-10/CLI-12: llega T3', conocidos: [N10.T1, N10.T2, N10.T6, ...SUELTAS_N10], llega: N10.T3, esperado: 'nuevo' },
  { nombre: 'lista NOR-11/CLI-13: llega T13', conocidos: [N11.T2, N11_MAS.T1, N11.T3, N11_MAS.T16], llega: N11.T13, esperado: N11.T2.id },
  { nombre: 'lista NOR-11/CLI-13: llega T14', conocidos: [N11.T2, N11.T3, N11_MAS.T1, N11_MAS.T16], llega: N11.T14, esperado: N11.T3.id },
  { nombre: 'lista NOR-10/CLI-12: llega T2', conocidos: [N10.T1, N10.T3, N10.T6, ...SUELTAS_N10], llega: N10.T2, esperado: 'nuevo' },
  { nombre: 'lista NOR-10/CLI-12: llega T9', conocidos: [N10.T3, N10.T6, ...SUELTAS_N10], llega: N10.T9, esperado: 'nuevo' },
  { nombre: 'lista NOR-11/CLI-13: llega T5', conocidos: [N11.T13, N11.T4, N11_MAS.T1, N11_MAS.T16], llega: N11.T5, esperado: N11.T13.id },
];
