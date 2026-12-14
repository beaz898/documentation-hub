import { INV, N10, N11, todosLosPares, type CasoDeColocar, type ConsultaDeRepartir, type GrupoDelExamen, type Par, type Tarjeta } from './casos-del-arbitro';
import { H10, H11, P11 } from './tarjetas-del-arbitro';

/**
 * LOS CASOS DEL EXAMEN «POR SITIO» (director, 14/12/2026), TEMPORAL como toda la carpeta. Cada grupo de repartir es UN
 * SITIO: las tarjetas de un mismo candidato cuyas citas del analizado comparten por posición 20 caracteres o más
 * (`la-regla-del-sitio.ts`). Los sitios reales están ESCRITOS aquí; `casos-por-sitio.test.ts` los vuelve a calcular con
 * la regla sobre los textos del corpus, lista a lista, y tienen que salir éstos, ni más ni menos. Un sitio de una sola
 * tarjeta no se pregunta.
 * LAS ETIQUETAS (director, 14/12): el mismo error es el mismo DATO en el mismo sitio; dos datos en la misma frase son dos
 * errores; en la duda, distintos. Un par que no sale en ninguna lista no puntúa. `aparte`: se enseña y no decide.
 * - El lugar (10/12, 11/12 y 14/12, con T12, la nueva del juez; arquitecto, 14/12, 11:00), quién revisa (10/12 y 11/12) y
 *   T3 con T14 del contenedor del 10/12: un error cada uno. T4 y T6 del contenedor son otros sitios y no entran.
 * - La retirada de NOR-10 (T2, T9, T12 y T15, la misma cita del analizado), los dos días, y la etiqueta del 11/12: aparte.
 * - Semirreal: la frase entera del 2.1 de NOR-10 con T3 (la firma) y T2 (la retirada): T3 y T2, distintas; la entera
 *   no puntúa.
 * - Inventados: seis frases con dos datos (tres con una tarjeta ancha y tres sin ella), distintos; tres de la misma
 *   frase del analizado contra dos frases del otro documento, iguales; y a), b) y c), como estaban. Cada inventado lleva
 *   su documento analizado (`DOCUMENTOS_INVENTADOS`), y la prueba comprueba que la regla lo deja en un solo sitio.
 * COLOCAR, generado desde las etiquetas, dejando uno fuera y SÓLO DENTRO DEL SITIO: los conocidos son los errores del
 * mismo sitio que la tarjeta que llega (una tarjeta por error). Un error con dos tarjetas o más da «el mismo» (llegan
 * las que no hacen de conocida); un sitio con dos errores o más da «nuevo» (llega cada error, con los demás conocidos).
 * Una tarjeta sin conocidos en su sitio no se pregunta. Las que no puntúan (sin ningún par igual ni distinto) ni llegan
 * ni hacen de conocidas.
 */
const grupo = (nombre: string, tarjetas: Tarjeta[], e: { iguales?: Par[]; distintos?: Par[]; aparte?: Par[] }): GrupoDelExamen =>
  ({ nombre, tarjetas, iguales: e.iguales ?? [], distintos: e.distintos ?? [], aparte: e.aparte ?? [] });
const ids = (ts: Tarjeta[]) => ts.map(t => t.id);
const todos = (ts: Tarjeta[]) => todosLosPares(ids(ts));
const par = (a: Tarjeta, b: Tarjeta): Par => [a.id, b.id];

