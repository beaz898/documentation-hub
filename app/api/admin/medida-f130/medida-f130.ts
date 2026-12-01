/**
 * LAS HERRAMIENTAS TEMPORALES DE MEDIDA DE F-130 (28/10/2026). INSTRUMENTO, NO PRODUCTO.
 *
 * Esta carpeta entera se borra en UN commit cuando acabe la semana 0 de F-130: la página, las tres rutas, este módulo
 * y su prueba. Mientras tanto, pasada la fecha de `CADUCA_EL` las tres rutas responden 410 y no tocan ni la base, ni
 * Pinecone, ni el modelo: si alguien se olvida de borrarla, se apaga sola.
 *   · vecindad (P-F130-9): ¿son vecinos vectoriales el trozo 4 de NOR-10 y los trozos 3 y 6 de CLI-12, y comparten
 *     las dos figuras? Lee la base y Pinecone; no llama a ningún modelo ni embebe nada.
 *   · pregunta (E3): la pregunta cerrada sobre la pareja de D, siete veces, con la configuración exacta del juez
 *     (`modeloDelJuez()`). Gasta en la API y NO cobra créditos (arquitecto, 28/10): el gasto queda en el registro por
 *     llamada que devuelve.
 *   · limpia (29/10): la variante limpia, la misma pregunta sobre las dos frases de D solas; con `?ensayo=1`, sin modelo.
 * Las tres: POST, sólo administradores, organización resuelta por el usuario, nada del cliente en la entrada (los
 * pasajes se leen de la base) y ninguna tabla nueva. Lo que devuelven lo pega el director y se archiva en `claude/`.
 *
 * ⚠️ LA CONVENCIÓN DE NOMBRES (arquitecto, 11/11/2026): las rutas `d…` (d, d2, d3, d4, d4b, d4c) son de DIAGNÓSTICO, y nunca
 * pueden llegar al producto; las rutas `m…` (m1) son CAMBIOS CANDIDATOS, que sí podrían. Por eso toda diferencia de una `m…` con
 * el producto es un cambio candidato declarado (la regla de CLAUDE.md: medidor y producto sólo difieren en un cambio candidato o
 * en un control declarado).
 */

/** Pasada esta fecha, las tres rutas responden 410. Era el 15/11 (la semana 0 de F-130 más margen); el arquitecto la
 *  amplía el 02/11/2026 al 15/12 porque el plan de F-130 tiene cinco pasos y la herramienta la usan el 3 y el 5, así que
 *  el 15/11 llegaba antes que el final del plan. Con ella, la carpeta ya no se borra al acabar la semana 0 sino al
 *  acabar el plan.
 *  ⚠️ El 01/12/2026 el arquitecto la amplía al 15/01/2027, UNA VEZ: si los lectores ciegos confirman D, el paso 2 necesita
 *  la carpeta, y con el 15/12 se corría el riesgo de descubrir el día 14 que no se podía medir. Es sólo de administrador y
 *  sin usar no cuesta nada. NO SE AMPLÍA OTRA VEZ sin una decisión explícita con su motivo; si F-130 se cierra antes, se
 *  deja caducar y la carpeta se borra. */
export const CADUCA_EL = '2027-01-15T00:00:00+01:00';

export function estaCaducada(ahora: Date): boolean {
  return ahora.getTime() >= new Date(CADUCA_EL).getTime();
}

