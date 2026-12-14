import { createHash } from 'node:crypto';
import type { CasoDeColocar, ConsultaDeRepartir, Par, Tarjeta } from './casos-del-arbitro';

/**
 * EL EXAMEN DEL ÁRBITRO CON LA PUERTA (director, 14/12/2026, 12:54), TEMPORAL. El enunciado, el barajado, el lector de
 * las respuestas y la cuenta. La ruta (`arbitro/route.ts`) sólo llama al modelo.
 * LA DEFINICIÓN (director, 14/12): UN ERROR ES UN SITIO DEL ANALIZADO CONTRA UN SITIO DEL OTRO DOCUMENTO. La puerta
 * (`la-puerta.ts`), una regla y no la IA, sólo separa: al árbitro sólo se le pregunta por tarjetas que comparten 20
 * caracteres por posición en los dos lados, y decide si son variantes del mismo error o dos datos distintos. Dos formas:
 * REPARTIR las tarjetas de un grupo (se puntúa por pares) y COLOCAR una tarjeta que llega entre los errores conocidos de
 * su grupo («es el E2» o «es nuevo»). Los casos, en `casos-de-la-puerta.ts`.
 * Al árbitro le llegan el título y las dos citas de cada tarjeta, nada más.
 * La vara: 0 fusiones de distintos en todas las repeticiones y el 90 % o más de los iguales. Una respuesta ilegible es un
 * fallo del árbitro en su repetición: sus iguales cuentan como no acertados, sus distintos quedan sin evaluar, y la
 * pulsación no aprueba (no puede certificar el cero de fusiones). UNA LLAMADA FALLIDA (red, tiempo) NO ES UN SUSPENSO
 * (arquitecto, 11/12 por la tarde): la pulsación NO CUENTA y se repite, y las fallidas se cuentan aparte.
 * EL BARAJADO (director, 14/12): cada pulsación con una semilla distinta, sacada del reloj, que la salida dice; tres
 * pulsaciones seguidas. Las formas «por problema» y «la lista entera», con los enunciados A y B, quedan archivadas
 * (`claude/Predicciones_34_Conflicto_Normativo.md`) y se retiraron del código el 14/12.
 */
export const REPETICIONES = 10;
export const VARA_DE_IGUALES = 0.9;
/** 8 de 10: por debajo, un caso «el mismo» sale en la lista de flojos. */
export const MINIMO_DE_UN_MISMO = 0.8;

/** EL ENUNCIADO A5 (director, 14/12/2026, 14:25), CONGELADO con su huella (`examen-del-arbitro.test.ts`). Es A4 con dos
 *  cambios literales y nada más: la cláusula del título (el título dice de qué dato habla; si dos tarjetas hablan de datos
 *  distintos, son errores distintos aunque la cita de una incluya el dato de la otra) y el final del ejemplo de la reunión
 *  («y aunque la segunda tarjeta cite también quién convoca»). Y el retoque del arquitecto (14/12, 15:15): la segunda
 *  tarjeta del ejemplo cita las dos frases enteras, para que la primera quede dentro de ella en los dos lados. A4 (d27167d9bacc7693) y A3 (2949a409b353dc6f), archivados. */
export const ENUNCIADO = `Eres el árbitro de un sistema que compara documentos. Cada tarjeta es una contradicción encontrada entre el documento analizado y otro documento: tiene un título y dos citas literales, una de cada documento. Todas las tarjetas que se te enseñan citan el mismo sitio de los dos documentos: las mismas frases, recortadas de una manera u otra.

Tu trabajo es decidir qué tarjetas son EL MISMO ERROR.
- Dos tarjetas son el mismo error si discuten el mismo dato: el mismo plazo, el mismo lugar, la misma persona para la misma tarea. Da igual que una cite la frase entera y otra sólo un trozo.
- Son errores distintos si el dato es distinto, aunque citen la misma frase y aunque los valores coincidan: quién convoca una reunión no es quién redacta su acta, aunque sea la misma persona.
- El título dice de qué dato habla la tarjeta. Lo escribe otro programa y cambia de una pasada a otra: puede llamar al mismo dato con otras palabras, y eso no basta para que sea otro error. Pero si dos tarjetas hablan de datos distintos, son errores distintos, aunque la cita de una incluya también el dato de la otra.
- En la duda, distintos.

Ejemplos (inventados):
- Una tarjeta titulada «Temperatura de conservación de las vacunas», con «Las vacunas se conservan entre 2 y 8 grados» ↔ «Las vacunas se guardan entre 4 y 10 grados», y otra titulada «Grados a los que se guardan las dosis», con «se conservan entre 2 y 8 grados» ↔ «se guardan entre 4 y 10 grados en la nevera de la planta»: el mismo error, la temperatura de conservación.
- Una tarjeta titulada «Quién convoca la reunión semanal», con «el jefe de turno convoca la reunión semanal» ↔ «la reunión semanal la convoca la dirección», y otra titulada «Quién redacta el acta de la reunión», con «el jefe de turno convoca la reunión semanal y redacta el acta» ↔ «la reunión semanal la convoca la dirección y el acta la redacta secretaría»: errores distintos, aunque las citas salgan de las mismas frases y aunque la segunda tarjeta cite también quién convoca.`;

/** Los 16 primeros caracteres del sha256 del enunciado: la salida de cada pulsación dice cuál la escribió. */
export const HUELLA = createHash('sha256').update(ENUNCIADO).digest('hex').slice(0, 16);

const REPARTIR_TAREA = `Te doy un grupo de tarjetas. Reparte sus tarjetas en errores: cada tarjeta, en exactamente un error; un error puede tener una sola tarjeta.
Responde sólo con un objeto JSON, sin nada más, con el grupo y sus errores como listas de letras. Por ejemplo: {"G1": [["A", "C"], ["B"]]}`;

