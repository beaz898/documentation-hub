import type { Definicion } from '../herramientas/mutar';

// e) del 15/12/2026: apagar con absorbidas. node claude/herramientas/mutar-cli.mts claude/mutantes/absorbidas-deshacer.ts
export const definicion: Definicion = {
  fichero: 'lib/analysis/deshacer-lo-juntado.ts',
  arnes: 'lib/analysis/absorbidas.test.ts',
  proyecto: 'suite',
  tests: 11,
  mutantes: [
    { nombre: 'sólo con juntados se mira la pasada', ancla: '  const conMarcas = (d: Contradiccion) => conJuntados(d) || conAbsorbidas(d);', cambio: '  const conMarcas = (d: Contradiccion) => conJuntados(d);' },
    { nombre: 'también se van los alias de la variante', ancla: ".filter(x => x && x.regla !== 'variante').map(x => x.huella)", cambio: '.filter(x => x).map(x => x.huella)' },
    { nombre: 'no se va ningún alias', ancla: '  const fuera = (a: string, i: number) => i > 0 && delArbitro.has(a);', cambio: '  const fuera = (a: string, i: number) => i < 0 && delArbitro.has(a);' },
    { nombre: 'el campo se queda', ancla: '      const { juntados: _j, distintos: _d, enunciado: _e, absorbidas: _a, ...resto } = h;', cambio: '      const { juntados: _j, distintos: _d, enunciado: _e, ...resto } = h;' },
  ],
};
