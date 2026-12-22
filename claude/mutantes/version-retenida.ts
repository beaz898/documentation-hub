import type { Definicion } from '../herramientas/mutar';

// 4b (22/12/2026): la fila de una versión retenida. node claude/herramientas/mutar-cli.mts claude/mutantes/version-retenida.ts
export const definicion: Definicion = {
  fichero: 'components/review/texto-de-la-version-retenida.ts',
  arnes: 'components/review/texto-de-la-version-retenida',
  proyecto: 'suite',
  tests: 15,
  mutantes: [
    { nombre: 'sin activar aunque haya hallazgos', ancla: 'if (frase && partes.length === 0 && ', cambio: 'if (frase && ' },
    { nombre: 'sin activar aunque la recomendación retenga', ancla: " && a.recommendation === 'INDEXAR') return", cambio: ') return' },
    { nombre: 'la frase con N = M', ancla: 'a.cola && colaPendiente({ cola: a.cola }) ? fraseDeLaCola', cambio: 'a.cola ? fraseDeLaCola' },
    { nombre: 'con hallazgos, sin la frase', ancla: "${frase ? ` · ${frase}` : ''}", cambio: '' },
    { nombre: 'problemas no manda', ancla: 'const n = c.problems ?? c.contradictions;', cambio: 'const n = c.contradictions;' },
    { nombre: 'el duplicado no cuenta', ancla: "  if (c.duplicates > 0) partes.push(", cambio: "  if (c.duplicates > 99) partes.push(" },
    { nombre: 'el solapamiento no cuenta', ancla: "  if (c.overlaps > 0) partes.push(", cambio: "  if (c.overlaps > 99) partes.push(" },
    { nombre: 'sin tilde', ancla: "'contradicción' :", cambio: "'contradiccion' :" },
    { nombre: 'el singular en plural', ancla: "n === 1 ? 'contradicción'", cambio: "n === 0 ? 'contradicción'" },
    { nombre: 'el estilo cuenta', ancla: '  return partes;\n', cambio: "  if (c.styleProblems > 0) partes.push('estilo');\n  return [...partes];\n" },
  ],
};