const COLOCAR_TAREA = `Ya se conocen los errores de abajo, cada uno con una tarjeta. Llega una tarjeta nueva. ¿Es el mismo error que alguno de los conocidos, o es un error nuevo?
Responde sólo con un objeto JSON, sin nada más: {"respuesta": "E2"} si es el error E2, o {"respuesta": "nuevo"} si no es ninguno de los conocidos.`;

/** Un generador con semilla (mulberry32). */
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
/** La semilla de una pulsación, del reloj: los milisegundos, en 32 bits. */
export const semillaDelReloj = (ms: number) => ms % 4294967296;

const enTexto = (etiqueta: string, t: Tarjeta) =>
  `[${etiqueta}] Título: «${t.titulo}»\n    Documento analizado: «${t.analizado}»\n    Otro documento: «${t.candidato}»`;

export interface PreguntaPreparada {
  forma: 'repartir' | 'colocar';
  nombre: string;
  prompt: string;
  /** La etiqueta que vio el modelo (A, B… o E1, E2…) → el id de la tarjeta. */
  etiquetas: Map<string, string>;
  /** Repartir: G1 → el nombre del grupo y sus etiquetas. */
  grupos: Map<string, { nombre: string; etiquetas: string[] }>;
}

const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const semillaDe = (semilla: number, vez: number, indice: number, forma: number) => semilla + vez * 7919 + indice * 104729 + forma;

export function prepararRepartir(c: ConsultaDeRepartir, vez: number, indice: number, semilla: number): PreguntaPreparada {
  const r = azar(semillaDe(semilla, vez, indice, 1));
  const etiquetas = new Map<string, string>();
  const grupos = new Map<string, { nombre: string; etiquetas: string[] }>();
  let n = 0;
  const bloques = barajar(c.grupos, r).map((g, k) => {
    const clave = `G${k + 1}`;
    const suyas = barajar(g.tarjetas, r).map(t => { const l = LETRAS[n++]; etiquetas.set(l, t.id); return [l, t] as const; });
    grupos.set(clave, { nombre: g.nombre, etiquetas: suyas.map(([l]) => l) });
    return `Grupo ${clave}:\n${suyas.map(([l, t]) => enTexto(l, t)).join('\n')}`;
  });
  return { forma: 'repartir', nombre: c.nombre, etiquetas, grupos, prompt: `${ENUNCIADO}\n\n${REPARTIR_TAREA}\n\n${bloques.join('\n\n')}` };
}

export function prepararColocar(c: CasoDeColocar, vez: number, indice: number, semilla: number): PreguntaPreparada {
  const r = azar(semillaDe(semilla, vez, indice, 2));
  const etiquetas = new Map<string, string>();
  const conocidos = barajar(c.conocidos, r).map((t, k) => { etiquetas.set(`E${k + 1}`, t.id); return enTexto(`E${k + 1}`, t); });
  const prompt = `${ENUNCIADO}\n\n${COLOCAR_TAREA}\n\nErrores conocidos:\n${conocidos.join('\n')}\n\nTarjeta nueva:\n${enTexto('NUEVA', c.llega)}`;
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
  /** Los «el mismo» con menos de 8 aciertos de 10: los casos de colocar (arquitecto, 12/12) y, desde el 14/12 (director,
   *  14:25), cada par igual de repartir, juntos o no. No cambian el veredicto; están para que ninguno se esconda en el total. */
  const mismosFlojos: { forma: 'repartir' | 'colocar'; caso: string; par?: Par; aciertos: number; de: number }[] = [];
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
    const porPar = g.iguales.map(par => ({ par, aciertos: 0, de: 0 }));
    for (const r of respuestas.filter(x => x.forma === 'repartir' && x.nombre === c.nombre)) {
      const f = porForma.repartir;
      if (!r.ok) {
        linea.respuestas.push(`vez ${r.vez}: FALLO (${r.motivo})`);
        f.iguales.total += g.iguales.length;
        for (const x of porPar) x.de += 1;
        f.distintos.sinEvaluar += g.distintos.length;
        continue;
      }
      const rep = (r as { reparto: Map<string, string[][]> }).reparto.get(g.nombre)!;
      linea.respuestas.push(`vez ${r.vez}: ${rep.map(e => e.join('+')).join(' | ')}`);
      for (const x of porPar) {
        const par = x.par;
        f.iguales.total += 1; x.de += 1;
        if (juntas(rep, par)) { f.iguales.aciertos += 1; x.aciertos += 1; }
        else fallos.push({ vez: r.vez, caso: g.nombre, clase: 'separación de iguales', tarjetas: [...par] });
      }
      for (const par of g.distintos) {
        f.distintos.total += 1;
        if (juntas(rep, par)) { f.distintos.fusiones += 1; fallos.push({ vez: r.vez, caso: g.nombre, clase: 'fusión de distintos', tarjetas: [...par] }); }
      }
      for (const par of g.aparte) { const x = fila(aparte, g.nombre, par); x.de += 1; if (juntas(rep, par)) x.juntas += 1; }
      for (const par of libres) { const x = fila(noPuntuan, g.nombre, par); x.de += 1; if (juntas(rep, par)) x.juntas += 1; }
    }
    for (const x of porPar) if (x.de > 0 && x.aciertos < MINIMO_DE_UN_MISMO * x.de) mismosFlojos.push({ forma: 'repartir', caso: g.nombre, par: x.par, aciertos: x.aciertos, de: x.de });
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
    if (esIgual && de > 0 && aciertos < MINIMO_DE_UN_MISMO * de) mismosFlojos.push({ forma: 'colocar', caso: c.nombre, aciertos, de });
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
