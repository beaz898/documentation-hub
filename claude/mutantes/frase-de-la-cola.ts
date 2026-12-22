import type { Definicion } from '../herramientas/mutar';

// 4b (22/12/2026): la frase de la cola. node claude/herramientas/mutar-cli.mts claude/mutantes/frase-de-la-cola.ts
export const definicion: Definicion = {
  fichero: 'lib/analysis/frase-de-la-cola.ts',
  arnes: 'lib/analysis/frase-de-la-cola',
  proyecto: 'suite',
  tests: 20,
  mutantes: [
    { nombre: 'Y no descuenta X', ancla: 'c.conIndicios - c.comparadas - c.sinCandidato', cambio: 'c.conIndicios - c.comparadas' },
    { nombre: 'Y puede ser negativo', ancla: 'return Math.max(0, c.conIndicios - c.comparadas - c.sinCandidato);', cambio: 'return c.conIndicios - c.comparadas - c.sinCandidato;' },
    { nombre: 'con M = 0 hay frase', ancla: 'if (m <= 0) return null;', cambio: 'if (m < 0) return null;' },
    { nombre: 'N = M no se reconoce', ancla: 'if (c.comparadas >= m) {', cambio: 'if (c.comparadas > m) {' },
    { nombre: 'el único documento, en plural', ancla: '    return m === 1\n', cambio: '    return m === 0\n' },
    { nombre: 'M = 1 con «documentos»', ancla: "${m === 1 ? 'documento' : 'documentos'}", cambio: "${'documentos'}" },
    { nombre: '«Queda 1.» en plural', ancla: "[y === 1 ? 'Queda 1.' : `Quedan ${y}.`]", cambio: '[`Quedan ${y}.`]' },
    { nombre: 'quedan cero se dice', ancla: '...(y > 0 ? [', cambio: '...(y >= 0 ? [' },
    { nombre: 'X en plural con 1', ancla: "x === 1 ? '1 no se ha podido comparar.' : ", cambio: '' },
    { nombre: 'X a cero se dice', ancla: '...(x > 0 ? [', cambio: '...(x >= 0 ? [' },
    { nombre: 'un entero negativo vale', ancla: 'Number.isInteger(v) && v >= 0 ?', cambio: 'Number.isInteger(v) ?' },
    { nombre: 'un decimal vale', ancla: "typeof v === 'number' && Number.isInteger(v) && v >= 0", cambio: "typeof v === 'number' && v >= 0" },
    { nombre: 'sin X se lee 0', ancla: 'const sinCandidato = entero(c.sinCandidato);', cambio: 'const sinCandidato = c.sinCandidato === undefined ? 0 : entero(c.sinCandidato);' },
  ],
};
