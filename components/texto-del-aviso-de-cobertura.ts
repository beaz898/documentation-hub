import { resumirCobertura, textoDeCobertura, type CoberturaDeCandidatos } from '@/lib/analysis/cobertura-de-candidatos';
import { fraseDeLaCola, type CifrasDeLaCola } from '@/lib/analysis/frase-de-la-cola';

/**
 * QUÉ FRASE DE DOCUMENTOS LLEVA EL AVISO DE COBERTURA (commit 4b; arquitecto, 22/12/2026, 14:45, punto 3). Con la cola y
 * M > 0, la de la cola SUSTITUYE a la del rerank, que con la cola no corre. Sin cola, o con M = 0 (`fraseDeLaCola` da
 * null), la de siempre. `null`: no hay frase de documentos que pintar.
 */
export function textoDelAvisoDeCobertura(cobertura?: CoberturaDeCandidatos, cola?: CifrasDeLaCola | null): string | null {
  const deLaCola = cola ? fraseDeLaCola(cola) : null;
  if (deLaCola !== null) return deLaCola;
  const frase = resumirCobertura(cobertura);
  return frase !== null ? textoDeCobertura(frase) : null;
}
