/**
 * LA FRASE DE LA COLA (commit 4b; frases del director, 20/12/2026; arquitecto, 21/12, 18:30; 22/12, 09:15 y 14:45).
 * Dice con cuántos de los documentos con indicios se ha comparado a fondo el texto, cuántos quedan y cuántos no se han
 * podido comparar. La usan el mensaje del portero (`puerta-de-la-cola.ts`), el aviso de cobertura y la fila de la
 * bandeja: se escribe aquí y en ningún otro sitio.
 *
 * LAS CIFRAS, DEL CAMPO `cola` DEL ANÁLISIS (`CampoDeLaCola`, `cola-de-parejas.ts`): N = `comparadas`, M = `conIndicios`
 * y X = `sinCandidato` (los que la búsqueda ya no trae y no se pueden comparar). Y, los que quedan por comparar, es
 * M − N − X, calculado en `quedanPorComparar` y sólo ahí: 4c lo pregunta para decidir si ofrece «Seguir comparando».
 *
 * PURA y sin importaciones de servidor: la importan la ruta y la pantalla.
 */
export interface CifrasDeLaCola {
  /** N */
  comparadas: number;
  /** M */
  conIndicios: number;
  /** X */
  sinCandidato: number;
}

/** Y = M − N − X, nunca negativo. */
export function quedanPorComparar(c: CifrasDeLaCola): number {
  return Math.max(0, c.conIndicios - c.comparadas - c.sinCandidato);
}

/**
 * La frase. `null` con M = 0: sin documentos con indicios no hay nada que decir, y el aviso sale como sin la cola
 * (arquitecto, 22/12, 14:45, punto 3.3). El singular, en todos los números (punto 3.2).
 */
export function fraseDeLaCola(c: CifrasDeLaCola): string | null {
  const m = c.conIndicios;
  if (m <= 0) return null;
  if (c.comparadas >= m) {
    return m === 1
      ? 'Comparado a fondo con el único documento con indicios.'
      : `Comparado a fondo con los ${m} documentos con indicios.`;
  }
  const y = quedanPorComparar(c);
  const x = c.sinCandidato;
  return [
    `Comparado a fondo con ${c.comparadas} de ${m} ${m === 1 ? 'documento' : 'documentos'} con indicios.`,
    ...(y > 0 ? [y === 1 ? 'Queda 1.' : `Quedan ${y}.`] : []),
    ...(x > 0 ? [x === 1 ? '1 no se ha podido comparar.' : `${x} no se han podido comparar.`] : []),
  ].join(' ');
}

/** 4c (arquitecto, 22/12/2026, 22:30): el texto no es el del último análisis. La dicen el servidor (409) y la ventana de mejora. */
export const FRASE_DEL_TEXTO_CAMBIADO = 'El texto ha cambiado desde el último análisis: al reanalizar, la comparación empieza de nuevo.';

/** 4c (arquitecto, 23/12/2026, 08:20): SÓLO al seguir comparando; en los demás casos, el mensaje de `lib/subida/referencia.ts`. */
export const FRASE_DEL_FICHERO_CADUCADO = 'El fichero subido ha caducado. Vuelve a subirlo: lo ya comparado no se pierde.';

const entero = (v: unknown): number | null => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : null);

/**
 * Las cifras de un análisis GUARDADO (el jsonb `analysis`), o `null` si no lleva la cola o la lleva mal formada. Las
 * tres nacieron juntas en el campo (`CampoDeLaCola`), así que falta una sólo en un campo roto: entonces no hay frase.
 */
export function cifrasDeLaCola(analysis: unknown): CifrasDeLaCola | null {
  if (!analysis || typeof analysis !== 'object') return null;
  const cola = (analysis as { cola?: unknown }).cola;
  if (!cola) return null;   // si no es un objeto, sus tres cifras salen null abajo
  const c = cola as Record<string, unknown>;
  const comparadas = entero(c.comparadas);
  const conIndicios = entero(c.conIndicios);
  const sinCandidato = entero(c.sinCandidato);
  if (comparadas === null || conIndicios === null || sinCandidato === null) return null;
  return { comparadas, conIndicios, sinCandidato };
}
