import { N10, N11, todosLosPares, type CasoDeColocar, type ConsultaDeRepartir, type GrupoDelExamen, type Par, type Tarjeta } from './casos-del-arbitro';
import { INVENTADOS } from './inventados-de-la-puerta';
import { H11, P11 } from './tarjetas-del-arbitro';

/**
 * LOS CASOS DEL EXAMEN CON LA PUERTA (director, 14/12/2026, 12:54), TEMPORAL como toda la carpeta. Cada grupo de
 * repartir son las tarjetas de un mismo candidato unidas por LA PUERTA (`la-puerta.ts`: 20 caracteres compartidos por
 * posición EN LOS DOS LADOS, encadenado). Los grupos reales están ESCRITOS aquí; `casos-de-la-puerta.test.ts` los vuelve
 * a calcular con la puerta sobre los textos del corpus, lista a lista, y tienen que salir éstos, ni más ni menos. Un
 * grupo de una sola tarjeta no se pregunta: es un error por sí solo.
 * LAS ETIQUETAS (director, 14/12): un error es un sitio del analizado contra un sitio del otro documento; dos datos en
 * las mismas frases son dos errores; en la duda, distintos. Un par que no sale en ninguna lista no puntúa. `aparte`: se
 * enseña y no decide.
 * - Reales: el lugar (10/12, 11/12 y 14/12, con T12) y T3 con T14 del contenedor del 10/12, un error cada uno. La
 *   etiqueta, la retirada de NOR-10 y quién revisa citan frases distintas del otro documento: la puerta los separa y ya
 *   no se preguntan.
 * - Semirreal: la frase entera del 2.1 con T3 (la firma) y T2 (la retirada). Con la cita del candidato de T12, T2 no
 *   pasa la puerta (comparte 12 caracteres en el candidato); entra una variante ANCHA EN LOS DOS LADOS, también
 *   semirreal, que cita la frase entera de CLI-12. T3 y T2, distintas; la entera y la ancha no puntúan.
 * - Inventados: en `inventados-de-la-puerta.ts`.
 * COLOCAR, generado desde las etiquetas, dejando uno fuera y SÓLO DENTRO DEL GRUPO: los conocidos son los errores del
 * mismo grupo que la tarjeta que llega (una tarjeta por error). Un error con dos tarjetas o más da «el mismo» (llegan
 * las que no hacen de conocida); un grupo con dos errores o más da «nuevo» (llega cada error, con los demás conocidos).
 * Las que no puntúan (sin ningún par igual ni distinto) ni llegan ni hacen de conocidas.
 */
const grupo = (nombre: string, tarjetas: Tarjeta[], e: { iguales?: Par[]; distintos?: Par[]; aparte?: Par[] }): GrupoDelExamen =>
  ({ nombre, tarjetas, iguales: e.iguales ?? [], distintos: e.distintos ?? [], aparte: e.aparte ?? [] });
const ids = (ts: Tarjeta[]) => ts.map(t => t.id);
const todos = (ts: Tarjeta[]) => todosLosPares(ids(ts));
const par = (a: Tarjeta, b: Tarjeta): Par => [a.id, b.id];

/** Los grupos de varias tarjetas de cada lista real (pasada + candidato), tal como los da la puerta. */
export const GRUPOS_REALES: { lista: string; grupo: GrupoDelExamen }[] = [
  { lista: 'NOR-11 contra CLI-13, del 10/12', grupo: grupo('NOR-11 del 10/12 · el lugar', [N11.T2, N11.T5, N11.T8, N11.T9, N11.T12, N11.T13, N11.T15],
    { iguales: todos([N11.T2, N11.T5, N11.T8, N11.T9, N11.T12, N11.T13, N11.T15]) }) },
  { lista: 'NOR-11 contra CLI-13, del 10/12', grupo: grupo('NOR-11 del 10/12 · el contenedor, T3 con T14', [N11.T3, N11.T14], { iguales: [par(N11.T3, N11.T14)] }) },
  { lista: 'NOR-11 contra CLI-13, del 11/12', grupo: grupo('NOR-11 del 11/12 · el lugar', [H11.T2, H11.T5], { iguales: [par(H11.T2, H11.T5)] }) },
  { lista: 'NOR-11 contra CLI-13, del 14/12', grupo: grupo('NOR-11 del 14/12 · el lugar', [P11.T2, P11.T5, P11.T12], { iguales: todos([P11.T2, P11.T5, P11.T12]) }) },
];

