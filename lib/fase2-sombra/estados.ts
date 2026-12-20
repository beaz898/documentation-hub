import type { Lote } from './lotes';
import type { LecturaDelLote, MarcaInvalida, MotivoDeMarcaInvalida } from './lectura';
import type { EstadoDeUnaPareja } from './cuenta';

/**
 * DE LAS LECTURAS DE LOS LOTES AL ESTADO DE CADA PAREJA. Un lote que no se leyó (la llamada falló, se cortó o no se
 * lanzó, o la respuesta no se pudo leer) deja todas sus parejas sin leer; en uno leído, una consulta sin respuesta deja
 * las suyas sin leer, y en una contestada cada pareja queda marcada o no marcada.
 */

export type ResultadoDelLote = { lote: Lote; lectura: LecturaDelLote } | { lote: Lote; fallo: string };

export interface EstadosDeLosLotes {
  estados: EstadoDeUnaPareja[];
  lotes: number;
  lotesFallidos: Record<string, number>;
  consultasSinRespuesta: number;
  marcasInvalidas: Partial<Record<MotivoDeMarcaInvalida, number>>;
  /** Cada marca inválida y, si su número es un pasaje de otra consulta del mismo lote, cuál. */
  invalidas: (MarcaInvalida & { pasajeDelLote: { documentId: string; trozo: number } | null })[];
}

export function estadosDeLosLotes(resultados: readonly ResultadoDelLote[]): EstadosDeLosLotes {
  const estados: EstadoDeUnaPareja[] = [];
  const lotesFallidos: Record<string, number> = {};
  const marcasInvalidas: Partial<Record<MotivoDeMarcaInvalida, number>> = {};
  const invalidas: EstadosDeLosLotes['invalidas'] = [];
  let consultasSinRespuesta = 0;

  for (const r of resultados) {
    const fallo = 'fallo' in r ? r.fallo : !r.lectura.ok ? r.lectura.motivo : null;
    if (fallo !== null) lotesFallidos[fallo] = (lotesFallidos[fallo] ?? 0) + 1;
    const lectura = 'lectura' in r && r.lectura.ok ? r.lectura : null;
    const marcadas = new Set((lectura?.marcadas ?? []).map(m => `${m.consulta}#${m.documentId}#${m.trozo}`));
    const contestadas = new Set(lectura?.contestadas ?? []);
    if (lectura) {
      consultasSinRespuesta += lectura.sinRespuesta.length;
      for (const i of lectura.invalidas) {
        marcasInvalidas[i.motivo] = (marcasInvalidas[i.motivo] ?? 0) + 1;
        const p = i.marca === null ? undefined : r.lote.pasajes.find(x => x.numero === i.marca);
        invalidas.push({ ...i, pasajeDelLote: p ? { documentId: p.documentId, trozo: p.trozo } : null });
      }
    }
    for (const c of r.lote.consultas) {
      for (const p of c.pasajes) {
        const estado = !contestadas.has(c.consulta) ? 'sin_leer'
          : marcadas.has(`${c.consulta}#${p.documentId}#${p.trozo}`) ? 'marcada' : 'no_marcada';
        estados.push({ consulta: c.consulta, documentId: p.documentId, trozo: p.trozo, estado });
      }
    }
  }
  return { estados, lotes: resultados.length, lotesFallidos, consultasSinRespuesta, marcasInvalidas, invalidas };
}
