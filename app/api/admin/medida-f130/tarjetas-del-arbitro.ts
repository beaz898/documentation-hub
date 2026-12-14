import type { Tarjeta } from './casos-del-arbitro';

/**
 * MÁS TARJETAS DEL EXAMEN DEL ÁRBITRO (11/12/2026, por la tarde), TEMPORAL como toda la carpeta. Las que faltaban para la
 * «lista entera» (idea del director, 11/12): las tarjetas sueltas de las pasadas del 10/12 y las dos listas de hoy, de
 * `SQL_CHG_15` ejecutada a las 14:55 después de las pasadas de las 14:53 (NOR-11) y las 14:54 (NOR-10). Literales; la
 * prueba de `casos-de-la-lista.test.ts` busca cada una en su línea del archivo, con su número, su candidato y su problema.
 * Las del 10/12 que ya estaban (`N11`, `N10`) siguen en `casos-del-arbitro.ts`; éstas usan los mismos ids.
 */
const tarjeta = (prefijo: string, origen: string) => (n: number, titulo: string, analizado: string, candidato: string): Tarjeta =>
  ({ id: `${prefijo}-T${n}`, titulo, analizado, candidato, origen: `${origen}, T${n}` });
const n11 = tarjeta('N11', 'SQL_CHG_15 NOR-11 (10/12, 20:39)');
const n10 = tarjeta('N10', 'SQL_CHG_15 NOR-10 (10/12, 20:41)');
const h11 = tarjeta('H11', 'SQL_CHG_15 NOR-11 (11/12, 14:53)');
const h10 = tarjeta('H10', 'SQL_CHG_15 NOR-10 (11/12, 14:54)');

const PLAZO = ['Plazo máximo de almacenamiento intermedio de contenedores del grupo III', 'los contenedores de residuos del grupo III no pueden permanecer en el área de almacenamiento intermedio más de 72 horas desde el momento en que se cierran', 'ningún contenedor de residuos del grupo III debe permanecer en el almacén intermedio más de 7 días naturales desde que se cierra'] as const;
const HABILITACION = ['Habilitación de personal procedente de otro centro para operar sin supervisión', 'con independencia de la experiencia previa acreditada en otro centro sanitario', 'su expediente formativo individual le acompaña íntegramente, y el Coordinador de Calidad de la clínica de destino revisa si la formación recibida sigue siendo válida'] as const;
const ETIQUETA = ['Fecha que figura en la etiqueta del contenedor y punto de partida del cómputo de retirada', 'la fecha de apertura del contenedor y el código de residuo aplicable', 'basta con mirar la fecha escrita en la etiqueta del contenedor al colocarlo en el almacén y comparar con la fecha de hoy'] as const;
const QUINTO = 'El Coordinador de Calidad de cada clínica revisa trimestralmente el cumplimiento de los criterios descritos en este apartado mediante observación directa del área de almacenamiento intermedio y de los gabinetes';
const NEGRO = 'se depositan en el contenedor negro habilitado en cada gabinete';
const UBICACION = 'Ubicación del punto de retirada centralizado de residuos';
const RETIRAR = 'la decisión de retirar del servicio un autoclave que no supere un control biológico— no es delegable y recae siempre sobre esta figura';
const RESPONSABLE = ['Responsable último de la esterilización del instrumental en cada clínica', 'El responsable último del cumplimiento de este protocolo en cada centro es el Director Clínico de la clínica correspondiente', 'El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico'] as const;
const DECIDE = ['Quién decide la retirada de servicio de un autoclave que no supera un control biológico', RETIRAR, 'quien decide, con criterio técnico y sin necesidad de validación adicional del Director Clínico, la retirada de servicio de un autoclave que no supere un control biológico'] as const;
const CADUCIDAD = ['Plazo de caducidad de esterilidad del material envasado en bolsa mixta', 'mantiene su esterilidad durante un máximo de 6 meses desde la fecha de esterilización impresa en la etiqueta', 'el material esterilizado y envasado se considera válido durante un periodo máximo de 12 meses desde su esterilización'] as const;
const INTERLOCUTOR = ['Interlocutor ante una inspección sanitaria', 'El Director Clínico designa a una persona de referencia por clínica, habitualmente el propio Director Clínico o el Coordinador de Calidad, como interlocutor único ante una inspección', 'el Coordinador de Calidad del centro actúa como interlocutor de referencia junto con el Director Clínico'] as const;
const PREVALECE = ['Autoridad para retirar un autoclave que no supera el control biológico en caso de discrepancia', RETIRAR, 'prevalece el criterio del Coordinador de Calidad en las materias descritas en el apartado 3.1, sin perjuicio'] as const;
const OBJETIVO = ['Objetivo del indicador de trazabilidad documental', 'con un objetivo interno de red del 98 % o superior', 'con un objetivo interno de red del 100 %'] as const;
const POSITIVO = ['Tratamiento de un resultado positivo del control biológico', 'el autoclave se retira inmediatamente de servicio, se notifica al Director Clínico', 'activa de forma automática una auditoría extraordinaria del área'] as const;
const Y_DECIDE = ['Firma de registros de auditoría trimestral y retirada de autoclaves', RETIRAR, 'El Coordinador de Calidad es quien autoriza cualquier excepción documentada al protocolo de esterilización, quien firma los registros de auditoría trimestral del área y quien decide'] as const;
const FIGURA = ['Figura del Coordinador de Calidad frente al Director Clínico', 'figura que puede recaer en el propio Director Clínico o en otro profesional designado por él', 'nunca por el Director Clínico del propio centro, precisamente para mantener la separación de funciones descrita en el apartado 3.1'] as const;
const TRAZABILIDAD = ['Definición de trazabilidad', 'capacidad de reconstruir, para cada paquete esterilizado, el ciclo concreto de autoclave', 'capacidad de reconstruir, para cualquier proceso crítico, la secuencia completa de decisiones y ejecuciones'] as const;
const EL_RESPONSABLE = ['Responsable último de la esterilización y retirada de autoclaves', RETIRAR, 'El responsable último de la esterilización del instrumental en cada clínica es el Coordinador de Calidad del centro, no el Director Clínico.'] as const;

