import type { SupabaseClient } from '@supabase/supabase-js';
import { esElegibleParaCorpus, type EstadoDeAnalisis } from '@/lib/documents/estado';
import { randomUUID } from 'node:crypto';
import { mergeCounters, type PipelineCounters } from './counters';
import { contadoresDelEncendido, lineaDelArbitro } from './contadores-del-arbitro';
import { deshacerLoJuntado } from './deshacer-lo-juntado';
import { decidirConIds } from './identidad-de-hallazgos';
import { armar, decidirSinIds, esRecordable, prepararLoRecordado, type Contradiccion, type Decision, type PasadaRecordada } from './lo-recordado';
import type { LlamarAlArbitro } from './preguntar-al-arbitro';
import { juntarLasPasadas, sinLaMemoria } from './lo-ya-comparado';
import { recordarConArbitro } from './recordar-con-arbitro';
import type { FinalAnalysis } from './tipos-del-analisis-publicado';

export { esRecordable, type Contradiccion, type PasadaRecordada } from './lo-recordado';

/**
 * LA MEMORIA DEL RÁPIDO: LO ENCONTRADO NO SE PIERDE (director, 07/12/2026; fases 1 y 2, sólo backend, sólo el rápido).
 *
 * POR QUÉ. El juez no encuentra lo mismo en cada pasada: sobre NOR-10, 94 contradicciones publicadas en 20 pasadas son
 * 12 hallazgos distintos, y alguno sale en 16 de 20 (`SQL_CHG_11`, 07/12). Tras cada rápido, las contradicciones de
 * pasadas anteriores del mismo documento que el juez no ha vuelto a encontrar se COMPRUEBAN: si sus dos citas siguen
 * en los dos textos de ahora (el que se analiza y el `full_text` de hoy del candidato), se quedan; si falta alguna, se
 * quitan. Lo nuevo se añade. Sin llamadas al modelo: es buscar texto (`posicionDeLaCita`, la de las posiciones).
 *
 * DE DÓNDE SE LEE. De los rápidos guardados del documento PROPIETARIO (`analysis_results.document_id`, la misma
 * columna en que se guarda el de ahora: la bandeja y el modal de la bandeja; la subida del chat no tiene, y desde el
 * 21/12, con la cola, se lee por la huella del texto: `leerMemoriaPorHuella`), los
 * `MAX_PASADAS_RECORDADAS` más recientes, de la bandeja y del modal, también sobre texto editado (director, decisión 5):
 * como todo se comprueba contra el texto que se analiza AHORA, lo que sólo existe en un borrador no sale en la bandeja,
 * y lo que está en los dos sí. Si cambian el prompt o el modelo del juez, la memoria sigue (decisión 3).
 *
 * QUÉ SE RECUERDA (`esRecordable`): sólo lo confirmado por el verificador (`confirmedBy` juicio o estructura), nunca lo
 * «posible», y sólo prosa: las filas de tabla las vuelve a sacar el diff, que no varía. Y sólo contra un candidato que
 * HOY es del corpus (`esElegibleParaCorpus`): un candidato nominado en una tanda no lo era «por concesión» para siempre.
 *
 * EL IDENTIFICADOR (13/12/2026, fase 1): la decisión se toma en `identidad-de-hallazgos.ts`, que da a cada tarjeta un
 * `hallazgo.id` estable y no vuelve a elegir entre lo ya conocido; la de antes (`decidirSinIds`, `lo-recordado.ts`)
 * se calcula también, para contar las líneas de más o de menos, y es la que sale si el identificador lanza.
 *
 * «EL MISMO HALLAZGO» es `esElMismo` (`regla-del-tramo.ts`, la misma de los descartes y, por lado, la de los grupos),
 * sobre las posiciones de las dos citas en el texto de AHORA: en los dos lados, el 40 % o, desde la opción C (director,
 * 11/12/2026), una cita de 20 a 39 entera dentro de la otra. Entre lo recordado, sin cierre, se queda EL MAYOR NÚMERO DE
 * TARJETAS DISTINTAS ENTRE SÍ (corrección de la C, director, 11/12): primero la que casa con menos de las que quedan, y
 * a igualdad la de citas más largas (en `recordar`). El resultado no depende del orden en que llegan.
 *
 * LA TARJETA ESTABLE (arquitecto): si un hallazgo de esta pasada es uno recordado, se enseña el RECORDADO tal cual
 * (título, citas y sitio en la lista); lo nuevo va detrás. El orden de lo recordado es el de la pasada más reciente.
 * Al FUNDIR recordados, la que se queda pone el contenido (título y citas), y de las fundidas se toman la
 * fecha `desde` más antigua y el SITIO EN LA LISTA y el `grupo` de la primera de la lista: los de antes de la C, para
 * que el grupo no pierda su id (`grupos-de-hallazgos.ts` lo hereda de la tarjeta que lo trae).
 * LA MARCA INTERNA (`memoria`, no se enseña): si el juez lo encontró en esta pasada y desde cuándo se conoce.
 * Los descartes se aplican después, igual a lo recordado que a lo nuevo (`marcarSinTumbar`, en la ruta).
 */
