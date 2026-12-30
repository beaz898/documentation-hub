import type { Definicion } from '../herramientas/mutar';

// 30/12/2026: qué documentos tienen una versión en espera. node claude/herramientas/mutar-cli.mts claude/mutantes/versiones-en-espera.ts
export const definicion: Definicion = {
  fichero: 'lib/documents/versiones-en-espera.ts',
  arnes: 'lib/documents/versiones-en-espera',
  proyecto: 'suite',
  tests: 7,
  mutantes: [
    { nombre: 'un fallo de lectura se lee como «ninguna»', ancla: '  return null;\n}', cambio: '  return new Set();\n}' },
    { nombre: 'el fallo no deja código', ancla: '  console.error(`[documents] codigo=VERSIONES_EN_ESPERA_SIN_LEER | org=${orgId}`, motivo);\n', cambio: '' },
    { nombre: 'todos dicen que sí', ancla: 'enEspera.has(d.id)', cambio: 'true' },
    { nombre: 'todos dicen que no', ancla: 'enEspera.has(d.id)', cambio: 'false' },
    { nombre: 'el error de la base se ignora', ancla: 'if (!error && data)', cambio: 'if (data)' },
  ],
};
