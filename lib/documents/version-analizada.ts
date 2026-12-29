import { huellaDelTexto } from '@/lib/analysis/comparaciones-de-parejas';

/**
 * ¿LA VERSIÓN EN ESPERA ES LA QUE SE ANALIZÓ? (arquitecto, 23/12/2026, 09:20, punto 3). Drive puede traer otra versión
 * mientras se analiza la anterior, y `document_staged` sólo guarda una: la nueva pisa a la que se estaba analizando. Sin
 * esta pregunta se activaba la que hubiera, sin que nadie la hubiera analizado.
 *
 * LAS DOS HUELLAS SON DE LA MISMA CLASE, y por eso coinciden cuando nada ha cambiado: `huellaDelTexto` sobre el mismo
 * texto. La bandeja recibe `document_staged.full_text` tal cual (`app/api/documents/[id]/text/route.ts`), lo manda como
 * `text`, y la ruta analiza ese `text` sin tocarlo. Aquí se vuelve a calcular del `full_text` guardado, en vez de leer
 * `content_hash`, para no depender de cómo lo calculó quien escribió la fila.
 *
 * «Es la misma» en el sentido de `generateContentHash`: no mira mayúsculas ni espacios de más. ⚠️ La sincronización, desde
 * el 29/12/2026, SÍ distingue las mayúsculas (`lib/drive/huellas-de-las-versiones.ts`): si mientras se analiza llega una
 * versión que sólo cambia en eso, aquí pasa por la misma.
 * Sin texto guardado no se puede afirmar que sea ella: no lo es (falla hacia no activar).
 */
export function esLaVersionAnalizada(fullText: string | null | undefined, huellaDelAnalizado: string): boolean {
  return !!fullText && huellaDelTexto(fullText) === huellaDelAnalizado;
}

/**
 * Lo que la ruta sabe de la versión en espera, leída antes del análisis y otra vez al cerrarlo. Basta con que una de las
 * dos no sea la analizada. Una lectura vacía al cerrar (la fila ya no está, o la lectura falló) no decide nada: la
 * activación la vuelve a leer y a comparar (`swapDocumentVectors`).
 */
export function haLlegadoOtraVersion(
  lecturas: ReadonlyArray<{ fullText: string | null } | null>,
  huellaDelAnalizado: string,
): boolean {
  return lecturas.some(v => v !== null && !esLaVersionAnalizada(v.fullText, huellaDelAnalizado));
}
