import { N10, N11, todosLosPares, type Par, type Tarjeta } from './casos-del-arbitro';
import { H10, H11, N10_MAS, N11_MAS } from './tarjetas-del-arbitro';

/**
 * LAS LISTAS DE LAS PASADAS DEL 10/12 Y DEL 11/12 (idea del director, 11/12/2026), TEMPORAL como toda la carpeta. Cada
 * lista es TODA la lista de tarjetas de prosa del analizado contra UN MISMO candidato, con sus problemas (los guardados
 * en la pasada, `problema Pn` de `SQL_CHG_15`). Hoy son DATOS que leen dos pruebas: la repetición de lo real
 * (`lib/analysis/identidad-con-lo-real.test.ts`) y la de los grupos del examen (`casos-de-la-puerta.test.ts`, que
 * calcula los sitios lista a lista). `casos-de-la-lista.test.ts` comprueba su procedencia.
 * EL EXAMEN DE LA LISTA ENTERA (sus llamadas y su colocar) SE RETIRÓ el 14/12, con la definición «por sitio» del
 * director; sus resultados están archivados. Las etiquetas de abajo (`iguales`, `distintosDentro`, `aparte`) son las
 * de aquel examen, con la definición del 11/12, y se quedan como estaban: el examen de ahora no las lee.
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
