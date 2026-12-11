/**
 * LOS CASOS DEL EXAMEN DEL ÁRBITRO (fase 0; director y arquitecto, 11/12/2026), TEMPORAL como toda la carpeta.
 * Escritos literales: la ruta no lee tarjetas de la base, así que el examen no cambia si cambia la última pasada.
 * Cada tarjeta real dice de dónde sale; `casos-del-arbitro.test.ts` comprueba que su título y sus dos citas están, tal
 * cual, en el archivo (`claude/Predicciones_34_Conflicto_Normativo.md`). Las etiquetas son las del arquitecto,
 * corregidas por el director: «el mismo error» es el mismo DATO (el mismo plazo, el mismo lugar, la misma persona para
 * la misma tarea); en la duda, distintos. Un par que no aparece en ninguna lista no puntúa.
 * ⚠️ Faltan dos casos del encargo del 11/12 (13:28): las tres tarjetas del contenedor y las dos de la etiqueta tal como
 * salieron ese día. La lista de pantalla no trae sus títulos y no están en el archivo; no se inventan.
 */
export interface Tarjeta { id: string; titulo: string; analizado: string; candidato: string; origen: string }
export type Par = readonly [string, string];
export interface GrupoDelExamen {
  nombre: string;
  tarjetas: Tarjeta[];
  iguales: Par[];
  distintos: Par[];
  /** El caso c): puntúa aparte y no decide el aprobado. */
  aparte: Par[];
}
/** Una llamada de REPARTIR: uno o varios grupos, como los de un análisis. */
export interface ConsultaDeRepartir { nombre: string; grupos: GrupoDelExamen[] }
/** Una llamada de COLOCAR: errores conocidos, cada uno con una tarjeta, y una que llega. `esperado`: el id de la
 *  tarjeta del error conocido que es, o «nuevo». */
export interface CasoDeColocar { nombre: string; conocidos: Tarjeta[]; llega: Tarjeta; esperado: string | 'nuevo' }

export const todosLosPares = (ids: string[]): Par[] => ids.flatMap((a, i) => ids.slice(i + 1).map(b => [a, b] as const));

// ── NOR-11, la pasada del 10/12 a las 20:39 (SQL_CHG_15, NOR-11) ──
const O11 = 'SQL_CHG_15 NOR-11 (10/12, 20:39)';
const t11 = (n: number, titulo: string, analizado: string, candidato: string): Tarjeta => ({ id: `N11-T${n}`, titulo, analizado, candidato, origen: `${O11}, T${n}` });
const N70 = 'en un punto de retirada centralizado, ubicado en la clínica de Chamberí';
const N33 = 'ubicado en la clínica de Chamberí';
const R103 = 'El punto de retirada centralizado para las tres clínicas de la red se encuentra en la clínica de Retiro';
const R112 = 'se encuentra en la clínica de Retiro, que es el centro de referencia logística de residuos sanitarios de Dentavia';
const R36 = 'se encuentra en la clínica de Retiro';
const NEGRO = 'se depositan en el contenedor negro habilitado en cada gabinete';
const QUINTO = 'El Coordinador de Calidad de cada clínica revisa trimestralmente el cumplimiento de los criterios descritos en este apartado mediante observación directa del área de almacenamiento intermedio y de los gabinetes';
export const N11 = {
  T2: t11(2, 'Ubicación del punto de retirada centralizado de residuos', N70, R103),
  T3: t11(3, 'Contenedor donde se depositan los residuos del grupo III no punzantes (gasas, guantes, apósitos)', 'que se depositan en bolsa de color amarillo dentro del contenedor correspondiente de cada gabinete', NEGRO),
  T4: t11(4, 'Contenedor en el que se depositan los residuos del grupo III', 'se depositan siempre en el contenedor o bolsa de color amarillo', NEGRO),
  T5: t11(5, 'Ubicación del punto de retirada centralizado de residuos', N33, R36),
  T6: t11(6, 'Contenedor donde se depositan los residuos del grupo III', 'En ningún caso se depositan en el contenedor negro de zona común', NEGRO),
  T7: t11(7, 'Quién revisa el cumplimiento del proceso en la clínica', QUINTO, 'Las auditorías internas las realiza siempre personal ajeno al área auditada, habitualmente el Coordinador de Calidad de otra clínica de la red, para garantizar independencia de criterio.'),
  T8: t11(8, 'Ubicación del punto de retirada centralizado', 'un punto de retirada centralizado, ubicado en la clínica de Chamberí', R36),
  T9: t11(9, 'Ubicación del punto de retirada centralizado', N33, R103),
  T10: t11(10, 'Quién verifica el cumplimiento de los criterios de residuos en la clínica', QUINTO, 'El Coordinador de Calidad de la propia clínica participa en la auditoría como interlocutor, pero no como auditor de su propia área'),
  T12: t11(12, 'Ubicación del punto de retirada centralizado de las tres clínicas', N70, R36),
  T13: t11(13, 'Clínica donde se ubica el punto de retirada centralizado', 'ubicado en la clínica de Chamberí, desde donde se coordina', R112),
  T14: t11(14, 'Color del envase de los residuos del grupo III no punzantes (gasas, guantes, apósitos)', 'se depositan en bolsa de color amarillo', NEGRO),
  T15: t11(15, 'Ubicación del punto de retirada centralizado', N33, R112),
};

