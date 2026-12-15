import type { Definicion } from '../herramientas/mutar';

// a) del 15/12/2026: la regla entre dos ids por todas sus tarjetas, en el reparto.
// node claude/herramientas/mutar-cli.mts claude/mutantes/regla-por-todas.ts
// Las piezas (la ambigua), en regla-por-todas-piezas.ts; d) y las tarjetas de dentro, en regla-por-todas-dentro.ts.
export const definicion: Definicion = {
  fichero: 'lib/analysis/repartir-en-la-puerta.ts',
  arnes: 'lib/analysis/regla-por-todas.test.ts',
  proyecto: 'suite',
  tests: 10,
  mutantes: [
    { nombre: 'entre dos ids, sólo la que se enseña (la regla de a′)', ancla: "variante: variante && !cerrado && (!dosIds || porTodas(x, y))", cambio: 'variante: variante && !cerrado' },
    { nombre: 'sin las de dentro', ancla: "...(m.conocido !== undefined ? prepa.bloques[m.conocido].dentro : [])]", cambio: ']' },
    { nombre: 'sin mirar el candidato de las de dentro', ancla: 'a.d.existingDocumentId === b.d.existingDocumentId && esVariante', cambio: 'esVariante' },
    { nombre: 'la ambigua no mira D2', ancla: '        const cerrado = yaCerrado || (sinMirarD2 && d2(x, y));', cambio: '        const cerrado = yaCerrado;' },
    { nombre: 'la ambigua no se cuenta', ancla: '      r.cuentas.varianteAmbigua += piezas.ambiguas;', cambio: '      r.cuentas.varianteAmbigua += 0;' },
  ],
};
