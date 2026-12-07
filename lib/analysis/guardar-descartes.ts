import type { SupabaseClient } from '@supabase/supabase-js';
import { TABLA, type CitasDelDescarte } from './descartes';

/**
 * GUARDAR LOS DESCARTES DE PROSA CON SUS CITAS — paso 5 de los descartes por tramo (director, 07/12/2026).
 *
 * Los dos escritores (`/api/findings/dismiss` y `/api/index-text`) guardan, además de la huella, las cuatro columnas
 * del paso 3 (`doc_a`, `cita_a`, `doc_b`, `cita_b`). Lo que manda el director, y cómo se cumple:
 *   · CADA FILA POR SEPARADO: una escritura por descarte. Hasta hoy `/api/index-text` los mandaba en un solo
 *     `upsert`, y una fila rechazada tiraba todas las demás.
 *   · SI LA BASE RECHAZA LA FILA CON CITAS, SE GUARDA COMO HOY, SÓLO CON LA HUELLA, Y SE CUENTA. Los cinco motivos son
 *     las cuatro reglas del paso 3 y la clave ajena (un documento que ya no existe). Se reintenta sin citas ante
 *     CUALQUIER error, no sólo ante esos cinco códigos: si el primero fue de red, el segundo intento es lo mismo que
 *     se hacía hasta hoy, y un descarte no se pierde por haber intentado guardar más.
 *   · EL TEXTO DE LAS CITAS NO VA A NINGÚN LOG: de un rechazo se guarda el CÓDIGO (`23514` regla, `23503` clave
 *     ajena), nunca el mensaje ni el detalle, que en Postgres pueden traer la fila entera.
 * Idempotente como `registrarDescartes`: `(org_id, fingerprint)` con `ignoreDuplicates`. Un descarte que ya estaba
 * guardado sin citas se queda como estaba (hoy no hay ninguno: `SQL_CHG_08`, 06/12, 0 descartes en la organización).
 */
export interface DescarteDeProsaAGuardar { huella: string; citas: CitasDelDescarte | null }

export interface DescartesGuardados {
  /** Guardados con sus citas (o ya estaban). */
  conCitas: number;
  /** Con citas, rechazados por la base y guardados sólo con la huella. */
  soloHuellaPorRechazo: number;
  /** Sin citas que guardar, guardados con la huella. */
  sinCitas: number;
  /** Ni con citas ni sin ellas: perdidos, como lo habrían estado hoy. */
  fallidos: number;
  /** El código de cada rechazo de una fila con citas, en orden. Nunca el mensaje. */
  rechazos: string[];
}

/** Escribe UNA fila y dice si falló, con su código. Separada de Supabase para que la decisión se pruebe sin él. */
export type EscribirFila = (fila: { huella: string; citas: CitasDelDescarte | null }) => Promise<{ codigo: string | null }>;

export async function guardarUnoAUno(descartes: DescarteDeProsaAGuardar[], escribir: EscribirFila): Promise<DescartesGuardados> {
  const r: DescartesGuardados = { conCitas: 0, soloHuellaPorRechazo: 0, sinCitas: 0, fallidos: 0, rechazos: [] };
  const vistas = new Set<string>();
  for (const d of descartes) {
    if (vistas.has(d.huella)) continue;
    vistas.add(d.huella);
    if (d.citas) {
      const conCitas = await escribir({ huella: d.huella, citas: d.citas });
      if (conCitas.codigo === null) { r.conCitas += 1; continue; }
      r.rechazos.push(conCitas.codigo);
    }
    const soloHuella = await escribir({ huella: d.huella, citas: null });
    if (soloHuella.codigo !== null) r.fallidos += 1;
    else if (d.citas) r.soloHuellaPorRechazo += 1;
    else r.sinCitas += 1;
  }
  return r;
}

/** La línea de registro de un guardado: sólo cuentas y códigos. */
export function lineaDeLosDescartes(r: DescartesGuardados): string {
  return `con_citas=${r.conCitas} | solo_huella_por_rechazo=${r.soloHuellaPorRechazo} | sin_citas=${r.sinCitas} | ` +
    `fallidos=${r.fallidos} | rechazos=${r.rechazos.length > 0 ? r.rechazos.join(',') : '-'}`;
}

/** La fila que se escribe. Aparte para que el arnés de PGlite escriba exactamente ésta. */
export function filaDelDescarte(orgId: string, userId: string, huella: string, citas: CitasDelDescarte | null) {
  return { org_id: orgId, fingerprint: huella, kind: 'prosa' as const, dismissed_by: userId, ...(citas ?? {}) };
}

export async function registrarDescartesDeProsa(
  supabase: SupabaseClient,
  params: { orgId: string; userId: string; descartes: DescarteDeProsaAGuardar[] },
): Promise<DescartesGuardados> {
  const { orgId, userId } = params;
  return guardarUnoAUno(params.descartes, async ({ huella, citas }) => {
    const { error } = await supabase
      .from(TABLA)
      .upsert(filaDelDescarte(orgId, userId, huella, citas), { onConflict: 'org_id,fingerprint', ignoreDuplicates: true });
    return { codigo: error ? (error.code || 'sin_codigo') : null };
  });
}
