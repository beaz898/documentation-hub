import { quedanPorComparar, type CifrasDeLaCola } from './frase-de-la-cola';
import { colaPendiente } from './puerta-de-la-cola';

/**
 * CUÁNDO SE OFRECE «SEGUIR COMPARANDO», Y QUÉ SE DICE DE LO PENDIENTE (commit 4c-2; arquitecto, 22/12/2026, 22:30). Lo
 * preguntan las dos ventanas del chat. PURA y sin importaciones de servidor. Las cifras son siempre las del ÚLTIMO
 * análisis: M puede cambiar entre tandas. El servidor vuelve a comprobar el texto antes de cobrar (`seguir-comparando.ts`).
 */

/** Se ofrece sólo si la tanda siguiente no estaría vacía: los X que no se pueden comparar no cuentan. */
export function seOfreceSeguir(cola: CifrasDeLaCola | null | undefined): boolean {
  return !!cola && quedanPorComparar(cola) > 0;
}

export interface Pendiente {
  /** La clave del texto en `messages/*.json` (`analysis.*`). */
  clave: 'pendingDocs' | 'uncomparableDocs';
  count: number;
}

/** Lo que queda sin comparar: los Y; si no queda ninguno, los X que no se han podido comparar. `null`: nada pendiente. */
export function loPendiente(cola: CifrasDeLaCola | null | undefined): Pendiente | null {
  if (!cola || !colaPendiente({ cola })) return null;
  const y = quedanPorComparar(cola);
  return y > 0 ? { clave: 'pendingDocs', count: y } : { clave: 'uncomparableDocs', count: cola.sinCandidato };
}

export type SeguirEnLaMejora = 'ofrecer' | 'texto_cambiado' | null;

/**
 * La ventana de mejora. Sólo la abierta desde el chat: desde la bandeja no se ofrece (límite aceptado; arquitecto, 22/12).
 * Con el texto distinto, aunque sea en un carácter, del último analizado, la comparación empieza de nuevo y se dice. Sin
 * la huella del último análisis el servidor rechazaría la petición, y no se ofrece.
 */
export function seguirEnLaMejora(p: {
  cola: CifrasDeLaCola | null;
  huella: string | null;
  desdeLaBandeja: boolean;
  textoActual: string;
  textoAnalizado: string;
}): SeguirEnLaMejora {
  if (p.desdeLaBandeja || !p.cola || p.cola.conIndicios <= 0) return null;
  if (p.textoActual !== p.textoAnalizado) return 'texto_cambiado';
  return seOfreceSeguir(p.cola) && p.huella ? 'ofrecer' : null;
}
