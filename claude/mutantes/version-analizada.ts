import type { Definicion } from '../herramientas/mutar';

// 23/12/2026: ¿es la versión que se analizó? node claude/herramientas/mutar-cli.mts claude/mutantes/version-analizada.ts
export const definicion: Definicion = {
  fichero: 'lib/documents/version-analizada.ts',
  arnes: 'lib/documents/version-analizada',
  proyecto: 'suite',
  tests: 20,
  mutantes: [
    { nombre: 'siempre es la misma', ancla: 'huellaDelTexto(fullText) === huellaDelAnalizado', cambio: 'true' },
    { nombre: 'nunca es la misma (ninguna limpia se activaría)', ancla: 'huellaDelTexto(fullText) === huellaDelAnalizado', cambio: 'false' },
    { nombre: 'sin texto guardado se da por buena', ancla: '!!fullText && huellaDelTexto(fullText)', cambio: '!fullText || huellaDelTexto(fullText)' },
    { nombre: 'sólo con el texto vacío no se comprueba', ancla: '!!fullText && huellaDelTexto(fullText)', cambio: "huellaDelTexto(fullText ?? '')" },
    { nombre: 'tienen que ser otras las dos lecturas', ancla: 'lecturas.some(', cambio: 'lecturas.every(' },
    { nombre: 'una lectura vacía cuenta como otra versión', ancla: 'v !== null && !esLaVersionAnalizada(v.fullText, huellaDelAnalizado)', cambio: 'v === null || !esLaVersionAnalizada(v.fullText, huellaDelAnalizado)' },
  ],
};