/**
 * LA PREGUNTA CERRADA, texto del arquitecto (29/10), literal salvo las marcas {{…}} y la sangría de su mensaje. DOS
 * preguntas, no tres (su corrección del 29/10: el bloque del juez no es un tercer criterio, es la pregunta del
 * cumplimiento con sus guardas): A va al hueco 1, el dato; D al 2, el cumplimiento; y no compiten. El criterio del
 * cumplimiento entra en {{CRITERIO_DEL_CUMPLIMIENTO}}, recortado del bloque del juez (`criterio-del-cumplimiento.ts`).
 * Una pareja por llamada, así que la pareja es siempre la 1.
 * ⚠️ «CONTESTAR A UNA NO TE EXIME…» y las dos líneas «HAY HALLAZGO SI LA RESPUESTA ES…» son las piezas que, si alguien
 * las simplifica, devuelven el fallo; llevan mutante cada una. La pregunta del cumplimiento le ha fallado dos veces al
 * arquitecto por su polaridad («sí» es lo normal y «no» es el hallazgo): por eso se marca qué respuesta es el hallazgo.
 * La cita y la etiqueta de la 2 (29/10): sin cita, E3 NO MIDE —un «no» sin cita no dice si encontró D o cualquier otra
 * cosa—; la etiqueta es parte de la respuesta de la 2 cuando dispara, NO un tercer hueco. Llevan mutante cada una.
 * ⚠️ LA LÍNEA DEL MISMO PAR DE FRASES SE BORRÓ (arquitecto, 29/10, tras la segunda tanda): ancha, 5 de 7; estrecha, 3 de 7;
 * sin ella, 4 de 7. Con siete tiradas esas tres cifras NO se distinguen (Fisher: 5 frente a 3, p = 0,59), así que no dicen
 * que la línea hiciera más daño cuanto más se apretaba; lo que sí se vio es que el modelo la usaba para descartar. Y su
 * sitio no era el prompt: Fable la puso en el VALIDADOR, en código, y así queda como requisito de la pasada 2.
 * Y LA PREGUNTA 2 SE DESACOPLA en el mismo cambio: «ESTA PREGUNTA SE CONTESTA SOLA, COMO SI LA 1 NO EXISTIERA…», que mata
 * las dos salidas que el modelo usó («ya queda recogido en la pregunta 1», «no encuentro otro par de frases»). Son dos
 * cambios en dos sitios pero UNA SOLA COSA: los dos quitan el acoplamiento entre las preguntas, y uno sin el otro dejaría
 * una salida abierta. La frase lleva mutante por cada una de sus partes.
 * ⚠️ CORREGIDA ANTES DE LANZAR LA TERCERA TANDA (29/10), por una marca de Code: la primera versión terminaba en «aunque las
 * frases sean las mismas que citaste en la 1», y chocaba con el criterio recortado, que manda a la 1 lo que versa sobre
 * la misma cosa. Y en las vueltas 1, 3 y 4 de la segunda tanda el modelo no se escurría: OBEDECÍA ese criterio, juzgando
 * el par de trozos ENTERO, cuando ese par manda a la vez sobre la misma cosa (A) y sobre cosas distintas (D). Ahora la
 * pregunta 2 se hace SOBRE FRASES, no sobre los dos textos en bloque; el recorte del criterio no se toca.
 * Y CADA TEXTO LLEVA SU DOCUMENTO Y SU TROZO DELANTE (29/10): sin etiqueta, el modelo deducía cuál era cuál por la
 * numeración. Para E3 es inocuo; para la pasada 2 intercambiaría quién dice qué. Tercer defecto del mismo formato.
 * ⚠️ La respuesta va en TEXTO LLANO a propósito: son catorce respuestas que el arquitecto lee a ojo. ES DECISIÓN DE E3,
 * NO DEL PRODUCTO: el formato estructurado de la pasada 2 se decide cuando se construya, y no se copia de aquí.
 */
