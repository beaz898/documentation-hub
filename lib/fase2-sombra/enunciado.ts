import { createHash } from 'node:crypto';
import type { Lote } from './lotes';

/**
 * EL ENUNCIADO DE LA LECTURA BARATA DE LA FASE 2 EN SOMBRA (`claude/Plan_Fase2_En_Sombra.md`, §e), con el cambio del
 * arquitecto del 20/12/2026, 20:40: «de una empresa», no «de una clínica», porque el producto no es de clínicas. El
 * resto, letra a letra el borrador de §e.
 *
 * Herramienta de medida (la versión mínima para medir, aprobada a las 20:40): la usa sólo la ruta de la casa
 * `app/api/admin/fase2-sombra/lectura`. El análisis no la importa, y una prueba de arquitectura lo vigila.
 */
export const ENUNCIADO = [
  'Eres un lector de documentos de una empresa. Te doy, por cada CONSULTA, un trozo del documento analizado y varios',
  'PASAJES de otros documentos, numerados. De cada pasaje contesta una sola cosa:',
  '¿Hablan del mismo asunto con un dato o una regla que podría chocar?',
  'Marca un pasaje si los dos hablan de lo mismo (el mismo plazo, la misma cantidad, el mismo responsable, el mismo',
  'procedimiento) y lo que dice uno podría no casar con lo que dice el otro. No decidas si de verdad chocan: eso lo',
  'decide otro. No marques un pasaje sólo porque trate el mismo tema.',
  'Contesta SOLO con este JSON, sin texto antes ni después:',
  '{"consultas":[{"consulta":<número>,"marcados":[<números de pasaje>]}]}',
  'Una entrada por cada consulta, con "marcados": [] si no marcas ninguno.',
].join('\n');

/**
 * El cuerpo de un lote, después del enunciado. Cada consulta con su trozo, y debajo sus pasajes. Un pasaje que ya se
 * escribió en otra consulta del mismo lote no se repite: se nombra por su número. Los números los pone el código: el
 * modelo no ve nombres de documento ni ids.
 */
export function cuerpoDelLote(lote: Lote): string {
  const textoDe = new Map(lote.pasajes.map(p => [p.numero, p.texto]));
  const escritos = new Set<number>();
  const partes: string[] = [];
  for (const c of lote.consultas) {
    partes.push(`=== CONSULTA ${c.consulta} ===`, 'Trozo del documento analizado:', c.texto, 'Pasajes de esta consulta:');
    for (const p of c.pasajes) {
      if (escritos.has(p.numero)) {
        partes.push(`--- PASAJE ${p.numero} (el mismo de arriba) ---`);
      } else {
        escritos.add(p.numero);
        partes.push(`--- PASAJE ${p.numero} ---`, textoDe.get(p.numero) ?? '');
      }
    }
    partes.push('');
  }
  return partes.join('\n');
}

export function promptDelLote(lote: Lote): string {
  return `${ENUNCIADO}\n\n${cuerpoDelLote(lote)}`;
}

/**
 * LA HUELLA DEL ENUNCIADO: sha256 del enunciado y de la forma del cuerpo, con un lote fijo, como la del árbitro
 * (`HUELLA_DE_LA_PREGUNTA`, `lib/analysis/enunciado-del-arbitro.ts:49`). Cambiar una coma del enunciado o de los
 * rótulos del cuerpo cambia la huella, y la salida de la ruta la lleva.
 */
export const HUELLA_DEL_ENUNCIADO = createHash('sha256')
  .update(promptDelLote({
    consultas: [
      { consulta: 0, texto: 'X', pasajes: [{ numero: 1, documentId: 'a', trozo: 0, score: 0 }] },
      { consulta: 1, texto: 'Y', pasajes: [{ numero: 1, documentId: 'a', trozo: 0, score: 0 }, { numero: 2, documentId: 'b', trozo: 1, score: 0 }] },
    ],
    pasajes: [{ numero: 1, documentId: 'a', trozo: 0, texto: 'P' }, { numero: 2, documentId: 'b', trozo: 1, texto: 'Q' }],
    tokensEstimados: 0,
  }))
  .digest('hex').slice(0, 16);
