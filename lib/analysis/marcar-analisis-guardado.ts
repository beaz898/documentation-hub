import type { SupabaseClient } from '@supabase/supabase-js';
import {
  leerDescartesConCitas, leerTextosActuales, lineaDelReconocimiento, marcarSinTumbar, type Marcable,
} from './marcar-descartes-del-rapido';

/**
 * Aplica los descartes de la organización a un análisis GUARDADO, de camino al cliente. Sacado de
 * `/api/documents/[id]/analysis` el 10/12/2026 sin cambio de comportamiento (fase 3b): `/api/analysis-results/[id]`
 * («Requiere decisión») marca igual, y un criterio se implementa una vez.
 *
 * DEVUELVE EL ANÁLISIS TAL CUAL SI ALGO NO CUADRA —no hay descartes, el jsonb
 * no tiene la forma esperada, la consulta falló— porque un análisis sin marcar
 * es peor experiencia pero sigue siendo correcto; uno que no se abre, no.
 *
 * NO MUTA el jsonb guardado: marca una COPIA de camino al cliente. El descarte
 * es estado del usuario, no del análisis, y escribirlo dentro de
 * `analysis_results.analysis` mezclaría las dos cosas para siempre.
 *
 * PASO 6 DE LOS DESCARTES POR TRAMO (07/12/2026): en un análisis RÁPIDO se
 * reconoce además por tramo (`marcar-descartes-del-rapido.ts`), con el texto de
 * hoy de los dos documentos (`full_text`): si no es el de la posición guardada,
 * se enseña. En uno exhaustivo, sólo por la huella, como hasta hoy. Aquí no hay
 * fila donde guardar los contadores ni el rastro: van al registro (`ruta`), sin
 * texto del cliente.
 */
export interface AnalisisGuardado {
  id: string;
  analysis: unknown | null;
  analysis_type: 'quick' | 'exhaustive' | 'style';
}

export async function marcarAnalisisGuardado(
  supabase: SupabaseClient,
  orgId: string,
  documentId: string,
  fila: AnalisisGuardado,
  ruta: string,
): Promise<unknown> {
  const analysis = fila.analysis;
  if (!analysis || typeof analysis !== 'object') return analysis ?? null;

  const a = analysis as Record<string, unknown>;
  const discrepancias = a.discrepancies;
  const menores = a.minorInconsistencies;
  if (!Array.isArray(discrepancias) && !Array.isArray(menores)) return analysis;

  // NO LANZA (`marcarSinTumbar`): si el marcado falla, el análisis guardado se abre sólo por la huella o sin marcar.
  const marcado = await marcarSinTumbar(
    {
      discrepancies: Array.isArray(discrepancias) ? (discrepancias as Marcable[]) : undefined,
      minorInconsistencies: Array.isArray(menores) ? (menores as Marcable[]) : undefined,
    },
    {
      documentoEnRevision: documentId,
      leerDescartes: () => leerDescartesConCitas(supabase, orgId),
      conTramo: fila.analysis_type === 'quick',
      leerTextos: ids => leerTextosActuales(supabase, orgId, ids),
    },
  );
  const c = marcado.contadores;
  if (c['descartes.fallo_solo_huella'] || c['descartes.fallo_sin_marcar']) {
    console.warn(
      `[${ruta}] marcado degradado | analisis=${fila.id} | solo_huella=${c['descartes.fallo_solo_huella']} | ` +
      `sin_marcar=${c['descartes.fallo_sin_marcar']}`,
    );
  }
  if (fila.analysis_type === 'quick' && Object.values(c).some(v => v)) {
    console.log(
      `[${ruta}] descartes | analisis=${fila.id} | por_huella=${c['descartes.reconocidos_por_huella'] ?? 0} | ` +
      `por_tramo=${c['descartes.reconocidos_por_tramo'] ?? 0} | por_debajo=${c['descartes.tramo_por_debajo'] ?? 0} | ` +
      `sin_comprobar=${c['descartes.tramo_sin_comprobar'] ?? 0} | por_cita_corta=${c['descartes.por_cita_corta'] ?? 0}`,
    );
    for (const r of marcado.reconocidos) console.log(lineaDelReconocimiento(fila.id, r));
  }

  return {
    ...a,
    ...(Array.isArray(discrepancias) ? { discrepancies: marcado.discrepancies } : {}),
    ...(Array.isArray(menores) ? { minorInconsistencies: marcado.minorInconsistencies } : {}),
  };
}
