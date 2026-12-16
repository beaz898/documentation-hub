import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * EL CORTE POR `max_tokens` EN LAS ETAPAS SIN CONTINUACIÓN (16/12/2026; `lib/llm/corte-por-tokens.ts`). Con el
 * interruptor encendido, cada una usa su salida de reserva de siempre, pero el corte NO es un fallo de etapa (que
 * devuelve los créditos): es un LÍMITE y se cobra (director, 16/12, 22:29). El árbitro, que no lanza, lo cuenta como una
 * respuesta ilegible. El modelo está simulado.
 * Lo que separa el diseño de uno equivocado: el límite lleva el `detail` del corte y la etapa queda contada; y el
 * control, un fallo de verdad (HTTP 400, que no se reintenta) en la misma etapa, sigue yendo al fallo de etapa.
 */
vi.mock('@/lib/llm/rate-limiter', () => ({
  acquireRateLimit: async () => '0',
  recordUsage: async () => {},
  currentWindowStart: () => '0',
  EST_OUTPUT_TOKENS: { json: 1000, texto: 1000, agente: 1000 },
}));

import { stageFailureContext } from './stage-failures';
import { conCuentasDelCorte, INTERRUPTOR_DEL_CORTE, RespuestaCortada } from '@/lib/llm/corte-por-tokens';
import { rerankCandidates } from './rerank';
import { verifyFindings, type FindingToVerify } from './verify-findings';
import { synthesizeFinalAnalysis } from './synthesize';
import { doubleCheckContradictions } from './double-check';
import { analyzeStyle } from './style-check';
import { preguntarAlArbitro } from './preguntar-al-arbitro';
import type { DocumentJudgment, FinalAnalysis, StageFailure } from './types';
import type { EtapaDeLlamada } from '@/lib/observability/registro-de-llamadas';

function simularCorte() {
  vi.stubGlobal('fetch', async () => ({ ok: true, status: 200, json: async () => ({
    content: [{ type: 'text', text: '{"selected": [{"documentId": "c", "conf' }], usage: { input_tokens: 7, output_tokens: 2048 }, stop_reason: 'max_tokens' }) }));
}

function simularFalloDeVerdad() {
  vi.stubGlobal('fetch', async () => ({ ok: false, status: 400, text: async () => 'bad request', json: async () => ({}) }));
}

async function cortar(fn: () => Promise<unknown>) {
  const fallos: StageFailure[] = [];
  const { resultado, cuentas } = await conCuentasDelCorte(() => stageFailureContext.run(fallos, fn));
  return { resultado, fallos: fallos.map(f => [f.stage, f.detail]), limites: cuentas.limites.map(l => [l.stage, l.detail]), cortadas: cuentas.cortadas };
}

const CORTE = (e: EtapaDeLlamada) => `respuesta cortada por max_tokens (${e})`;
const fragmento = { text: 'texto', documentId: 'c', documentName: 'C.docx', source: 'manual' as const, score: 0.9, chunkIndex: 0 };
const hallazgo: FindingToVerify = {
  topic: 't', newDocSays: 'a', existingDocSays: 'b', existingDocumentName: 'C.docx', newChunk: null, existingChunk: null,
  newNeighbours: { previous: null, next: null }, existingNeighbours: { previous: null, next: null },
  newTrozos: [], existingTrozos: [], newColumnOrder: null, existingColumnOrder: null,
};
const juicio = { documentId: 'c', documentName: 'C.docx', verdict: 'tema_similar', overlapPercent: 10, contradictions: [], overlappingContent: [], uniqueToNewDoc: [] } as unknown as DocumentJudgment;
const discrepancia = { topic: 't', newDocSays: 'a', existingDocSays: 'b', existingDocument: 'C.docx', existingDocumentId: 'c', confidence: 'alta' } as unknown as Parameters<typeof doubleCheckContradictions>[0][number];