/** NOR-11 del 10/12: las tres que no estaban en el examen por problema (sueltas, o de otro candidato). */
export const N11_MAS = { T1: n11(1, ...PLAZO), T11: n11(11, ...HABILITACION), T16: n11(16, ...ETIQUETA) };

/** NOR-10 del 10/12 contra CLI-12: las sueltas. */
export const N10_MAS = {
  T4: n10(4, ...CADUCIDAD),
  T5: n10(5, ...INTERLOCUTOR),
  T7: n10(7, 'Composición del comité de calidad de la red', 'formado por los Directores Clínicos de las tres clínicas y el Coordinador de Calidad Central', 'El comité de calidad de la red está formado por los tres Coordinadores de Calidad de las clínicas y un responsable de Dirección de Operaciones'),
  T10: n10(10, ...OBJETIVO),
  T11: n10(11, ...POSITIVO),
  T13: n10(13, ...FIGURA),
  T14: n10(14, ...TRAZABILIDAD),
  T16: n10(16, 'Periodicidad del control biológico del autoclave', 'El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora', 'El control biológico del autoclave se realiza con periodicidad mensual, el primer día laborable de cada mes'),
};

/** NOR-11, la pasada del 11/12 a las 14:53: las 11. */
export const H11 = {
  T1: h11(1, ...PLAZO),
  T2: h11(2, UBICACION, 'El gestor autorizado recoge los residuos de las tres clínicas en un punto de retirada centralizado, ubicado en la clínica de Chamberí', 'El punto de retirada centralizado para las tres clínicas de la red se encuentra en la clínica de Retiro'),
  T3: h11(3, 'Contenedor en el que se deposita el residuo biosanitario especial no punzante del grupo III', 'el resto de residuos biosanitarios especiales no punzantes (gasas, guantes, apósitos), que se depositan en bolsa de color amarillo', 'los residuos del grupo III (gasas, guantes y material de un solo uso que ha estado en contacto con sangre o fluidos de un paciente) se depositan en el contenedor negro habilitado en cada gabinete'),
  T4: h11(4, 'Contenedor o bolsa donde se depositan los residuos del grupo III', 'Los residuos del grupo III se depositan siempre en el contenedor o bolsa de color amarillo descrito en el apartado 3.3.', NEGRO),
  T5: h11(5, UBICACION, 'ubicado en la clínica de Chamberí, desde donde se coordina y documenta el transporte', 'se encuentra en la clínica de Retiro, que es el centro de referencia logística de residuos sanitarios de Dentavia'),
  T6: h11(6, 'Contenedor en el que se depositan los residuos del grupo III', 'En ningún caso se depositan en el contenedor negro de zona común, que está reservado exclusivamente a los residuos asimilables a urbanos del grupo I', NEGRO),
  T7: h11(7, 'Quién revisa el cumplimiento del proceso en la clínica', QUINTO, 'Las auditorías internas las realiza siempre personal ajeno al área auditada, habitualmente el Coordinador de Calidad de otra clínica de la red, para garantizar independencia de criterio.'),
  T8: h11(8, 'Quién verifica el cumplimiento de los criterios de residuos en la clínica', QUINTO, 'El Coordinador de Calidad de la propia clínica participa en la auditoría como interlocutor, pero no como auditor de su propia área'),
  T9: h11(9, ...HABILITACION),
  T10: h11(10, ...ETIQUETA),
  T11: h11(11, 'Dato que indica la etiqueta del contenedor (fecha de apertura o fecha de cierre)', 'la fecha de apertura del contenedor y el código de residuo aplicable', 'lo que cuenta es la fecha de cierre, no el volumen de contenido'),
};