export const MAX_PASADAS_RECORDADAS = 50;

/**
 * La decisión, pura. `memoria`, de la más reciente a la más antigua; `candidatos`, el `full_text` de hoy de los del
 * corpus. Lo que hacía la memoria antes del 13/12 está en `lo-recordado.ts` (`decidirSinIds`); desde el 13/12 lo que
 * se devuelve es la decisión CON IDENTIFICADOR (`identidad-de-hallazgos.ts`). Las dos corren: la de antes es la que sale
 * si la del identificador lanza (`memoria.ids_fallo: 1`), y contra ella se cuentan las tarjetas que se enseñan de más y
 * de menos (`memoria.ids_lineas_de_mas` y `_de_menos`). Así «no pueden salir más líneas que hoy» tiene contador.
 */
export function recordar(a: {
  nuevas: Contradiccion[];
  memoria: PasadaRecordada[];
  documento: string | null;
  analizado: string;
  candidatos: ReadonlyMap<string, string>;
  ahora: string;
  nuevoId?: () => string;
}): { discrepancies: Contradiccion[]; puentes: Contradiccion[]; contadores: PipelineCounters } {
  // Fase 2 (14/12/2026): lo que juntó el árbitro se deshace antes de decidir (`deshacer-lo-juntado.ts`). Sin
  // `juntados` en la ventana, `memoria` es la misma: apagado y sin marcas del árbitro, todo como antes.
  const memoria = deshacerLoJuntado(a.memoria).memoria;
  const prep = prepararLoRecordado({ ...a, memoria });
  const sinIds = decidirSinIds(prep, a.nuevas, a.ahora);
  let elegida: Decision = sinIds;
  let ids: PipelineCounters;
  try {
    const conIds = decidirConIds(prep, memoria, a.nuevas, a.ahora, a.nuevoId ?? randomUUID);
    const lineas = (x: Decision) => x.lineas.length + x.nuevas.filter(d => d.origen !== 'diff_tabular').length;
    const c = conIds.cuentas;
    ids = {
      'memoria.ids_nuevos': c.nuevos, 'memoria.ids_por_cita_exacta': c.porCitaExacta, 'memoria.ids_por_regla': c.porRegla,
      'memoria.ids_cambio_por_edicion': c.cambioPorEdicion, 'memoria.ids_alias_recortados': c.aliasRecortados,
      'memoria.ids_en_el_tope': c.enElTope, 'memoria.ids_alias_en_dos': c.aliasEnDos,
      'memoria.ids_lineas_de_mas': Math.max(0, lineas(conIds) - lineas(sinIds)),
      'memoria.ids_lineas_de_menos': Math.max(0, lineas(sinIds) - lineas(conIds)),
      'memoria.ids_fallo': 0,
    };
    elegida = conIds;
  } catch (e) {
    console.warn(`[memoria] el identificador falló (${e instanceof Error ? e.name : 'error'}): sin ids, como antes`);
    ids = { 'memoria.ids_fallo': 1 };
  }
  return {
    discrepancies: armar(elegida.lineas, elegida.nuevas),
    puentes: elegida.puentes,
    contadores: {
      'memoria.recordados': elegida.lineas.filter(r => !r.reencontrado).length,
      'memoria.reencontrados': elegida.lineas.filter(r => r.reencontrado).length,
      'memoria.nuevos': elegida.nuevas.length,
      'memoria.quitados_por_frase': prep.quitadosPorFrase,
      'memoria.quitados_sin_candidato': prep.quitadosSinCandidato,
      'memoria.fundidos_por_cita_corta': elegida.fundidosPorLaCorta,
      ...ids,
    },
  };
}