/** Las listas de la pasada del 14/12 (08:47), por candidato, para que la prueba les aplique la puerta. */
export const LISTAS_DEL_14_12: { nombre: string; tarjetas: Tarjeta[] }[] = [
  { nombre: 'NOR-11 contra CLI-13, del 14/12', tarjetas: [P11.T1, P11.T2, P11.T3, P11.T4, P11.T5, P11.T6, P11.T10, P11.T11, P11.T12] },
  { nombre: 'NOR-11 contra CLI-12, del 14/12', tarjetas: [P11.T7, P11.T8, P11.T9] },
];

/** El semirreal: la frase entera del 2.1 (la variante ancha de `lib/analysis/un-problema-no-se-parte.test.ts`). */
export const ENTERA: Tarjeta = {
  id: 'SR-entera',
  titulo: 'Responsabilidad de la firma de las auditorías trimestrales y de la retirada de autoclaves',
  analizado: `la responsabilidad última —${N10.T3.analizado} y ${N10.T2.analizado}`,
  candidato: 'El Coordinador de Calidad es quien autoriza cualquier excepción documentada al protocolo de esterilización, quien firma los registros de auditoría trimestral del área y quien decide',
  origen: 'semirreal: la frase entera del 2.1 de NOR-10, con la cita del candidato de T12 del 11/12',
};
/** La variante ancha EN LOS DOS LADOS (director, 14/12, 12:54): la frase entera del 2.1 contra la frase entera de CLI-12. */
export const ANCHA_EN_LOS_DOS: Tarjeta = {
  id: 'SR-ancha',
  titulo: 'Quién firma las auditorías trimestrales y quién decide la retirada de un autoclave',
  analizado: ENTERA.analizado,
  candidato: `${ENTERA.candidato}, con criterio técnico y sin necesidad de validación adicional del Director Clínico, la retirada de servicio de un autoclave que no supere un control biológico`,
  origen: 'semirreal: la frase entera del 2.1 de NOR-10 contra la frase entera de CLI-12',
};
export const SEMIRREAL = grupo('semirreal · la frase entera del 2.1 con la firma y la retirada', [ENTERA, ANCHA_EN_LOS_DOS, N10.T3, N10.T2], { distintos: [par(N10.T3, N10.T2)] });

export { DOCUMENTOS_INVENTADOS, INVENTADOS } from './inventados-de-la-puerta';
export const GRUPOS: GrupoDelExamen[] = [...GRUPOS_REALES.map(s => s.grupo), SEMIRREAL, ...INVENTADOS];
/** Cada grupo, una llamada: el enunciado dice que todas las tarjetas que se enseñan citan el mismo sitio de los dos documentos. */
export const REPARTIR_POR_GRUPO: ConsultaDeRepartir[] = GRUPOS.map(g => ({ nombre: g.nombre, grupos: [g] }));

/** Los errores de un grupo: las que puntúan (salen en algún par igual o distinto), con las iguales juntas, en su orden. */
export function erroresDe(g: GrupoDelExamen): Tarjeta[][] {
  const puntuan = new Set([...g.iguales, ...g.distintos].flat());
  const suyas = g.tarjetas.filter(t => puntuan.has(t.id));
  const raiz = new Map(suyas.map(t => [t.id, t.id]));
  const buscar = (x: string): string => (raiz.get(x) === x ? x : buscar(raiz.get(x)!));
  for (const [x, y] of g.iguales) raiz.set(buscar(y), buscar(x));
  const porRaiz = new Map<string, Tarjeta[]>();
  for (const t of suyas) porRaiz.set(buscar(t.id), [...(porRaiz.get(buscar(t.id)) ?? []), t]);
  return [...porRaiz.values()];
}

export function colocarEn(g: GrupoDelExamen): CasoDeColocar[] {
  const errores = erroresDe(g);
  const conocidas = errores.map(e => e[0]);
  const nombre = (cs: Tarjeta[], t: Tarjeta, esperado: string) => `${g.nombre}: conocidos ${ids(cs).join(', ')}; llega ${t.id} → ${esperado}`;
  const nuevos = errores.map((e, i) => ({ conocidos: conocidas.filter((_, k) => k !== i), llega: e[0] }))
    .filter(c => c.conocidos.length > 0)
    .map(c => ({ ...c, nombre: nombre(c.conocidos, c.llega, 'nuevo'), esperado: 'nuevo' }));
  const mismos = errores.flatMap(e => e.slice(1).map(t => ({ nombre: nombre(conocidas, t, `el de ${e[0].id}`), conocidos: conocidas, llega: t, esperado: e[0].id })));
  return [...nuevos, ...mismos];
}
export const COLOCAR_POR_GRUPO: CasoDeColocar[] = GRUPOS.flatMap(colocarEn);