/** NOR-10, la pasada del 11/12 a las 14:54, contra CLI-12: las 15 (T8 es contra CLI-13 y está sola). */
export const H10 = {
  T1: h10(1, ...RESPONSABLE),
  T2: h10(2, ...DECIDE),
  T3: h10(3, 'Quién firma los registros de auditoría trimestral y autoriza excepciones al protocolo', 'incluida la firma de los registros de auditoría trimestral', 'El Coordinador de Calidad es quien autoriza cualquier excepción documentada al protocolo de esterilización, quien firma los registros de auditoría trimestral del área'),
  T4: h10(4, ...CADUCIDAD),
  T5: h10(5, ...INTERLOCUTOR),
  T6: h10(6, 'Autorización de excepciones al procedimiento de esterilización', 'quien autoriza cualquier excepción documentada al procedimiento', 'El Coordinador de Calidad es quien autoriza cualquier excepción documentada al protocolo de esterilización'),
  T7: h10(7, 'Composición del comité de calidad de la red', 'comité de calidad de la red, formado por los Directores Clínicos de las tres clínicas y el Coordinador de Calidad Central', 'El comité de calidad de la red está formado por los tres Coordinadores de Calidad de las clínicas y un responsable de Dirección de Operaciones'),
  T9: h10(9, ...PREVALECE),
  T10: h10(10, ...OBJETIVO),
  T11: h10(11, ...POSITIVO),
  T12: h10(12, ...Y_DECIDE),
  T13: h10(13, ...FIGURA),
  T14: h10(14, ...TRAZABILIDAD),
  T15: h10(15, ...EL_RESPONSABLE),
  T16: h10(16, 'Periodicidad del control biológico del autoclave', 'El control biológico del autoclave se realiza semanalmente, todos los lunes a primera hora, mediante indicador biológico', 'El control biológico del autoclave se realiza con periodicidad mensual, el primer día laborable de cada mes, mediante indicador biológico'),
};

/** NOR-11, la pasada del 14/12 a las 08:47 (`SQL_CHG_15` ejecutada a las 10:57): las 11 del 11/12, letra por letra y con
 *  su mismo número, y T12, la nueva del juez, con la cita del analizado de T2 y la del candidato de T5. */
const p11 = tarjeta('P11', 'SQL_CHG_15 NOR-11 (14/12, 08:47)');
const igualQue = (n: number, t: Tarjeta) => p11(n, t.titulo, t.analizado, t.candidato);
export const P11 = {
  T1: igualQue(1, H11.T1), T2: igualQue(2, H11.T2), T3: igualQue(3, H11.T3), T4: igualQue(4, H11.T4), T5: igualQue(5, H11.T5),
  T6: igualQue(6, H11.T6), T7: igualQue(7, H11.T7), T8: igualQue(8, H11.T8), T9: igualQue(9, H11.T9), T10: igualQue(10, H11.T10),
  T11: igualQue(11, H11.T11),
  T12: p11(12, UBICACION, 'El gestor autorizado recoge los residuos de las tres clínicas en un punto de retirada centralizado, ubicado en la clínica de Chamberí', 'se encuentra en la clínica de Retiro, que es el centro de referencia logística de residuos sanitarios de Dentavia'),
};
