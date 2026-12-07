import { CHUNK_SIZE } from '@/lib/chunking';
import type { StoredChunk } from '@/lib/read-chunks';

/**
 * LOS TROZOS DEL TEXTO DEL EDITOR, HECHOS EN EL MOMENTO (director, 07/12/2026, paso 2 de 3). Un rápido sobre texto
 * editado no tiene trozos guardados (describen el original) ni fichero (describe el original), y sin trozos del
 * analizado el juez no puede leer la pareja entera: sale `sin_fuente_comun` y lee 6.000 caracteres (`leerLaPareja`,
 * `judge.ts`). Con estos trozos la pareja se lee entera dentro de la ventana de 150.000.
 *
 * ⚠️ UNA PARTICIÓN, NO UN ÍNDICE, y por eso no es `chunkText` ni `chunkSegments`: aquéllos solapan 200 caracteres y
 * pegan el título de la sección delante de cada pedazo, y el juez leería texto repetido. Aquí cada trozo es un tramo
 * LITERAL y contiguo del texto (sin solapes, sin nada añadido), y uno detrás de otro lo cubren entero salvo el
 * espacio en blanco de los bordes. Así las citas, sus posiciones (`posicion-de-las-citas.ts`) y la puerta de citas
 * miden sobre el mismo texto que se analizó.
 *
 * TODO PROSA, aceptado por el director: el texto del editor no trae celdas, así que no se comparan celdas del
 * analizado. Respecto a hoy no se pierde nada: sin trozos tampoco se comparaban.
 *
 * DÓNDE CORTA: cada trozo llega a `CHUNK_SIZE` (1.200, el del índice, para que el contexto del verificador mida lo
 * mismo que con los trozos guardados) y se corta en el último salto de línea de la segunda mitad; si no hay, en el
 * último fin de frase; si no, en el último espacio; si no, a los 1.200. Lo que queda y no pasa de 1.200, entero.
 */
export function trozosDelTextoDelEditor(texto: string): StoredChunk[] {
  const tramos: string[] = [];
  let desde = 0;
  while (desde < texto.length) {
    if (texto.length - desde <= CHUNK_SIZE) { tramos.push(texto.slice(desde)); break; }
    const ventana = texto.slice(desde, desde + CHUNK_SIZE);
    const mitad = Math.floor(CHUNK_SIZE / 2);
    const salto = ventana.lastIndexOf('\n');
    const frase = ventana.lastIndexOf('. ');
    const espacio = ventana.lastIndexOf(' ');
    const corte = salto >= mitad ? salto + 1 : frase >= mitad ? frase + 2 : espacio > 0 ? espacio + 1 : CHUNK_SIZE;
    tramos.push(texto.slice(desde, desde + corte));
    desde += corte;
  }
  return tramos
    .map(t => t.trim())
    .filter(t => t.length > 0)
    .map((text, chunkIndex) => ({
      chunkIndex, chunkType: 'text', text, sheetName: null, tableId: null, rowIndex: null, cells: null, columnOrder: null,
    }));
}
