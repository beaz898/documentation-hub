import { normalize } from './normalize';
import { normalizarConPosiciones, type TextoNormalizado } from './coincidencia-de-cita';

/**
 * ¿DÓNDE ESTÁ ESTA CITA EN ESTE TEXTO? — paso 1 del plan de los descartes por tramo (director, 05/12/2026). SIN USO
 * TODAVÍA: la llamará el paso 2, que guarda la posición, y el 6, que reconoce un descarte por el solape de las citas.
 *
 * QUÉ TEXTO. El que se analiza EN ESE MOMENTO, no el `full_text` guardado: en el bucle de «Mejorar con IA» es el texto
 * del editor (`ImprovementModal.tsx:431` → `useCrossDocAnalysis.ts:135`), y al llegar una versión por Drive, el de la
 * versión nueva. Esta función no lo elige: lo recibe.
 *
 * CÓMO BUSCA. Con LA normalización de la puerta de citas —`normalizarConPosiciones`, que es la de `normalize()` con el
 * mapa de posiciones—, a los dos lados. No hay una tercera: un criterio se implementa una vez, y la cita que la puerta
 * dio por encontrada tiene que encontrarse aquí. ⚠️ No es la de `SQL_CHG_07`, que además quita las tildes (en SQL no
 * hay `normalize()`): una cita con una tilde distinta la encuentra aquella y no ésta. Hacia el lado de mostrar.
 *
 * QUÉ DEVUELVE. TODAS las apariciones, no la primera, y que se pisen también («aa» en «aaa» son dos): una cita corta
 * puede repetirse (una cabecera, «Director Clínico»), y decidir qué hacer con eso es del que llama —el plan: cita
 * exacta y contador de ambiguos—, no de quien busca. Cada aparición, en las dos coordenadas:
 *   · `normalizado`: [inicio, fin) sobre el texto normalizado. Es donde se comparan dos citas entre sí, porque ahí una
 *     cita mide lo que mide sin depender de los espacios o los signos del original.
 *   · `original`: [inicio, fin) sobre el texto tal cual, para señalar el pasaje. Mismo cálculo que `buscarCita`
 *     (`coincidencia-de-cita.ts:155-156`).
 * El fallo va EN EL TIPO, no en una lista vacía: «no se buscó» (cita vacía, o que se queda en nada al normalizar) y
 * «se buscó y no está» son dos respuestas distintas, y aguas abajo la segunda quiere decir que el usuario editó la
 * frase.
 */
export interface Tramo { inicio: number; fin: number }
export interface Aparicion { normalizado: Tramo; original: Tramo }

export type UbicacionDeCita =
  | { estado: 'ubicada'; apariciones: Aparicion[] }
  | { estado: 'no_encontrada' }
  | { estado: 'cita_vacia' };

/** El texto normalizado una vez, para buscar en él varias citas sin repetir el trabajo. */
export function prepararTexto(texto: string): TextoNormalizado {
  return normalizarConPosiciones(texto);
}

export function ubicarCita(texto: string | TextoNormalizado, cita: string): UbicacionDeCita {
  const aguja = normalize(cita);
  if (aguja === '') return { estado: 'cita_vacia' };
  const pajar = typeof texto === 'string' ? prepararTexto(texto) : texto;

  const apariciones: Aparicion[] = [];
  for (let i = pajar.texto.indexOf(aguja); i !== -1; i = pajar.texto.indexOf(aguja, i + 1)) {
    const fin = i + aguja.length;
    apariciones.push({
      normalizado: { inicio: i, fin },
      original: { inicio: pajar.posiciones[i], fin: pajar.posiciones[fin - 1] + 1 },
    });
  }
  return apariciones.length > 0 ? { estado: 'ubicada', apariciones } : { estado: 'no_encontrada' };
}
