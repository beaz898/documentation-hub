import { getIndex } from '@/lib/pinecone';
import { conReintento } from './vectors';
import type { QueryVectorsParams, VectorMatch } from './types';

/**
 * LA CONSULTA, CON LO QUE COBRA PINECONE (arquitecto, 21/12/2026, 18:30 punto 3: «el coste en Pinecone»). La misma
 * consulta que `queryVectors` (`./vectors.ts`), lectura pura con su reintento, y además las unidades de lectura que
 * Pinecone dice en la respuesta (`usage.readUnits`). Sólo la usa el banco: medir cuánto cuesta buscar con más resultados.
 * `null` si la respuesta no las trae, para que un cero no se lea como «gratis».
 */
export async function queryVectorsConUso(
  orgId: string, params: QueryVectorsParams,
): Promise<{ matches: VectorMatch[]; unidadesDeLectura: number | null }> {
  const ns = getIndex().namespace(orgId);
  const res = await conReintento(() => ns.query({
    vector: params.vector,
    topK: params.topK,
    includeMetadata: params.includeMetadata ?? true,
    includeValues: params.includeValues ?? false,
    ...(params.filter ? { filter: params.filter } : {}),
  }), { ms: 0 }, 'query');
  const unidades = res.usage?.readUnits;
  return {
    matches: (res.matches ?? []).map(m => ({ id: m.id, score: m.score, metadata: m.metadata as VectorMatch['metadata'], values: m.values })),
    unidadesDeLectura: typeof unidades === 'number' ? unidades : null,
  };
}
