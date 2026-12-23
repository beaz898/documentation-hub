import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decidirLaTanda, ordenPorMejorParecido } from './cola-de-parejas';
import { cortarALosMasAfines } from './corte-de-recuperacion';
import { cribarMatches, type MatchCrudo } from './criba-de-matches';
import { calcularLaCriba } from './criba-en-sombra';
import type { CandidateDocument } from './types';

/**
 * LA COLA NO LLEVA NINGÚN DOCUMENTO QUE LA BÚSQUEDA NO TRAJERA: X = 0 (arquitecto, 22/12/2026, 22:30, punto 5; 4c-1).
 * La cola sale de cribar los matches consulta a consulta; los candidatos, de cribarlos todos juntos, antes del corte a
 * los 25 más afines. La criba decide match a match, así que el conjunto de documentos es el mismo. Aquí, con las piezas
 * de verdad sobre matches que ejercitan todos los descartes, y el cableado de `retrieval.ts` leído (la suite no simula
 * Pinecone, `vitest.config.ts`).
 */
const match = (documentId: string, score: unknown, o: { chunkIndex?: number; generation?: number; text?: string } = {}): MatchCrudo => ({
  id: `${documentId}_${o.chunkIndex ?? 0}`, score: score as number,
  metadata: { documentId, documentName: `${documentId}.docx`, text: o.text ?? 'texto', chunkIndex: o.chunkIndex ?? 0, generation: o.generation ?? 1 },
});

/** 30 documentos vivos repartidos en tres consultas, más uno de cada descarte. */
const VIVOS = Array.from({ length: 30 }, (_, i) => `d${String(i).padStart(2, '0')}`);
const CONSULTAS: MatchCrudo[][] = [0, 1, 2].map(c => [
  ...VIVOS.filter((_, i) => i % 3 === c || i % 7 === 0).map((id, i) => match(id, 0.9 - i / 100, { chunkIndex: c })),
  match('propio', 0.99), match('sin-fila', 0.98), match('muerta', 0.97, { generation: 1 }),
  match('sin-texto', 0.96, { text: '' }), match('sin-score', undefined),
]);
const generaciones = new Map([...VIVOS.map(id => [id, 1] as const), ['propio', 1], ['muerta', 2], ['sin-texto', 1], ['sin-score', 1]]);
const criba = (crudos: MatchCrudo[]) => cribarMatches({ crudos, generaciones, excluido: 'propio' }).fragmentos;

/** Los candidatos, como en `retrieval.ts`: un documento, un candidato. */
function candidatos(): CandidateDocument[] {
  const mejor = new Map<string, number>();
  for (const f of criba(CONSULTAS.flat())) mejor.set(f.documentId, Math.max(mejor.get(f.documentId) ?? 0, f.score));
  return [...mejor].map(([documentId, maxScore]) => ({ documentId, documentName: documentId, source: 'manual' as const, fragments: [], maxScore }));
}
const cola = () => calcularLaCriba({
  porConsulta: CONSULTAS.map(criba), afines: new Set(), topK: 25, msBusqueda: 0, consultasDelPreambulo: 0, documentosEnElCorpus: null,
}).cola;
const sinCandidato = (disponibles: CandidateDocument[]) => decidirLaTanda({
  orden: ordenPorMejorParecido(cola()), disponibles: new Set(disponibles.map(c => c.documentId)), comparadas: new Map(), tamano: 5, lecturaFallida: false,
}).sinCandidato;

describe('la cola sale de los candidatos', () => {
  it('los mismos documentos, y sólo los vivos: ninguno de los descartes entra', () => {
    const ids = cola().map(d => d.documentId).sort();
    expect(ids).toEqual(VIVOS);
    expect(candidatos().map(c => c.documentId).sort()).toEqual(ids);
  });
  it('X = 0 con todos los candidatos', () => { expect(sinCandidato(candidatos())).toBe(0); });
  it('CONTROL: con los candidatos ya cortados a 25, X = 5 (el contador sabe subir)', () => {
    expect(sinCandidato(cortarALosMasAfines(candidatos(), 25).candidatos)).toBe(5);
  });
});

describe('el cableado de la recuperación (se lee el código)', () => {
  const r = readFileSync('lib/analysis/retrieval.ts', 'utf8').replace(/\r\n/g, '\n');
  it('las dos listas, de los mismos matches y con los mismos descartes', () => {
    expect(r).toContain('const crudos: MatchCrudo[] = batchResults.flat() as MatchCrudo[];');
    expect(r).toContain('const criba = cribarMatches({\n    crudos,\n    generaciones: existencia.generaciones,\n    excluido: excludeDocumentId,\n  });');
    expect(r).toContain('const porConsulta = (batchResults as MatchCrudo[][]).map(deUnaConsulta =>\n        cribarMatches({ crudos: deUnaConsulta, generaciones: existencia.generaciones, excluido: excludeDocumentId })');
  });
  it('cada documento cribado es un candidato, sin saltarse ninguno, y la cola recibe la lista sin cortar', () => {
    expect(r.split('for (const [documentId, frags] of byDoc) {').length - 1).toBe(1);
    const desde = r.indexOf('for (const [documentId, frags] of byDoc) {');
    const bucle = r.slice(desde, r.indexOf('const corte = cortarALosMasAfines(', desde));
    expect(bucle.split('candidates.push({').length - 1).toBe(1);
    // Los `continue` del bucle son de bucles interiores (las unidades), a más sangría; ninguno salta un documento.
    expect(bucle).not.toMatch(/\n {4}(if \([^\n]*\) )?continue;/);
    expect(r).toContain('todosLosCandidatos: candidates,');
  });
});
