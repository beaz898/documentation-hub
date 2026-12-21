import type { SupabaseClient } from '@supabase/supabase-js';
import type { PipelineCounters } from './counters';
import type { DondeSeComparo } from './cola-de-parejas';
import { claveDeLaCita, esRecordable, type Contradiccion, type PasadaRecordada } from './lo-recordado';
import type { FinalAnalysis } from './tipos-del-analisis-publicado';
import type { GrupoDeTablas } from './types';
import { errorParaElRegistro } from '@/lib/observability/error-para-el-registro';

/**
 * LO YA COMPARADO NO SE PIERDE (arquitecto, 21/12/2026, 09:20, punto 4c; commit 3c). Con la cola, el juez sólo lee la
 * tanda; lo que encontró en las parejas que la cola salta se TRAE del análisis guardado donde se comparó cada una (la
 * fila de `comparaciones_de_parejas` dice cuál: `DondeSeComparo`), sin depender de la ventana de la memoria.
 *
 * QUÉ SE TRAE, de ese análisis, lo que lleva el id del candidato (`existingDocumentId`; en el rápido lo ponen siempre
 * `construirDiscrepancias` y `construirOverlaps`, `synthesize.ts`): contradicciones, solapamientos, inconsistencias
 * menores y los grupos de tablas (`documentoExistenteId`).
 *
 * UNA IDENTIDAD: las contradicciones que la memoria sabe recordar (`esRecordable`) van a la memoria como una pasada más
 * (`pasadas`), y la memoria decide si son la misma que una suya, con su regla y su id: así no salen dos veces, y la marca
 * dice que no las encontró el juez en esta pasada. Lo demás (filas de tabla, «posibles», solapamientos, menores) la
 * memoria no lo guarda, y es de candidatos que no están en la tanda: se añade tal cual (`aLaVista`), sin repetir.
 * Si la memoria falla o no corre, lo recordable se enseña igual (`sinLaMemoria`). Los descartes, después, como hoy.
 */

type Solapamiento = FinalAnalysis['overlaps'][number];
type Menor = NonNullable<FinalAnalysis['minorInconsistencies']>[number];

/** Lo que se lee de un análisis guardado. */
export interface AnalisisGuardado {
  id: string;
  creado: string;
  discrepancias: Contradiccion[];
  solapamientos: Solapamiento[];
  menores: Menor[];
  tablas: GrupoDeTablas[];
}

export interface LoTraido {
  /** Lo recordable, por análisis de origen, para la memoria. */
  pasadas: PasadaRecordada[];
  /** Lo que se añade tal cual. */
  aLaVista: { discrepancies: Contradiccion[]; overlaps: Solapamiento[]; minorInconsistencies: Menor[]; tableDiffs: GrupoDeTablas[] };
}

export const nadaTraido = (): LoTraido => ({ pasadas: [], aLaVista: { discrepancies: [], overlaps: [], minorInconsistencies: [], tableDiffs: [] } });

/** La marca de algo traído: no lo encontró el juez en esta pasada, y se conoce desde que se conocía. */
const traida = (d: Contradiccion, creado: string): Contradiccion =>
  ({ ...d, memoria: { encontradaPorElJuez: false, desde: d.memoria?.desde ?? creado } });

/** PURA: de cada análisis guardado, lo de sus candidatos comparados, repartido entre la memoria y lo que se añade. */
export function separarLoTraido(
  guardados: ReadonlyArray<AnalisisGuardado>,
  traerDe: ReadonlyMap<string, DondeSeComparo>,
): { traido: LoTraido; contadores: PipelineCounters } {
  const porAnalisis = new Map<string, Set<string>>();
  for (const [candidato, d] of traerDe) porAnalisis.set(d.analisis, (porAnalisis.get(d.analisis) ?? new Set()).add(candidato));
  const traido = nadaTraido();
  const leidos = new Set<string>();
  for (const g of guardados) {
    const suyos = porAnalisis.get(g.id);
    if (!suyos || leidos.has(g.id)) continue;
    leidos.add(g.id);
    const delCandidato = (id: string | undefined) => id !== undefined && suyos.has(id);
    const contradicciones = g.discrepancias.filter(d => delCandidato(d.existingDocumentId));
    const recordables = contradicciones.filter(esRecordable);
    if (recordables.length > 0) traido.pasadas.push({ id: g.id, creado: g.creado, discrepancias: recordables });
    traido.aLaVista.discrepancies.push(...contradicciones.filter(d => !esRecordable(d)).map(d => traida(d, g.creado)));
    traido.aLaVista.overlaps.push(...g.solapamientos.filter(o => delCandidato(o.existingDocumentId)));
    traido.aLaVista.minorInconsistencies.push(...g.menores.filter(m => delCandidato(m.existingDocumentId)));
    traido.aLaVista.tableDiffs.push(...g.tablas.filter(t => delCandidato(t.documentoExistenteId)));
  }
  const sinAnalisis = [...porAnalisis.entries()].filter(([id]) => !leidos.has(id)).reduce((n, [, cs]) => n + cs.size, 0);
  return {
    traido,
    contadores: {
      'cola.traidas_a_la_memoria': traido.pasadas.reduce((n, p) => n + p.discrepancias.length, 0),
      'cola.traidas_a_la_vista': traido.aLaVista.discrepancies.length,
      'cola.traidos_solapamientos': traido.aLaVista.overlaps.length,
      'cola.traidas_menores': traido.aLaVista.minorInconsistencies.length,
      'cola.traidos_grupos_de_tablas': traido.aLaVista.tableDiffs.length,
      'cola.traidas_sin_analisis': sinAnalisis,
      'cola.fallo_al_traer': 0,
    },
  };
}

