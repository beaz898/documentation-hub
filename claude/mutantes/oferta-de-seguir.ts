import type { Definicion } from '../herramientas/mutar';

// 4c-2 (23/12/2026): cuándo se ofrece «Seguir comparando». node claude/herramientas/mutar-cli.mts claude/mutantes/oferta-de-seguir.ts
export const definicion: Definicion = {
  fichero: 'lib/analysis/oferta-de-seguir.ts',
  arnes: 'lib/analysis/oferta-de-seguir',
  proyecto: 'suite',
  tests: 19,
  mutantes: [
    { nombre: 'se ofrece con la tanda vacía', ancla: 'return !!cola && quedanPorComparar(cola) > 0;', cambio: 'return !!cola && quedanPorComparar(cola) >= 0;' },
    { nombre: 'se ofrece mientras N < M, aunque sólo queden los X', ancla: 'return !!cola && quedanPorComparar(cola) > 0;', cambio: 'return !!cola && cola.comparadas < cola.conIndicios;' },
    { nombre: 'lo pendiente no pregunta si hay pendientes', ancla: 'if (!cola || !colaPendiente({ cola })) return null;', cambio: 'if (!cola) return null;' },
    { nombre: 'los X se cuentan como que quedan', ancla: "clave: 'uncomparableDocs', count", cambio: "clave: 'pendingDocs', count" },
    { nombre: 'desde la bandeja también', ancla: 'p.desdeLaBandeja || !p.cola', cambio: '!p.cola' },
    { nombre: 'con M = 0 también', ancla: ' || p.cola.conIndicios <= 0', cambio: '' },
    { nombre: 'el texto se compara recortado', ancla: 'p.textoActual !== p.textoAnalizado', cambio: 'p.textoActual.trim() !== p.textoAnalizado.trim()' },
    { nombre: 'sin huella también se ofrece', ancla: 'seOfreceSeguir(p.cola) && p.huella ?', cambio: 'seOfreceSeguir(p.cola) ?' },
  ],
};
