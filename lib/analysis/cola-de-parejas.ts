import type { SupabaseClient } from '@supabase/supabase-js';
import type { PipelineCounters } from './counters';
import type { CandidateDocument, RerankedCandidate } from './types';
import { huellaDelTexto, leerVersionesDeLosCandidatos, TABLA_DE_LAS_PAREJAS, type EstadoDeLaPareja, type VersionDelCandidato } from './comparaciones-de-parejas';
import type { EstadoDeLaCriba } from './criba-en-sombra';
import { huellaDeLaPlantilla, interruptorParejaEntera } from './judge';
import { modeloDelJuez } from './modelo-del-juez';
import { errorParaElRegistro } from '@/lib/observability/error-para-el-registro';

/**
 * LA COLA (arquitecto, 20/12/2026, 22:00, y 21/12, 09:20, punto 4; commit 3b). En el rápido, y sólo con su interruptor,
 * sustituye al rerank: los documentos con indicios (la cola de la criba) se comparan a fondo en TANDAS de
 * `TAMANO_DE_LA_TANDA`, por orden, saltando los que ya se compararon con este mismo texto y este mismo juez. El análisis
 * dice cuántos lleva de cuántos (`cola`): «Comparado a fondo con N de M documentos con indicios.»
 *
 * EL ORDEN es una pieza que se cambia (`OrdenDeLaCola`). Hoy, el de la criba, el mejor pasaje con el preámbulo
 * (`criba-en-sombra.ts`): se le pregunta, no se recalcula.
 *
 * «YA COMPARADA» (b1, b2, b3): una fila de `comparaciones_de_parejas` de la organización con
 *   · el mismo texto del analizado (`analizado_hash`, la huella de `huellaDelTexto`);
 *   · el mismo juez: el mismo modelo y la misma huella de la plantilla;
 *   · el régimen de hoy: `pareja_entera` o `corte_honesto` (la tijera vieja no cuenta);
 *   · `estado` leída o cortada: la cortada cuenta como comparada, y el campo dice cuántas se leyeron en parte;
 *   · la misma versión del candidato: su `content_hash` de hoy; sin él, su id con la generación activa de hoy.
 * Una fallida no cuenta. Si la lectura de la tabla o de las versiones falla, nada cuenta como comparado: se compara
 * la primera tanda otra vez (`cola.fallo_al_leer`); falla hacia comparar de más, nunca hacia saltarse uno.
 *
 * LO SALTADO NO SE PIERDE (3c): de cada pareja ya comparada se sabe en qué análisis guardado se comparó
 * (`DondeSeComparo`, la fila de la tabla), y de ahí se traen sus hallazgos (`lo-ya-comparado.ts`).
 *
 * ⚠️ M PUEDE PASAR DE 25 (arquitecto, 21/12, 11:20, punto 3): la cola sale de los candidatos SIN el corte de los 25
 * afines (`todosLosCandidatos`), así que con un corpus grande M son muchas tandas de 5. Es justo lo que tendrían que
 * acortar las afirmaciones.
 *
 * Lo que NO hace: no toca la pantalla.
 */
export const INTERRUPTOR_DE_LA_COLA = 'ANALYSIS_COLA';

/** Documentos comparados a fondo por análisis (director, 20/12/2026, 22:00). */
export const TAMANO_DE_LA_TANDA = 5;

/** Los regímenes con los que una pareja cuenta como comparada: los de la pareja entera. */
export const REGIMENES_DE_HOY = ['pareja_entera', 'corte_honesto'] as const;

export function interruptorDeLaCola(): boolean {
  const valor = process.env[INTERRUPTOR_DE_LA_COLA];
  if (valor === '1') return true;
  if (valor !== undefined) console.warn(`[cola] ${INTERRUPTOR_DE_LA_COLA}="${valor}" no es "1": el interruptor se queda APAGADO`);
  return false;
}

/** El orden de la cola: de los documentos con indicios, sus ids en el orden en que se comparan. */
export type OrdenDeLaCola = (cola: ReadonlyArray<{ documentId: string }>) => string[];

