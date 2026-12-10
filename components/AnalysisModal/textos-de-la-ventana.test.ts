import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { IntlMessageFormat } from 'intl-messageformat';

// El texto del rápido en la ventana (director, 10/12/2026, decisión 3), con su singular. Se formatea con la librería
// que usa next-intl por debajo (dependencia suya, no nuestra): lo que se prueba es el mensaje, no el componente.
const mensaje = (idioma: 'es' | 'en') =>
  (JSON.parse(readFileSync(`messages/${idioma}.json`, 'utf8')) as { analysis: Record<string, string> }).analysis.quickContradictionsDesc;
const formatear = (idioma: 'es' | 'en', count: number) => new IntlMessageFormat(mensaje(idioma), idioma).format({ count });

describe('quickContradictionsDesc', () => {
  it('es: singular y plural, el texto del director', () => {
    expect(formatear('es', 1)).toBe('Se ha detectado 1 problema de contradicción con otros documentos del corpus. No se ha verificado con doble comprobación.');
    expect(formatear('es', 10)).toBe('Se han detectado 10 problemas de contradicción con otros documentos del corpus. No se han verificado con doble comprobación.');
  });

  it('en: singular y plural', () => {
    expect(formatear('en', 1)).toBe('1 contradiction problem with other corpus documents was detected. It has not been verified with double-checking.');
    expect(formatear('en', 10)).toBe('10 contradiction problems with other corpus documents were detected. They have not been verified with double-checking.');
  });
});
