import { createHash } from 'node:crypto';

/**
 * EL ENUNCIADO DEL ÁRBITRO, EN EL PRODUCTO (fase 2 del identificador, director, 14/12/2026, 16:45). Es A5, CONGELADO
 * como el enunciado del producto (arquitecto, 14/12, 16:25), con su huella `e6c024a7196af12d` y la prueba que la vigila
 * (`enunciado-del-arbitro.test.ts`). Aquí viven también lo que forma parte de la pregunta —la tarea de REPARTIR, la
 * forma de escribir cada tarjeta— y su lector. El examen (`medida-f130/examen-del-arbitro.ts`) lo importa de aquí, nunca
 * al revés. Al árbitro le llegan el título y las dos citas de cada tarjeta, nada más: ni el documento, ni el id, ni el
 * grupo.
 * El producto sólo REPARTE, un grupo de la puerta por pregunta (como lo midió el examen: 27 grupos, una pregunta cada
 * uno). COLOCAR se queda en el examen.
 *
 * EL ENUNCIADO A5 (director, 14/12/2026, 14:25). Es A4 con dos cambios literales y nada más: la cláusula del título (el
 * título dice de qué dato habla; si dos tarjetas hablan de datos distintos, son errores distintos aunque la cita de una
 * incluya el dato de la otra) y el final del ejemplo de la reunión («y aunque la segunda tarjeta cite también quién
 * convoca»). Y el retoque del arquitecto (14/12, 15:15): la segunda tarjeta del ejemplo cita las dos frases enteras, para
 * que la primera quede dentro de ella en los dos lados. A4 (d27167d9bacc7693) y A3 (2949a409b353dc6f), archivados.
 */
export const ENUNCIADO = `Eres el árbitro de un sistema que compara documentos. Cada tarjeta es una contradicción encontrada entre el documento analizado y otro documento: tiene un título y dos citas literales, una de cada documento. Todas las tarjetas que se te enseñan citan el mismo sitio de los dos documentos: las mismas frases, recortadas de una manera u otra.

Tu trabajo es decidir qué tarjetas son EL MISMO ERROR.
- Dos tarjetas son el mismo error si discuten el mismo dato: el mismo plazo, el mismo lugar, la misma persona para la misma tarea. Da igual que una cite la frase entera y otra sólo un trozo.
- Son errores distintos si el dato es distinto, aunque citen la misma frase y aunque los valores coincidan: quién convoca una reunión no es quién redacta su acta, aunque sea la misma persona.
- El título dice de qué dato habla la tarjeta. Lo escribe otro programa y cambia de una pasada a otra: puede llamar al mismo dato con otras palabras, y eso no basta para que sea otro error. Pero si dos tarjetas hablan de datos distintos, son errores distintos, aunque la cita de una incluya también el dato de la otra.
- En la duda, distintos.

Ejemplos (inventados):
- Una tarjeta titulada «Temperatura de conservación de las vacunas», con «Las vacunas se conservan entre 2 y 8 grados» ↔ «Las vacunas se guardan entre 4 y 10 grados», y otra titulada «Grados a los que se guardan las dosis», con «se conservan entre 2 y 8 grados» ↔ «se guardan entre 4 y 10 grados en la nevera de la planta»: el mismo error, la temperatura de conservación.
- Una tarjeta titulada «Quién convoca la reunión semanal», con «el jefe de turno convoca la reunión semanal» ↔ «la reunión semanal la convoca la dirección», y otra titulada «Quién redacta el acta de la reunión», con «el jefe de turno convoca la reunión semanal y redacta el acta» ↔ «la reunión semanal la convoca la dirección y el acta la redacta secretaría»: errores distintos, aunque las citas salgan de las mismas frases y aunque la segunda tarjeta cite también quién convoca.`;

export const REPARTIR_TAREA = `Te doy un grupo de tarjetas. Reparte sus tarjetas en errores: cada tarjeta, en exactamente un error; un error puede tener una sola tarjeta.
Responde sólo con un objeto JSON, sin nada más, con el grupo y sus errores como listas de letras. Por ejemplo: {"G1": [["A", "C"], ["B"]]}`;

/** Los 16 primeros caracteres del sha256 del enunciado. */
export const HUELLA_DEL_ENUNCIADO = createHash('sha256').update(ENUNCIADO).digest('hex').slice(0, 16);

/** Lo que el árbitro ve de una tarjeta: un título y las dos citas. `id` no viaja: sólo sirve para leer la respuesta. */
export interface TarjetaDelArbitro { id: string; titulo: string; analizado: string; candidato: string }

