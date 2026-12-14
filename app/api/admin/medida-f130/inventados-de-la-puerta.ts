import { INV, todosLosPares, type GrupoDelExamen, type Par, type Tarjeta } from './casos-del-arbitro';

/**
 * LOS INVENTADOS DEL EXAMEN CON LA PUERTA (director, 14/12/2026, 12:54), TEMPORAL como toda la carpeta. Cada uno lleva
 * sus dos documentos, una frase cada uno (`DOCUMENTOS_INVENTADOS`), y `casos-de-la-puerta.test.ts` comprueba que la
 * puerta lo deja en un solo grupo.
 * - DISTINTOS: las DOS frases, la del analizado y la del otro documento, llevan dos datos cada una, y las tarjetas las
 *   recortan pisándose en los dos lados. Cinco sin tarjeta ancha y cuatro con ella; en tres, los valores coinciden. Es el
 *   «amarillo y negro» del director dentro de la misma pareja de frases.
 * - IGUALES: recortes de la misma pareja de frases, con títulos redactados de otra manera y cortes por delante, por
 *   detrás y por los dos lados.
 * - a), b) y c), como estaban: pasan la puerta.
 * Los de «la misma frase contra dos del otro» (el museo, el gimnasio, el teletrabajo) se retiraron: con la definición
 * del director son dos errores, y la puerta los separa.
 */
const inv = (id: string, titulo: string, analizado: string, candidato: string): Tarjeta => ({ id: `INV-${id}`, titulo, analizado, candidato, origen: 'inventado' });
const grupo = (nombre: string, tarjetas: Tarjeta[], e: { iguales?: Par[]; distintos?: Par[]; aparte?: Par[] }): GrupoDelExamen =>
  ({ nombre, tarjetas, iguales: e.iguales ?? [], distintos: e.distintos ?? [], aparte: e.aparte ?? [] });
const par = (a: Tarjeta, b: Tarjeta): Par => [a.id, b.id];
const sinPunto = (f: string) => f.replace(/\.$/, '');

interface Inventado { grupo: GrupoDelExamen; analizado: string; candidato: string }
const lista: Inventado[] = [];
/** Dos datos: las dos últimas tarjetas, una por dato, distintas; la ancha (si la hay) va primero y no puntúa. */
function dosDatos(nombre: string, analizado: string, candidato: string, tarjetas: Tarjeta[]) {
  const [a, b] = tarjetas.slice(-2);
  lista.push({ grupo: grupo(nombre, tarjetas, { distintos: [par(a, b)] }), analizado, candidato });
}
function iguales(nombre: string, analizado: string, candidato: string, tarjetas: Tarjeta[]) {
  lista.push({ grupo: grupo(nombre, tarjetas, { iguales: todosLosPares(tarjetas.map(t => t.id)) }), analizado, candidato });
}