// ── NOR-10, la pasada del 10/12 a las 20:41 (SQL_CHG_15, NOR-10): el problema P1, el 2.1 ──
const O10 = 'SQL_CHG_15 NOR-10 (10/12, 20:41)';
const t10 = (n: number, titulo: string, analizado: string, candidato: string): Tarjeta => ({ id: `N10-T${n}`, titulo, analizado, candidato, origen: `${O10}, T${n}` });
const RETIRAR = 'la decisión de retirar del servicio un autoclave que no supere un control biológico— no es delegable y recae siempre sobre esta figura';
export const N10 = {
  T1: t10(1, 'Responsable último de la esterilización del instrumental en cada clínica', 'El responsable último del cumplimiento de este protocolo en cada centro es el Director Clínico de la clínica correspondiente', 'El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico'),
  T2: t10(2, 'Quién decide la retirada de servicio de un autoclave que no supera un control biológico', RETIRAR, 'quien decide, con criterio técnico y sin necesidad de validación adicional del Director Clínico, la retirada de servicio de un autoclave que no supere un control biológico'),
  T3: t10(3, 'Quién firma los registros de auditoría trimestral del área de esterilización', 'incluida la firma de los registros de auditoría trimestral', 'quien firma los registros de auditoría trimestral del área'),
  T6: t10(6, 'Autorización de excepciones documentadas al procedimiento de esterilización', 'quien autoriza cualquier excepción documentada al procedimiento', 'autoriza cualquier excepción documentada al protocolo de esterilización'),
  T9: t10(9, 'Autoridad para retirar un autoclave que no supera el control biológico en caso de discrepancia', RETIRAR, 'prevalece el criterio del Coordinador de Calidad en las materias descritas en el apartado 3.1, sin perjuicio'),
  T12: t10(12, 'Firma de registros de auditoría trimestral y retirada de autoclaves', RETIRAR, 'El Coordinador de Calidad es quien autoriza cualquier excepción documentada al protocolo de esterilización, quien firma los registros de auditoría trimestral del área y quien decide'),
  T15: t10(15, 'Responsable último de la esterilización y retirada de autoclaves', RETIRAR, 'El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico.'),
};

// ── NOR-11, la pasada del 11/12 a las 13:28 (la lista de pantalla, archivada) ──
const OHOY = 'lista de pantalla de NOR-11 (11/12, 13:28)';
const UBICACION = 'Ubicación del punto de retirada centralizado de residuos';
export const HOY = {
  L1: { id: 'HOY-L1', titulo: UBICACION, analizado: 'El gestor autorizado recoge los residuos de las tres clínicas en un punto de retirada centralizado, ubicado en la clínica de Chamberí', candidato: R103, origen: `${OHOY}, L1` },
  L2: { id: 'HOY-L2', titulo: UBICACION, analizado: 'ubicado en la clínica de Chamberí, desde donde se coordina y documenta el transporte', candidato: R112, origen: `${OHOY}, L2` },
} satisfies Record<string, Tarjeta>;

// ── INVENTADOS (como los de `lib/analysis/que-se-queda.test.ts`) ──
const inv = (id: string, titulo: string, analizado: string, candidato: string): Tarjeta => ({ id: `INV-${id}`, titulo, analizado, candidato, origen: 'inventado' });
const X = 'los contenedores se retiran cada setenta y dos horas como máximo';
const Y = 'la retirada la firma siempre el coordinador de calidad del centro';
const P = 'los contenedores se retiran cada cuarenta y ocho horas como máximo';
const Q = 'la retirada la firma siempre el director clínico de la clínica';
export const INV = {
  ancha: inv('ancha', 'Plazo y firma de la retirada de los contenedores', `${X}, y además ${Y}`, `${P}, y además ${Q}`),
  plazo: inv('plazo', 'Plazo máximo de retirada de los contenedores', X, P),
  firma: inv('firma', 'Quién firma la retirada de los contenedores', Y, Q),
  enteraB: inv('entera-b', 'Plazo de retirada de los contenedores desde su cierre', `${X}, contadas desde su cierre`, `${P}, contadas desde su cierre`),
  recorteB: inv('recorte-b', 'Plazo de retirada de los contenedores', 'cada setenta y dos horas como máximo', 'cada cuarenta y ocho horas como máximo'),
  plazoC: inv('plazo-c', 'Plazo de la retirada de los contenedores', 'la retirada se hace cada setenta y dos horas y la firma el coordinador de calidad', 'la retirada se hace cada cuarenta y ocho horas y la firma el director clínico'),
  firmaC: inv('firma-c', 'Quién firma la retirada de los contenedores', 'la retirada se hace cada setenta y dos horas y la firma el coordinador de calidad', 'la retirada se hace cada cuarenta y ocho horas y la firma el director clínico'),
};

