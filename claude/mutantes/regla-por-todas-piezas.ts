import type { Definicion } from '../herramientas/mutar';

// a) del 15/12/2026: las piezas sin cadena. node claude/herramientas/mutar-cli.mts claude/mutantes/regla-por-todas-piezas.ts
// El arnés es la batería de la variante: sus pruebas de las piezas y las del encendido.
export const definicion: Definicion = {
  fichero: 'lib/analysis/variante-por-regla.ts',
  arnes: 'lib/analysis/regla-por-todas.test.ts lib/analysis/variante-por-regla.test.ts lib/analysis/absorbidas.test.ts',
  proyecto: 'suite',
  tests: 32,
  mutantes: [
    { nombre: 'ninguna es ambigua (vuelve la cadena)', ancla: 'n.slice(x + 1).some(b => !directo.has(de(a, b)))', cambio: 'n.slice(x + 1).some(b => false && !!b)' },
    { nombre: 'la ambigua se junta igual', ancla: ' || ambiguas.has(a) || ambiguas.has(b)) continue;', cambio: ') continue;' },
    { nombre: 'la cabeza, la más corta', ancla: '    if (c === undefined || largo(k) > largo(c)) cabeza.set(r, k);', cambio: '    if (c === undefined || largo(k) < largo(c)) cabeza.set(r, k);' },
    { nombre: 'contiene: basta un lado', ancla: '  return dentroDe(estrecha.analizado, ancha.analizado) && dentroDe(estrecha.candidato, ancha.candidato);', cambio: '  return dentroDe(estrecha.analizado, ancha.analizado) || dentroDe(estrecha.candidato, ancha.candidato);' },
    { nombre: 'contiene: la misma cuenta', ancla: '  if (laMisma(ancha.analizado, estrecha.analizado) && laMisma(ancha.candidato, estrecha.candidato)) return false;\n', cambio: '\n' },
  ],
};
