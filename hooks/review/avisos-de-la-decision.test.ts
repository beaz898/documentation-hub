import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { mensajeDeActivadaAMano, mensajeDeDescartada } from './avisos-de-la-decision';

const leer = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const pagina = leer('app/(authenticated)/settings/review/page.tsx');
/** El cuerpo de una función de la página, hasta la siguiente. */
const cuerpo = (nombre: string): string => {
  const i = pagina.indexOf(`  const ${nombre} = `);
  expect(i, nombre).toBeGreaterThan(-1);
  return pagina.slice(i, pagina.indexOf('\n  };\n', i));
};

describe('la bandeja dice lo que ha pasado (se lee el código)', () => {
  it('los textos', () => {
    expect(mensajeDeActivadaAMano('A')).toBe('La versión nueva de «A» se ha activado. El chat ya responde con ella.');
    expect(mensajeDeDescartada('A')).toBe('La versión nueva de «A» se ha descartado. El chat sigue respondiendo con la anterior.');
  });
  it.each([
    ['handleApproveStaged', 'setActivada(mensajeDeActivadaAMano(reviewDoc.name));'],
    ['handleDiscardStaged', 'setActivada(mensajeDeDescartada(reviewDoc.name));'],
  ])('%s lo dice, y sólo después de saber que ha ido bien', (nombre, aviso) => {
    const c = cuerpo(nombre);
    expect(c.indexOf(aviso)).toBeGreaterThan(c.indexOf('throw await errorDeLaDecision(res);'));
    expect(c.indexOf(aviso)).toBeLessThan(c.indexOf('} catch (err) {'));
  });
  it('limpiarAvisos los borra todos', () => {
    const c = cuerpo('limpiarAvisos');
    for (const x of ['setActionError(null);', 'setActivada(null);', 'clearSummary();', 'limpiarResumenIndexado();']) expect(c).toContain(x);
  });
  it.each([
    ['handleSeguir', 'await seguirEnLaBandeja('], ['handleApproveStaged', 'await fetch('], ['handleDiscardStaged', 'await fetch('],
    ['handleMarkAnalyzed', 'await fetch('], ['handleRemoveDocument', 'await fetch('],
    ['runAnalysis', 'await analyze('], ['handleIndexar', 'await indexar('],
  ])('%s los borra antes de empezar', (nombre, empieza) => {
    const c = cuerpo(nombre);
    expect(c.indexOf('limpiarAvisos();')).toBeGreaterThan(-1);
    expect(c.indexOf('limpiarAvisos();')).toBeLessThan(c.indexOf(empieza));
  });
  it('el acceso a la bandeja no depende de que haya algo sin analizar', () => {
    const barra = leer('components/DocumentsSidebar.tsx');
    expect(barra.split('href="/settings/review"').length - 1).toBe(1);
    expect(barra).not.toContain('{pendingReviewCount > 0 && (');
    expect(barra).toContain("t('reviewTray')");
    for (const [idioma, texto] of [['es', 'Bandeja de revisión'], ['en', 'Review tray']]) {
      expect((JSON.parse(leer(`messages/${idioma}.json`)) as { sidebar: Record<string, string> }).sidebar.reviewTray).toBe(texto);
    }
  });
});
