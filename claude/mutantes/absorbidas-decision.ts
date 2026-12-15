import type { Definicion } from '../herramientas/mutar';

// e) del 15/12/2026: las absorbidas en la decisión. node claude/herramientas/mutar-cli.mts claude/mutantes/absorbidas-decision.ts
export const definicion: Definicion = {
  fichero: 'lib/analysis/identidad-con-arbitro.ts',
  arnes: 'lib/analysis/absorbidas.test.ts',
  proyecto: 'suite',
  tests: 11,
  mutantes: [
    { nombre: 'con un id, la sin id no se guarda', ancla: '        absorber(absorbidas, u.d, u.huella, ahora, porVariante);\n', cambio: '\n' },
    { nombre: 'con un id, todas como del árbitro', ancla: '        absorber(absorbidas, u.d, u.huella, ahora, porVariante);', cambio: '        absorber(absorbidas, u.d, u.huella, ahora, false);' },
    { nombre: 'un id nuevo no guarda las demás', ancla: ' absorber(absorbidas, u.d, u.huella, ahora, buscarV(u.clave) === buscarV(enseña.clave)); }', cambio: ' }' },
    { nombre: 'no se escriben en la línea', ancla: '      ...(lasAbsorbidas.length > 0 ? { absorbidas: lasAbsorbidas } : {}),\n', cambio: '\n' },
    { nombre: 'la que se enseña es la absorbida', ancla: '      ensenada = { huella: h0, d: linea.d, p: linea.posicion };', cambio: '      ensenada = { huella: h0, d: desconocidos[0]?.d ?? linea.d, p: desconocidos[0]?.p ?? linea.posicion };' },
  ],
};
