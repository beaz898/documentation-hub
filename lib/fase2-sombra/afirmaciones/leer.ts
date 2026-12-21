import { createHash } from 'node:crypto';
import { jsonDe } from '../lectura';

/**
 * LEER CADA PAREJA DE AFIRMACIONES (arquitecto, 21/12/2026, 00:40, punto 3): mismo asunto y dato incompatible, sí o no.
 * Lotes pequeños, de `PAREJAS_POR_LOTE`. Cada pareja va con el título de los dos documentos, que es lo que el juez del
 * producto también ve. Respuesta cerrada en JSON, una entrada por pareja; la que falta queda sin leer y se cuenta.
 */

export const PAREJAS_POR_LOTE = 20;

export interface ParejaParaLeer {
  a: { titulo: string; texto: string };
  b: { titulo: string; texto: string };
}

/** Los lotes, como índices de la lista de parejas, en orden. */
export function lotesDeParejas(cuantas: number, porLote = PAREJAS_POR_LOTE): number[][] {
  const lotes: number[][] = [];
  for (let i = 0; i < cuantas; i += porLote) lotes.push(Array.from({ length: Math.min(porLote, cuantas - i) }, (_, k) => i + k));
  return lotes;
}

export const ENUNCIADO_DE_LEER = [
  'Eres un lector de documentos de una empresa. Cada pareja junta dos afirmaciones sacadas de dos documentos distintos de la misma empresa.',
  'Marca una pareja sólo si las dos hablan del MISMO asunto y dan un dato o una regla INCOMPATIBLE: no se pueden cumplir las dos a la vez.',
  'No la marques si hablan de asuntos distintos aunque se parezcan, si dicen lo mismo, o si una sólo añade algo que la otra no dice.',
  'Responde SÓLO con JSON, sin nada más, con una entrada por cada pareja: {"parejas":[{"pareja":<número>,"choque":true|false}]}',
].join('\n');

export const HUELLA_DE_LEER = createHash('sha256').update(ENUNCIADO_DE_LEER).digest('hex').slice(0, 16);

export function promptDeLeer(lote: readonly ParejaParaLeer[]): string {
  const cuerpo = lote.map((p, k) =>
    `=== PAREJA ${k + 1} ===\nA (documento «${p.a.titulo}»): ${p.a.texto}\nB (documento «${p.b.titulo}»): ${p.b.texto}`).join('\n\n');
  return `${ENUNCIADO_DE_LEER}\n\n${cuerpo}`;
}

export type MotivoDeRespuestaInvalida = 'pareja_fuera_del_lote' | 'pareja_repetida' | 'choque_no_booleano';

export type LecturaDeLeer =
  | {
      ok: true;
      /** Por posición en el lote: true marcada, false no marcada, null sin respuesta. */
      respuestas: (boolean | null)[];
      invalidas: Partial<Record<MotivoDeRespuestaInvalida, number>>;
    }
  | { ok: false; motivo: 'no_es_json' | 'sin_lista_de_parejas' };

export function leerRespuestaDeLeer(texto: string, tamano: number): LecturaDeLeer {
  const json = jsonDe(texto);
  if (json === undefined || json === null || typeof json !== 'object') return { ok: false, motivo: 'no_es_json' };
  const lista = (json as { parejas?: unknown }).parejas;
  if (!Array.isArray(lista)) return { ok: false, motivo: 'sin_lista_de_parejas' };
  const respuestas: (boolean | null)[] = new Array(tamano).fill(null);
  const invalidas: Partial<Record<MotivoDeRespuestaInvalida, number>> = {};
  const contar = (m: MotivoDeRespuestaInvalida) => { invalidas[m] = (invalidas[m] ?? 0) + 1; };
  const vistas = new Set<number>();
  for (const e of lista) {
    const n = (e as { pareja?: unknown } | null)?.pareja;
    const choque = (e as { choque?: unknown } | null)?.choque;
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > tamano) { contar('pareja_fuera_del_lote'); continue; }
    if (vistas.has(n)) { contar('pareja_repetida'); continue; }
    vistas.add(n);
    if (typeof choque !== 'boolean') { contar('choque_no_booleano'); continue; }
    respuestas[n - 1] = choque;
  }
  return { ok: true, respuestas, invalidas };
}
