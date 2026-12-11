import type { SupabaseClient } from '@supabase/supabase-js';
import type { PipelineCounters } from './counters';
import { TABLA, marcarDescartadas, type DiscrepanciaMarcable } from './descartes';
import {
  documentosAComparar, marcarPorTramo, textoActual,
  type DescarteConCitas, type HallazgoComparable, type ReconocidoPorTramo, type TextoActual,
} from './descarte-por-tramo';

/**
 * EL MARCADO DE LOS DESCARTES EN EL RÁPIDO — paso 6 de los descartes por tramo (director, 07/12/2026). Donde hoy el
 * rápido reconoce un descarte por la huella (`/api/analyze-v2` al responder y `/api/documents/[id]/analysis` al
 * reabrir), lo reconoce además por tramo (`descarte-por-tramo.ts`) entre los que la huella no reconoció. Nada más
 * cambia: el resultado es el mismo `dismissed: true`. El exhaustivo no pasa por aquí (el worker y el double-check
 * siguen con `leerDescartes`), y al reabrir un exhaustivo sólo se marca por la huella, como hoy.
 *
 * Los descartes sin citas (tablas, y los de prosa que la base rechazó en el paso 5) siguen sólo por la huella.
 *
 * NO LANZA. Si no se pueden leer los descartes o los textos, se enseña: un hallazgo sin comprobar sale sin tachar.
 * Las lecturas van inyectadas para que la decisión se pruebe sin Supabase; las de verdad son las dos de abajo.
 */
export interface DescartesDeLaOrg { huellas: Set<string>; conCitas: DescarteConCitas[] }

export const SIN_DESCARTES: DescartesDeLaOrg = { huellas: new Set(), conCitas: [] };

export type Marcable = DiscrepanciaMarcable & HallazgoComparable;
type NombreDeLista = 'discrepancies' | 'minorInconsistencies';

export interface Reconocimiento extends ReconocidoPorTramo { lista: NombreDeLista }

export interface DelRapidoMarcado<T> {
  discrepancies: T[] | undefined;
  minorInconsistencies: T[] | undefined;
  /** Los cuatro de la etapa `descartes`, también a cero. */
  contadores: PipelineCounters;
  reconocidos: Reconocimiento[];
}

export async function marcarLasDelRapido<T extends Marcable>(
  listas: { discrepancies?: T[]; minorInconsistencies?: T[] },
  params: {
    documentoEnRevision: string | null | undefined;
    descartes: DescartesDeLaOrg;
    leerTextos: (ids: string[]) => Promise<Map<string, string>>;
    /** El texto que se acaba de analizar, si el analizado es `documentoEnRevision`: su posición se midió sobre él. */
    analizado?: { id: string; texto: string };
  },
): Promise<DelRapidoMarcado<T>> {
  const { documentoEnRevision, descartes } = params;
  let porHuella = 0;
  const porLaHuella = (l: T[] | undefined): T[] | undefined => {
    if (!l || l.length === 0) return l;
    const m = marcarDescartadas(l, { documentoEnRevision, descartes: descartes.huellas });
    porHuella += m.filter((h, i) => h.dismissed && !l[i].dismissed).length;
    return m;
  };
  const tras = { discrepancies: porLaHuella(listas.discrepancies), minorInconsistencies: porLaHuella(listas.minorInconsistencies) };

  // TODOS, también los ya tachados por la huella: a ésos el tramo no los cuenta, pero les añade las huellas de los
  // otros descartes que los reconocen, para que «restaurar» los borre todos.
  const todos = [...(tras.discrepancies ?? []), ...(tras.minorInconsistencies ?? [])];
  const ids = documentosAComparar(todos, documentoEnRevision, descartes.conCitas);
  const textos = new Map<string, TextoActual>();
  if (ids.length > 0) {
    const propio = params.analizado && ids.includes(params.analizado.id) ? params.analizado : null;
    if (propio) textos.set(propio.id, textoActual(propio.texto));
    let leidos = new Map<string, string>();
    try {
      leidos = await params.leerTextos(ids.filter(id => id !== propio?.id));
    } catch (e) {
      console.warn(`[descartes] no se pudieron leer los textos para el tramo: ${e instanceof Error ? e.name : 'error'}`);
    }
    for (const [id, t] of leidos) textos.set(id, textoActual(t));
  }

  const reconocidos: Reconocimiento[] = [];
  let porDebajo = 0;
  let sinComprobar = 0;
  let porLaCorta = 0;
  const porTramo = (l: T[] | undefined, lista: NombreDeLista): T[] | undefined => {
    if (!l || l.length === 0 || ids.length === 0) return l;
    const m = marcarPorTramo(l, { documentoEnRevision, descartes: descartes.conCitas, textos });
    reconocidos.push(...m.reconocidos.map(r => ({ ...r, lista })));
    porDebajo += m.porDebajo;
    sinComprobar += m.sinComprobar;
    porLaCorta += m.porLaCorta;
    return m.lista;
  };
  return {
    discrepancies: porTramo(tras.discrepancies, 'discrepancies'),
    minorInconsistencies: porTramo(tras.minorInconsistencies, 'minorInconsistencies'),
    contadores: {
      'descartes.reconocidos_por_huella': porHuella,
      'descartes.reconocidos_por_tramo': reconocidos.length,
      'descartes.tramo_por_debajo': porDebajo,
      'descartes.tramo_sin_comprobar': sinComprobar,
      // De los reconocidos por tramo, los que sólo reconoce la corta entera dentro (opción C, 11/12/2026).
      'descartes.por_cita_corta': porLaCorta,
    },
    reconocidos,
  };
}

