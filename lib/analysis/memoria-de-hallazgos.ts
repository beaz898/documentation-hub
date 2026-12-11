import type { SupabaseClient } from '@supabase/supabase-js';
import { esElegibleParaCorpus, type EstadoDeAnalisis } from '@/lib/documents/estado';
import { mergeCounters, type PipelineCounters } from './counters';
import { normalize } from './normalize';
import { posicionDeLaCita, preparar, type LadoPreparado, type PosicionDelHallazgo } from './posicion-de-las-citas';
import { compararLado, esElMismo, esElMismoPorLaCorta, type LadoComparado } from './regla-del-tramo';
import type { FinalAnalysis } from './tipos-del-analisis-publicado';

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
 * columna en que se guarda el de ahora: la bandeja y el modal de la bandeja; la subida del chat no tiene), los
 * `MAX_PASADAS_RECORDADAS` más recientes, de la bandeja y del modal, también sobre texto editado (director, decisión 5):
 * como todo se comprueba contra el texto que se analiza AHORA, lo que sólo existe en un borrador no sale en la bandeja,
 * y lo que está en los dos sí. Si cambian el prompt o el modelo del juez, la memoria sigue (decisión 3).
 *
 * QUÉ SE RECUERDA (`esRecordable`): sólo lo confirmado por el verificador (`confirmedBy` juicio o estructura), nunca lo
 * «posible», y sólo prosa: las filas de tabla las vuelve a sacar el diff, que no varía. Y sólo contra un candidato que
 * HOY es del corpus (`esElegibleParaCorpus`): un candidato nominado en una tanda no lo era «por concesión» para siempre.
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

export type Contradiccion = FinalAnalysis['discrepancies'][number];
/** Una pasada guardada: cuándo, y sus contradicciones tal como se guardaron. */
export interface PasadaRecordada { creado: string; discrepancias: Contradiccion[] }

export function esRecordable(d: Contradiccion): boolean {
  return d.origen !== 'diff_tabular' && d.confidence !== 'posible'
    && (d.confirmedBy === 'juicio' || d.confirmedBy === 'estructura')
    && !!d.existingDocumentId && !!d.newDocSays?.trim() && !!d.existingDocSays?.trim();
}

const ubicadas = (p: PosicionDelHallazgo) => p.nuevo.estado === 'ubicada' && p.existente.estado === 'ubicada';

/** Los dos lados comparados, o `null` si no se pueden comparar (otro candidato, o alguna cita sin ubicar). */
function compararLados(a: Contradiccion, pa: PosicionDelHallazgo, b: Contradiccion, pb: PosicionDelHallazgo): [LadoComparado, LadoComparado] | null {
  if (a.existingDocumentId !== b.existingDocumentId) return null;
  if (pa.nuevo.estado !== 'ubicada' || pa.existente.estado !== 'ubicada' || pb.nuevo.estado !== 'ubicada' || pb.existente.estado !== 'ubicada') return null;
  return [
    compararLado({ apariciones: pa.nuevo.apariciones, cita: a.newDocSays }, { apariciones: pb.nuevo.apariciones, cita: b.newDocSays }),
    compararLado({ apariciones: pa.existente.apariciones, cita: a.existingDocSays }, { apariciones: pb.existente.apariciones, cita: b.existingDocSays }),
  ];
}
const mismoHallazgo = (l: [LadoComparado, LadoComparado] | null) => !!l && esElMismo(l[0], l[1]);
const porLaCorta = (l: [LadoComparado, LadoComparado] | null) => !!l && esElMismoPorLaCorta(l[0], l[1]);

/** Lo que decide cuál se queda al fundir: la suma de las dos citas, normalizadas. */
const largo = (d: Contradiccion) => normalize(d.newDocSays).length + normalize(d.existingDocSays).length;

interface Recordado {
  d: Contradiccion; posicion: PosicionDelHallazgo; desde: string; reencontrado: boolean;
  /** El sitio en la lista y el grupo: los de la primera de la lista entre las fundidas. */
  puesto: number; grupo: Contradiccion['grupo'];
}