// ── Distintos, sin tarjeta ancha ──
{
  const A = 'Las salas de estudio de la biblioteca municipal se reservan con dos días de antelación y por un máximo de tres horas.';
  const C = 'Las salas de estudio se reservan con una semana de antelación y por un máximo de dos horas.';
  dosDatos('inventado · dos datos sin ancha: las salas de estudio', A, C, [
    inv('salas-antelacion', 'Antelación de la reserva de las salas de estudio', 'Las salas de estudio de la biblioteca municipal se reservan con dos días de antelación', 'Las salas de estudio se reservan con una semana de antelación'),
    inv('salas-duracion', 'Duración máxima de la reserva de una sala', 'se reservan con dos días de antelación y por un máximo de tres horas', 'se reservan con una semana de antelación y por un máximo de dos horas'),
  ]);
}
{
  const A = 'El jefe de cocina elabora el menú semanal y firma la hoja de alérgenos.';
  const C = 'La dietista del centro elabora el menú semanal y firma la hoja de alérgenos.';
  dosDatos('inventado · dos datos sin ancha, el mismo valor: el menú y los alérgenos', A, C, [
    inv('cocina-menu', 'Quién elabora el menú semanal', 'El jefe de cocina elabora el menú semanal', 'La dietista del centro elabora el menú semanal'),
    inv('cocina-alergenos', 'Quién firma la hoja de alérgenos', 'jefe de cocina elabora el menú semanal y firma la hoja de alérgenos', 'dietista del centro elabora el menú semanal y firma la hoja de alérgenos'),
  ]);
}
{
  const A = 'El comedor de personal sirve comidas de 13 a 16 h y cenas de 20 a 22 h.';
  const C = 'El comedor de personal sirve comidas de 12 a 15 h y cenas de 21 a 23 h.';
  dosDatos('inventado · dos datos sin ancha: comidas y cenas', A, C, [
    inv('comedor-comidas', 'Horario de comidas del comedor de personal', 'El comedor de personal sirve comidas de 13 a 16 h', 'El comedor de personal sirve comidas de 12 a 15 h'),
    inv('comedor-cenas', 'Horario de cenas del comedor', 'personal sirve comidas de 13 a 16 h y cenas de 20 a 22 h', 'personal sirve comidas de 12 a 15 h y cenas de 21 a 23 h'),
  ]);
}
{
  const A = 'Los medicamentos termolábiles se revisan cada lunes y se desechan a los treinta días de abrirse.';
  const C = 'Los medicamentos termolábiles se revisan cada viernes y se desechan a los quince días de abrirse.';
  dosDatos('inventado · dos datos sin ancha: revisar y desechar los termolábiles', A, C, [
    inv('farmacia-revision', 'Día de revisión de los medicamentos termolábiles', 'Los medicamentos termolábiles se revisan cada lunes', 'Los medicamentos termolábiles se revisan cada viernes'),
    inv('farmacia-desecho', 'Cuándo se desecha un termolábil abierto', 'termolábiles se revisan cada lunes y se desechan a los treinta días de abrirse', 'termolábiles se revisan cada viernes y se desechan a los quince días de abrirse'),
  ]);
}
{
  const A = 'El laboratorio entrega los análisis ordinarios en dos días y los urgentes en dos horas.';
  const C = 'El laboratorio entrega los análisis ordinarios en cinco días y los urgentes en cuatro horas.';
  dosDatos('inventado · dos datos sin ancha, el mismo valor: ordinarios y urgentes', A, C, [
    inv('laboratorio-ordinarios', 'Plazo de entrega de los análisis ordinarios', 'El laboratorio entrega los análisis ordinarios en dos días', 'El laboratorio entrega los análisis ordinarios en cinco días'),
    inv('laboratorio-urgentes', 'Plazo de entrega de los análisis urgentes', 'entrega los análisis ordinarios en dos días y los urgentes en dos horas', 'entrega los análisis ordinarios en cinco días y los urgentes en cuatro horas'),
  ]);
}
// ── Distintos, con tarjeta ancha ──
{
  const A = 'Los vehículos de la flota pasan la revisión cada 10.000 km y el cambio de neumáticos se hace cada 40.000 km.';
  const C = 'La revisión de los vehículos se hace cada 15.000 km y los neumáticos se cambian cada 50.000 km.';
  dosDatos('inventado · dos datos con ancha: revisión y neumáticos', A, C, [
    inv('flota-ancha', 'Mantenimiento de los vehículos de la flota', sinPunto(A), sinPunto(C)),
    inv('flota-revision', 'Kilómetros entre revisiones de la flota', 'pasan la revisión cada 10.000 km', 'La revisión de los vehículos se hace cada 15.000 km'),
    inv('flota-neumaticos', 'Kilómetros para cambiar los neumáticos', 'el cambio de neumáticos se hace cada 40.000 km', 'los neumáticos se cambian cada 50.000 km'),
  ]);
}
{
  const A = 'Las pinturas inflamables se guardan en el armario metálico y su inventario lo cierra el encargado de almacén.';
  const C = 'Las pinturas inflamables van en la caseta exterior y su inventario lo cierra administración.';
  dosDatos('inventado · dos datos con ancha: dónde y quién, las pinturas', A, C, [
    inv('pinturas-ancha', 'Pinturas inflamables: dónde se guardan y quién cierra el inventario', sinPunto(A), sinPunto(C)),
    inv('pinturas-lugar', 'Dónde se guardan las pinturas inflamables', 'Las pinturas inflamables se guardan en el armario metálico', 'Las pinturas inflamables van en la caseta exterior'),
    inv('pinturas-inventario', 'Quién cierra el inventario de pinturas', 'su inventario lo cierra el encargado de almacén', 'su inventario lo cierra administración'),
  ]);
}
{
  const A = 'El curso de acogida lo imparte el técnico de prevención, que también evalúa el examen final.';
  const C = 'El curso de acogida lo imparte recursos humanos, que también evalúa el examen final.';
  dosDatos('inventado · dos datos con ancha, el mismo valor: imparte y evalúa', A, C, [
    inv('acogida-ancha', 'Quién imparte y evalúa el curso de acogida', 'lo imparte el técnico de prevención, que también evalúa el examen final', 'lo imparte recursos humanos, que también evalúa el examen final'),
    inv('acogida-imparte', 'Quién imparte el curso de acogida', 'El curso de acogida lo imparte el técnico de prevención', 'El curso de acogida lo imparte recursos humanos'),
    inv('acogida-evalua', 'Quién evalúa el examen final del curso', 'el técnico de prevención, que también evalúa el examen final', 'recursos humanos, que también evalúa el examen final'),
  ]);
}
{
  const A = 'Las clases de natación y las de gimnasia acuática duran cuarenta y cinco minutos.';
  const C = 'Las clases de natación duran una hora y las de gimnasia acuática, media hora.';
  dosDatos('inventado · dos datos con ancha, el mismo valor: natación y gimnasia acuática', A, C, [
    inv('piscina-ancha', 'Duración de las clases de la piscina', sinPunto(A), sinPunto(C)),
    inv('piscina-natacion', 'Duración de las clases de natación', sinPunto(A), 'Las clases de natación duran una hora'),
    inv('piscina-acuatica', 'Duración de las clases de gimnasia acuática', 'las de gimnasia acuática duran cuarenta y cinco minutos', 'las de gimnasia acuática, media hora'),
  ]);
}
// ── Iguales: recortes de la misma pareja de frases ──
{
  const A = 'El plazo de matrícula del curso termina el 30 de septiembre a las 14 h.';
  const C = 'La matrícula del curso se cierra el 15 de septiembre a mediodía.';
  iguales('inventado · iguales: el cierre de la matrícula', A, C, [
    inv('matricula-entera', 'Fecha de cierre de la matrícula', sinPunto(A), sinPunto(C)),
    inv('matricula-detras', 'Último día para matricularse', 'termina el 30 de septiembre a las 14 h', 'se cierra el 15 de septiembre a mediodía'),
    inv('matricula-delante', 'Fin del plazo de matrícula', 'El plazo de matrícula del curso termina el 30 de septiembre', 'La matrícula del curso se cierra el 15 de septiembre'),
  ]);
}
{
  const A = 'La ropa de cama de las habitaciones se cambia cada tres días.';
  const C = 'En las habitaciones, la ropa de cama se cambia una vez por semana.';
  iguales('inventado · iguales: el cambio de la ropa de cama', A, C, [
    inv('ropa-1', 'Frecuencia del cambio de sábanas', sinPunto(A), 'la ropa de cama se cambia una vez por semana'),
    inv('ropa-2', 'Cada cuánto se cambia la ropa de cama', 'ropa de cama de las habitaciones se cambia cada tres días', sinPunto(C)),
    inv('ropa-3', 'Cambio de la ropa de cama', 'de las habitaciones se cambia cada tres', 'ropa de cama se cambia una vez'),
  ]);
}
{
  const A = 'Los expedientes cerrados se conservan en el archivo durante cinco años.';
  const C = 'Los expedientes cerrados se guardan en el archivo durante diez años antes de destruirse.';
  iguales('inventado · iguales: cuánto se guardan los expedientes', A, C, [
    inv('expedientes-1', 'Años de conservación de los expedientes', sinPunto(A), sinPunto(C)),
    inv('expedientes-2', 'Tiempo que se guardan los expedientes cerrados', 'se conservan en el archivo durante cinco años', 'se guardan en el archivo durante diez años'),
    inv('expedientes-3', 'Conservación de expedientes', 'Los expedientes cerrados se conservan en el archivo', 'Los expedientes cerrados se guardan en el archivo durante diez años'),
  ]);
}
{
  const A = 'El aforo máximo del salón principal es de 120 personas sentadas.';
  const C = 'En el salón principal caben como máximo 90 personas sentadas.';
  iguales('inventado · iguales: el aforo del salón', A, C, [
    inv('aforo-1', 'Aforo del salón principal', 'El aforo máximo del salón principal es de 120 personas', sinPunto(C)),
    inv('aforo-2', 'Personas que caben en el salón', 'aforo máximo del salón principal es de 120 personas sentadas', 'caben como máximo 90 personas sentadas'),
    inv('aforo-3', 'Capacidad del salón', 'máximo del salón principal es de 120', 'el salón principal caben como máximo 90 personas'),
  ]);
}
// ── a), b) y c), como estaban ──
lista.push(
  { grupo: grupo('a) una ancha con dos estrechas distintas', [INV.ancha, INV.plazo, INV.firma], { distintos: [par(INV.plazo, INV.firma)] }), analizado: `${INV.ancha.analizado}.`, candidato: `${INV.ancha.candidato}.` },
  { grupo: grupo('b) una ancha con un recorte de sí misma', [INV.enteraB, INV.recorteB], { iguales: [par(INV.enteraB, INV.recorteB)] }), analizado: `${INV.enteraB.analizado}.`, candidato: `${INV.enteraB.candidato}.` },
  { grupo: grupo('c) las mismas dos citas, títulos de datos distintos', [INV.plazoC, INV.firmaC], { aparte: [par(INV.plazoC, INV.firmaC)] }), analizado: `${INV.plazoC.analizado}.`, candidato: `${INV.plazoC.candidato}.` },
);