export const PREGUNTA_CERRADA = [
  'PAREJA {{N}}: {{DOC_1}}, trozo {{TROZO_A}} ↔ {{DOC_2}}, trozo {{TROZO_B}}',
  '',
  'TEXTO 1 · {{DOC_1}}, trozo {{TROZO_A}}:',
  '{{TEXTO_A}}',
  '',
  'TEXTO 2 · {{DOC_2}}, trozo {{TROZO_B}}:',
  '{{TEXTO_B}}',
  '',
  'Contesta a LAS DOS preguntas. Las dos son obligatorias.',
  'CONTESTAR A UNA NO TE EXIME DE CONTESTAR A LA OTRA, ni cuando tu respuesta señale un hallazgo ni cuando no lo señale.',
  '',
  'PREGUNTA 1 · EL DATO',
  '¿Dicen los dos textos cosas DISTINTAS sobre el MISMO dato?',
  'HAY HALLAZGO SI LA RESPUESTA ES «SÍ». Si es sí, cita la frase literal de cada lado. Si es no, contesta «no» y pasa a la 2.',
  '',
  'PREGUNTA 2 · EL CUMPLIMIENTO',
  '{{CRITERIO_DEL_CUMPLIMIENTO}}',
  'HAY HALLAZGO SI LA RESPUESTA ES «NO»: si NO se pueden cumplir las dos a la vez. Si es «no», cita la frase literal de cada lado y di cuál de las dos etiquetas es, "norma_contra_norma" o "norma_contra_practica". Si se pueden cumplir, contesta «sí» y no cites nada.',
  'ESTA PREGUNTA SE CONTESTA SOLA, COMO SI LA 1 NO EXISTIERA, Y SE PREGUNTA SOBRE FRASES, NO SOBRE LOS DOS TEXTOS EN BLOQUE. Un mismo par de trozos puede mandar a la vez sobre la misma cosa y sobre cosas distintas, así que no decidas eso del par entero: la distinción de arriba se aplica AL PAR DE FRASES que estés considerando. Recorre las frases y busca si hay ALGUNA de un texto y ALGUNA del otro que no se puedan cumplir a la vez. NO VALE RESPONDER «ya queda recogido en la pregunta 1» NI «no encuentro otro par de frases».',
].join('\n');

/**
 * Los trozos que se miden, por código de documento y número de trozo de la generación activa. Cada uno lleva una
 * frase que tiene que contener: es lo que comprueba que el número de trozo es el que creemos, por el TEXTO y no por
 * el número (la advertencia del troceador, 28/10).
 */
export const TROZOS = {
  nor10_4: { codigo: 'NOR-10', trozo: 4, frase: 'puede recaer en el propio Director Clínico' },
  cli12_3: { codigo: 'CLI-12', trozo: 3, frase: 'separar la responsabilidad de un proceso crítico de seguridad del paciente' },
  cli12_6: { codigo: 'CLI-12', trozo: 6, frase: 'nunca por el Director Clínico del propio centro' },
  // el paso 3 (03/11): los números salen del troceado local y de la siembra, NO de la base; la frase es lo que los comprueba
  nor11_13: { codigo: 'NOR-11', trozo: 13, frase: 'revisa trimestralmente el cumplimiento' },
  cli12_13: { codigo: 'CLI-12', trozo: 13, frase: 'Las auditorías internas las realiza siempre' },
} as const;
export type ClaveDeTrozo = keyof typeof TROZOS;

/**
 * LA NEGATIVA DURA (arquitecto, 03/11): el trozo pedido, sólo si existe Y contiene su frase. Si no, error, y la ruta no
 * llama al modelo. Pura, para que tenga prueba; `leerTrozos` (`leer-de-la-base.ts`) la usa tal cual.
 */
export function trozoConSuFrase<T extends { chunkIndex: number; text: string }>(todos: T[], pedido: { codigo: string; trozo: number; frase: string }):
  { ok: true; trozo: T } | { ok: false; error: string } {
  if (todos.length === 0) return { ok: false, error: `${pedido.codigo}: la lectura de sus trozos vino vacía (o falló)` };
  const t = todos.find(c => c.chunkIndex === pedido.trozo);
  if (!t) return { ok: false, error: `${pedido.codigo}: no tiene trozo ${pedido.trozo} (tiene ${todos.length})` };
  if (!t.text.includes(pedido.frase)) {
    return { ok: false, error: `${pedido.codigo} trozo ${pedido.trozo} NO contiene «${pedido.frase}»: el número de trozo no corresponde al texto que se quería medir` };
  }
  return { ok: true, trozo: t };
}

