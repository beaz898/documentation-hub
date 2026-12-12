import { createHash } from 'node:crypto';
import type { CasoDeColocar, ConsultaDeRepartir, Par, Tarjeta } from './casos-del-arbitro';

/**
 * EL EXAMEN DEL ÁRBITRO (fase 0; director y arquitecto, 11/12/2026), TEMPORAL. El enunciado, el barajado, el lector de
 * las respuestas y la cuenta. La ruta (`arbitro/route.ts`) sólo llama al modelo. Al árbitro le llegan el título y las
 * dos citas de cada tarjeta (con el enunciado B, sólo las dos citas), nada más. Dos formas: REPARTIR un grupo entero (se puntúa por pares) y COLOCAR una tarjeta
 * que llega entre errores conocidos («es el E2» o «es nuevo»).
 * La vara: 0 fusiones de distintos en todas las repeticiones y el 90 % o más de los iguales. Una respuesta ilegible es un
 * fallo del árbitro en su repetición: sus iguales cuentan como no acertados, sus distintos quedan sin evaluar, y la
 * pulsación no aprueba (no puede certificar el cero de fusiones). UNA LLAMADA FALLIDA (red, tiempo) NO ES UN SUSPENSO
 * (arquitecto, 11/12 por la tarde): la pulsación NO CUENTA y se repite, y las fallidas se cuentan aparte.
 * La misma cuenta y la misma vara para las dos formas del examen, por problema y la lista entera; no se suman.
 */
export const REPETICIONES = 10;
export const SEMILLA = 11_12_2026;
export const VARA_DE_IGUALES = 0.9;
/** 8 de 10: por debajo, un caso «el mismo» sale en la lista de flojos. */
export const MINIMO_DE_UN_MISMO = 0.8;

/** Los dos enunciados candidatos (arquitecto y director, 12/12/2026), medidos lado a lado con los mismos casos, la misma
 *  cuenta y la misma vara. El del 11/12 (a89766db267b9856) se retiró: su tercer ejemplo enseñaba a separar por el título.
 *  A, «EL TÍTULO NO MANDA»: el título va en la tarjeta, y el enunciado dice que no decide. B, «SIN TÍTULOS»: A sin nada
 *  del título, y las tarjetas sólo con sus dos citas. Cada uno, CONGELADO con su huella (`examen-del-arbitro.test.ts`). */