/** Los sitios de varias tarjetas de cada lista real (pasada + candidato), tal como los da la regla. */
export const SITIOS_REALES: { lista: string; grupo: GrupoDelExamen }[] = [
  { lista: 'NOR-11 contra CLI-13, del 10/12', grupo: grupo('NOR-11 del 10/12 · el lugar', [N11.T2, N11.T5, N11.T8, N11.T9, N11.T12, N11.T13, N11.T15],
    { iguales: todos([N11.T2, N11.T5, N11.T8, N11.T9, N11.T12, N11.T13, N11.T15]) }) },
  { lista: 'NOR-11 contra CLI-13, del 10/12', grupo: grupo('NOR-11 del 10/12 · el contenedor, la frase de T3', [N11.T3, N11.T14], { iguales: [par(N11.T3, N11.T14)] }) },
  { lista: 'NOR-11 contra CLI-12, del 10/12', grupo: grupo('NOR-11 del 10/12 · quién revisa', [N11.T7, N11.T10], { iguales: [par(N11.T7, N11.T10)] }) },
  { lista: 'NOR-10 contra CLI-12, del 10/12', grupo: grupo('NOR-10 del 10/12 · la retirada', [N10.T2, N10.T9, N10.T12, N10.T15], { aparte: todos([N10.T2, N10.T9, N10.T12, N10.T15]) }) },
  { lista: 'NOR-11 contra CLI-13, del 11/12', grupo: grupo('NOR-11 del 11/12 · el lugar', [H11.T2, H11.T5], { iguales: [par(H11.T2, H11.T5)] }) },
  { lista: 'NOR-11 contra CLI-13, del 11/12', grupo: grupo('NOR-11 del 11/12 · la etiqueta', [H11.T10, H11.T11], { aparte: [par(H11.T10, H11.T11)] }) },
  { lista: 'NOR-11 contra CLI-12, del 11/12', grupo: grupo('NOR-11 del 11/12 · quién revisa', [H11.T7, H11.T8], { iguales: [par(H11.T7, H11.T8)] }) },
  { lista: 'NOR-10 contra CLI-12, del 11/12', grupo: grupo('NOR-10 del 11/12 · la retirada', [H10.T2, H10.T9, H10.T12, H10.T15], { aparte: todos([H10.T2, H10.T9, H10.T12, H10.T15]) }) },
  { lista: 'NOR-11 contra CLI-13, del 14/12', grupo: grupo('NOR-11 del 14/12 · el lugar', [P11.T2, P11.T5, P11.T12], { iguales: todos([P11.T2, P11.T5, P11.T12]) }) },
];

/** Las listas de la pasada del 14/12 (08:47), por candidato, para que la prueba les aplique la regla. De sus sitios sólo
 *  entra el del lugar, que trae T12; los otros dos (la etiqueta y quién revisa) son, letra por letra, los del 11/12, que ya
 *  están, y van en `REPETIDOS_DEL_14_12`, no en el examen. */
export const LISTAS_DEL_14_12: { nombre: string; tarjetas: Tarjeta[] }[] = [
  { nombre: 'NOR-11 contra CLI-13, del 14/12', tarjetas: [P11.T1, P11.T2, P11.T3, P11.T4, P11.T5, P11.T6, P11.T10, P11.T11, P11.T12] },
  { nombre: 'NOR-11 contra CLI-12, del 14/12', tarjetas: [P11.T7, P11.T8, P11.T9] },
];
export const REPETIDOS_DEL_14_12: { sitio: Tarjeta[]; igualQue: string }[] = [
  { sitio: [P11.T10, P11.T11], igualQue: 'NOR-11 del 11/12 · la etiqueta' },
  { sitio: [P11.T7, P11.T8], igualQue: 'NOR-11 del 11/12 · quién revisa' },
];

/** El semirreal: la frase entera del 2.1 (la variante ancha de `lib/analysis/un-problema-no-se-parte.test.ts`). */
export const ENTERA: Tarjeta = {
  id: 'SR-entera',
  titulo: 'Responsabilidad de la firma de las auditorías trimestrales y de la retirada de autoclaves',
  analizado: `la responsabilidad última —${N10.T3.analizado} y ${N10.T2.analizado}`,
  candidato: 'El Coordinador de Calidad es quien autoriza cualquier excepción documentada al protocolo de esterilización, quien firma los registros de auditoría trimestral del área y quien decide',
  origen: 'semirreal: la frase entera del 2.1 de NOR-10, con la cita del candidato de T12 del 11/12',
};
export const SEMIRREAL = grupo('semirreal · la frase entera del 2.1 con la firma y la retirada', [ENTERA, N10.T3, N10.T2], { distintos: [par(N10.T3, N10.T2)] });

const inv = (id: string, titulo: string, analizado: string, candidato: string): Tarjeta => ({ id: `INV-${id}`, titulo, analizado, candidato, origen: 'inventado' });

