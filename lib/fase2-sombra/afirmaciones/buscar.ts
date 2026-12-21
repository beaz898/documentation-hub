/**
 * BUSCAR, EN MEMORIA, LAS AFIRMACIONES MÁS PARECIDAS (arquitecto, 21/12/2026, 00:40 punto 2; segunda ronda, 14:45 punto
 * 5b y 15:00 punto 2). No escribe en Pinecone. El parecido sólo busca: el puesto se cuenta, no ordena nada después.
 *
 * TRES MANERAS sobre la misma extracción: por la FRASE (coseno entre los vectores de las dos frases, como la primera
 * ronda), por el ASUNTO (entre los de los dos asuntos) y la MEJOR de las dos (el mayor de los dos cosenos).
 *
 * EL ORDEN ES UNO (`orden`): todas las afirmaciones de los OTROS documentos que la de partida, de más a menos parecida;
 * empates por documento (id) y, dentro, por orden de extracción, para que dos pasadas con los mismos vectores den lo
 * mismo. De él salen las vecinas de cada regla y el PUESTO desde cualquiera de los dos lados de una pareja: desde la
 * afirmación del analizado (entre las de todos los demás documentos) y desde la del candidato (entre las de todos los
 * documentos menos el suyo, el analizado incluido), que es lo que vería el candidato si lo analizaran a él.
 *
 * LAS REGLAS, por analizado: 5, 10 y 20 vecinas desde cada afirmación del analizado, y la «mutua» (arquitecto: «5 en un
 * sentido o 5 en el otro»): las 5 desde el analizado, más las parejas en que la afirmación del analizado está entre las 5
 * de una afirmación de otro documento.
 */

export const MANERAS = ['frase', 'asunto', 'mejor'] as const;
export type Manera = (typeof MANERAS)[number];
export const REGLAS = ['5', '10', '20', 'mutua'] as const;
export type Regla = (typeof REGLAS)[number];
const VECINAS_DE: Readonly<Record<Regla, number>> = { '5': 5, '10': 10, '20': 20, mutua: 5 };

export interface ConDosVectores {
  documentId: string;
  frase: readonly number[];
  asunto: readonly number[];
}

export function coseno(x: readonly number[], y: readonly number[]): number {
  if (x.length !== y.length || x.length === 0) throw new Error(`vectores de ${x.length} y ${y.length} dimensiones`);
  let p = 0, nx = 0, ny = 0;
  for (let i = 0; i < x.length; i++) { p += x[i] * y[i]; nx += x[i] * x[i]; ny += y[i] * y[i]; }
  return nx === 0 || ny === 0 ? 0 : p / Math.sqrt(nx * ny);
}

export interface Buscador {
  parecido(manera: Manera, i: number, j: number): number;
  /** Las de los otros documentos que la `i`, de más a menos parecida. */
  orden(manera: Manera, i: number): readonly number[];
  /** El puesto (desde 1) de `hacia` en el orden de `desde`; null si son del mismo documento. */
  puesto(manera: Manera, desde: number, hacia: number): number | null;
}

/** Los cosenos de todas con todas, una vez por manera (simétricos), y los órdenes cuando se piden. */
export function buscador(afirmaciones: readonly ConDosVectores[]): Buscador {
  const n = afirmaciones.length;
  const tabla = (lado: 'frase' | 'asunto') => {
    const t = new Float64Array(n * n);
    for (let i = 0; i < n; i++) {
      for (let j = i; j < n; j++) {
        const c = coseno(afirmaciones[i][lado], afirmaciones[j][lado]);
        t[i * n + j] = c;
        t[j * n + i] = c;
      }
    }
    return t;
  };
  const frase = tabla('frase');
  const asunto = tabla('asunto');
  const parecido = (m: Manera, i: number, j: number) =>
    m === 'frase' ? frase[i * n + j] : m === 'asunto' ? asunto[i * n + j] : Math.max(frase[i * n + j], asunto[i * n + j]);
  const ordenes = new Map<string, { orden: number[]; puestos: Int32Array }>();
  const delOrden = (m: Manera, i: number) => {
    const clave = `${m}#${i}`;
    let o = ordenes.get(clave);
    if (!o) {
      const doc = afirmaciones[i].documentId;
      const orden = afirmaciones.map((x, j) => ({ j, d: x.documentId, s: parecido(m, i, j) })).filter(x => x.d !== doc)
        .sort((p, q) => q.s - p.s || (p.d < q.d ? -1 : p.d > q.d ? 1 : 0) || p.j - q.j).map(x => x.j);
      const puestos = new Int32Array(n).fill(-1);
      orden.forEach((j, k) => { puestos[j] = k + 1; });
      o = { orden, puestos };
      ordenes.set(clave, o);
    }
    return o;
  };
  return {
    parecido,
    orden: (m, i) => delOrden(m, i).orden,
    puesto: (m, desde, hacia) => { const p = delOrden(m, desde).puestos[hacia]; return p < 0 ? null : p; },
  };
}

/** Una pareja como clave: `a` es del analizado, `b` de otro documento. */
export const clave = (a: number, b: number, n: number) => a * n + b;
export const deLaClave = (k: number, n: number) => ({ a: Math.floor(k / n), b: k % n });

/** Las parejas de una regla, por manera, como claves. */
export function parejasDeLaRegla(
  bus: Buscador, afirmaciones: readonly ConDosVectores[], analizadoId: string, manera: Manera, regla: Regla,
): Set<number> {
  const n = afirmaciones.length;
  const parejas = new Set<number>();
  afirmaciones.forEach((x, i) => {
    if (x.documentId === analizadoId) for (const b of bus.orden(manera, i).slice(0, VECINAS_DE[regla])) parejas.add(clave(i, b, n));
  });
  if (regla === 'mutua') {
    afirmaciones.forEach((x, j) => {
      if (x.documentId === analizadoId) return;
      for (const a of bus.orden(manera, j).slice(0, VECINAS_DE.mutua)) if (afirmaciones[a].documentId === analizadoId) parejas.add(clave(a, j, n));
    });
  }
  return parejas;
}

/** EL ORDEN DE LECTURA, por niveles (lo que no quepa en el tiempo se queda sin leer por el final): 1, entre las 5 en
 *  alguna manera; 2, lo que añade la mutua; 3, de la 6 a la 10; 4, de la 11 a la 20. Dentro de cada nivel, por clave. */
export const NIVELES = [
  { nivel: 1, regla: '5' }, { nivel: 2, regla: 'mutua' }, { nivel: 3, regla: '10' }, { nivel: 4, regla: '20' },
] as const;

export function ordenDeLectura(porManera: ReadonlyMap<Manera, ReadonlyMap<Regla, ReadonlySet<number>>>): { clave: number; nivel: number }[] {
  const nivelDe = new Map<number, number>();
  for (const { nivel, regla } of NIVELES) {
    for (const reglas of porManera.values()) {
      for (const k of reglas.get(regla) ?? []) if (!nivelDe.has(k)) nivelDe.set(k, nivel);
    }
  }
  return [...nivelDe].map(([k, nivel]) => ({ clave: k, nivel })).sort((x, y) => x.nivel - y.nivel || x.clave - y.clave);
}
