import type { Definicion } from '../herramientas/mutar';

// 23/12/2026: la activación compara antes de tocar nada. node claude/herramientas/mutar-cli.mts claude/mutantes/version-en-la-activacion.ts
export const definicion: Definicion = {
  fichero: 'lib/document-swap.ts',
  arnes: 'lib/documents/version-analizada',
  proyecto: 'suite',
  tests: 18,
  mutantes: [
    { nombre: 'no compara', ancla: 'if (huellaDelAnalizado !== undefined && !esLaVersionAnalizada(staged.full_text, huellaDelAnalizado)) {', cambio: 'if (false) {' },
    { nombre: 'compara y sigue', ancla: '    result.otraVersion = true;\n    return result;\n', cambio: '    result.otraVersion = true;\n' },
  ],
};