/**
 * LO QUE LLAMA LA RUTA. NO LANZA: el análisis ya está cobrado. Si la memoria falla (la lectura de las pasadas o la de
 * los candidatos devuelve error, o la decisión lanza), el análisis sale como sale hoy, sin memoria, con
 * `memoria.fallo: 1`; el registro dice sólo el tipo del error. Sin documento (la subida del chat) o con un duplicado
 * no corre: sin contadores. Lo recordado no se pierde por un fallo: sigue en las pasadas guardadas y vuelve en la siguiente.
 *
 * 3c (21/12/2026, sólo con la cola): sin documento, la memoria se lee por la HUELLA del texto analizado (`porHuella`,
 * `leerMemoriaPorHuella`): los rápidos guardados sin documento con el mismo texto. Y lo recordable de las parejas que la
 * cola saltó (`traidas`, `lo-ya-comparado.ts`) entra como pasadas de más, sin repetir las de la ventana; si la memoria
 * falla o no corre, se enseña igual (`sinLaMemoria`).
 */
export async function recordarSinTumbar(
  analysis: FinalAnalysis,
  p: {
    documento: string | null | undefined;
    leerMemoria: (documento: string) => Promise<PasadaRecordada[]>;
    /** 3c, sólo con la cola: sin documento, la memoria por la huella del texto analizado. */
    porHuella?: { huella: string; leer: (huella: string) => Promise<PasadaRecordada[]> };
    /** 3c: lo recordable de las parejas que la cola saltó, traído de donde se compararon. */
    traidas?: PasadaRecordada[];
    leerCandidatos: (ids: string[]) => Promise<Map<string, string>>;
    analizado: string;
    ahora: string;
    /** Si se da, se llena con las fundidas de esta pasada, para `agruparSinTumbar` (un problema no se parte solo). */
    puentes?: Contradiccion[];
    /** El de los ids nuevos del identificador; sin él, `randomUUID`. */
    nuevoId?: () => string;
    /** El árbitro (fase 2), sólo si su interruptor está encendido (`interruptorDelArbitro`). Sin él, todo como hoy. */
    arbitro?: { llamar: LlamarAlArbitro; descartadas: (tarjetas: Contradiccion[]) => Promise<boolean[]> };
  },
): Promise<FinalAnalysis> {
  // Un duplicado (exacto por el hash, o el juez con `duplicado_exacto`) no lleva memoria: su respuesta es otra.
  if (analysis.isDuplicate) return analysis;
  const traidas = p.traidas ?? [];
  const conLasTraidas = (a: FinalAnalysis): FinalAnalysis =>
    (traidas.length > 0 ? { ...a, discrepancies: [...a.discrepancies, ...sinLaMemoria(traidas)] } : a);
  const documento = p.documento ?? null;
  const porHuella = p.porHuella;
  const leer = documento ? () => p.leerMemoria(documento) : porHuella ? () => porHuella.leer(porHuella.huella) : null;
  if (!leer) return conLasTraidas(analysis);
  try {
    const memoria = juntarLasPasadas(await leer(), traidas);
    const ids = new Set<string>();
    // Los candidatos de lo que vuelve al deshacer lo juntado también hacen falta (fase 2).
    for (const d of [...deshacerLoJuntado(memoria).memoria.flatMap(m => m.discrepancias.filter(esRecordable)), ...analysis.discrepancies]) {
      if (d.existingDocumentId && d.existingDocumentId !== documento) ids.add(d.existingDocumentId);
    }
    const candidatos = await p.leerCandidatos([...ids]);
    const r = recordar({ nuevas: analysis.discrepancies, memoria, documento, analizado: p.analizado, candidatos, ahora: p.ahora, nuevoId: p.nuevoId });
    const c = r.contadores;
    console.log(`[memoria] recordados=${c['memoria.recordados']} | reencontrados=${c['memoria.reencontrados']} | nuevos=${c['memoria.nuevos']} | quitados_por_frase=${c['memoria.quitados_por_frase']} | quitados_sin_candidato=${c['memoria.quitados_sin_candidato']} | fundidos_por_cita_corta=${c['memoria.fundidos_por_cita_corta']}`);
    console.log(c['memoria.ids_fallo'] === 1 ? '[memoria-ids] fallo=1'
      : `[memoria-ids] nuevos=${c['memoria.ids_nuevos']} | por_cita_exacta=${c['memoria.ids_por_cita_exacta']} | por_regla=${c['memoria.ids_por_regla']} | cambio_por_edicion=${c['memoria.ids_cambio_por_edicion']} | alias_recortados=${c['memoria.ids_alias_recortados']} | en_el_tope=${c['memoria.ids_en_el_tope']} | alias_en_dos=${c['memoria.ids_alias_en_dos']} | lineas_de_mas=${c['memoria.ids_lineas_de_mas']} | lineas_de_menos=${c['memoria.ids_lineas_de_menos']}`);
    if (p.arbitro) {
      // ENCENDIDO: lo de apagado ya está calculado y es lo que sale si el árbitro lanza (`arbitro.fallo: 1`).
      try {
        const e = await recordarConArbitro({ nuevas: analysis.discrepancies, memoria, documento, analizado: p.analizado, candidatos, ahora: p.ahora, nuevoId: p.nuevoId, ...p.arbitro });
        const prosa = (ds: Contradiccion[]) => ds.filter(d => d.origen !== 'diff_tabular').length;
        const del = contadoresDelEncendido(e.cuentas, { encendido: prosa(e.discrepancies), apagado: prosa(r.discrepancies) });
        console.log(lineaDelArbitro(del));
        const d = e.decision;
        p.puentes?.push(...d.puentes);
        return {
          ...analysis, discrepancies: e.discrepancies,
          pipelineCounters: mergeCounters(analysis.pipelineCounters, {
            'memoria.recordados': d.lineas.filter(x => !x.reencontrado).length, 'memoria.reencontrados': d.lineas.filter(x => x.reencontrado).length,
            'memoria.nuevos': d.nuevas.length, 'memoria.quitados_por_frase': e.preparado.quitadosPorFrase,
            'memoria.quitados_sin_candidato': e.preparado.quitadosSinCandidato, 'memoria.fundidos_por_cita_corta': d.fundidosPorLaCorta,
            'memoria.fallo': 0, ...del,
          }),
        };
      } catch (e) {
        console.warn(`[arbitro] falló (${e instanceof Error ? e.name : 'error'}): sale lo de apagado`);
        p.puentes?.push(...r.puentes);
        return { ...analysis, discrepancies: r.discrepancies, pipelineCounters: mergeCounters(analysis.pipelineCounters, { ...c, 'memoria.fallo': 0, 'arbitro.encendido': 1, 'arbitro.fallo': 1 }) };
      }
    }
    p.puentes?.push(...r.puentes);
    return { ...analysis, discrepancies: r.discrepancies, pipelineCounters: mergeCounters(analysis.pipelineCounters, { ...c, 'memoria.fallo': 0, 'arbitro.encendido': 0 }) };
  } catch (e) {
    console.warn(`[memoria] falló (${e instanceof Error ? e.name : 'error'}): el análisis sale sin memoria`);
    return { ...conLasTraidas(analysis), pipelineCounters: mergeCounters(analysis.pipelineCounters, { 'memoria.fallo': 1 }) };
  }
}

