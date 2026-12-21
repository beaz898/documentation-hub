/**
 * BUSCAR, EN MEMORIA, LAS AFIRMACIONES MÁS PARECIDAS (arquitecto, 21/12/2026, 00:40, punto 2). Para cada afirmación del
 * analizado, sus `VECINAS` más parecidas de los OTROS documentos, por coseno entre los vectores de las dos afirmaciones
 * (embebidas como el índice, 'passage'). No escribe en Pinecone. El parecido sólo busca: el puesto se cuenta, no ordena
 * nada después. Empates: el documento por id y, dentro, el orden de extracción, para que dos pasadas con los mismos
 * vectores den lo mismo.
 *
 * EL ORDEN ES UNO (`ordenDeLasOtras`): de él salen las vecinas que se leen y el PUESTO REAL de una pareja entre todas las
 * afirmaciones de los otros documentos (arquitecto, 09:20, punto 3), para saber si una pareja que se queda fuera de las 5
 * habría entrado con 10. La lectura sigue con 5.
 */

export const VECINAS = 5;

export interface ConVector {
  documentId: string;
  vector: readonly number[];
}

export interface ParejaBuscada {
  /** Índices en la lista de afirmaciones: `a` es del analizado, `b` de otro documento. */
  a: number;
  b: number;
  /** 1 a `VECINAS`: el puesto de `b` entre las vecinas de `a`. */
  puesto: number;
  score: number;
}

export function coseno(x: readonly number[], y: readonly number[]): number {
  if (x.length !== y.length || x.length === 0) throw new Error(`vectores de ${x.length} y ${y.length} dimensiones`);
  let p = 0, nx = 0, ny = 0;
  for (let i = 0; i < x.length; i++) { p += x[i] * y[i]; nx += x[i] * x[i]; ny += y[i] * y[i]; }
  return nx === 0 || ny === 0 ? 0 : p / Math.sqrt(nx * ny);
}

/** Todas las afirmaciones de los otros documentos, de más a menos parecida a la `ia`, con su parecido. */
export function ordenDeLasOtras(afirmaciones: readonly ConVector[], ia: number, analizadoId: string): { b: number; score: number }[] {
  const a = afirmaciones[ia];
  return afirmaciones.map((x, i) => ({ x, i })).filter(o => o.x.documentId !== analizadoId)
    .map(o => ({ b: o.i, documentId: o.x.documentId, score: coseno(a.vector, o.x.vector) }))
    .sort((p, q) => q.score - p.score || (p.documentId < q.documentId ? -1 : p.documentId > q.documentId ? 1 : 0) || p.b - q.b)
    .map(o => ({ b: o.b, score: o.score }));
}

export function buscarVecinas(afirmaciones: readonly ConVector[], analizadoId: string, vecinas = VECINAS): ParejaBuscada[] {
  const parejas: ParejaBuscada[] = [];
  afirmaciones.forEach((a, ia) => {
    if (a.documentId !== analizadoId) return;
    ordenDeLasOtras(afirmaciones, ia, analizadoId).slice(0, vecinas)
      .forEach((p, k) => parejas.push({ a: ia, b: p.b, puesto: k + 1, score: p.score }));
  });
  return parejas;
}

export type PuestoReal = (a: number, b: number) => { puesto: number; score: number } | null;

/** El puesto de `b` entre TODAS las de los otros documentos para `a`, con el mismo orden que las vecinas. Guarda el
 *  orden de cada `a` que pregunta. null si `b` no es de otro documento. */
export function puestoReal(afirmaciones: readonly ConVector[], analizadoId: string): PuestoReal {
  const ordenes = new Map<number, { b: number; score: number }[]>();
  return (a, b) => {
    let orden = ordenes.get(a);
    if (!orden) { orden = ordenDeLasOtras(afirmaciones, a, analizadoId); ordenes.set(a, orden); }
    const k = orden.findIndex(o => o.b === b);
    return k < 0 ? null : { puesto: k + 1, score: orden[k].score };
  };
}
