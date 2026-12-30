import type { Definicion } from '../herramientas/mutar';

// 30/12/2026: el acceso a la bandeja. node claude/herramientas/mutar-cli.mts claude/mutantes/texto-del-acceso-a-la-bandeja.ts
export const definicion: Definicion = {
  fichero: 'components/texto-del-acceso-a-la-bandeja.ts',
  arnes: 'components/texto-del-acceso-a-la-bandeja',
  proyecto: 'suite',
  tests: 11,
  mutantes: [
    { nombre: 'un documento cuenta dos veces', ancla: 'd.version_en_espera !== true && ', cambio: '' },
    { nombre: 'las versiones nuevas no cuentan', ancla: 'd.version_en_espera === true', cambio: 'false' },
    { nombre: 'sin plural', ancla: "v === 1 ? '1 versión nueva' : `${v} versiones nuevas`", cambio: '`${v} versión nueva`' },
    { nombre: 'los analizados cuentan como sin analizar', ancla: " && d.analysis_status !== 'analizado'", cambio: '' },
    { nombre: 'con las dos cosas calla las versiones', ancla: 'return v > 0 ? `${s} sin analizar · ${versiones}` : `${s} sin analizar`', cambio: 'return `${s} sin analizar`' },
  ],
};
