import type { Definicion } from '../herramientas/mutar';

// 23/12/2026: la puerta con otra versión en espera. node claude/herramientas/mutar-cli.mts claude/mutantes/puerta-con-otra-version.ts
export const definicion: Definicion = {
  fichero: 'lib/analysis/puerta-de-la-cola.ts',
  arnes: 'lib/analysis/puerta-de-la-cola',
  proyecto: 'suite',
  tests: 30,
  mutantes: [
    { nombre: 'la otra versión no frena', ancla: 'const cambiada = enEspera && e.otraVersion;', cambio: 'const cambiada = false;' },
    { nombre: 'frena siempre (ninguna limpia se activaría)', ancla: 'const cambiada = enEspera && e.otraVersion;', cambio: 'const cambiada = enEspera;' },
    { nombre: 'frena también sin versión en espera', ancla: 'const cambiada = enEspera && e.otraVersion;', cambio: 'const cambiada = e.otraVersion;' },
    { nombre: 'no se marca, y el análisis se ataría a la nueva', ancla: 'mensaje: MENSAJE_DE_OTRA_VERSION, otraVersion: true }', cambio: 'mensaje: MENSAJE_DE_OTRA_VERSION }' },
    { nombre: 'no se cuenta', ancla: "'portero.version_cambiada': cambiada ? 1 : 0", cambio: "'portero.version_cambiada': 0" },
    { nombre: 'sin cola no se cuenta', ancla: 'e.cola === undefined ? deLaVersion : {', cambio: 'e.cola === undefined ? {} : {' },
    { nombre: 'con cola no se cuenta', ancla: '    ...deLaVersion,\n', cambio: '' },
    { nombre: 'también se le achaca a la cola', ancla: 'enEspera && !cambiada && pendiente', cambio: 'enEspera && pendiente' },
  ],
};