/** El de hoy: el orden de la criba, tal cual (mejor pasaje, con el preámbulo; `criba-en-sombra.ts`). */
export const ordenPorMejorParecido: OrdenDeLaCola = cola => cola.map(d => d.documentId);

export type EstadoComparado = Extract<EstadoDeLaPareja, 'leida' | 'cortada'>;

/** Lo que se lee de cada fila de la tabla. */
export interface FilaComparada {
  candidato_document_id: string;
  candidato_hash: string | null;
  candidato_generacion: number | null;
  estado: EstadoComparado;
  analysis_result_id: string;
  created_at: string;
}

/** Dónde se comparó una pareja: el análisis guardado de su fila (de ahí se traen sus hallazgos, 3c), cuándo y cómo. */
export interface DondeSeComparo { estado: EstadoComparado; analisis: string; creado: string }

/** ¿Se comparó esta versión del candidato? Con `content_hash`, por la huella; sin él, por la generación activa. */
export function esLaMismaVersion(f: FilaComparada, v: VersionDelCandidato | undefined): boolean {
  if (!v) return false;
  if (v.hash !== null) return f.candidato_hash === v.hash;
  return f.candidato_hash === null && v.generacion !== null && f.candidato_generacion === v.generacion;
}

/** PURA: por candidato, si está comparado en su versión de hoy, cómo y dónde; leída gana a cortada, y a igualdad, la más reciente. */
export function comparadasDeHoy(
  filas: ReadonlyArray<FilaComparada>,
  versiones: ReadonlyMap<string, VersionDelCandidato>,
): Map<string, DondeSeComparo> {
  const out = new Map<string, DondeSeComparo>();
  for (const f of filas) {
    if (!esLaMismaVersion(f, versiones.get(f.candidato_document_id))) continue;
    const ya = out.get(f.candidato_document_id);
    const gana = !ya || (ya.estado === 'cortada' && f.estado === 'leida')
      || (ya.estado === f.estado && Date.parse(f.created_at) > Date.parse(ya.creado));
    if (gana) out.set(f.candidato_document_id, { estado: f.estado, analisis: f.analysis_result_id, creado: f.created_at });
  }
  return out;
}

export interface DecisionDeLaCola {
  /** Los ids que se comparan ahora, en orden. */
  tanda: string[];
  /** M: los documentos con indicios. */
  conIndicios: number;
  /** De los M, los ya comparados antes de este análisis, y de ésos los que se leyeron en parte. */
  comparadasAntes: number;
  leidasEnParteAntes: number;
  /** Sin comparar y sin candidato de la recuperación: no se pueden comparar. */
  sinCandidato: number;
  lecturaFallida: boolean;
  /** De las comparadas antes, dónde se comparó cada una: de ahí se traen sus hallazgos (3c). */
  traerDe: Map<string, DondeSeComparo>;
}

/** PURA: la tanda, los primeros sin comparar que tienen candidato, hasta `tamano`. */
export function decidirLaTanda(a: {
  orden: ReadonlyArray<string>;
  disponibles: ReadonlySet<string>;
  comparadas: ReadonlyMap<string, DondeSeComparo>;
  tamano: number;
  lecturaFallida: boolean;
}): DecisionDeLaCola {
  const tanda: string[] = [];
  let comparadasAntes = 0, leidasEnParteAntes = 0, sinCandidato = 0;
  const vistos = new Set<string>();
  const traerDe = new Map<string, DondeSeComparo>();
  for (const id of a.orden) {
    if (vistos.has(id)) continue;
    vistos.add(id);
    const donde = a.comparadas.get(id);
    if (donde !== undefined) {
      comparadasAntes += 1;
      if (donde.estado === 'cortada') leidasEnParteAntes += 1;
      traerDe.set(id, donde);
    } else if (!a.disponibles.has(id)) sinCandidato += 1;
    else if (tanda.length < a.tamano) tanda.push(id);
  }
  return { tanda, conIndicios: vistos.size, comparadasAntes, leidasEnParteAntes, sinCandidato, lecturaFallida: a.lecturaFallida, traerDe };
}