/** La decisión, pura. `memoria`, de la más reciente a la más antigua; `candidatos`, el `full_text` de hoy de los del corpus. */
export function recordar(a: {
  nuevas: Contradiccion[];
  memoria: PasadaRecordada[];
  documento: string;
  analizado: string;
  candidatos: ReadonlyMap<string, string>;
  ahora: string;
}): { discrepancies: Contradiccion[]; puentes: Contradiccion[]; contadores: PipelineCounters } {
  const analizado = preparar({ texto: a.analizado, trozos: [] });
  const lados = new Map<string, LadoPreparado>();
  const delCandidato = (id: string | undefined): LadoPreparado | null => {
    const t = id && id !== a.documento ? a.candidatos.get(id) : undefined;
    if (!id || t === undefined) return null;
    if (!lados.has(id)) lados.set(id, preparar({ texto: t, trozos: [] }));
    return lados.get(id)!;
  };
  const posicion = (d: Contradiccion): PosicionDelHallazgo => ({
    nuevo: posicionDeLaCita(analizado, d.newDocSays),
    existente: posicionDeLaCita(delCandidato(d.existingDocumentId), d.existingDocSays),
  });

  // Lo recordado, sin repetir la misma cita exacta (una tarjeta estable se repite igual en cada pasada guardada).
  const porClave = new Map<string, { d: Contradiccion; desde: string; clave: string }>();
  for (const pasada of a.memoria) {
    for (const d of pasada.discrepancias) {
      if (!esRecordable(d)) continue;
      const desde = d.memoria?.desde ?? pasada.creado;
      const clave = JSON.stringify([d.existingDocumentId, normalize(d.newDocSays), normalize(d.existingDocSays)]);
      const visto = porClave.get(clave);
      if (visto) { if (desde < visto.desde) visto.desde = desde; continue; }
      porClave.set(clave, { d, desde, clave });
    }
  }

  let quitadosPorFrase = 0;
  let quitadosSinCandidato = 0;
  const vivos: Array<{ d: Contradiccion; desde: string; p: PosicionDelHallazgo; puesto: number; clave: string }> = [];
  for (const { d, desde, clave } of porClave.values()) {
    if (!delCandidato(d.existingDocumentId)) { quitadosSinCandidato += 1; continue; }
    const p = posicion(d);
    if (!ubicadas(p)) { quitadosPorFrase += 1; continue; }
    vivos.push({ d, desde, p, puesto: vivos.length, clave });
  }
  // QUÉ SE QUEDA (director, 11/12/2026, corrección de la C): el mayor número de tarjetas distintas entre sí. De las que
  // quedan por colocar se queda la que CASA CON MENOS de las que quedan por colocar, y las que casan con ella se funden
  // en ella; se repite hasta acabar. A igualdad, la de citas más largas (la suma de las dos); si sigue el empate, la
  // clave de la cita, que no depende del orden de la lista. Así una ancha con dos estrechas distintas dentro deja las
  // dos estrechas, y una ancha con recortes de sí misma se queda ella.
  const casa = vivos.map((x, i) => vivos.map((y, j) => i !== j && mismoHallazgo(compararLados(x.d, x.p, y.d, y.p))));
  const pendientes = new Set(vivos.map((_, i) => i));
  const conCuantas = (i: number) => [...pendientes].filter(j => casa[i][j]).length;
  const vaAntes = (i: number, j: number): boolean => {
    const ci = conCuantas(i), cj = conCuantas(j);
    if (ci !== cj) return ci < cj;
    const li = largo(vivos[i].d), lj = largo(vivos[j].d);
    if (li !== lj) return li > lj;
    return vivos[i].clave < vivos[j].clave;
  };

  let fundidosPorLaCorta = 0;
  const recordados: Recordado[] = [];
  // Las fundidas, recordadas o del juez: no se enseñan, pero siguen uniendo grupos en esta pasada (`agrupar`, `puentes`).
  const puentes: Contradiccion[] = [];
  while (pendientes.size > 0) {
    const i = [...pendientes].reduce((m, j) => (vaAntes(j, m) ? j : m));
    const fundidas = [...pendientes].filter(j => casa[i][j]);
    const { d, p } = vivos[i];
    let { desde, puesto } = vivos[i];
    let grupo = d.grupo;
    for (const j of fundidas) {
      const f = vivos[j];
      puentes.push(f.d);
      if (f.desde < desde) desde = f.desde;
      if (f.puesto < puesto) { puesto = f.puesto; grupo = f.d.grupo; }
      if (porLaCorta(compararLados(d, p, f.d, f.p))) fundidosPorLaCorta += 1;
    }
    for (const j of [i, ...fundidas]) pendientes.delete(j);
    const { dismissed: _d, descartesQueLoReconocen: _q, ...limpio } = d as Contradiccion & { dismissed?: boolean; descartesQueLoReconocen?: string[] };
    recordados.push({ d: limpio, posicion: p, desde, reencontrado: false, puesto, grupo });
  }

  const nuevas: Contradiccion[] = [];
  for (const d of a.nuevas) {
    const p = d.origen === 'diff_tabular' ? null : posicion(d);

    // Si casa con varias recordadas, la reencontrada es la de citas más largas.
    const suyo = p ? recordados.filter(r => mismoHallazgo(compararLados(r.d, r.posicion, d, p)))
      .reduce<Recordado | undefined>((m, r) => (!m || largo(r.d) > largo(m.d) ? r : m), undefined) : undefined;
    if (suyo) { suyo.reencontrado = true; puentes.push(d); if (porLaCorta(compararLados(suyo.d, suyo.posicion, d, p!))) fundidosPorLaCorta += 1; continue; }
    nuevas.push({ ...d, memoria: { encontradaPorElJuez: true, desde: a.ahora } });
  }

  const enLaLista = [...recordados].sort((x, y) => x.puesto - y.puesto);
  return {
    discrepancies: [
      ...enLaLista.map(r => {
        const { grupo: _g, ...sinGrupo } = r.d;
        return { ...sinGrupo, ...(r.grupo ? { grupo: r.grupo } : {}), posicion: r.posicion, memoria: { encontradaPorElJuez: r.reencontrado, desde: r.desde } };
      }),
      ...nuevas,
    ],
    puentes,
    contadores: {
      'memoria.recordados': recordados.filter(r => !r.reencontrado).length,
      'memoria.reencontrados': recordados.filter(r => r.reencontrado).length,
      'memoria.nuevos': nuevas.length,
      'memoria.quitados_por_frase': quitadosPorFrase,
      'memoria.quitados_sin_candidato': quitadosSinCandidato,
      'memoria.fundidos_por_cita_corta': fundidosPorLaCorta,
    },
  };
}