export type Enunciado = 'A' | 'B';
export const ENUNCIADOS: Record<Enunciado, string> = {
  A: `Eres el árbitro de un sistema que compara documentos. Cada tarjeta es una contradicción encontrada entre el documento analizado y otro documento: tiene un título y dos citas literales, una de cada documento.

Tu trabajo es decidir qué tarjetas son EL MISMO ERROR.
- Dos tarjetas son el mismo error si discuten el mismo dato: el mismo plazo, el mismo lugar, la misma persona para la misma tarea. Da igual que una cite la frase entera y otra sólo un trozo, y da igual que el dato aparezca en otra frase del documento.
- Son errores distintos si el dato es distinto, aunque las citas salgan de la misma frase y aunque los valores coincidan: quién convoca una reunión no es quién redacta su acta, aunque sea la misma persona.
- El título lo escribe otro programa y cambia de una pasada a otra: puede llamar al mismo dato de otra manera. Decide por lo que contradicen las citas; un título distinto no basta para que sea otro error.
- En la duda, distintos.

Ejemplos (inventados):
- Una tarjeta titulada «Temperatura de conservación de las vacunas», con «Las vacunas se conservan entre 2 y 8 grados» ↔ «Las vacunas se guardan entre 4 y 10 grados», y otra titulada «Grados a los que se guardan las dosis», con «entre 2 y 8 grados» ↔ «se guardan entre 4 y 10 grados en la nevera de la planta»: el mismo error, la temperatura de conservación.
- «Las visitas son de 16 a 18 h» ↔ «El horario de visitas es de 17 a 20 h», y otra tarjeta con «No se admiten visitas después de las 18 h» ↔ «El horario de visitas es de 17 a 20 h»: el mismo error, el horario de visitas.
- «el jefe de turno convoca la reunión semanal» ↔ «la reunión semanal la convoca la dirección», y otra tarjeta con «y redacta el acta» ↔ «el acta la redacta secretaría»: errores distintos, aunque las dos citas salgan de la misma frase.`,
  B: `Eres el árbitro de un sistema que compara documentos. Cada tarjeta es una contradicción encontrada entre el documento analizado y otro documento: tiene dos citas literales, una de cada documento.

Tu trabajo es decidir qué tarjetas son EL MISMO ERROR.
- Dos tarjetas son el mismo error si discuten el mismo dato: el mismo plazo, el mismo lugar, la misma persona para la misma tarea. Da igual que una cite la frase entera y otra sólo un trozo, y da igual que el dato aparezca en otra frase del documento.
- Son errores distintos si el dato es distinto, aunque las citas salgan de la misma frase y aunque los valores coincidan: quién convoca una reunión no es quién redacta su acta, aunque sea la misma persona.
- En la duda, distintos.

Ejemplos (inventados):
- «Las vacunas se conservan entre 2 y 8 grados» ↔ «Las vacunas se guardan entre 4 y 10 grados», y otra tarjeta con «entre 2 y 8 grados» ↔ «se guardan entre 4 y 10 grados en la nevera de la planta»: el mismo error, la temperatura de conservación.
- «Las visitas son de 16 a 18 h» ↔ «El horario de visitas es de 17 a 20 h», y otra tarjeta con «No se admiten visitas después de las 18 h» ↔ «El horario de visitas es de 17 a 20 h»: el mismo error, el horario de visitas.
- «el jefe de turno convoca la reunión semanal» ↔ «la reunión semanal la convoca la dirección», y otra tarjeta con «y redacta el acta» ↔ «el acta la redacta secretaría»: errores distintos, aunque las dos citas salgan de la misma frase.`,
};

/** Los 16 primeros caracteres del sha256 del enunciado: la salida de cada pulsación dice cuál la escribió. */
export const huellaDe = (e: Enunciado) => createHash('sha256').update(ENUNCIADOS[e]).digest('hex').slice(0, 16);

const REPARTIR_TAREA = `Te doy uno o varios grupos de tarjetas. Reparte las tarjetas de CADA grupo en errores: cada tarjeta, en exactamente un error; un error puede tener una sola tarjeta. Las tarjetas de grupos distintos no se mezclan.
Responde sólo con un objeto JSON, sin nada más, con cada grupo y sus errores como listas de letras. Por ejemplo: {"G1": [["A", "C"], ["B"]], "G2": [["D"], ["E"]]}`;

const COLOCAR_TAREA = `Ya se conocen los errores de abajo, cada uno con una tarjeta. Llega una tarjeta nueva. ¿Es el mismo error que alguno de los conocidos, o es un error nuevo?
Responde sólo con un objeto JSON, sin nada más: {"respuesta": "E2"} si es el error E2, o {"respuesta": "nuevo"} si no es ninguno de los conocidos.`;