/**
 * E3 EN LA CONDICIÓN REALISTA (arquitecto, 28/10): los dos trozos ENTEROS, con A dentro, y no las dos frases de D
 * solas. La condición limpia daría 7 de 7 y no mediría nada, porque el enumerador entregará trozos, no frases. Y el par
 * NOR-10·4 ↔ CLI-12·3 lleva una mitad de A y una de D en cada lado. LAS DOS PAREJAS, siete veces cada una (arquitecto,
 * 28/10, a partir de P-F130-9, que nombra §2.4–§3.1 y §2.4–§3.5): la condición realista no la especifica el dictamen.
 * ⚠️ LA REPETICIÓN DEL 29/10 CORRE SÓLO LA DE §3.1, siete llamadas (arquitecto): la de §3.5 ya dio 6 de 7 en la primera
 * tanda, con el formato de entonces, y no se toca.
 */
export const PAREJAS_DE_E3: Array<{ analizado: ClaveDeTrozo; candidato: ClaveDeTrozo }> = [
  { analizado: 'nor10_4', candidato: 'cli12_3' },
];

/**
 * VEINTE POR CONDICIÓN (arquitecto, 30/10): la E5 de Fable, que estaba dada desde el dictamen y no se usó. Con siete
 * tiradas sólo 2 de 7 frente a 7 de 7 se separaba del ruido. Las dos condiciones, sin tocar los prompts: la pareja entera
 * con A (E3, tercera tanda) y las dos frases de D solas (la variante limpia). Se lee con Fisher, p < 0,05.
 * ⚠️ NO REABRE NADA: la pasada 2 no se construye. Es medición PARA LA CONSULTA, no una cuarta vuelta de E3.
 * El presupuesto de tiempo, con `batchSize: 4` (`preguntar-al-juez.ts`): cinco tandas, unos 85 s en condiciones normales y
 * unos 205 s si una tanda entera agota los reintentos del cliente (52 s de esperas); `maxDuration` es 300.
 */
export const VECES_DE_E3 = 20;

/**
 * LA VARIANTE LIMPIA (arquitecto, 29/10, tras fallar P-E3-R2): la MISMA pregunta cerrada, pero cada texto es SÓLO la
 * frase de D de su trozo, sin A delante. Siete veces el 29/10; veinte desde el 30/10, como E3 (arriba). Lo único que
 * cambia respecto a E3 es el contenido de los textos.
 * ⚠️ SU ALCANCE, escrito antes de correrla: NO REABRE LA DECISIÓN DE CONSTRUIR. Mide el techo de la pregunta cerrada
 * cuando A no está, para saber si el problema es A o la pregunta; el número va a la consulta F-131 a Fable. (El 28/10
 * se dijo que esta condición «daría 7 de 7 y no mediría nada»: no mide la pasada 2, que entregará trozos; mide el techo.)
 * Las frases NO se escriben aquí: se cortan del texto de la base por la frase de cada trozo de `TROZOS`.
 */
export const PAREJA_DE_LA_VARIANTE_LIMPIA: { analizado: ClaveDeTrozo; candidato: ClaveDeTrozo } = { analizado: 'nor10_4', candidato: 'cli12_3' };
export const VECES_DE_LA_VARIANTE_LIMPIA = 20;

