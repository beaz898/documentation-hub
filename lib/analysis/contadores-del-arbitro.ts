import type { CuentasDelEncendido } from './recordar-con-arbitro';

/**
 * LOS CONTADORES DEL ÁRBITRO (fase 2 del identificador, director, 14/12/2026, 16:45). Su contrato, en
 * claude/Contrato_Contadores.md. Van aparte de `counters.ts` sólo por su tamaño; el catálogo los incluye.
 *   · `arbitro.encendido`, por ANÁLISIS, 0 o 1, siempre que corre la memoria.
 *   · Encendido: `arbitro.fallo`, 0 o 1. Con 0 van todos los demás, también a cero. Con 1, ninguno más: salió lo de apagado.
 * Sólo cuentas: ningún texto del cliente, ningún id.
 */
export const CONTADORES_DEL_ARBITRO = [
  'arbitro.encendido', 'arbitro.fallo',
  'arbitro.tarjetas_miradas', 'arbitro.grupos_de_la_puerta', 'arbitro.grupos_preguntados', 'arbitro.grupos_sin_respuesta',
  'arbitro.grupos_sin_lanzar_por_tope', 'arbitro.no_junta_por_descarte', 'arbitro.sin_descartes',
  'arbitro.llamadas', 'arbitro.llamadas_fallidas', 'arbitro.llamadas_por_tiempo', 'arbitro.llamadas_ilegibles', 'arbitro.ms',
  'arbitro.ids_juntados', 'arbitro.alias_por_arbitro', 'arbitro.ids_nuevos', 'arbitro.pares_iguales', 'arbitro.pares_distintos',
  'arbitro.contra_lo_recordado', 'arbitro.por_cita_exacta', 'arbitro.alias_en_dos', 'arbitro.cambio_por_edicion',
  'arbitro.juntados_recortados', 'arbitro.distintos_recortados', 'arbitro.alias_recortados', 'arbitro.en_el_tope',
  'arbitro.lineas_de_mas', 'arbitro.lineas_de_menos',
  // La variante por regla y los votos (14/12/2026, 19:50).
  'arbitro.juntadas_por_variante', 'arbitro.distintos_anulados', 'arbitro.variante_por_cadena',
  'arbitro.votos_0', 'arbitro.votos_1', 'arbitro.votos_2', 'arbitro.votos_3',
  // Las absorbidas (15/12/2026, e).
  'arbitro.absorbidas_recortadas', 'arbitro.absorbidas_mas_anchas',
  // La regla por todas las tarjetas (15/12/2026, a).
  'arbitro.variante_ambigua',
] as const;

type NombreDelArbitro = (typeof CONTADORES_DEL_ARBITRO)[number];

/** Los de un encendido sin fallo. `lineas`: las de prosa que se enseñan encendido y las que se enseñarían apagado. */
export function contadoresDelEncendido(c: CuentasDelEncendido, lineas: { encendido: number; apagado: number }): Record<NombreDelArbitro, number> {
  return {
    'arbitro.encendido': 1, 'arbitro.fallo': 0,
    'arbitro.tarjetas_miradas': c.tarjetasMiradas, 'arbitro.grupos_de_la_puerta': c.gruposDeLaPuerta,
    'arbitro.grupos_preguntados': c.gruposPreguntados, 'arbitro.grupos_sin_respuesta': c.gruposSinRespuesta,
    'arbitro.grupos_sin_lanzar_por_tope': c.gruposSinLanzarPorTope, 'arbitro.no_junta_por_descarte': c.noJuntaPorDescarte,
    'arbitro.sin_descartes': c.sinDescartes,
    'arbitro.llamadas': c.llamadas, 'arbitro.llamadas_fallidas': c.fallidas, 'arbitro.llamadas_por_tiempo': c.porTiempo,
    'arbitro.llamadas_ilegibles': c.ilegibles, 'arbitro.ms': c.ms,
    'arbitro.ids_juntados': c.idsJuntados, 'arbitro.alias_por_arbitro': c.aliasPorArbitro, 'arbitro.ids_nuevos': c.idsNuevos,
    'arbitro.pares_iguales': c.paresIguales, 'arbitro.pares_distintos': c.paresDistintos,
    'arbitro.contra_lo_recordado': c.contraLoRecordado, 'arbitro.por_cita_exacta': c.porCitaExacta,
    'arbitro.alias_en_dos': c.aliasEnDos, 'arbitro.cambio_por_edicion': c.cambioPorEdicion,
    'arbitro.juntados_recortados': c.juntadosRecortados, 'arbitro.distintos_recortados': c.distintosRecortados,
    'arbitro.alias_recortados': c.aliasRecortados, 'arbitro.en_el_tope': c.enElTope,
    'arbitro.lineas_de_mas': Math.max(0, lineas.encendido - lineas.apagado),
    'arbitro.lineas_de_menos': Math.max(0, lineas.apagado - lineas.encendido),
    'arbitro.juntadas_por_variante': c.juntadasPorVariante, 'arbitro.distintos_anulados': c.distintosAnulados,
    'arbitro.variante_por_cadena': c.variantePorCadena,
    'arbitro.votos_0': c.votos[0], 'arbitro.votos_1': c.votos[1], 'arbitro.votos_2': c.votos[2], 'arbitro.votos_3': c.votos[3],
    'arbitro.absorbidas_recortadas': c.absorbidasRecortadas, 'arbitro.absorbidas_mas_anchas': c.absorbidasMasAnchas,
    'arbitro.variante_ambigua': c.varianteAmbigua,
  };
}

/** La línea del registro: sólo cuentas. */
export function lineaDelArbitro(c: Partial<Record<NombreDelArbitro, number>>): string {
  if (c['arbitro.encendido'] !== 1) return '[arbitro] apagado';
  if (c['arbitro.fallo'] === 1) return '[arbitro] fallo=1 (salió lo de apagado)';
  return `[arbitro] ${CONTADORES_DEL_ARBITRO.slice(2).map(n => `${n.slice(8)}=${c[n] ?? 0}`).join(' | ')}`;
}
