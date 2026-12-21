/**
 * BUSCAR, EN MEMORIA, LAS AFIRMACIONES MÁS PARECIDAS (arquitecto, 21/12/2026, 00:40, punto 2). Para cada afirmación del
 * analizado, sus `VECINAS` más parecidas de los OTROS documentos, por coseno entre los vectores de las dos afirmaciones
 * (embebidas como el índice, 'passage'). No escribe en Pinecone. El parecido sólo busca: el puesto se cuenta, no ordena
 * nada después. Empates: el documento por id y, dentro, el orden de extracción, para que dos pasadas con los mismos
 * vectores den lo mismo.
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

export function buscarVecinas(afirmaciones: readonly ConVector[], analizadoId: string, vecinas = VECINAS): ParejaBuscada[] {
  const otras = afirmaciones.map((x, i) => ({ x, i })).filter(o => o.x.documentId !== analizadoId);
  const parejas: ParejaBuscada[] = [];
  afirmaciones.forEach((a, ia) => {
    if (a.documentId !== analizadoId) return;
    const puntuadas = otras.map(o => ({ b: o.i, documentId: o.x.documentId, score: coseno(a.vector, o.x.vector) }))
      .sort((p, q) => q.score - p.score || (p.documentId < q.documentId ? -1 : p.documentId > q.documentId ? 1 : 0) || p.b - q.b);
    puntuadas.slice(0, vecinas).forEach((p, k) => parejas.push({ a: ia, b: p.b, puesto: k + 1, score: p.score }));
  });
  return parejas;
}