// ── Las lecturas de verdad. LANZAN si la base devuelve error: «no llegó» no es «no hay nada» (B.138) ──────────────

export class LecturaDeLaMemoriaFallida extends Error {
  constructor(codigo: string) { super(`código ${codigo}`); this.name = 'LecturaDeLaMemoriaFallida'; }
}

const COLUMNAS_DE_LA_MEMORIA = 'id, created_at, discrepancias:analysis->discrepancies';

function pasadas(data: unknown): PasadaRecordada[] {
  return ((data ?? []) as Array<{ id: string; created_at: string; discrepancias: unknown }>).map(f => ({
    id: f.id, creado: new Date(f.created_at).toISOString(),
    discrepancias: Array.isArray(f.discrepancias) ? (f.discrepancias as Contradiccion[]) : [],
  }));
}

/** Las contradicciones de los rápidos guardados del documento, de la más reciente a la más antigua. */
export async function leerMemoria(supabase: SupabaseClient, orgId: string, documento: string): Promise<PasadaRecordada[]> {
  const { data, error } = await supabase.from('analysis_results').select(COLUMNAS_DE_LA_MEMORIA)
    .eq('org_id', orgId).eq('document_id', documento).eq('analysis_type', 'quick')
    .order('created_at', { ascending: false }).limit(MAX_PASADAS_RECORDADAS);
  if (error) throw new LecturaDeLaMemoriaFallida(error.code ?? 'sin_codigo');
  return pasadas(data);
}

