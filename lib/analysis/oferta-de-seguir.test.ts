import { readFileSync } from 'node:fs';
import { IntlMessageFormat } from 'intl-messageformat';
import { describe, expect, it } from 'vitest';
import { loPendiente, seguirEnLaMejora, seOfreceSeguir } from './oferta-de-seguir';

/** 4c-2 (arquitecto, 22/12/2026, 22:30): cuándo se ofrece «Seguir comparando» y qué se dice de lo pendiente. */
const cola = (comparadas: number, conIndicios: number, sinCandidato = 0) => ({ comparadas, conIndicios, sinCandidato });

describe('seOfreceSeguir', () => {
  it.each([
    [cola(5, 13), true],
    [cola(12, 13), true],
    [cola(13, 13), false],
    [cola(0, 0), false],
    [cola(11, 13, 2), false],   // sólo quedan los que no se pueden comparar: la tanda estaría vacía
    [cola(10, 13, 2), true],
    [null, false],
    [undefined, false],
  ])('%j → %s', (c, esperado) => { expect(seOfreceSeguir(c)).toBe(esperado); });
});

describe('loPendiente', () => {
  it('los que quedan; si no queda ninguno, los que no se han podido comparar; y si no, nada', () => {
    expect(loPendiente(cola(5, 13))).toEqual({ clave: 'pendingDocs', count: 8 });
    expect(loPendiente(cola(10, 13, 2))).toEqual({ clave: 'pendingDocs', count: 1 });
    expect(loPendiente(cola(11, 13, 2))).toEqual({ clave: 'uncomparableDocs', count: 2 });
    for (const c of [cola(13, 13), cola(0, 0), null, undefined]) expect(loPendiente(c)).toBeNull();
  });
});

describe('seguirEnLaMejora', () => {
  const con = (o: Partial<Parameters<typeof seguirEnLaMejora>[0]>) =>
    seguirEnLaMejora({ cola: cola(5, 13), huella: 'h', desdeLaBandeja: false, textoActual: 'abc', textoAnalizado: 'abc', ...o });
  it('el mismo texto y quedan: se ofrece', () => { expect(con({})).toBe('ofrecer'); });
  it('un carácter distinto: no, y se dice; también con todo comparado', () => {
    expect(con({ textoActual: 'abc ' })).toBe('texto_cambiado');
    expect(con({ textoActual: 'abd', cola: cola(13, 13) })).toBe('texto_cambiado');
  });
  it('nada más que comparar, o sin huella: ni botón ni frase', () => {
    expect(con({ cola: cola(13, 13) })).toBeNull();
    expect(con({ huella: null })).toBeNull();
  });
  it('desde la bandeja, sin cola o con M = 0: como hoy, también con el texto cambiado', () => {
    for (const o of [{ desdeLaBandeja: true }, { cola: null }, { cola: cola(0, 0) }]) {
      expect(con(o)).toBeNull();
      expect(con({ ...o, textoActual: 'otro' })).toBeNull();
    }
  });
});

describe('los textos de pantalla', () => {
  const textos = (idioma: string) => (JSON.parse(readFileSync(`messages/${idioma}.json`, 'utf8')) as { analysis: Record<string, string> }).analysis;
  const con = (idioma: string, clave: string, count: number) => new IntlMessageFormat(textos(idioma)[clave], idioma).format({ count });
  it('es, con su singular', () => {
    expect(con('es', 'pendingDocs', 1)).toBe('Queda 1 documento sin comparar.');
    expect(con('es', 'pendingDocs', 8)).toBe('Quedan 8 documentos sin comparar.');
    expect(con('es', 'uncomparableDocs', 1)).toBe('1 documento no se ha podido comparar.');
    expect(con('es', 'uncomparableDocs', 2)).toBe('2 documentos no se han podido comparar.');
    expect(textos('es').recommendationPending).toBe('Sin problemas en lo comparado hasta ahora.');
    expect(textos('es').keepComparing).toBe('Seguir comparando');
  });
  it('en, los cinco', () => {
    expect(con('en', 'pendingDocs', 1)).toBe('1 document not yet compared.');
    expect(con('en', 'uncomparableDocs', 2)).toBe('2 documents could not be compared.');
    for (const k of ['recommendationPending', 'keepComparing', 'keepComparingRunning']) expect(textos('en')[k], k).toBeTruthy();
  });
});

describe('el cableado de las dos ventanas (se lee el código)', () => {
  const leer = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  it('la de resultados: el botón sólo si se ofrece, la nota junto a «Añadir», e INDEXAR no se enseña con pendientes', () => {
    const v = leer('components/AnalysisModal.tsx');
    expect(v).toContain('onSeguir={seOfreceSeguir(cola) ? onSeguir : undefined}');
    expect(v).toContain('textoPendiente={textoPendiente}');
    expect(v).toContain("const sinTerminar = textoPendiente !== null && analysis.recommendation === 'INDEXAR';");
    expect(v).toContain('{!sinTerminar && (');
    expect(v).toContain("? (hasProblems ? textoPendiente : `${t('recommendationPending')} ${textoPendiente}`)");
    expect(leer('components/AnalysisModal/UploadActions.tsx')).toContain('{onSeguir && <BotonDeSeguir onClick={onSeguir} />}');
    expect(leer('app/(authenticated)/chat/page.tsx')).toContain('onSeguir={handleSeguirComparando}');
  });
  it('la bandeja no pasa el botón todavía (4c-3)', () => {
    expect(leer('app/(authenticated)/settings/review/page.tsx')).not.toContain('onSeguir');
  });
  it('la de mejora: el botón y la frase, según seguirEnLaMejora, con el texto y la huella del último análisis', () => {
    const panel = leer('components/improvement/ChatPanel.tsx');
    expect(panel).toContain("coletilla={seguir === 'texto_cambiado' ? FRASE_DEL_TEXTO_CAMBIADO : undefined}");
    expect(panel).toContain("accion={seguir === 'ofrecer' ? (");
    expect(panel).toContain("onClick={() => onReanalyzeAll('seguir')}");
    expect(panel).toContain('Boolean(colaDelAnalisis && colaDelAnalisis.conIndicios > 0)');
    const modal = leer('components/ImprovementModal.tsx');
    expect(modal).toContain('cola: colaDelAnalisis, huella: huellaDelAnalizado, desdeLaBandeja: !!reviewedDocumentId,\n              textoActual: text, textoAnalizado,');
    expect(modal).toContain("addAssistantMessage((modo === 'seguir' && result.mensaje) || t('reanalyzeFailed'));");
    const hook = leer('components/improvement/useCrossDocAnalysis.ts');
    expect(hook).toContain('setTextoAnalizado(currentText);\n        setHuellaDelAnalizado(analysis.huellaDelAnalizado ?? null);');
    expect(hook).toContain('[reviewedDocumentId, huellaDelAnalizado]');
  });
  it('el precio del botón se pregunta, no se escribe', () => {
    expect(leer('components/BotonDeSeguir.tsx')).toContain("`${t('keepComparing')} · ${sufijoDeCoste('/api/analyze-v2')}`");
  });
});