/** Cómo se escribe cada tarjeta en la pregunta. */
export const enTexto = (etiqueta: string, t: Pick<TarjetaDelArbitro, 'titulo' | 'analizado' | 'candidato'>) =>
  `[${etiqueta}] Título: «${t.titulo}»\n    Documento analizado: «${t.analizado}»\n    Otro documento: «${t.candidato}»`;

/** La pregunta de repartir con sus bloques ya escritos («Grupo G1:\n[A] …»). */
export const preguntaDeRepartir = (bloques: readonly string[]) => `${ENUNCIADO}\n\n${REPARTIR_TAREA}\n\n${bloques.join('\n\n')}`;

/** LA HUELLA DE LA PREGUNTA ENTERA: el enunciado, la tarea y la forma de una tarjeta. Congelada con su prueba: si cambia
 *  una coma de cualquiera de las tres, cambia. Cada decisión del árbitro la guarda (`hallazgo.enunciado`). */
export const HUELLA_DE_LA_PREGUNTA = createHash('sha256')
  .update(preguntaDeRepartir([`Grupo G1:\n${enTexto('A', { titulo: 'T', analizado: 'X', candidato: 'Y' })}`]))
  .digest('hex').slice(0, 16);

/** Una pregunta lista: el prompt, y cómo leer su respuesta. */
export interface PreguntaDelArbitro {
  prompt: string;
  /** La etiqueta que vio el modelo (A, B…) → el id de la tarjeta. */
  etiquetas: Map<string, string>;
  /** G1 → el nombre del grupo y sus etiquetas. */
  grupos: Map<string, { nombre: string; etiquetas: string[] }>;
}

export const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** La pregunta del producto: UN grupo, `G1`, con sus tarjetas en el orden dado (A, B, C…). Más de 26, no se pregunta. */
export function prepararReparto(nombre: string, tarjetas: readonly TarjetaDelArbitro[]): PreguntaDelArbitro {
  if (tarjetas.length > LETRAS.length) throw new RangeError('más tarjetas que letras');
  const etiquetas = new Map<string, string>();
  const suyas = tarjetas.map((t, k) => { etiquetas.set(LETRAS[k], t.id); return enTexto(LETRAS[k], t); });
  return {
    prompt: preguntaDeRepartir([`Grupo G1:\n${suyas.join('\n')}`]),
    etiquetas,
    grupos: new Map([['G1', { nombre, etiquetas: tarjetas.map((_, k) => LETRAS[k]) }]]),
  };
}

// ── El lector ──
export type Lectura<T> = { ok: true; valor: T } | { ok: false; motivo: string };

/** El JSON de la respuesta, tal cual o dentro de una valla de código; nada más alrededor. */
export function leerJson(texto: string): unknown {
  const t = texto.trim();
  const valla = /^```(?:json)?\s*([\s\S]*?)\s*```$/.exec(t);
  try { return JSON.parse(valla ? valla[1] : t); } catch { return undefined; }
}
export const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** El reparto de cada grupo, en ids de tarjeta. Inválido si falta o sobra un grupo, o una tarjeta, o se repite. */
export function leerReparto(texto: string, p: Pick<PreguntaDelArbitro, 'etiquetas' | 'grupos'>): Lectura<Map<string, string[][]>> {
  const v = leerJson(texto);
  if (!esObjeto(v)) return { ok: false, motivo: 'no_es_un_objeto_json' };
  const claves = Object.keys(v);
  if (claves.some(k => !p.grupos.has(k))) return { ok: false, motivo: 'grupo_que_no_existe' };
  const salida = new Map<string, string[][]>();
  for (const [clave, g] of p.grupos) {
    const errores = v[clave];
    if (!Array.isArray(errores)) return { ok: false, motivo: 'falta_un_grupo' };
    if (!errores.every(e => Array.isArray(e) && e.length > 0 && e.every(x => typeof x === 'string'))) return { ok: false, motivo: 'forma' };
    const vistas = (errores as string[][]).flat();
    if (vistas.some(l => !g.etiquetas.includes(l))) return { ok: false, motivo: 'tarjeta_de_otro_grupo_o_inexistente' };
    if (new Set(vistas).size !== vistas.length) return { ok: false, motivo: 'tarjeta_repetida' };
    if (vistas.length !== g.etiquetas.length) return { ok: false, motivo: 'falta_una_tarjeta' };
    salida.set(g.nombre, (errores as string[][]).map(e => e.map(l => p.etiquetas.get(l)!)));
  }
  return { ok: true, valor: salida };
}
