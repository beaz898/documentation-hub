import { NextRequest, NextResponse } from 'next/server';
import type { User } from '@supabase/supabase-js';
import { createServiceClient } from '@/lib/supabase';
import { getAuthenticatedUser, getAuthenticatedUserHybrid } from '@/lib/supabase-server';
import { resolverOrg, type OrgInfo, type ResolucionDeOrg } from '@/lib/org';

/**
 * LA PUERTA DE LAS RUTAS DE ADMINISTRACIÓN DE LA CASA (arquitecto, 17/12/2026, 08:50).
 *
 * Las herramientas de medida, examen, configuración y limpieza son NUESTRAS. Hasta hoy las guardaba sólo el rol «admin»
 * de la organización, y ese rol lo tiene el primer usuario de cada cliente. Desde aquí entra sólo un admin de una
 * organización de la casa, y la casa es una lista de ids en la variable `ADMIN_HOUSE_ORG_IDS` (separados por comas).
 *
 * Por este orden: la sesión; la organización, de `memberships` por `resolverOrg` (nunca de los metadatos del usuario); el rol admin;
 * y la organización en la lista. **Si la variable falta o está vacía, no entra nadie**: la guarda falla cerrada.
 *
 * A quien no pasa, 404 sin cuerpo, como si la ruta no existiera, sea cual sea el motivo: un 401 o un 403 le diría que
 * aquí hay algo. En el registro, sólo el código del motivo y la ruta; ni el usuario, ni la organización, ni la consulta.
 *
 * La decisión es una función pura (`decidirEntrada`), y es la que prueba la batería: la suite no simula Supabase
 * (`vitest.config.mts`). Qué rutas son de la casa, en `rutas-de-administracion.ts`, vigilado por su test de arquitectura.
 */

export const VARIABLE_DE_LA_CASA = 'ADMIN_HOUSE_ORG_IDS';

export type MotivoDeFuera =
  | 'sin_sesion' | 'sin_organizacion' | 'org_indisponible' | 'no_admin' | 'sin_variable' | 'fuera_de_la_casa';

/** Los ids de la casa. Recortados y sin huecos; la lista vacía significa «nadie». */
export function idsDeLaCasa(valor: string | undefined): Set<string> {
  return new Set((valor ?? '').split(',').map(s => s.trim()).filter(s => s.length > 0));
}

/** Quién entra. `org` es null cuando no hay sesión (no se llega a preguntar). */
export function decidirEntrada(
  haySesion: boolean,
  org: ResolucionDeOrg | null,
  variable: string | undefined,
): { ok: true; org: OrgInfo } | { ok: false; motivo: MotivoDeFuera } {
  if (!haySesion || org === null) return { ok: false, motivo: 'sin_sesion' };
  if (!org.resuelta) return { ok: false, motivo: org.motivo === 'indisponible' ? 'org_indisponible' : 'sin_organizacion' };
  if (org.org.role !== 'admin') return { ok: false, motivo: 'no_admin' };
  const casa = idsDeLaCasa(variable);
  if (casa.size === 0) return { ok: false, motivo: 'sin_variable' };
  if (!casa.has(org.org.orgId)) return { ok: false, motivo: 'fuera_de_la_casa' };
  return { ok: true, org: org.org };
}

/** La línea del registro: sólo el código y la ruta. */
export function lineaDeFuera(motivo: MotivoDeFuera, ruta: string): string {
  return `[admin-casa] 404 ${motivo} ${ruta}`;
}

export type Entrada =
  | { ok: true; supabase: ReturnType<typeof createServiceClient>; user: User; org: OrgInfo }
  | { ok: false; respuesta: NextResponse; motivo: MotivoDeFuera };

export interface OpcionesDeLaPuerta {
  /** Quién es. Por omisión, la sesión por cookie; el examen la sustituye por la suya, que acepta la cabecera. */
  usuario?: (req: NextRequest, supabase: ReturnType<typeof createServiceClient>) => Promise<User | null>;
}

/**
 * La misma decisión para una PÁGINA (sin `req`): la sesión por cookie. La usa el layout de las páginas de la casa, que
 * responde con `notFound()` a quien no es de la casa.
 */
export async function laSesionEsDeLaCasa(): Promise<boolean> {
  const supabase = createServiceClient();
  const user = await getAuthenticatedUser();
  const org = user ? await resolverOrg(supabase, user.id) : null;
  return decidirEntrada(user !== null, org, process.env[VARIABLE_DE_LA_CASA]).ok;
}

export async function entrarComoCasa(req: NextRequest, opciones: OpcionesDeLaPuerta = {}): Promise<Entrada> {
  const supabase = createServiceClient();
  const user = opciones.usuario ? await opciones.usuario(req, supabase) : await getAuthenticatedUserHybrid(req);
  const org = user ? await resolverOrg(supabase, user.id) : null;
  const d = decidirEntrada(user !== null, org, process.env[VARIABLE_DE_LA_CASA]);
  if (!d.ok || !user) {
    const motivo: MotivoDeFuera = d.ok ? 'sin_sesion' : d.motivo;
    console.warn(lineaDeFuera(motivo, req.nextUrl.pathname));
    return { ok: false, motivo, respuesta: new NextResponse(null, { status: 404 }) };
  }
  return { ok: true, supabase, user, org: d.org };
}