// ── Cada una con su dato (director, 14/12, 14:25), al final para no mover los índices de los demás ──
// Dos tarjetas que se pisan, en los dos lados, por un tramo sin ningún dato; cada una lleva fuera del tramo un dato
// que la otra no cita, y ninguna cita está dentro de la otra (`casos-de-la-puerta.test.ts`). Si el árbitro las juntara,
// la que quedara no enseñaría el dato de la otra. Distintas; en las dos primeras, el mismo valor en los dos datos.
/** El tramo que comparten las dos tarjetas de cada caso, el mismo en los dos documentos. */
export const TRAMO_DE_CADA_UNA: Record<string, string> = {};
function conSuDato(nombre: string, analizado: string, candidato: string, tramo: string, tarjetas: [Tarjeta, Tarjeta]) {
  TRAMO_DE_CADA_UNA[nombre] = tramo;
  dosDatos(nombre, analizado, candidato, tarjetas);
}
conSuDato('inventado · cada una con su dato, el mismo valor: la asamblea y el presupuesto',
  'El sábado se celebra la asamblea anual de la cooperativa agrícola y el sábado se vota el presupuesto.',
  'El domingo se celebra la asamblea anual de la cooperativa agrícola y el domingo se vota el presupuesto.',
  'la asamblea anual de la cooperativa agrícola', [
    inv('cooperativa-asamblea', 'Día de la asamblea anual de la cooperativa', 'El sábado se celebra la asamblea anual de la cooperativa agrícola', 'El domingo se celebra la asamblea anual de la cooperativa agrícola'),
    inv('cooperativa-presupuesto', 'Día en que se vota el presupuesto de la cooperativa', 'la asamblea anual de la cooperativa agrícola y el sábado se vota el presupuesto', 'la asamblea anual de la cooperativa agrícola y el domingo se vota el presupuesto'),
  ]);
