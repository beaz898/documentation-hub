/**
 * LA BÚSQUEDA HONDA DEL RÁPIDO (arquitecto, 22/12/2026, 12:05, punto 2, y 13:00, punto 2). Con su interruptor, cada
 * consulta del rápido pide a Pinecone 50 o 100 trozos en vez de 25, y deja fuera EN LA CONSULTA el propio documento
 * analizado (`$ne`). Hoy sus trozos ocupan puestos que la criba tira después: lo midió la Profundidad del 22/12, NOR-11
 * pasa de 10 a 11 documentos con indicios sin su copia, y NOR-10 de 13 a 14
 * (`claude/Predicciones_34_Conflicto_Normativo.md`).
 *
 * EL INTERRUPTOR ES SU VALOR: «50» o «100» fijan cuántos. Cualquier otro valor, o ninguno, es APAGADO: 25 y el filtro de
 * siempre, byte a byte (falla cerrado). El exhaustivo no lo lee nunca.
 *
 * LA CRIBA SE QUEDA COMO DEFENSA (`criba-de-matches.ts`): con el filtro, `propios_excluidos` del termómetro sale 0 en el
 * rápido. Si sale mayor que 0 con la búsqueda honda, el filtro no se aplicó.
 */
export const INTERRUPTOR_DE_LA_BUSQUEDA_HONDA = 'ANALYSIS_BUSQUEDA_HONDA';

/** Los dos valores que encienden la búsqueda honda. */
export const HONDURAS = [50, 100] as const;

export type BusquedaDeLaConsulta =
  | { honda: false; topK: number }
  | { honda: true; topK: (typeof HONDURAS)[number] };

/**
 * PURA. Cuántos trozos pide cada consulta y si es la honda. `apagada` es el topK de siempre (`TOP_K_POR_CONSULTA`): se
 * recibe, no se copia, para que no haya dos.
 */
export function decidirLaBusqueda(a: { exhaustivo: boolean; valor: string | undefined; apagada: number }): BusquedaDeLaConsulta {
  if (a.exhaustivo) return { honda: false, topK: a.apagada };
  const honda = HONDURAS.find(h => String(h) === a.valor);
  return honda === undefined ? { honda: false, topK: a.apagada } : { honda: true, topK: honda };
}

/** La de esta petición: lee la variable y avisa (sin texto del cliente) si tiene un valor que no enciende. */
export function laBusquedaDeLaConsulta(exhaustivo: boolean, apagada: number): BusquedaDeLaConsulta {
  const valor = process.env[INTERRUPTOR_DE_LA_BUSQUEDA_HONDA];
  const busqueda = decidirLaBusqueda({ exhaustivo, valor, apagada });
  if (!exhaustivo && !busqueda.honda && valor !== undefined) {
    console.warn(`[retrieval] ${INTERRUPTOR_DE_LA_BUSQUEDA_HONDA}="${valor}" no es «50» ni «100»: la búsqueda honda se queda APAGADA`);
  }
  return busqueda;
}

/**
 * PURA. El filtro de la consulta: con la búsqueda honda y un documento excluido, el de corpus Y «no es el propio». Sin
 * excluido (la subida del chat, que todavía no es documento), o apagada, el filtro tal cual.
 */
export function filtroDeLaConsulta(a: { busqueda: BusquedaDeLaConsulta; filtroDeCorpus: object; excluido: string | undefined }): object {
  if (!a.busqueda.honda || a.excluido === undefined || a.excluido === '') return a.filtroDeCorpus;
  return { $and: [a.filtroDeCorpus, { documentId: { $ne: a.excluido } }] };
}
