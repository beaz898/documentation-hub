import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AVISO_DEL_LIMITE, marcarLimiteDeLongitud } from './limite-de-longitud';
import { conLaCuentaDelCorte } from './con-la-cuenta-del-corte';
import { recordStageFailure, stageFailureContext } from './stage-failures';
import { markIncompleteAnalysis } from './synthesize';
import { INTERRUPTOR_DEL_CORTE, RespuestaCortada } from '@/lib/llm/corte-por-tokens';
import type { FinalAnalysis } from './types';

/**
 * LA MARCA «LÍMITE DE LONGITUD» (director, 16/12/2026, 22:29; arquitecto, 22:40): un corte se cobra, conserva lo
 * encontrado y avisa. Lo que separa el diseño de uno equivocado:
 *   · un corte deja `stageFailures` vacío (lo que decide el reembolso) y pone `limitesDeLongitud` y el aviso;
 *   · el control: un fallo de verdad sigue dando `stageFailures`, el resumen del reembolso, y ninguna marca de límite;
 *   · el reembolso de la ruta y del worker se decide SÓLO con `stageFailures` (vigilado en el código: la suite no
 *     ejecuta la ruta).
 */
const base = {
  isDuplicate: false, duplicateOf: null, duplicateConfidence: 0, overlaps: [], discrepancies: [{ topic: 'hallada' }],
  newInformation: 'n', recommendation: 'INDEXAR', summary: 'Puede indexarse.', judgments: [],
} as unknown as FinalAnalysis;
const uso = { inputTokens: 0, outputTokens: 0, cacheCreationTokens: 0, cacheReadTokens: 0, parametros: { maxTokens: 1, temperatura: 'sin_enviar', esfuerzo: 'sin_enviar' } } as const;

/** Como el final del pipeline: las etapas apuntan, `markIncompleteAnalysis` mira `stageFailures`, y la cuenta marca. */
const analizar = (apuntar: () => void) => conLaCuentaDelCorte(() => stageFailureContext.run([], async () => {
  apuntar();
  return markIncompleteAnalysis(base, stageFailureContext.getStore() ?? []);
}));

describe('la marca «límite de longitud»', () => {
  afterEach(() => { vi.unstubAllEnvs(); });

  it('sin límites, el mismo objeto', () => {
    expect(marcarLimiteDeLongitud(base, [])).toBe(base);
  });

  it('un corte: SE COBRA (sin `stageFailures`), conserva lo encontrado, REVISAR y el aviso', async () => {
    vi.stubEnv(INTERRUPTOR_DEL_CORTE, '1');
    const r = await analizar(() => recordStageFailure('rerank', new RespuestaCortada('rerank', '', {}, uso)));
    expect(r.stageFailures).toBeUndefined();
    expect(r.limitesDeLongitud).toEqual([{ stage: 'rerank', detail: 'respuesta cortada por max_tokens (rerank)' }]);
    expect(r.discrepancies).toEqual(base.discrepancies);
    expect(r.recommendation).toBe('REVISAR');
    // el aviso DELANTE, sin el nombre de la etapa, y el resumen del modelo DETRÁS, como venga
    expect(r.summary).toBe('Este análisis llegó a su límite de longitud. Lo que aparece aquí está comprobado, pero puede '
      + 'faltar algo que no cupo. Se ha cobrado como un análisis normal. Puede indexarse.');
    expect(r.summary).not.toContain('rerank');
  });

  it('sin resumen del modelo, sólo el aviso', () => {
    const r = marcarLimiteDeLongitud({ ...base, summary: '  ' }, [{ stage: 'judge', detail: 'd' }]);
    expect(r.summary).toBe(AVISO_DEL_LIMITE);
  });

  it('CONTROL: un fallo de verdad sigue como hoy (incompleto, el resumen del reembolso) y no lleva marca de límite', async () => {
    vi.stubEnv(INTERRUPTOR_DEL_CORTE, '1');
    const r = await analizar(() => recordStageFailure('rerank', new Error('HTTP 529: overloaded')));
    expect(r.stageFailures).toEqual([{ stage: 'rerank', detail: 'HTTP 529: overloaded' }]);
    expect(r.limitesDeLongitud).toBeUndefined();
    expect(r.summary).toContain('No costó créditos: se devolvieron íntegros.');
  });

  it('un corte y un fallo de verdad a la vez: manda el fallo (se devuelve), y el límite queda apuntado', async () => {
    vi.stubEnv(INTERRUPTOR_DEL_CORTE, '1');
    const r = await analizar(() => {
      recordStageFailure('rerank', new RespuestaCortada('rerank', '', {}, uso));
      recordStageFailure('synthesize', new Error('HTTP 529: overloaded'));
    });
    expect(r.stageFailures?.map(f => f.stage)).toEqual(['synthesize']);
    expect(r.limitesDeLongitud?.map(l => l.stage)).toEqual(['rerank']);
    expect(r.summary).toContain('No costó créditos');
  });

  it('APAGADO, con un fallo de verdad: el resultado de hoy, sin la clave nueva', async () => {
    const r = await analizar(() => recordStageFailure('rerank', new Error('HTTP 529: overloaded')));
    expect(r).toEqual(markIncompleteAnalysis(base, [{ stage: 'rerank', detail: 'HTTP 529: overloaded' }]));
    expect('limitesDeLongitud' in r).toBe(false);
  });
});

describe('el reembolso se decide sólo con `stageFailures` (la suite no ejecuta la ruta ni el worker)', () => {
  const ruta = readFileSync('app/api/analyze-v2/route.ts', 'utf8');
  const worker = readFileSync('worker/src/index.ts', 'utf8');

  it('la ruta del rápido devuelve sólo si `stageFailures` no está vacío, y publica la marca', () => {
    expect(ruta).toContain('if (analysis.stageFailures && analysis.stageFailures.length > 0 && creditsConsumed > 0) {');
    expect(ruta).toContain('limitesDeLongitud: analysis.limitesDeLongitud,');
  });

  it('el worker del exhaustivo, igual', () => {
    expect(worker).toContain('const incomplete = stageFailures.length > 0;');
    expect(worker).toContain('limitesDeLongitud: analysis.limitesDeLongitud,');
  });
});
