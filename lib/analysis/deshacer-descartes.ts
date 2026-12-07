import type { SupabaseClient } from '@supabase/supabase-js';
import { TABLA } from './descartes';

/**
 * DESHACER UN DESCARTE BORRA TODOS LOS QUE LO RECONOCEN (director, 07/12/2026). Hasta hoy «restaurar» mandaba las
 * citas del hallazgo de hoy y el servidor borraba la huella de esas citas; un hallazgo tachado POR TRAMO lo reconoce
 * un descarte con OTRA huella, que no se borraba: la ruta contestaba bien, la pantalla lo destachaba y el siguiente
 * análisis lo volvía a tachar. Ahora el hallazgo trae en `descartesQueLoReconocen` las huellas de todos los que lo
 * reconocen (`marcarDescartadas`, `marcarPorTramo`), el cliente las devuelve, y aquí se borran con la de siempre.
 *
 * QUÉ SE ACEPTA, y por qué basta: sólo huellas con formato (sha256, 64 hex), como mucho `MAX_HUELLAS_A_DESHACER`, y
 * sólo se borran las de la organización del usuario (`.eq('org_id', …)`): una huella que no existe en su org no borra
 * nada. Los descartes son de la organización; quien puede descartar puede deshacer cualquiera de ellos, como hoy.
 * Lo que no se acepta se rechaza entero (400), sin borrar ninguna: una lista a medias no es lo que pidió el usuario.
 */
export const MAX_HUELLAS_A_DESHACER = 20;
const FORMATO_DE_HUELLA = /^[0-9a-f]{64}$/;

export type HuellasADeshacer = { ok: true; huellas: string[] } | { ok: false; error: string };

/** Lo que manda el cliente en `descartesQueLoReconocen`. Ausente = como hoy, sólo la huella de las citas. */
export function huellasADeshacer(pedidas: unknown): HuellasADeshacer {
  if (pedidas === undefined || pedidas === null) return { ok: true, huellas: [] };
  if (!Array.isArray(pedidas)) return { ok: false, error: 'descartesQueLoReconocen tiene que ser una lista' };
  if (pedidas.length > MAX_HUELLAS_A_DESHACER) {
    return { ok: false, error: `descartesQueLoReconocen admite como mucho ${MAX_HUELLAS_A_DESHACER} huellas` };
  }
  if (!pedidas.every(h => typeof h === 'string' && FORMATO_DE_HUELLA.test(h))) {
    return { ok: false, error: 'descartesQueLoReconocen lleva una huella con formato inválido' };
  }
  return { ok: true, huellas: [...new Set(pedidas as string[])] };
}

/** La huella de siempre (la de las citas, o la tabular) más las que reconocen el hallazgo, sin repetir. */
export const huellasQueBorrar = (deSiempre: string, pedidas: readonly string[]): string[] => [...new Set([deSiempre, ...pedidas])];

export type DescartesBorrados = { ok: true; borrados: number } | { ok: false; codigo: string };

/** Borra esas huellas de la organización. Del error sólo se registra el código. */
export async function borrarDescartes(
  supabase: SupabaseClient,
  params: { orgId: string; huellas: string[] },
): Promise<DescartesBorrados> {
  const { data, error } = await supabase
    .from(TABLA)
    .delete()
    .eq('org_id', params.orgId)
    .in('fingerprint', params.huellas)
    .select('fingerprint');
  if (error) {
    const codigo = error.code || 'sin_codigo';
    console.error(`[descartes] no se pudieron borrar: ${codigo}`);
    return { ok: false, codigo };
  }
  return { ok: true, borrados: (data ?? []).length };
}