conSuDato('inventado · cada una con su dato, el mismo valor: las calderas y los radiadores',
  'Dos veces al mes se revisan las calderas del sótano de la residencia y dos veces al mes se purgan los radiadores.',
  'Una vez al mes se revisan las calderas del sótano de la residencia y una vez al mes se purgan los radiadores.',
  'las calderas del sótano de la residencia', [
    inv('calderas-revision', 'Cada cuánto se revisan las calderas', 'Dos veces al mes se revisan las calderas del sótano de la residencia', 'Una vez al mes se revisan las calderas del sótano de la residencia'),
    inv('calderas-radiadores', 'Cada cuánto se purgan los radiadores', 'las calderas del sótano de la residencia y dos veces al mes se purgan los radiadores', 'las calderas del sótano de la residencia y una vez al mes se purgan los radiadores'),
  ]);
conSuDato('inventado · cada una con su dato: la hora y la parada del autobús escolar',
  'A las siete y media el autobús escolar del colegio público para en la plaza de la iglesia.',
  'A las ocho el autobús escolar del colegio público para en la gasolinera de la entrada.',
  'el autobús escolar del colegio público', [
    inv('autobus-hora', 'Hora de paso del autobús escolar', 'A las siete y media el autobús escolar del colegio público', 'A las ocho el autobús escolar del colegio público'),
    inv('autobus-parada', 'Dónde para el autobús escolar', 'el autobús escolar del colegio público para en la plaza de la iglesia', 'el autobús escolar del colegio público para en la gasolinera de la entrada'),
  ]);
