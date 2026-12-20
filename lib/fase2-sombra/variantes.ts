import { repartirEnLotes, type ConsultaParaLeer, type Lote } from './lotes';

/**
 * LAS CUATRO VARIANTES DE LA LECTURA BARATA (arquitecto, 20/12/2026, 22:05, punto 2a). Se miden dos causas posibles del
 * fallo de la pulsación 1 —el tamaño del lote y el esfuerzo— con el mismo enunciado (la misma huella), para aislarlas.
 * Reparto: lotes de unos 8.000 tokens (`repartirEnLotes`, el de la pulsación 1), o UNA CONSULTA POR LLAMADA (cada
 * consulta en su propio lote: sus pasajes ya no se comparten con otras consultas). Esfuerzo: bajo o medio.
 * Sin variante pedida, la de la pulsación 1: el botón de siempre sigue midiendo lo mismo.
 */

export type Reparto = 'lote' | 'consulta';
export type Esfuerzo = 'low' | 'medium';

export const VARIANTES = {
  'lote-bajo': { reparto: 'lote', esfuerzo: 'low' },
  'lote-medio': { reparto: 'lote', esfuerzo: 'medium' },
  'consulta-bajo': { reparto: 'consulta', esfuerzo: 'low' },
  'consulta-medio': { reparto: 'consulta', esfuerzo: 'medium' },
} as const satisfies Record<string, { reparto: Reparto; esfuerzo: Esfuerzo }>;

export type NombreDeVariante = keyof typeof VARIANTES;
export const NOMBRES_DE_VARIANTE = Object.keys(VARIANTES) as NombreDeVariante[];
/** La de la pulsación 1 (20:45 UTC del 20/12): lotes de 8.000 y esfuerzo bajo. */
export const VARIANTE_DE_SIEMPRE: NombreDeVariante = 'lote-bajo';

export function variantePedida(
  pedida: string | null,
): { ok: true; nombre: NombreDeVariante; reparto: Reparto; esfuerzo: Esfuerzo } | { ok: false } {
  const nombre = pedida === null ? VARIANTE_DE_SIEMPRE : pedida;
  if (!(NOMBRES_DE_VARIANTE as string[]).includes(nombre)) return { ok: false };
  const v = VARIANTES[nombre as NombreDeVariante];
  return { ok: true, nombre: nombre as NombreDeVariante, reparto: v.reparto, esfuerzo: v.esfuerzo };
}

/** Los lotes de una variante. Con «consulta», un lote por consulta con pasajes; las que no tienen, no van. */
export function lotesDeLaVariante(consultas: readonly ConsultaParaLeer[], reparto: Reparto): Lote[] {
  return reparto === 'lote' ? repartirEnLotes(consultas) : consultas.flatMap(c => repartirEnLotes([c]));
}
