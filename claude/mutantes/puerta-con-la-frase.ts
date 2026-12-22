import type { Definicion } from '../herramientas/mutar';

// 4b (22/12/2026): el portero con la frase de la cola. node claude/herramientas/mutar-cli.mts claude/mutantes/puerta-con-la-frase.ts
export const definicion: Definicion = {
  fichero: 'lib/analysis/puerta-de-la-cola.ts',
  arnes: 'lib/analysis/puerta-de-la-cola',
  proyecto: 'suite',
  tests: 28,
  mutantes: [
    { nombre: 'el portero con hallazgos no dice la frase', ancla: '? conLaFrase(MENSAJE_POR_HALLAZGOS, e.cola) :', cambio: '? MENSAJE_POR_HALLAZGOS :' },
    { nombre: 'el portero con pendientes no dice «Revísala»', ancla: ", e.cola, 'Revísala en la bandeja.') };", cambio: ', e.cola) };' },
    { nombre: 'la frase va delante', ancla: '[antes, fraseDeLaCola(c), despues]', cambio: '[fraseDeLaCola(c), antes, despues]' },
    { nombre: 'los huecos vacíos no se quitan', ancla: '.filter(t => t).join', cambio: '.join' },
    { nombre: 'la cola en null cuenta como cola', ancla: '  return !!a.cola && a.cola.comparadas', cambio: '  return a.cola !== undefined && a.cola!.comparadas' },
  ],
};
