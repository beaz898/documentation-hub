import type { Lote } from './lotes';

/**
 * LA LECTURA DE LA RESPUESTA DE UN LOTE (`claude/Plan_Fase2_En_Sombra.md`, §e): `{"consultas":[{"consulta":n,"marcados":[k…]}]}`.
 * Sólo números. Lo que no sea un pasaje de esa consulta se cuenta como marca inválida y no se guarda. Una respuesta que
 * no se puede leer pierde el lote entero; una parcial vale para las consultas que sí contestó, y las que faltan se
 * cuentan.
 */

export type MotivoDeMarcaInvalida = 'consulta_fuera_del_lote' | 'consulta_repetida' | 'pasaje_fuera_de_la_consulta' | 'marca_no_entera';

export interface MarcaInvalida {
  consulta: number | null;
  marca: number | null;
  motivo: MotivoDeMarcaInvalida;
}

export interface MarcaDeUnaPareja {
  consulta: number;
  documentId: string;
  trozo: number;
}

export type LecturaDelLote =
  | {
      ok: true;
      /** Las parejas marcadas, ya traducidas del número de pasaje al documento y su trozo. */
      marcadas: MarcaDeUnaPareja[];
      /** Las consultas del lote que tienen respuesta. */
      contestadas: number[];
      /** Las consultas del lote que no aparecen en la respuesta. */
      sinRespuesta: number[];
      /** Lo que no se guarda, con el número que marcó (null si no era un número de pasaje). */
      invalidas: MarcaInvalida[];
    }
  | { ok: false; motivo: 'no_es_json' | 'sin_lista_de_consultas' };

/** El JSON de la respuesta: de la primera llave a la última. Así vale también dentro de un bloque de código. Lo usan
 *  también las afirmaciones (`./afirmaciones/`): un criterio, un sitio. */
export function jsonDe(texto: string): unknown {
  const desde = texto.indexOf('{');
  const hasta = texto.lastIndexOf('}');
  if (desde < 0 || hasta <= desde) return undefined;
  try {
    return JSON.parse(texto.slice(desde, hasta + 1));
  } catch {
    return undefined;
  }
}

export function leerRespuestaDelLote(texto: string, lote: Lote): LecturaDelLote {
  const json = jsonDe(texto);
  if (json === undefined || json === null || typeof json !== 'object') return { ok: false, motivo: 'no_es_json' };
  const lista = (json as { consultas?: unknown }).consultas;
  if (!Array.isArray(lista)) return { ok: false, motivo: 'sin_lista_de_consultas' };

  const delLote = new Map(lote.consultas.map(c => [c.consulta, c]));
  const vistas = new Set<number>();
  const marcadas: MarcaDeUnaPareja[] = [];
  const invalidas: MarcaInvalida[] = [];

  for (const entrada of lista) {
    const n = (entrada as { consulta?: unknown } | null)?.consulta;
    const consulta = typeof n === 'number' && Number.isInteger(n) ? n : null;
    const c = consulta === null ? undefined : delLote.get(consulta);
    if (!c || consulta === null) { invalidas.push({ consulta, marca: null, motivo: 'consulta_fuera_del_lote' }); continue; }
    if (vistas.has(consulta)) { invalidas.push({ consulta, marca: null, motivo: 'consulta_repetida' }); continue; }
    vistas.add(consulta);
    const marcados = (entrada as { marcados?: unknown }).marcados;
    const deLaConsulta = new Map(c.pasajes.map(p => [p.numero, p]));
    const yaMarcados = new Set<number>();
    for (const m of Array.isArray(marcados) ? marcados : []) {
      if (typeof m !== 'number' || !Number.isInteger(m)) { invalidas.push({ consulta, marca: null, motivo: 'marca_no_entera' }); continue; }
      const p = deLaConsulta.get(m);
      if (!p) { invalidas.push({ consulta, marca: m, motivo: 'pasaje_fuera_de_la_consulta' }); continue; }
      if (yaMarcados.has(m)) continue;
      yaMarcados.add(m);
      marcadas.push({ consulta, documentId: p.documentId, trozo: p.trozo });
    }
  }
  const contestadas = lote.consultas.map(c => c.consulta).filter(c => vistas.has(c));
  const sinRespuesta = lote.consultas.map(c => c.consulta).filter(c => !vistas.has(c));
  return { ok: true, marcadas, contestadas, sinRespuesta, invalidas };
}