/** Lo que se guarda en `analysis.cola`. */
export interface CampoDeLaCola {
  version: 1;
  tamanoDeLaTanda: number;
  /** M. */
  conIndicios: number;
  /** N: las comparadas antes y las de esta tanda que el juez no falló. */
  comparadas: number;
  /** De las N, las que se leyeron en parte (estado cortada). */
  leidasEnParte: number;
  comparadasAntes: number;
  enLaTanda: number;
  fallidasEnLaTanda: number;
  /** M − N. */
  pendientes: number;
  sinCandidato: number;
  lecturaFallida: boolean;
}

/**
 * PURA: el campo y los contadores, con lo que pasó en la tanda (`estados`, por candidato, de `estadoDeLaPareja`). Un
 * candidato de la tanda sin estado, o fallido, no se comparó.
 */
export function cerrarLaCola(d: DecisionDeLaCola, estados: ReadonlyMap<string, EstadoDeLaPareja>): { campo: CampoDeLaCola; contadores: PipelineCounters } {
  let leidas = 0, cortadas = 0;
  for (const id of d.tanda) {
    const e = estados.get(id);
    if (e === 'leida') leidas += 1;
    else if (e === 'cortada') cortadas += 1;
  }
  const fallidas = d.tanda.length - leidas - cortadas;
  const comparadas = d.comparadasAntes + leidas + cortadas;
  const campo: CampoDeLaCola = {
    version: 1, tamanoDeLaTanda: TAMANO_DE_LA_TANDA, conIndicios: d.conIndicios, comparadas,
    leidasEnParte: d.leidasEnParteAntes + cortadas, comparadasAntes: d.comparadasAntes, enLaTanda: d.tanda.length,
    fallidasEnLaTanda: fallidas, pendientes: d.conIndicios - comparadas, sinCandidato: d.sinCandidato, lecturaFallida: d.lecturaFallida,
  };
  return {
    campo,
    contadores: {
      'cola.en_la_tanda': d.tanda.length, 'cola.fallidas_en_la_tanda': fallidas, 'cola.comparadas_antes': d.comparadasAntes,
      'cola.leidas_en_parte': campo.leidasEnParte, 'cola.pendientes': campo.pendientes, 'cola.sin_candidato': d.sinCandidato,
      'cola.fallo_al_leer': d.lecturaFallida ? 1 : 0, 'cola.sin_requisitos': 0,
    },
  };
}

/** PURA: los candidatos de la tanda, en su orden, como los dejaría el rerank. Nadie los valoró: `sin_declarar`. */
export function candidatosDeLaTanda(tanda: ReadonlyArray<string>, candidatos: ReadonlyArray<CandidateDocument>): RerankedCandidate[] {
  const porId = new Map(candidatos.map(c => [c.documentId, c]));
  return tanda.flatMap((id, i) => {
    const c = porId.get(id);
    return c ? [{
      documentId: c.documentId, documentName: c.documentName, source: c.source, fragments: c.fragments,
      rerankReason: `Cola: ${i + 1}.º de la tanda`, rerankConfidence: 'sin_declarar' as const,
    }] : [];
  });
}

export type LaColaDeLaPasada =
  | { estado: 'apagada' }
  /** Encendida, pero sin la criba calculada o sin la pareja entera: corre el rerank de siempre, y se cuenta. */
  | { estado: 'sin_requisitos' }
  | { estado: 'decidida'; decision: DecisionDeLaCola };

/**
 * ¿Corre la cola en esta pasada? Sólo en el rápido (el exhaustivo no lee el interruptor), con su interruptor, con la
 * criba calculada (su cola es el orden) y con la pareja entera (lo comparado se cuenta en ese régimen). NO LANZA.
 */