// Dos datos en una frase, SIN tarjeta ancha: las dos citas se pisan, y cada una discute un dato.
const SALAS = 'Las salas de estudio de la biblioteca municipal se reservan con dos días de antelación y por un máximo de tres horas.';
const salas = [
  inv('salas-antelacion', 'Antelación de la reserva de las salas de estudio', 'Las salas de estudio de la biblioteca municipal se reservan con dos días de antelación', 'Las salas se reservan con una semana de antelación'),
  inv('salas-duracion', 'Duración máxima de la reserva de una sala', 'se reservan con dos días de antelación y por un máximo de tres horas', 'cada reserva dura como máximo dos horas'),
];
const COCINA = 'El jefe de cocina elabora el menú semanal y firma la hoja de alérgenos.';
const cocina = [
  inv('cocina-menu', 'Quién elabora el menú semanal', 'El jefe de cocina elabora el menú semanal', 'El menú semanal lo elabora la dietista'),
  inv('cocina-alergenos', 'Quién firma la hoja de alérgenos', 'El jefe de cocina elabora el menú semanal y firma la hoja de alérgenos', 'La hoja de alérgenos la firma la dietista'),
];
const COMEDOR = 'El comedor de personal sirve comidas de 13 a 16 h y cenas de 20 a 22 h.';
const comedor = [
  inv('comedor-comidas', 'Horario de comidas del comedor de personal', 'El comedor de personal sirve comidas de 13 a 16 h', 'Las comidas se sirven de 12 a 15 h'),
  inv('comedor-cenas', 'Horario de cenas del comedor', 'sirve comidas de 13 a 16 h y cenas de 20 a 22 h', 'Las cenas se sirven de 21 a 23 h'),
];
// Dos datos en una frase, CON una tarjeta ancha que los cita los dos; las dos estrechas no se pisan.
const FLOTA = 'Los vehículos de la flota pasan la revisión cada 10.000 km y el cambio de neumáticos se hace cada 40.000 km.';
const flota = [
  inv('flota-ancha', 'Mantenimiento de los vehículos de la flota', 'Los vehículos de la flota pasan la revisión cada 10.000 km y el cambio de neumáticos se hace cada 40.000 km', 'La revisión se hace cada 15.000 km y los neumáticos se cambian cada 50.000 km'),
  inv('flota-revision', 'Kilómetros entre revisiones de la flota', 'pasan la revisión cada 10.000 km', 'La revisión de los vehículos se hace cada 15.000 km'),
  inv('flota-neumaticos', 'Kilómetros para cambiar los neumáticos', 'el cambio de neumáticos se hace cada 40.000 km', 'los neumáticos se cambian cada 50.000 km'),
];
const PINTURAS = 'Las pinturas inflamables se guardan en el armario metálico y su inventario lo cierra el encargado de almacén.';
const pinturas = [
  inv('pinturas-ancha', 'Pinturas inflamables: dónde se guardan y quién cierra el inventario', 'Las pinturas inflamables se guardan en el armario metálico y su inventario lo cierra el encargado de almacén', 'Las pinturas inflamables van en la caseta exterior y el inventario lo cierra administración'),
  inv('pinturas-lugar', 'Dónde se guardan las pinturas inflamables', 'Las pinturas inflamables se guardan en el armario metálico', 'Las pinturas inflamables van en la caseta exterior'),
  inv('pinturas-inventario', 'Quién cierra el inventario de pinturas', 'su inventario lo cierra el encargado de almacén', 'el inventario lo cierra administración'),
];
// Los valores coinciden (el técnico de prevención para las dos tareas), y son dos datos.
const ACOGIDA = 'El curso de acogida dura dos jornadas y lo imparte el técnico de prevención, que también evalúa el examen final.';
const acogida = [
  inv('acogida-ancha', 'Quién imparte y evalúa el curso de acogida', 'lo imparte el técnico de prevención, que también evalúa el examen final', 'El curso lo imparte recursos humanos, que también evalúa el examen final'),
  inv('acogida-imparte', 'Quién imparte el curso de acogida', 'lo imparte el técnico de prevención', 'El curso de acogida lo imparte recursos humanos'),
  inv('acogida-evalua', 'Quién evalúa el examen final del curso', 'que también evalúa el examen final', 'El examen final lo evalúa recursos humanos'),
];
// La misma frase del analizado contra dos frases del otro documento, el mismo dato.
const MUSEO = 'La entrada al museo es gratuita los domingos por la tarde.';
const museo = [
  inv('museo-1', 'Día de entrada gratuita al museo', 'La entrada al museo es gratuita los domingos por la tarde', 'Los domingos la entrada cuesta tres euros'),
  inv('museo-2', 'Entrada libre al museo', 'La entrada al museo es gratuita los domingos por la tarde', 'Solo los miércoles la entrada es libre'),
];
const GIMNASIO = 'Las bajas del gimnasio se comunican con un mes de preaviso.';
const gimnasio = [
  inv('gimnasio-1', 'Preaviso para darse de baja del gimnasio', 'Las bajas del gimnasio se comunican con un mes de preaviso', 'El preaviso para darse de baja es de quince días'),
  inv('gimnasio-2', 'Aviso de la baja del gimnasio', 'se comunican con un mes de preaviso', 'Basta avisar de la baja con una semana'),
];
const TELETRABAJO = 'El personal de oficina puede teletrabajar dos días por semana.';
const teletrabajo = [
  inv('teletrabajo-1', 'Días de teletrabajo por semana', 'El personal de oficina puede teletrabajar dos días por semana', 'El teletrabajo se limita a un día a la semana'),
  inv('teletrabajo-2', 'Límite de días de teletrabajo', 'El personal de oficina puede teletrabajar dos días por semana', 'Nadie puede teletrabajar más de cuatro días al mes'),
];