const casos: Array<[EtapaDeLlamada, string, () => Promise<unknown>]> = [
  ['rerank', 'rerank', () => rerankCandidates({ newDocumentName: 'A.docx', newDocumentSample: 'x', candidates: [{ documentId: 'c', documentName: 'C.docx', source: 'manual', maxScore: 0.9, fragments: [fragmento] }] })],
  ['verificador', 'verify-findings', () => verifyFindings([hallazgo])],
  ['sintesis', 'synthesize', () => synthesizeFinalAnalysis({ newDocumentName: 'A.docx', judgments: [juicio] })],
  ['double_check', 'double-check', () => doubleCheckContradictions([discrepancia])],
  ['estilo', 'style-check', () => analyzeStyle('Un texto cualquiera para revisar.', 'A.docx')],
];

describe('un corte en cada etapa sin continuación, con el interruptor encendido', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  for (const [etapa, nombre, correr] of casos) {
    it(`${etapa}: su salida de reserva, como LÍMITE (se cobra) y no como fallo de etapa, y contada`, async () => {
      vi.stubEnv(INTERRUPTOR_DEL_CORTE, '1');
      simularCorte();
      const { resultado, fallos, limites, cortadas } = await cortar(correr);
      expect(resultado).toBeDefined();          // la salida de reserva: la etapa no lanza
      expect(fallos).toEqual([]);
      expect(limites).toEqual([[nombre, CORTE(etapa)]]);
      expect(cortadas[etapa]).toBe(1);
    });

    it(`${etapa}, CONTROL: un fallo de verdad sigue siendo fallo de etapa (incompleto y reembolso), como hoy`, async () => {
      vi.stubEnv(INTERRUPTOR_DEL_CORTE, '1');
      simularFalloDeVerdad();
      const { fallos, limites } = await cortar(correr);
      expect(fallos.map(f => f[0])).toEqual([nombre]);
      expect(limites).toEqual([]);
    });
  }

  it('la síntesis cortada no marca el análisis como incompleto: ni `stageFailures` ni el resumen del reembolso', async () => {
    vi.stubEnv(INTERRUPTOR_DEL_CORTE, '1');
    simularCorte();
    const { resultado } = await cortar(() => synthesizeFinalAnalysis({ newDocumentName: 'A.docx', judgments: [juicio] }));
    const final = resultado as FinalAnalysis;
    expect(final.stageFailures).toBeUndefined();
    expect(final.summary).not.toContain('No costó créditos');
    // el resumen de reserva, sin «Puede indexarse.» (plantilla nuestra, que contradiría el REVISAR del límite)
    expect(final.summary).toBe('Se evaluaron 1 documentos relacionados pero ninguno presenta solapamiento significativo.');
  });

  it('CONTROL: la síntesis que falla de verdad conserva su resumen de reserva de siempre, con «Puede indexarse.»', async () => {
    vi.stubEnv(INTERRUPTOR_DEL_CORTE, '1');
    simularFalloDeVerdad();
    // fuera de la cuenta de fallos, para ver el resumen de reserva antes de que `markIncompleteAnalysis` lo sustituya
    const final = await synthesizeFinalAnalysis({ newDocumentName: 'A.docx', judgments: [juicio] });
    expect(final.summary).toBe('Se evaluaron 1 documentos relacionados pero ninguno presenta solapamiento significativo. Puede indexarse.');
  });

  it('árbitro: una respuesta cortada cuenta como ilegible, no como fallida', async () => {
    const tarjetas = ['x', 'y'].map(id => ({ id, titulo: `título ${id}`, analizado: 'a', candidato: 'c' }));
    const uso = { inputTokens: 0, outputTokens: 0, cacheCreationTokens: 0, cacheReadTokens: 0, parametros: { maxTokens: 1, temperatura: 'sin_enviar', esfuerzo: 'sin_enviar' } } as const;
    const r = await preguntarAlArbitro([{ clave: 'g1', tarjetas }], async () => { throw new RespuestaCortada('arbitro', '{"G1": [[', {}, uso); });
    expect(r.cuentas).toMatchObject({ llamadas: 3, ilegibles: 3, fallidas: 0 });
    expect(r.respuestas.get('g1')).toBeNull();
  });
});
