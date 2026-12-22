import { describe, expect, it } from 'vitest';
import { textoDelAvisoDeCobertura } from './texto-del-aviso-de-cobertura';
import { resumirCobertura, textoDeCobertura, type CoberturaDeCandidatos } from '@/lib/analysis/cobertura-de-candidatos';

/** 4b (arquitecto, 22/12/2026, 14:45, punto 3): con la cola, su frase sustituye a la del rerank. */
const COBERTURA: CoberturaDeCandidatos = { comparados: 2, afines: 2 };
const DEL_RERANK = textoDeCobertura(resumirCobertura(COBERTURA)!);

describe('la frase de documentos del aviso de cobertura', () => {
  it('con la cola y M > 0, la de la cola (aunque haya cobertura del rerank)', () => {
    expect(textoDelAvisoDeCobertura(COBERTURA, { comparadas: 5, conIndicios: 13, sinCandidato: 0 }))
      .toBe('Comparado a fondo con 5 de 13 documentos con indicios. Quedan 8.');
    expect(textoDelAvisoDeCobertura(undefined, { comparadas: 1, conIndicios: 1, sinCandidato: 0 }))
      .toBe('Comparado a fondo con el único documento con indicios.');
  });
  it('con M = 0, la de siempre; y sin cobertura, ninguna', () => {
    expect(textoDelAvisoDeCobertura(COBERTURA, { comparadas: 0, conIndicios: 0, sinCandidato: 0 })).toBe(DEL_RERANK);
    expect(textoDelAvisoDeCobertura(undefined, { comparadas: 0, conIndicios: 0, sinCandidato: 0 })).toBeNull();
  });
  it('sin la cola (null o ausente), la de siempre', () => {
    expect(DEL_RERANK).toBe('Se compararon los 2 documentos afines a éste, que eran todos los que había.');
    expect(textoDelAvisoDeCobertura(COBERTURA, null)).toBe(DEL_RERANK);
    expect(textoDelAvisoDeCobertura(COBERTURA)).toBe(DEL_RERANK);
    expect(textoDelAvisoDeCobertura(undefined)).toBeNull();
  });
});