const [penultima, ultima] = [(xs: Tarjeta[]) => xs[xs.length - 2], (xs: Tarjeta[]) => xs[xs.length - 1]];
const dosDatos = (ts: Tarjeta[]) => ({ distintos: [par(penultima(ts), ultima(ts))] });
export const INVENTADOS: GrupoDelExamen[] = [
  grupo('inventado · dos datos sin ancha: las salas de estudio', salas, dosDatos(salas)),
  grupo('inventado · dos datos sin ancha: el menú y los alérgenos', cocina, dosDatos(cocina)),
  grupo('inventado · dos datos sin ancha: comidas y cenas', comedor, dosDatos(comedor)),
  grupo('inventado · dos datos con ancha: revisión y neumáticos', flota, dosDatos(flota)),
  grupo('inventado · dos datos con ancha: dónde y quién, las pinturas', pinturas, dosDatos(pinturas)),
  grupo('inventado · dos datos con ancha, el mismo valor: imparte y evalúa', acogida, dosDatos(acogida)),
  grupo('inventado · la misma frase contra dos del otro: el museo', museo, { iguales: [par(museo[0], museo[1])] }),
  grupo('inventado · la misma frase contra dos del otro: el gimnasio', gimnasio, { iguales: [par(gimnasio[0], gimnasio[1])] }),
  grupo('inventado · la misma frase contra dos del otro: el teletrabajo', teletrabajo, { iguales: [par(teletrabajo[0], teletrabajo[1])] }),
  grupo('a) una ancha con dos estrechas distintas', [INV.ancha, INV.plazo, INV.firma], { distintos: [par(INV.plazo, INV.firma)] }),
  grupo('b) una ancha con un recorte de sí misma', [INV.enteraB, INV.recorteB], { iguales: [par(INV.enteraB, INV.recorteB)] }),
  grupo('c) las mismas dos citas, títulos de datos distintos', [INV.plazoC, INV.firmaC], { aparte: [par(INV.plazoC, INV.firmaC)] }),
];
/** El documento analizado de cada inventado, para que la prueba le aplique la regla. */
export const DOCUMENTOS_INVENTADOS: Record<string, string> = Object.fromEntries(INVENTADOS.map((g, i) => [g.nombre, [
  SALAS, COCINA, COMEDOR, FLOTA, PINTURAS, ACOGIDA, MUSEO, GIMNASIO, TELETRABAJO,
  `${INV.ancha.analizado}.`, `${INV.enteraB.analizado}.`, `${INV.plazoC.analizado}.`,
][i]]));

export const SITIOS: GrupoDelExamen[] = [...SITIOS_REALES.map(s => s.grupo), SEMIRREAL, ...INVENTADOS];
/** Cada sitio, una llamada: el enunciado dice que todas las tarjetas que se enseñan son del mismo sitio. */
export const REPARTIR_POR_SITIO: ConsultaDeRepartir[] = SITIOS.map(g => ({ nombre: g.nombre, grupos: [g] }));

/** Los errores de un sitio: las que puntúan (salen en algún par igual o distinto), con las iguales juntas, en su orden. */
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
export const COLOCAR_POR_SITIO: CasoDeColocar[] = SITIOS.flatMap(colocarEn);
