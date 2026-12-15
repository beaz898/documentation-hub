import type { Definicion } from '../herramientas/mutar';

// a) y d) del 15/12/2026: lo que un id lleva dentro, en toda la ventana.
// node claude/herramientas/mutar-cli.mts claude/mutantes/regla-por-todas-dentro.ts
export const definicion: Definicion = {
  fichero: 'lib/analysis/tarjetas-de-dentro.ts',
  arnes: 'lib/analysis/regla-por-todas.test.ts',
  proyecto: 'suite',
  tests: 10,
  mutantes: [
    { nombre: 'd) ningún absorbido por la variante en la ventana', ancla: "j.regla === 'variante' && !enseñados.has(j.id)", cambio: "j.regla === 'nunca' && !enseñados.has(j.id)" },
    { nombre: 'dentro, sin los juntados', ancla: '      for (const j of Array.isArray(h.juntados) ? h.juntados : []) if (j && j.tarjeta) poner(h.id, j.tarjeta);\n', cambio: '\n' },
    { nombre: 'dentro, sin las absorbidas', ancla: '      for (const a of Array.isArray(h.absorbidas) ? h.absorbidas : []) if (a && a.tarjeta) poner(h.id, a.tarjeta);\n', cambio: '\n' },
    { nombre: 'dentro, sólo la pasada más reciente', ancla: '  for (const pasada of memoria) {\n    for (const d of pasada.discrepancias) {\n      const h = d.hallazgo;\n      if (!h || typeof h.id !== \'string\') continue;',
      cambio: '  for (const pasada of memoria.slice(0, 1)) {\n    for (const d of pasada.discrepancias) {\n      const h = d.hallazgo;\n      if (!h || typeof h.id !== \'string\') continue;' },
  ],
};
