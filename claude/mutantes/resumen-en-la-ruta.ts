import type { Definicion } from '../herramientas/mutar';

// 30/12/2026: el cableado del resumen en el rápido. node claude/herramientas/mutar-cli.mts claude/mutantes/resumen-en-la-ruta.ts
export const definicion: Definicion = {
  fichero: 'app/api/analyze-v2/route.ts',
  arnes: 'lib/analysis/resumen-de-los-hallazgos',
  proyecto: 'suite',
  tests: 54,
  mutantes: [
    { nombre: '«Información nueva», la de la síntesis', ancla: 'newInformation: resumen.analysis.newInformation,', cambio: 'newInformation: analysis.newInformation,' },
    { nombre: 'la recomendación, la de la síntesis', ancla: 'recommendation: resumen.analysis.recommendation,', cambio: 'recommendation: analysis.recommendation,' },
    { nombre: 'sin las listas marcadas', ancla: '      ...analysis,\n      discrepancies: marcado.discrepancies,\n', cambio: '      ...analysis,\n' },
  ],
};