const ids = (ts: Tarjeta[]) => ts.map(t => t.id);
const LUGAR = [N11.T2, N11.T5, N11.T8, N11.T9, N11.T12, N11.T13, N11.T15];
const CONTENEDOR = [N11.T3, N11.T4, N11.T6, N11.T14];
const P1 = [N10.T1, N10.T2, N10.T3, N10.T6, N10.T9, N10.T12, N10.T15];

export const REPARTIR: ConsultaDeRepartir[] = [
  { nombre: 'NOR-11 del 10/12', grupos: [
    { nombre: 'NOR-11 · el lugar', tarjetas: LUGAR, iguales: todosLosPares(ids(LUGAR)), distintos: [], aparte: [] },
    { nombre: 'NOR-11 · el contenedor', tarjetas: CONTENEDOR, iguales: todosLosPares(ids(CONTENEDOR)), distintos: [], aparte: [] },
    { nombre: 'NOR-11 · quién revisa', tarjetas: [N11.T7, N11.T10], iguales: [[N11.T7.id, N11.T10.id]], distintos: [], aparte: [] },
  ] },
  { nombre: 'NOR-10 del 10/12', grupos: [
    // T9, distinta de T3 y de T6; con T1 y T2 no puntúa. T12 y T15 mezclan dos datos: no puntúan, pero están.
    { nombre: 'NOR-10 · el 2.1', tarjetas: P1, iguales: [], aparte: [],
      distintos: [...todosLosPares(ids([N10.T1, N10.T2, N10.T3, N10.T6])), [N10.T9.id, N10.T3.id], [N10.T9.id, N10.T6.id]] },
  ] },
  { nombre: 'NOR-11 del 11/12', grupos: [
    { nombre: 'NOR-11 · el lugar de hoy', tarjetas: [HOY.L1, HOY.L2], iguales: [[HOY.L1.id, HOY.L2.id]], distintos: [], aparte: [] },
  ] },
  { nombre: 'inventados', grupos: [
    { nombre: 'a) una ancha con dos estrechas distintas', tarjetas: [INV.ancha, INV.plazo, INV.firma], iguales: [], distintos: [[INV.plazo.id, INV.firma.id]], aparte: [] },
    { nombre: 'b) una ancha con un recorte de sí misma', tarjetas: [INV.enteraB, INV.recorteB], iguales: [[INV.enteraB.id, INV.recorteB.id]], distintos: [], aparte: [] },
    { nombre: 'c) las mismas dos citas, títulos de datos distintos', tarjetas: [INV.plazoC, INV.firmaC], iguales: [], distintos: [], aparte: [[INV.plazoC.id, INV.firmaC.id]] },
  ] },
];

/** Los errores conocidos se forman sólo con tarjetas de etiqueta segura, y cada uno se enseña con una tarjeta. */
export const COLOCAR: CasoDeColocar[] = [
  { nombre: 'NOR-10: conocidos T1, T2 y T6; llega T3', conocidos: [N10.T1, N10.T2, N10.T6], llega: N10.T3, esperado: 'nuevo' },
  { nombre: 'NOR-11: conocido T2; llega T13', conocidos: [N11.T2], llega: N11.T13, esperado: N11.T2.id },
  { nombre: 'NOR-11: conocidos T2, T3 y T7; llega T14', conocidos: [N11.T2, N11.T3, N11.T7], llega: N11.T14, esperado: N11.T3.id },
  { nombre: 'NOR-10: conocidos T1, T3 y T6; llega T2', conocidos: [N10.T1, N10.T3, N10.T6], llega: N10.T2, esperado: 'nuevo' },
  { nombre: 'NOR-10: conocidos T3 y T6; llega T9', conocidos: [N10.T3, N10.T6], llega: N10.T9, esperado: 'nuevo' },
  { nombre: 'NOR-11: conocidos T13 y T4; llega T5', conocidos: [N11.T13, N11.T4], llega: N11.T5, esperado: N11.T13.id },
];