export async function laColaDeLaPasada(a: {
  exhaustivo: boolean;
  criba: EstadoDeLaCriba;
  supabase: SupabaseClient;
  orgId: string;
  textoDelAnalizado: string;
  candidatos: ReadonlyArray<CandidateDocument>;
}): Promise<LaColaDeLaPasada> {
  if (a.exhaustivo || !interruptorDeLaCola()) return { estado: 'apagada' };
  if (a.criba.estado !== 'calculada' || !interruptorParejaEntera()) return { estado: 'sin_requisitos' };
  const decision = await prepararLaCola({
    supabase: a.supabase, orgId: a.orgId, textoDelAnalizado: a.textoDelAnalizado, cola: a.criba.criba.cola,
    candidatos: a.candidatos, modelo: modeloDelJuez().modelo, plantilla: huellaDeLaPlantilla(),
  });
  return { estado: 'decidida', decision };
}

/** Una lectura de lo comparado que no llegó: con nombre, para que el registro la distinga de un fallo del código. */
export class LecturaDeLaColaFallida extends Error {
  constructor(que: string) { super(`lectura: ${que}`); this.name = 'LecturaDeLaColaFallida'; }
}

/** Las filas comparadas de este texto con este juez, de la organización. Lanza si la base devuelve error. */
async function leerLasFilas(supabase: SupabaseClient, a: { orgId: string; analizadoHash: string; modelo: string; plantilla: string }): Promise<FilaComparada[]> {
  const { data, error } = await supabase.from(TABLA_DE_LAS_PAREJAS)
    .select('candidato_document_id, candidato_hash, candidato_generacion, estado, analysis_result_id, created_at')
    .eq('org_id', a.orgId).eq('analizado_hash', a.analizadoHash)
    .eq('modelo_del_juez', a.modelo).eq('huella_de_la_plantilla', a.plantilla)
    .in('estado', ['leida', 'cortada']).in('lectura', [...REGIMENES_DE_HOY]);
  if (error) throw new LecturaDeLaColaFallida(error.code ?? 'sin_codigo');
  return (data ?? []) as FilaComparada[];
}

/** La decisión de la tanda, leyendo lo comparado. NO LANZA: si una lectura falla, nada cuenta como comparado. */
export async function prepararLaCola(a: {
  supabase: SupabaseClient;
  orgId: string;
  textoDelAnalizado: string;
  cola: ReadonlyArray<{ documentId: string }>;
  candidatos: ReadonlyArray<CandidateDocument>;
  modelo: string;
  plantilla: string;
  orden?: OrdenDeLaCola;
}): Promise<DecisionDeLaCola> {
  const orden = (a.orden ?? ordenPorMejorParecido)(a.cola);
  const disponibles = new Set(a.candidatos.map(c => c.documentId));
  let comparadas = new Map<string, DondeSeComparo>();
  let lecturaFallida = false;
  try {
    const [filas, versiones] = await Promise.all([
      leerLasFilas(a.supabase, { orgId: a.orgId, analizadoHash: huellaDelTexto(a.textoDelAnalizado), modelo: a.modelo, plantilla: a.plantilla }),
      leerVersionesDeLosCandidatos(a.supabase, a.orgId, orden),
    ]);
    if (versiones === null) throw new LecturaDeLaColaFallida('versiones');
    comparadas = comparadasDeHoy(filas, versiones);
  } catch (e) {
    lecturaFallida = true;
    console.error(`[cola] codigo=COLA_FALLO_AL_LEER; nada cuenta como comparado | org=${a.orgId} | ${errorParaElRegistro(e)}`);
  }
  const decision = decidirLaTanda({ orden, disponibles, comparadas, tamano: TAMANO_DE_LA_TANDA, lecturaFallida });
  // X, ESPERADO CERO: la cola sale de los mismos matches que los candidatos (`la-cola-sale-de-los-candidatos.test.ts`).
  if (decision.sinCandidato > 0) {
    console.warn(`[cola] codigo=COLA_SIN_CANDIDATO | org=${a.orgId} | x=${decision.sinCandidato} | m=${decision.conIndicios}`);
  }
  return decision;
}
