import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { avisoDeLimite } from './aviso-de-limite';

/**
 * EL AVISO DE LÍMITE EN «MEJORAR CON IA» (16/12/2026). Las cuatro combinaciones, escritas a mano; y el cableado que la
 * suite no pinta (la pantalla), vigilado en el código. Y los textos: los dos idiomas, sin el nombre de una etapa y sin
 * prometer «no costó» ni que volver a analizar lo arregle.
 */
const L = [{ stage: 'judge', detail: 'd' }];
const F = [{ stage: 'rerank', detail: 'HTTP 529' }];

describe('avisoDeLimite', () => {
  it('las cuatro combinaciones', () => {
    expect(avisoDeLimite({})).toBe(false);
    expect(avisoDeLimite({ limitesDeLongitud: L })).toBe(true);
    expect(avisoDeLimite({ stageFailures: F })).toBe(false);
    expect(avisoDeLimite({ limitesDeLongitud: L, stageFailures: F })).toBe(false);   // manda el de incompleto
    expect(avisoDeLimite({ limitesDeLongitud: [], stageFailures: [] })).toBe(false);
  });
});

describe('el cableado de la pantalla', () => {
  const hook = readFileSync('components/improvement/useCrossDocAnalysis.ts', 'utf8');
  const panel = readFileSync('components/improvement/ChatPanel.tsx', 'utf8');
  const modal = readFileSync('components/ImprovementModal.tsx', 'utf8');

  it('el análisis inicial y cada reanálisis deciden el aviso con avisoDeLimite', () => {
    expect(hook).toContain('() => avisoDeLimite(initialAnalysis)');
    expect(hook).toContain('setLimiteDeLongitud(avisoDeLimite(analysis));');
  });

  it('el modal lo pasa y el panel lo pinta, fuera del bloque de problemas', () => {
    expect(modal).toContain('limiteDeLongitud={limiteDeLongitud}');
    expect(panel).toContain('<LengthLimitNotice visible={limiteDeLongitud} />');
  });
});

describe('los textos', () => {
  for (const idioma of ['es', 'en']) {
    const m = JSON.parse(readFileSync(`messages/${idioma}.json`, 'utf8')) as { analysis: Record<string, string> };
    it(`${idioma}: título y cuerpo, sin etapa y sin promesas`, () => {
      expect(m.analysis.lengthLimitTitle).toBeTruthy();
      const cuerpo = m.analysis.lengthLimitBody;
      expect(cuerpo).toBeTruthy();
      for (const prohibido of ['judge', 'rerank', 'juez', 'no costó', 'cost no', 'vuelve a', 'again']) expect(cuerpo.toLowerCase()).not.toContain(prohibido);
    });
  }
  it('el cuerpo en castellano es el aviso del resumen del servidor, palabra por palabra', () => {
    const es = JSON.parse(readFileSync('messages/es.json', 'utf8')) as { analysis: Record<string, string> };
    const servidor = readFileSync('lib/analysis/limite-de-longitud.ts', 'utf8');
    const aviso = servidor.slice(servidor.indexOf('export const AVISO_DEL_LIMITE')).match(/'([^']*)' \+\s*'([^']*)'/);
    expect(aviso).not.toBeNull();
    expect(es.analysis.lengthLimitBody).toBe(aviso![1] + aviso![2]);
  });
});