/**
 * LO QUE LLAMAN LAS RUTAS: UNA PIEZA DE MARCADO NO TUMBA UN ANÁLISIS (arquitecto, 07/12/2026). En `/api/analyze-v2`
 * el marcado va antes de guardar un análisis ya cobrado, y al reabrir va antes de devolver uno guardado: si lanzara,
 * el primero no se guardaría y el segundo no se abriría. Por eso nada de aquí sale con una excepción:
 *   · si lanza la lectura de los descartes → sin marcar;
 *   · si lanza el marcado entero → otra vez, sólo por la huella (como antes del paso 6);
 *   · si lanza también eso → sin marcar.
 * Cada salida se registra (sólo el tipo del error, nunca el mensaje: podría llevar texto del cliente) y se cuenta.
 * Sin marcar no hay cuentas de reconocimiento que dar: entonces sólo van los dos `descartes.fallo_*`.
 */
export async function marcarSinTumbar<T extends Marcable>(
  listas: { discrepancies?: T[]; minorInconsistencies?: T[] },
  params: {
    documentoEnRevision: string | null | undefined;
    leerDescartes: () => Promise<DescartesDeLaOrg>;
    /** `false` al reabrir un exhaustivo: sólo por la huella, como hoy. */
    conTramo: boolean;
    leerTextos: (ids: string[]) => Promise<Map<string, string>>;
    analizado?: { id: string; texto: string };
  },
): Promise<DelRapidoMarcado<T>> {
  const tipo = (e: unknown) => (e instanceof Error ? e.name : 'error');
  const sinMarcar = (): DelRapidoMarcado<T> => ({
    discrepancies: listas.discrepancies,
    minorInconsistencies: listas.minorInconsistencies,
    contadores: { 'descartes.fallo_solo_huella': 0, 'descartes.fallo_sin_marcar': 1 },
    reconocidos: [],
  });

  let leidos: DescartesDeLaOrg;
  try {
    leidos = await params.leerDescartes();
  } catch (e) {
    console.warn(`[descartes] no se pudieron leer los descartes (${tipo(e)}): se enseña sin marcar`);
    return sinMarcar();
  }
  const descartes = params.conTramo ? leidos : { huellas: leidos.huellas, conCitas: [] };
  const { leerDescartes: _l, conTramo: _c, ...resto } = params;

  try {
    const m = await marcarLasDelRapido(listas, { ...resto, descartes });
    return { ...m, contadores: { ...m.contadores, 'descartes.fallo_solo_huella': 0, 'descartes.fallo_sin_marcar': 0 } };
  } catch (e) {
    if (descartes.conCitas.length === 0) {
      console.warn(`[descartes] el marcado falló (${tipo(e)}): se enseña sin marcar`);
      return sinMarcar();
    }
    console.warn(`[descartes] el marcado falló (${tipo(e)}): se marca sólo por la huella`);
  }
  try {
    const m = await marcarLasDelRapido(listas, { ...resto, descartes: { huellas: descartes.huellas, conCitas: [] } });
    return { ...m, contadores: { ...m.contadores, 'descartes.fallo_solo_huella': 1, 'descartes.fallo_sin_marcar': 0 } };
  } catch (e) {
    console.warn(`[descartes] tampoco por la huella (${tipo(e)}): se enseña sin marcar`);
    return sinMarcar();
  }
}

/** El rastro de un reconocimiento por tramo: qué descarte y los dos porcentajes. Sin texto del cliente. */
export function lineaDelReconocimiento(analisis: string, r: Reconocimiento): string {
  const pct = (x: number) => `${(x * 100).toFixed(1)} %`;
  return `[descartes] reconocido por tramo | analisis=${analisis} | ${r.lista}[${r.indice}] | descarte=${r.huellaDelDescarte} | ` +
    `nuevo=${pct(r.porcentajes.nuevo)} | existente=${pct(r.porcentajes.existente)}`;
}

// ── Las lecturas de verdad ──────────────────────────────────────────────────

/** Los descartes de la organización: todas las huellas, y aparte los que tienen citas. Vacío si falla, como `leerDescartes`. */
export async function leerDescartesConCitas(supabase: SupabaseClient, orgId: string): Promise<DescartesDeLaOrg> {
  const { data, error } = await supabase.from(TABLA).select('fingerprint, doc_a, cita_a, doc_b, cita_b').eq('org_id', orgId);
  if (error) {
    console.warn(`[descartes] no se pudieron leer los de la org: ${error.code ?? 'sin_codigo'}`);
    return SIN_DESCARTES;
  }
  const filas = (data ?? []) as Array<{ fingerprint: string; doc_a: string | null; cita_a: string | null; doc_b: string | null; cita_b: string | null }>;
  return {
    huellas: new Set(filas.map(f => f.fingerprint)),
    conCitas: filas
      .filter(f => f.doc_a && f.cita_a && f.doc_b && f.cita_b)
      .map(f => ({ huella: f.fingerprint, doc_a: f.doc_a!, cita_a: f.cita_a!, doc_b: f.doc_b!, cita_b: f.cita_b! })),
  };
}

/** El `full_text` de hoy de esos documentos de la organización. Vacío si falla: entonces no se reconoce nada por tramo. */
export async function leerTextosActuales(supabase: SupabaseClient, orgId: string, ids: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (ids.length === 0) return out;
  const { data, error } = await supabase.from('documents').select('id, full_text').eq('org_id', orgId).in('id', ids);
  if (error) {
    console.warn(`[descartes] no se pudieron leer los textos: ${error.code ?? 'sin_codigo'}`);
    return out;
  }
  for (const f of (data ?? []) as Array<{ id: string; full_text: string | null }>) {
    if (f.full_text && f.full_text.trim().length > 0) out.set(f.id, f.full_text);
  }
  return out;
}
