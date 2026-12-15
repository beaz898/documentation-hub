import type { Definicion } from '../herramientas/mutar';

// e) del 15/12/2026: los mutantes del módulo de las absorbidas. node claude/herramientas/mutar-cli.mts claude/mutantes/absorbidas.ts
// Los de la decisión y los de deshacer, en absorbidas-decision.ts y absorbidas-deshacer.ts.
export const definicion: Definicion = {
  fichero: 'lib/analysis/absorbidas.ts',
  arnes: 'lib/analysis/absorbidas.test.ts',
  proyecto: 'suite',
  tests: 11,
  mutantes: [
    { nombre: 'el tope, uno más', ancla: 'export const TOPE_DE_ABSORBIDAS = 16;', cambio: 'export const TOPE_DE_ABSORBIDAS = 17;' },
    { nombre: 'la misma huella entra dos veces', ancla: '  if (lista.some(a => a.huella === huella)) return;\n', cambio: '\n' },
    { nombre: 'la tarjeta se guarda con su identidad', ancla: '  lista.push({ huella, cuando, tarjeta, ', cambio: '  lista.push({ huella, cuando, tarjeta: d, ' },
    { nombre: 'sin la marca de la variante', ancla: "...(porVariante ? { regla: 'variante' as const } : {})", cambio: '...{}' },
    { nombre: 'la que se enseña se queda dentro de sí misma', ancla: '  const sin = lista.filter(a => a.huella !== ensenada.huella);', cambio: '  const sin = [...lista];' },
    { nombre: 'el tope quita las nuevas', ancla: '  const quedan = sin.slice(sobran);', cambio: '  const quedan = sin.slice(0, sin.length - sobran);' },
    { nombre: 'el recorte no se cuenta', ancla: '  c.absorbidasRecortadas += sobran;', cambio: '  c.absorbidasRecortadas += 0;' },
    { nombre: 'las más anchas, al revés', ancla: 'contiene(lados(a.tarjeta, posicion(a.tarjeta)), la)', cambio: 'contiene(la, lados(a.tarjeta, posicion(a.tarjeta)))' },
    { nombre: 'dos ids con la misma, dos veces', ancla: '  return todas.filter((a, i) => todas.findIndex(b => b.huella === a.huella) === i);', cambio: '  return todas;' },
    { nombre: 'las de los ids de la línea no se arrastran', ancla: '  const todas = marcas.flatMap(h => (Array.isArray(h.absorbidas) ?', cambio: '  const todas = marcas.flatMap(h => (false ?' },
  ],
};
