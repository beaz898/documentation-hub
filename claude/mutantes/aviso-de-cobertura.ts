import type { Definicion } from '../herramientas/mutar';

// 4b (22/12/2026): la frase del aviso de cobertura. node claude/herramientas/mutar-cli.mts claude/mutantes/aviso-de-cobertura.ts
export const definicion: Definicion = {
  fichero: 'components/texto-del-aviso-de-cobertura.ts',
  arnes: 'components/texto-del-aviso-de-cobertura',
  proyecto: 'suite',
  tests: 3,
  mutantes: [
    { nombre: 'la cola no sustituye', ancla: '  if (deLaCola !== null) return deLaCola;\n', cambio: '' },
    { nombre: 'la del rerank delante', ancla: '  if (deLaCola !== null) return deLaCola;\n  const frase = resumirCobertura(cobertura);\n  return frase !== null ? textoDeCobertura(frase) : null;', cambio: '  const frase = resumirCobertura(cobertura);\n  if (frase !== null) return textoDeCobertura(frase);\n  return deLaCola;' },
    { nombre: 'con M = 0 no hay la de siempre', ancla: '  if (deLaCola !== null) return deLaCola;', cambio: '  if (cola) return deLaCola;' },
    { nombre: 'sin cola, nada', ancla: '  return frase !== null ? textoDeCobertura(frase) : null;', cambio: '  return null;' },
  ],
};