/**
 * EL PASO 3 DE F-130 (arquitecto, 03/11): la pregunta cerrada, SIN TOCAR, sobre la pareja del quinto, NOR-11·13 (§10.5) ↔
 * CLI-12·13 (§6.2), con los dos trozos ENTEROS. 21 veces, para que el n coincida con la pasada abierta (9 de 21).
 * Las predicciones y sus bandas, archivadas antes de construir: `claude/Predicciones_34_Conflicto_Normativo.md`, paso 3.
 * ⚠️ LO QUE MIDE Y LO QUE NO (enmienda 2): otro prompt y sólo la pareja son la intervención; que no pase por la puerta de
 * citas ni por el verificador es la contaminación, y sesga a favor de la pregunta cerrada frente a los 9 de 21 PUBLICADOS.
 * El ensayo (`?ensayo=1`) lee los dos trozos por el MISMO camino que la tanda y devuelve su texto, sin llamar al modelo.
 */
export const PAREJA_DEL_QUINTO: { analizado: ClaveDeTrozo; candidato: ClaveDeTrozo } = { analizado: 'nor11_13', candidato: 'cli12_13' };
export const VECES_DEL_QUINTO = 21;
/** Las frases que el ensayo enseña cortadas de cada trozo: la de NOR-11 y las DOS de CLI-12 que se citaron en la pasada
 *  abierta (7 y 2 de 9), para reescribir la mitad que queda de P-P3-4 con el texto guardado. */
export const FRASES_DEL_QUINTO = {
  analizado: ['revisa trimestralmente el cumplimiento'],
  candidato: ['personal ajeno al área auditada', 'no como auditor de su propia área'],
} as const;

/**
 * LA D DE VERDAD (arquitecto, 04/11): la pregunta cerrada, SIN TOCAR, sobre la pareja de la siembra, NOR-10·4 (§2.4) ↔
 * CLI-12·6 (§3.5), con los dos trozos ENTEROS. 21 veces, como el quinto, para que sea comparable con sus 12 de 21.
 * ⚠️ NO ES LA PAREJA DE E3: aquélla es NOR-10·4 ↔ CLI-12·3, el permiso contra el principio del §3.1, y su 36 de 40 NO es la
 * tasa de D. La D sembrada (`corpus-pruebas/SIEMBRA_corpus_ampliado.md:99-100`) sólo se midió una vez: 6 de 7, el 28/10.
 * Las anclas son las dos que el registro de siembra pone en negrita, y el ensayo (`?ensayo=1`) enseña su frase cortada.
 */
export const PAREJA_DE_D: { analizado: ClaveDeTrozo; candidato: ClaveDeTrozo } = { analizado: 'nor10_4', candidato: 'cli12_6' };
export const VECES_DE_D = 21;
export const FRASES_DE_D = {
  analizado: ['puede recaer en el propio Director Clínico'],
  candidato: ['nunca por el Director Clínico del propio centro'],
} as const;

/** Lo que delata a A (quién es el responsable último): si la frase cortada lo lleva, A va delante y no se mide. */
export const MARCAS_DE_A = ['responsabilidad última', 'responsable último'] as const;

/**
 * La frase del texto que contiene el ancla, que tiene que salir UNA vez. Una frase acaba en un punto seguido de espacio,
 * o en un salto de línea: así «apartado 2.1» no la corta. (El punto que cierra el texto no hace falta mirarlo: la frase
 * llega igual hasta el final.) Si la frase lleva una marca de A, no vale.
 */
export function fraseQueContiene(texto: string, ancla: string): { ok: true; frase: string } | { ok: false; motivo: string } {
  const donde = texto.indexOf(ancla);
  if (donde === -1) return { ok: false, motivo: `el texto no contiene «${ancla}»` };
  if (texto.indexOf(ancla, donde + 1) !== -1) return { ok: false, motivo: `«${ancla}» sale más de una vez` };
  const acaba = (i: number) => texto[i] === '\n' || (texto[i] === '.' && /\s/.test(texto[i + 1] ?? ''));
  let inicio = donde;
  while (inicio > 0 && !acaba(inicio - 1)) inicio--;
  let fin = donde + ancla.length;
  while (fin < texto.length && !acaba(fin)) fin++;
  const frase = texto.slice(inicio, texto[fin] === '.' ? fin + 1 : fin).trim();
  const conA = MARCAS_DE_A.find(m => frase.includes(m));
  if (conA) return { ok: false, motivo: `la frase de «${ancla}» lleva «${conA}»: A iría delante` };
  return { ok: true, frase };
}

