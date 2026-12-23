import type { Definicion } from '../herramientas/mutar';

// 4c-1 (23/12/2026): la comprobación de «Seguir comparando». node claude/herramientas/mutar-cli.mts claude/mutantes/seguir-comparando.ts
export const definicion: Definicion = {
  fichero: 'lib/analysis/seguir-comparando.ts',
  arnes: 'lib/analysis/seguir-comparando',
  proyecto: 'suite',
  tests: 18,
  mutantes: [
    { nombre: 'cualquier marca vale', ancla: 'p.seguirComparando === true &&', cambio: '!!p.seguirComparando &&' },
    { nombre: 'el exhaustivo también sigue', ancla: ' && p.exhaustive !== true;', cambio: ';' },
    { nombre: 'sin la marca también se rechaza', ancla: 'if (!p.sigue || typeof', cambio: 'if (typeof' },
    { nombre: 'el texto vacío se comprueba', ancla: " !== 'string' || !p.texto) return false;", cambio: " !== 'string') return false;" },
    { nombre: 'sin huella se sigue (falla abierto)', ancla: 'return p.huella !== huellaDelTexto(p.texto);', cambio: 'return !!p.huella && p.huella !== huellaDelTexto(p.texto);' },
    { nombre: 'nunca ha cambiado', ancla: 'return p.huella !== huellaDelTexto(p.texto);', cambio: 'return false;' },
    { nombre: 'la frase nueva sale también sin la marca', ancla: "return p.sigue && p.motivo === 'caducada'", cambio: "return p.motivo === 'caducada'" },
    { nombre: 'la frase nueva sale con cualquier motivo', ancla: "p.sigue && p.motivo === 'caducada' ?", cambio: 'p.sigue ?' },
    { nombre: 'la fila gasta cuota', ancla: 'success: false, creditsConsumed: 0', cambio: 'success: true, creditsConsumed: 0' },
    { nombre: 'otro nombre de contador', ancla: "'cola.seguir_texto_cambiado'", cambio: "'cola.texto_cambiado'" },
  ],
};