/** PURA: lo traído que no pasa por la memoria, detrás de lo de esta pasada. */
export function juntarLoTraido(analysis: FinalAnalysis, a: LoTraido['aLaVista']): FinalAnalysis {
  const menores = [...(analysis.minorInconsistencies ?? []), ...a.minorInconsistencies];
  const tablas = [...(analysis.tableDiffs ?? []), ...a.tableDiffs];
  return {
    ...analysis,
    discrepancies: [...analysis.discrepancies, ...a.discrepancies],
    overlaps: [...analysis.overlaps, ...a.overlaps],
    ...(menores.length > 0 ? { minorInconsistencies: menores } : {}),
    ...(tablas.length > 0 ? { tableDiffs: tablas } : {}),
  };
}

/** PURA: la ventana de la memoria con lo traído, sin repetir un análisis (gana el de la ventana), de la más reciente a la más antigua. */
export function juntarLasPasadas(ventana: ReadonlyArray<PasadaRecordada>, traidas: ReadonlyArray<PasadaRecordada>): PasadaRecordada[] {
  const yaEstan = new Set(ventana.map(p => p.id).filter((id): id is string => id !== undefined));
  const nuevas = traidas.filter(p => p.id === undefined || !yaEstan.has(p.id));
  if (nuevas.length === 0) return [...ventana];
  return [...ventana, ...nuevas].sort((x, y) => Date.parse(y.creado) - Date.parse(x.creado));
}

/** PURA: lo recordable traído, cuando la memoria no corre o falla: tal cual, con su marca, sin repetir la misma cita. */
export function sinLaMemoria(traidas: ReadonlyArray<PasadaRecordada>): Contradiccion[] {
  const vistas = new Set<string>();
  const out: Contradiccion[] = [];
  for (const p of traidas) for (const d of p.discrepancias) {
    const k = claveDeLaCita(d);
    if (vistas.has(k)) continue;
    vistas.add(k);
    out.push(traida(d, p.creado));
  }
  return out;
}

export class LecturaDeLoComparadoFallida extends Error {
  constructor(codigo: string) { super(`código ${codigo}`); this.name = 'LecturaDeLoComparadoFallida'; }
}

const lista = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

/** Los análisis guardados, de la organización. LANZA si la base devuelve error. */
export async function leerLosAnalisis(supabase: SupabaseClient, orgId: string, ids: string[]): Promise<AnalisisGuardado[]> {
  const { data, error } = await supabase.from('analysis_results')
    .select('id, created_at, discrepancias:analysis->discrepancies, solapamientos:analysis->overlaps, menores:analysis->minorInconsistencies, tablas:analysis->tableDiffs')
    .eq('org_id', orgId).in('id', ids);
  if (error) throw new LecturaDeLoComparadoFallida(error.code ?? 'sin_codigo');
  return ((data ?? []) as unknown as Array<Record<string, unknown>>).map(f => ({
    id: String(f.id), creado: new Date(String(f.created_at)).toISOString(),
    discrepancias: lista(f.discrepancias), solapamientos: lista(f.solapamientos), menores: lista(f.menores), tablas: lista(f.tablas),
  }));
}

/** Lo que se trae de las parejas saltadas. NO LANZA: si la lectura falla, no se trae nada y se cuenta. */
export async function traerLoComparado(a: {
  supabase: SupabaseClient;
  orgId: string;
  traerDe: ReadonlyMap<string, DondeSeComparo>;
}): Promise<{ traido: LoTraido; contadores: PipelineCounters }> {
  const ids = [...new Set([...a.traerDe.values()].map(d => d.analisis))];
  try {
    const guardados = ids.length > 0 ? await leerLosAnalisis(a.supabase, a.orgId, ids) : [];
    return separarLoTraido(guardados, a.traerDe);
  } catch (e) {
    console.error(`[cola] codigo=COLA_FALLO_AL_TRAER; lo ya comparado no sale en esta pasada | org=${a.orgId} | ${errorParaElRegistro(e)}`);
    return { traido: nadaTraido(), contadores: { ...separarLoTraido([], new Map()).contadores, 'cola.fallo_al_traer': 1 } };
  }
}