/**
 * LO QUE LLAMA LA RUTA. NO LANZA: el análisis ya está cobrado. Si la memoria falla (la lectura de las pasadas o la de
 * los candidatos devuelve error, o la decisión lanza), el análisis sale como sale hoy, sin memoria, con
 * `memoria.fallo: 1`; el registro dice sólo el tipo del error. Sin documento (la subida del chat) o con un duplicado
 * no corre: sin contadores. Lo recordado no se pierde por un fallo: sigue en las pasadas guardadas y vuelve en la siguiente.
 */
export async function recordarSinTumbar(
  analysis: FinalAnalysis,
  p: {
    documento: string | null | undefined;
    leerMemoria: (documento: string) => Promise<PasadaRecordada[]>;
    leerCandidatos: (ids: string[]) => Promise<Map<string, string>>;
    analizado: string;
    ahora: string;
    /** Si se da, se llena con las fundidas de esta pasada, para `agruparSinTumbar` (un problema no se parte solo). */
    puentes?: Contradiccion[];
  },
): Promise<FinalAnalysis> {
  // Un duplicado (exacto por el hash, o el juez con `duplicado_exacto`) no lleva memoria: su respuesta es otra.
  if (!p.documento || analysis.isDuplicate) return analysis;
  const documento = p.documento;
  try {
    const memoria = await p.leerMemoria(documento);
    const ids = new Set<string>();
    for (const d of [...memoria.flatMap(m => m.discrepancias.filter(esRecordable)), ...analysis.discrepancies]) {
      if (d.existingDocumentId && d.existingDocumentId !== documento) ids.add(d.existingDocumentId);
    }
    const candidatos = await p.leerCandidatos([...ids]);
    const r = recordar({ nuevas: analysis.discrepancies, memoria, documento, analizado: p.analizado, candidatos, ahora: p.ahora });
    const c = r.contadores;
    console.log(`[memoria] recordados=${c['memoria.recordados']} | reencontrados=${c['memoria.reencontrados']} | nuevos=${c['memoria.nuevos']} | quitados_por_frase=${c['memoria.quitados_por_frase']} | quitados_sin_candidato=${c['memoria.quitados_sin_candidato']} | fundidos_por_cita_corta=${c['memoria.fundidos_por_cita_corta']}`);
    p.puentes?.push(...r.puentes);
    return { ...analysis, discrepancies: r.discrepancies, pipelineCounters: mergeCounters(analysis.pipelineCounters, { ...c, 'memoria.fallo': 0 }) };
  } catch (e) {
    console.warn(`[memoria] falló (${e instanceof Error ? e.name : 'error'}): el análisis sale sin memoria`);
    return { ...analysis, pipelineCounters: mergeCounters(analysis.pipelineCounters, { 'memoria.fallo': 1 }) };
  }
}

// ── Las lecturas de verdad. LANZAN si la base devuelve error: «no llegó» no es «no hay nada» (B.138) ──────────────

export class LecturaDeLaMemoriaFallida extends Error {
  constructor(codigo: string) { super(`código ${codigo}`); this.name = 'LecturaDeLaMemoriaFallida'; }
}

/** Las contradicciones de los rápidos guardados del documento, de la más reciente a la más antigua. */
export async function leerMemoria(supabase: SupabaseClient, orgId: string, documento: string): Promise<PasadaRecordada[]> {
  const { data, error } = await supabase.from('analysis_results')
    .select('created_at, discrepancias:analysis->discrepancies')
    .eq('org_id', orgId).eq('document_id', documento).eq('analysis_type', 'quick')
    .order('created_at', { ascending: false }).limit(MAX_PASADAS_RECORDADAS);
  if (error) throw new LecturaDeLaMemoriaFallida(error.code ?? 'sin_codigo');
  return ((data ?? []) as unknown as Array<{ created_at: string; discrepancias: unknown }>)
    .map(f => ({ creado: new Date(f.created_at).toISOString(), discrepancias: Array.isArray(f.discrepancias) ? (f.discrepancias as Contradiccion[]) : [] }));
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