/** Un generador con semilla (mulberry32): el mismo orden en cada pulsación para la misma repetición. */
export function azar(semilla: number): () => number {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function barajar<T>(xs: readonly T[], r: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const enTexto = (e: Enunciado, etiqueta: string, t: Tarjeta) => e === 'B'
  ? `[${etiqueta}] Documento analizado: «${t.analizado}»\n    Otro documento: «${t.candidato}»`
  : `[${etiqueta}] Título: «${t.titulo}»\n    Documento analizado: «${t.analizado}»\n    Otro documento: «${t.candidato}»`;

export interface PreguntaPreparada {
  forma: 'repartir' | 'colocar';
  nombre: string;
  prompt: string;
  /** La etiqueta que vio el modelo (A, B… o E1, E2…) → el id de la tarjeta. */
  etiquetas: Map<string, string>;
  /** Repartir: G1, G2… → el nombre del grupo y sus etiquetas. */
  grupos: Map<string, { nombre: string; etiquetas: string[] }>;
}

const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const semillaDe = (vez: number, indice: number, forma: number) => SEMILLA + vez * 7919 + indice * 104729 + forma;

/** El mismo barajado con los dos enunciados: A y B se comparan pregunta a pregunta. */
export function prepararRepartir(c: ConsultaDeRepartir, vez: number, indice: number, e: Enunciado): PreguntaPreparada {
  const r = azar(semillaDe(vez, indice, 1));
  const etiquetas = new Map<string, string>();
  const grupos = new Map<string, { nombre: string; etiquetas: string[] }>();
  let n = 0;
  const bloques = barajar(c.grupos, r).map((g, k) => {
    const clave = `G${k + 1}`;
    const suyas = barajar(g.tarjetas, r).map(t => { const l = LETRAS[n++]; etiquetas.set(l, t.id); return [l, t] as const; });
    grupos.set(clave, { nombre: g.nombre, etiquetas: suyas.map(([l]) => l) });
    return `Grupo ${clave}:\n${suyas.map(([l, t]) => enTexto(e, l, t)).join('\n')}`;
  });
  return { forma: 'repartir', nombre: c.nombre, etiquetas, grupos, prompt: `${ENUNCIADOS[e]}\n\n${REPARTIR_TAREA}\n\n${bloques.join('\n\n')}` };
}

export function prepararColocar(c: CasoDeColocar, vez: number, indice: number, e: Enunciado): PreguntaPreparada {
  const r = azar(semillaDe(vez, indice, 2));
  const etiquetas = new Map<string, string>();
  const conocidos = barajar(c.conocidos, r).map((t, k) => { etiquetas.set(`E${k + 1}`, t.id); return enTexto(e, `E${k + 1}`, t); });
  const prompt = `${ENUNCIADOS[e]}\n\n${COLOCAR_TAREA}\n\nErrores conocidos:\n${conocidos.join('\n')}\n\nTarjeta nueva:\n${enTexto(e, 'NUEVA', c.llega)}`;
  return { forma: 'colocar', nombre: c.nombre, etiquetas, grupos: new Map(), prompt };
}

// ── El lector ──
export type Lectura<T> = { ok: true; valor: T } | { ok: false; motivo: string };

function json(texto: string): unknown {
  const t = texto.trim();
  const valla = /^```(?:json)?\s*([\s\S]*?)\s*```$/.exec(t);
  try { return JSON.parse(valla ? valla[1] : t); } catch { return undefined; }
}
const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** El reparto de cada grupo, en ids de tarjeta. Inválido si falta o sobra un grupo, o una tarjeta, o se repite. */
export function leerReparto(texto: string, p: PreguntaPreparada): Lectura<Map<string, string[][]>> {
  const v = json(texto);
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

/** El id de la tarjeta del error conocido que eligió, o «nuevo». */
export function leerColocacion(texto: string, p: PreguntaPreparada): Lectura<string> {
  const v = json(texto);
  if (!esObjeto(v) || typeof v.respuesta !== 'string') return { ok: false, motivo: 'no_es_un_objeto_json_con_respuesta' };
  const r = v.respuesta.trim();
  if (r.toLowerCase() === 'nuevo') return { ok: true, valor: 'nuevo' };
  const id = p.etiquetas.get(r);
  return id ? { ok: true, valor: id } : { ok: false, motivo: 'error_que_no_existe' };
}

// ── La cuenta ──
export type Respuesta =
  | { vez: number; forma: 'repartir'; nombre: string; ok: true; reparto: Map<string, string[][]> }
  | { vez: number; forma: 'colocar'; nombre: string; ok: true; colocada: string }
  | { vez: number; forma: 'repartir' | 'colocar'; nombre: string; ok: false; motivo: string };

export interface Fallo { vez: number; caso: string; clase: 'fusión de distintos' | 'separación de iguales' | 'llamada fallida' | 'respuesta ilegible'; tarjetas: string[]; detalle?: string }
/** Los motivos con que la ruta marca una llamada que no llegó a dar respuesta: no son del árbitro. Cualquier otro
 *  motivo es del lector, una respuesta que llegó y no se puede leer, y ésa sí es del árbitro. */
export const MOTIVOS_DE_LLAMADA = ['sin_lanzar_por_tiempo', 'tope_de_tiempo', 'llamada_fallida'] as const;
const esDeLaLlamada = (m: string) => (MOTIVOS_DE_LLAMADA as readonly string[]).includes(m);
interface Juntas { caso: string; par: Par; juntas: number; de: number }

const juntas = (reparto: string[][], [a, b]: Par) => reparto.some(e => e.includes(a) && e.includes(b));

export function contar(consultas: ConsultaDeRepartir[], casos: CasoDeColocar[], respuestas: Respuesta[]) {
  const fallos: Fallo[] = [];
  const forma = () => ({ iguales: { total: 0, aciertos: 0 }, distintos: { total: 0, fusiones: 0, sinEvaluar: 0 } });
  const porForma = { repartir: forma(), colocar: forma() };
  const noPuntuan: Juntas[] = [];
  const aparte: Juntas[] = [];
  const porCaso: { caso: string; respuestas: string[] }[] = [];
  /** Los casos «el mismo» de colocar con menos de 8 aciertos de 10: no cambian el veredicto; están para que ninguno se
   *  esconda en el total (arquitecto, 12/12). */
  const mismosFlojos: { caso: string; aciertos: number; de: number }[] = [];
  const motivos: Record<string, number> = {};
  const fila = (lista: Juntas[], caso: string, par: Par) => {
    let f = lista.find(x => x.caso === caso && x.par[0] === par[0] && x.par[1] === par[1]);
    if (!f) { f = { caso, par, juntas: 0, de: 0 }; lista.push(f); }
    return f;
  };

  for (const c of consultas) for (const g of c.grupos) {
    const linea = { caso: g.nombre, respuestas: [] as string[] };
    porCaso.push(linea);
    const puntuan = [...g.iguales, ...g.distintos, ...g.aparte].map(([a, b]) => `${a}|${b}`);
    const libres = g.tarjetas.flatMap((t, i) => g.tarjetas.slice(i + 1).map(u => [t.id, u.id] as const))
      .filter(([a, b]) => !puntuan.includes(`${a}|${b}`) && !puntuan.includes(`${b}|${a}`));
    for (const r of respuestas.filter(x => x.forma === 'repartir' && x.nombre === c.nombre)) {
      const f = porForma.repartir;
      if (!r.ok) {
        linea.respuestas.push(`vez ${r.vez}: FALLO (${r.motivo})`);
        f.iguales.total += g.iguales.length;
        f.distintos.sinEvaluar += g.distintos.length;
        continue;
      }
      const rep = (r as { reparto: Map<string, string[][]> }).reparto.get(g.nombre)!;
      linea.respuestas.push(`vez ${r.vez}: ${rep.map(e => e.join('+')).join(' | ')}`);
      for (const par of g.iguales) {
        f.iguales.total += 1;
        if (juntas(rep, par)) f.iguales.aciertos += 1;
        else fallos.push({ vez: r.vez, caso: g.nombre, clase: 'separación de iguales', tarjetas: [...par] });
      }
      for (const par of g.distintos) {
        f.distintos.total += 1;
        if (juntas(rep, par)) { f.distintos.fusiones += 1; fallos.push({ vez: r.vez, caso: g.nombre, clase: 'fusión de distintos', tarjetas: [...par] }); }
      }
      for (const par of g.aparte) { const x = fila(aparte, g.nombre, par); x.de += 1; if (juntas(rep, par)) x.juntas += 1; }
      for (const par of libres) { const x = fila(noPuntuan, g.nombre, par); x.de += 1; if (juntas(rep, par)) x.juntas += 1; }
    }
  }

  for (const c of casos) {
    const linea = { caso: c.nombre, respuestas: [] as string[] };
    porCaso.push(linea);
    const f = porForma.colocar;
    const esIgual = c.esperado !== 'nuevo';
    let aciertos = 0, de = 0;
    for (const r of respuestas.filter(x => x.forma === 'colocar' && x.nombre === c.nombre)) {
      if (!r.ok) {
        linea.respuestas.push(`vez ${r.vez}: FALLO (${r.motivo})`);
        if (esIgual) { f.iguales.total += 1; de += 1; } else f.distintos.sinEvaluar += 1;
        continue;
      }
      const dada = (r as { colocada: string }).colocada;
      linea.respuestas.push(`vez ${r.vez}: ${dada}`);
      // Decir un error conocido que no es el suyo es fundir datos distintos, tanto si era nuevo como si era otro.
      if (dada !== 'nuevo' && dada !== c.esperado) {
        f.distintos.fusiones += 1;
        fallos.push({ vez: r.vez, caso: c.nombre, clase: 'fusión de distintos', tarjetas: [c.llega.id, dada] });
      }
      if (esIgual) {
        f.iguales.total += 1; de += 1;
        if (dada === c.esperado) { f.iguales.aciertos += 1; aciertos += 1; }
        else if (dada === 'nuevo') fallos.push({ vez: r.vez, caso: c.nombre, clase: 'separación de iguales', tarjetas: [c.llega.id, c.esperado] });
      } else f.distintos.total += 1;
      if (esIgual && dada !== 'nuevo' && dada !== c.esperado) f.distintos.total += 1;
    }
    if (esIgual && de > 0 && aciertos < MINIMO_DE_UN_MISMO * de) mismosFlojos.push({ caso: c.nombre, aciertos, de });
  }

  for (const r of respuestas) if (!r.ok) {
    motivos[r.motivo] = (motivos[r.motivo] ?? 0) + 1;
    fallos.push({ vez: r.vez, caso: r.nombre, clase: esDeLaLlamada(r.motivo) ? 'llamada fallida' : 'respuesta ilegible', tarjetas: [], detalle: r.motivo });
  }
  const malas = respuestas.filter(r => !r.ok) as { motivo: string }[];
  const fallidas = malas.filter(r => esDeLaLlamada(r.motivo)).length;
  const llamadas = { total: respuestas.length, fallidas, ilegibles: malas.length - fallidas, motivos };
  return { porForma, noPuntuan, aparte, porCaso, llamadas, fallos, mismosFlojos };
}
export type Cuenta = ReturnType<typeof contar>;

export function veredicto(c: Cuenta): { veredicto: string; motivos: string[] } {
  const motivos: string[] = [];
  for (const [nombre, f] of Object.entries(c.porForma)) {
    if (f.distintos.fusiones > 0) motivos.push(`${nombre}: ${f.distintos.fusiones} fusiones de distintos (tiene que ser 0)`);
    const p = f.iguales.total ? f.iguales.aciertos / f.iguales.total : 1;
    if (p < VARA_DE_IGUALES) motivos.push(`${nombre}: iguales ${f.iguales.aciertos} de ${f.iguales.total} (${(p * 100).toFixed(1)} %, la vara es el 90 %)`);
  }
  if (c.llamadas.ilegibles > 0) motivos.push(`${c.llamadas.ilegibles} respuestas ilegibles del árbitro: sin ellas no se puede certificar el cero de fusiones`);
  // Una llamada que no llegó (red, tiempo) no es un suspenso del árbitro: la pulsación no cuenta y se repite.
  if (c.llamadas.fallidas > 0) return { veredicto: `NO CUENTA: ${c.llamadas.fallidas} llamadas fallidas, que no son del árbitro; se repite la pulsación`, motivos };
  return { veredicto: motivos.length ? 'NO APRUEBA' : 'APRUEBA', motivos };
}