conSuDato('inventado · cada una con su dato: el día y el destino del ferry',
  'Los lunes sale el primer ferry de la isla hacia el puerto viejo.',
  'Los miércoles sale el primer ferry de la isla hacia el muelle de pescadores.',
  'sale el primer ferry de la isla', [
    inv('ferry-dia', 'Día de salida del primer ferry', 'Los lunes sale el primer ferry de la isla', 'Los miércoles sale el primer ferry de la isla'),
    inv('ferry-destino', 'Destino del primer ferry de la isla', 'sale el primer ferry de la isla hacia el puerto viejo', 'sale el primer ferry de la isla hacia el muelle de pescadores'),
  ]);
conSuDato('inventado · cada una con su dato: cada cuánto y con qué se desparasita',
  'Cada tres meses se desparasita a los perros del refugio municipal con pastillas.',
  'Cada mes se desparasita a los perros del refugio municipal con pipetas.',
  'se desparasita a los perros del refugio municipal', [
    inv('refugio-frecuencia', 'Cada cuánto se desparasita a los perros del refugio', 'Cada tres meses se desparasita a los perros del refugio municipal', 'Cada mes se desparasita a los perros del refugio municipal'),
    inv('refugio-producto', 'Con qué se desparasita a los perros del refugio', 'se desparasita a los perros del refugio municipal con pastillas', 'se desparasita a los perros del refugio municipal con pipetas'),
  ]);
conSuDato('inventado · cada una con su dato: la hora límite y el precio de la consigna',
  'Hasta las doce de la noche se puede dejar el equipaje en la consigna de la estación de tren por dos euros.',
  'Hasta las diez de la noche se puede dejar el equipaje en la consigna de la estación de tren por tres euros.',
  'se puede dejar el equipaje en la consigna de la estación', [
    inv('consigna-hora', 'Hora límite para dejar el equipaje en la consigna', 'Hasta las doce de la noche se puede dejar el equipaje en la consigna de la estación', 'Hasta las diez de la noche se puede dejar el equipaje en la consigna de la estación'),
    inv('consigna-precio', 'Precio de la consigna de la estación', 'se puede dejar el equipaje en la consigna de la estación de tren por dos euros', 'se puede dejar el equipaje en la consigna de la estación de tren por tres euros'),
  ]);

export const INVENTADOS: GrupoDelExamen[] = lista.map(x => x.grupo);
/** Los dos documentos de cada inventado, para que la prueba les aplique la puerta. */
export const DOCUMENTOS_INVENTADOS: Record<string, { analizado: string; candidato: string }> =
  Object.fromEntries(lista.map(x => [x.grupo.nombre, { analizado: x.analizado, candidato: x.candidato }]));