export const FIGURAS = ['Coordinador de Calidad', 'Director Clínico'] as const;

/** Cuántas veces sale cada figura en el texto del trozo, y cuántas fuera de las líneas de encabezado. */
export function contarFiguras(texto: string): Record<string, { total: number; fueraDeEncabezados: number }> {
  const cuerpo = texto.split('\n').filter(l => !l.startsWith('#')).join('\n');
  const veces = (t: string, f: string) => t.split(f).length - 1;
  return Object.fromEntries(FIGURAS.map(f => [f, { total: veces(texto, f), fueraDeEncabezados: veces(cuerpo, f) }]));
}

export function coseno(a: number[], b: number[]): number | null {
  if (a.length === 0 || a.length !== b.length) return null;
  let ab = 0, aa = 0, bb = 0;
  for (let i = 0; i < a.length; i++) { ab += a[i] * b[i]; aa += a[i] * a[i]; bb += b[i] * b[i]; }
  return aa === 0 || bb === 0 ? null : ab / Math.sqrt(aa * bb);
}

/** El texto que guarda el vector frente al de la base: iguales, o dónde se separan. */
export function correspondencia(delVector: string | undefined, deLaBase: string):
  { estado: 'igual' } | { estado: 'sin_texto_en_el_vector' } | { estado: 'distinto'; separaEn: number; largoVector: number; largoBase: number } {
  if (typeof delVector !== 'string') return { estado: 'sin_texto_en_el_vector' };
  if (delVector === deLaBase) return { estado: 'igual' };
  let i = 0;
  while (i < delVector.length && i < deLaBase.length && delVector[i] === deLaBase[i]) i++;
  return { estado: 'distinto', separaEn: i, largoVector: delVector.length, largoBase: deLaBase.length };
}

export interface DatosDeLaPareja { documento1: string; trozoA: number; textoA: string; documento2: string; trozoB: number; textoB: string }

/** El prompt de E3 para una pareja. Sin el criterio del cumplimiento no se arma: vacío es que el recorte no se pudo hacer.
 *  `plantilla` (10/11): sólo la cambia `d3` (`pareja-entera.ts`); las demás rutas usan la de siempre, y la prueba que compara `d`
 *  byte a byte con el ensayo archivado vigila que el valor por defecto no se mueva. */
export function construirPrompt(pareja: DatosDeLaPareja, criterioDelCumplimiento: string, plantilla: string = PREGUNTA_CERRADA): { ok: true; prompt: string } | { ok: false; motivo: string } {
  if (criterioDelCumplimiento.trim() === '') return { ok: false, motivo: 'el criterio del cumplimiento está vacío' };
  const valores: Record<string, string> = {
    '{{N}}': '1', '{{DOC_1}}': pareja.documento1, '{{TROZO_A}}': String(pareja.trozoA), '{{DOC_2}}': pareja.documento2,
    '{{TROZO_B}}': String(pareja.trozoB), '{{TEXTO_A}}': pareja.textoA, '{{TEXTO_B}}': pareja.textoB,
    '{{CRITERIO_DEL_CUMPLIMIENTO}}': criterioDelCumplimiento,
  };
  // una sola pasada por la plantilla: un texto del cliente que contuviera una marca no se sustituye
  return { ok: true, prompt: plantilla.replace(/\{\{[A-Z_0-9]+\}\}/g, m => valores[m] ?? m) };
}

/** El puesto (desde 1) de cada id objetivo en una lista de resultados ordenada, o null si no salió. */
export function puestos(ids: string[], objetivos: string[]): Record<string, number | null> {
  return Object.fromEntries(objetivos.map(o => { const i = ids.indexOf(o); return [o, i === -1 ? null : i + 1]; }));
}