/**
 * 3c: las de los rápidos guardados SIN documento con el mismo texto (`huellaDelAnalizado`, que ponen las dos entradas
 * del pipeline desde el 18/12), de la más reciente a la más antigua. Los que ya tienen documento (los adoptó la
 * indexación) son de la memoria por documento.
 */
export async function leerMemoriaPorHuella(supabase: SupabaseClient, orgId: string, huella: string): Promise<PasadaRecordada[]> {
  const { data, error } = await supabase.from('analysis_results').select(COLUMNAS_DE_LA_MEMORIA)
    .eq('org_id', orgId).is('document_id', null).eq('analysis->>huellaDelAnalizado', huella).eq('analysis_type', 'quick')
    .order('created_at', { ascending: false }).limit(MAX_PASADAS_RECORDADAS);
  if (error) throw new LecturaDeLaMemoriaFallida(error.code ?? 'sin_codigo');
  return pasadas(data);
}

/** El `full_text` de hoy de los candidatos que HOY son del corpus. Uno borrado, fuera del corpus o sin texto no vuelve. */
export async function leerCandidatosDelCorpus(supabase: SupabaseClient, orgId: string, ids: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (ids.length === 0) return out;
  const { data, error } = await supabase.from('documents').select('id, full_text, analysis_status').eq('org_id', orgId).in('id', ids);
  if (error) throw new LecturaDeLaMemoriaFallida(error.code ?? 'sin_codigo');
  for (const f of (data ?? []) as Array<{ id: string; full_text: string | null; analysis_status: EstadoDeAnalisis }>) {
    if (esElegibleParaCorpus(f.analysis_status) && f.full_text && f.full_text.trim().length > 0) out.set(f.id, f.full_text);
  }
  return out;
}
