/**
 * LAS ORGANIZACIONES QUE LA LECTURA EN SOMBRA PUEDE LEER, Y HASTA CUÁNDO (director, 20/12/2026, 20:10; arquitecto, 20:40,
 * punto 2a). Una lista cerrada, por id, en el código, con fecha de caducidad.
 *
 * ⚠️ ES LA ÚNICA PUERTA POR LA QUE UNA RUTA DE LA CASA LEE OTRA ORGANIZACIÓN QUE LA DE SU SESIÓN. Quien llama tiene que
 * ser de la casa (`entrarComoCasa`, con su sesión de siempre); la organización que se lee no sale de la sesión, sino de
 * aquí. `ADMIN_HOUSE_ORG_IDS` no se toca: la organización del ensayo no entra en la casa (decidido el 17/12). El censo
 * del 20/12 no encontró otra ruta de la casa que lea otra organización. La prueba de
 * `lib/admin/rutas-de-administracion.test.ts` vigila que sólo `LEEN_OTRA_ORGANIZACION` importen este fichero.
 *
 * El id de una organización no es un secreto: es un identificador. Lo que importa es que la lista es cerrada.
 */

export const ORGANIZACIONES_QUE_SE_LEEN = {
  casa: '68bf28c3-8352-4052-8eb4-3a7e31b74b53',
  ensayo: '1e29fc25-21fb-42d7-82a4-605374fa4003',
} as const;

export type OrganizacionQueSeLee = keyof typeof ORGANIZACIONES_QUE_SE_LEEN;

/** Último día en que se puede leer (incluido), en hora de Madrid. Desde el 01/02/2027 la ruta responde 410. */
export const CADUCA_EL = '2027-01-31';
/** El primer instante fuera: las 00:00 del 01/02/2027 en Madrid, que en invierno es UTC+1. */
const FUERA_DESDE = Date.parse('2027-01-31T23:00:00Z');

export function estaCaducada(ahora: Date): boolean {
  return ahora.getTime() >= FUERA_DESDE;
}

export type OrganizacionElegida =
  | { ok: true; nombre: OrganizacionQueSeLee; orgId: string }
  | { ok: false; motivo: 'caducada' | 'fuera_de_la_lista' };

/** La organización pedida (`?leer=casa|ensayo`), sólo si está en la lista y la lista no ha caducado. Falla cerrada. */
export function organizacionQueSeLee(pedida: string | null, ahora: Date): OrganizacionElegida {
  if (estaCaducada(ahora)) return { ok: false, motivo: 'caducada' };
  if (pedida !== 'casa' && pedida !== 'ensayo') return { ok: false, motivo: 'fuera_de_la_lista' };
  return { ok: true, nombre: pedida, orgId: ORGANIZACIONES_QUE_SE_LEEN[pedida] };
}
