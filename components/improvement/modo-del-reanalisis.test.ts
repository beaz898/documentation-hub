import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cuerpoDelModo } from './modo-del-reanalisis';

/**
 * LOS DOS REANÁLISIS DE «MEJORAR CON IA» (director, 07/12/2026, paso 5 de 5). Lo que separa sus cuerpos, y el
 * cableado del hook y de los botones (se lee el código: los componentes no se montan aquí).
 */
const DOC = 'aaaaaaaa-0000-0000-0000-000000000000';

describe('cuerpoDelModo', () => {
  it('el exhaustivo, como estaba: sólo exhaustive: true, sin el sujeto nuevo aunque haya documento', () => {
    expect(cuerpoDelModo('exhaustivo', DOC)).toEqual({ exhaustive: true });
    expect(cuerpoDelModo('exhaustivo', undefined)).toEqual({ exhaustive: true });
  });

  it('el rápido desde la bandeja: con el documento de los descartes', () => {
    expect(cuerpoDelModo('rapido', DOC)).toEqual({ exhaustive: false, documentoDeLosDescartes: DOC });
  });

  it('seguir comparando (4c-2): un rápido con la marca y la huella del último análisis, y nada más', () => {
    expect(cuerpoDelModo('seguir', undefined, 'h1')).toEqual({ exhaustive: false, seguirComparando: true, huellaDelAnalizado: 'h1' });
    expect(cuerpoDelModo('seguir', undefined, null)).toEqual({ exhaustive: false, seguirComparando: true });
  });

  it('los otros dos modos no llevan la marca ni la huella, aunque la haya', () => {
    expect(cuerpoDelModo('rapido', undefined, 'h1')).toEqual({ exhaustive: false });
    expect(cuerpoDelModo('exhaustivo', DOC, 'h1')).toEqual({ exhaustive: true });
  });

  it('el rápido desde el chat (sin documento): sin el campo', () => {
    expect(cuerpoDelModo('rapido', undefined)).toEqual({ exhaustive: false });
  });
});

describe('el cableado', () => {
  const hook = readFileSync('components/improvement/useCrossDocAnalysis.ts', 'utf8');
  const botones = readFileSync('components/improvement/ReanalyzeButtons.tsx', 'utf8');

  it('el hook manda el cuerpo del modo, ya no un exhaustive fijo, sobre el texto del editor', () => {
    expect(hook).toContain('const cuerpo = cuerpoDelModo(modo, reviewedDocumentId, huellaDelAnalizado);');
    expect(hook).toContain('...cuerpo,');
    expect(hook).not.toMatch(/exhaustive: true/);
    expect(hook).toContain('text: currentText,');
  });

  it('la respuesta del rápido (síncrona) lee guardado del sobre para el aviso', () => {
    const rama = hook.slice(hook.indexOf('} else {\n          // Respuesta síncrona'), hook.indexOf('setReanalyzePhase(null);\n\n'));
    expect(rama).toContain('setNoGuardado(!guardadoDeJob(crossData?.guardado));');
  });

  it('dos botones del corpus: el rápido y el exhaustivo, cada uno con su modo, y los dos precios a la vista', () => {
    expect(botones).toContain("onClick={() => onReanalyzeAll('rapido')}");
    expect(botones).toContain("onClick={() => onReanalyzeAll('exhaustivo')}");
    expect(botones).toContain("sufijoDeCoste('/api/analyze-v2')");
    expect(botones).toContain("sufijoDeCoste('/api/analyze-v2:exhaustive')");
    expect(botones.indexOf("onReanalyzeAll('rapido')")).toBeLessThan(botones.indexOf("onReanalyzeAll('exhaustivo')"));
  });

  it('los textos nuevos están en los dos idiomas', () => {
    for (const idioma of ['es', 'en']) {
      const m = JSON.parse(readFileSync(`messages/${idioma}.json`, 'utf8')) as { analysis: Record<string, string> };
      expect(m.analysis.reanalyzeQuick, idioma).toBeTruthy();
      expect(m.analysis.reanalyzeQuickTitle, idioma).toBeTruthy();
    }
  });
});
