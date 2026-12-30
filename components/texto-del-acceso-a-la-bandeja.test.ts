import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { textoDelAccesoALaBandeja } from './texto-del-acceso-a-la-bandeja';

const limpio = { analysis_status: 'analizado', version_en_espera: false };
const nueva = { analysis_status: 'analizado', version_en_espera: true };
const pendiente = { analysis_status: 'pendiente', version_en_espera: false };

describe('el texto del acceso a la bandeja', () => {
  it.each([
    ['nada pendiente', [limpio], null],
    ['sin documentos', [], null],
    ['una versión nueva', [limpio, nueva], '1 versión nueva por revisar'],
    ['dos versiones nuevas', [nueva, { ...nueva }], '2 versiones nuevas por revisar'],
    ['sólo sin analizar', [pendiente, { ...pendiente }], '2 sin analizar'],
    ['las dos cosas', [pendiente, { ...pendiente }, { ...pendiente }, nueva], '3 sin analizar · 1 versión nueva'],
    ['las dos cosas, en plural', [pendiente, nueva, { ...nueva }], '1 sin analizar · 2 versiones nuevas'],
    ['un documento con las dos cosas cuenta una vez', [{ analysis_status: 'pendiente', version_en_espera: true }], '1 versión nueva por revisar'],
    ['el servidor no pudo leer las versiones', [{ analysis_status: 'analizado' }], null],
    ['un documento sin estado no cuenta', [{}], null],
  ])('%s', (_n, documentos, texto) => {
    expect(textoDelAccesoALaBandeja(documentos)).toBe(texto);
  });
  it('la barra lo usa para el texto y para el color, y si no hay nada pone el nombre (se lee el código)', () => {
    const barra = readFileSync('components/DocumentsSidebar.tsx', 'utf8');
    expect(barra).toContain('const avisoDeLaBandeja = textoDelAccesoALaBandeja(documents);');
    expect(barra).toContain("{avisoDeLaBandeja ?? t('reviewTray')}");
    expect(barra).toContain("background: avisoDeLaBandeja ? '#fef3c7'");
    expect(barra).toContain("color: avisoDeLaBandeja ? '#92400e'");
    expect(barra).not.toContain('pendingReviewCount');
  });
});
