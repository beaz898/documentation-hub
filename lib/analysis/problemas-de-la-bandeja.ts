import { contarProblemas, type PuntoQueCuenta } from './cuenta-de-problemas';
import { marcarSinTumbar, SIN_DESCARTES, type DescartesDeLaOrg, type Marcable } from './marcar-descartes-del-rapido';

/**
 * LA CIFRA DE PROBLEMAS DE LA BANDEJA (director y arquitecto, 08/12/2026, fase 2a de los grupos). Hasta hoy la bandeja
 * enseña `contradictions_found`, que cuenta TODO lo guardado: lo descartado también, porque el tachado no se guarda (es
 * estado del usuario, no del análisis). Aquí cada análisis de la bandeja se marca AL LEER, con el mismo marcado que al
 * reabrir (`marcarSinTumbar`: por la huella y, en el rápido, por tramo), y se cuenta con `contarProblemas`. Un criterio,
 * en un sitio: la bandeja no decide qué está descartado, se lo pregunta al marcado.
 *
 * LO QUE CUESTA (condición del arquitecto: un documento sin descartes no lee ningún texto):
 *   · los descartes de la organización, UNA vez por bandeja, y sólo si algún análisis tiene contradicciones;
 *   · el `full_text` sólo de las parejas que tienen algún descarte con citas (`documentosAComparar`), y cada texto una
 *     sola vez por bandeja aunque lo pidan varios documentos.
 *
 * NO TUMBA: si el marcado se degrada o lanza, ese análisis cuenta sin descartar (`marcado: false`) y se cuenta en
 * `degradados`. Si los descartes no se pudieron leer (`leerDescartesConCitas` devuelve entonces `SIN_DESCARTES`, el mismo
 * objeto: no lanza), también: sin eso, un fallo de lectura saldría como «no hay descartes». Un texto que no se pudo leer
 * no degrada: el tramo de ese hallazgo sale «sin comprobar», como al reabrir, y se suma en `tramo_sin_comprobar`.
 * El registro, sólo números.
 */
export interface AnalisisDeLaBandeja { documento: string; analysis: unknown; tipo: string | null | undefined }
export interface ProblemasDelAnalisis { problemas: number; marcado: boolean }

export interface Lecturas {
  leerDescartes: () => Promise<DescartesDeLaOrg>;
  leerTextos: (ids: string[]) => Promise<Map<string, string>>;
  reloj?: () => number;
  /** Sólo para las pruebas: el marcado. Por defecto, el de siempre. */
  marcar?: typeof marcarSinTumbar;
}

/** Las contradicciones guardadas; lo que no sea un objeto (un jsonb raro) no se cuenta ni se marca. */
const contradiccionesDe = (analysis: unknown): Array<Marcable & PuntoQueCuenta> | null => {
  if (!analysis || typeof analysis !== 'object') return null;
  const d = (analysis as { discrepancies?: unknown }).discrepancies;
  return Array.isArray(d) ? (d.filter(x => !!x && typeof x === 'object') as Array<Marcable & PuntoQueCuenta>) : null;
};

export async function problemasDeLaBandeja<K extends AnalisisDeLaBandeja>(
  analisis: readonly K[],
  p: Lecturas,
): Promise<Map<K, ProblemasDelAnalisis | null>> {
  const reloj = p.reloj ?? Date.now;
  const marcar = p.marcar ?? marcarSinTumbar;
  const inicio = reloj();
  let descartes: Promise<DescartesDeLaOrg> | null = null;
  const leerDescartes = () => (descartes ??= p.leerDescartes().then(d => {
    if (d === SIN_DESCARTES) throw new Error('descartes_no_leidos');
    return d;
  }));
  const cache = new Map<string, string | null>();
  let consultas = 0;
  let caracteres = 0;
  let conTextos = 0;
  let pidioTextos = false;
  const leerTextos = async (ids: string[]) => {
    pidioTextos = true;
    const faltan = ids.filter(id => !cache.has(id));
    if (faltan.length > 0) {
      consultas += 1;
      const leidos = await p.leerTextos(faltan);
      for (const id of faltan) {
        const t = leidos.get(id) ?? null;
        cache.set(id, t);
        caracteres += t?.length ?? 0;
      }
    }
    const out = new Map<string, string>();
    for (const id of ids) { const t = cache.get(id); if (t) out.set(id, t); }
    return out;
  };

  const out = new Map<K, ProblemasDelAnalisis | null>();
  let marcados = 0;
  let degradados = 0;
  let sinComprobar = 0;
  for (const a of analisis) {
    const lista = contradiccionesDe(a.analysis);
    if (lista === null) { out.set(a, null); continue; }
    if (lista.length === 0) { out.set(a, { problemas: 0, marcado: true }); continue; }
    marcados += 1;
    pidioTextos = false;
    try {
      const m = await marcar({ discrepancies: lista }, {
        documentoEnRevision: a.documento, leerDescartes, conTramo: a.tipo === 'quick', leerTextos,
      });
      const c = m.contadores;
      sinComprobar += c['descartes.tramo_sin_comprobar'] ?? 0;
      const marcado = !c['descartes.fallo_sin_marcar'] && !c['descartes.fallo_solo_huella'];
      if (!marcado) degradados += 1;
      out.set(a, { problemas: contarProblemas(marcado ? m.discrepancies ?? lista : lista), marcado });
    } catch {
      degradados += 1;
      out.set(a, { problemas: contarProblemas(lista), marcado: false });
    }
    if (pidioTextos) conTextos += 1;
  }
  console.log(
    `[bandeja] problemas | analisis=${analisis.length} | marcados=${marcados} | con_textos=${conTextos} | ` +
    `consultas_de_texto=${consultas} | caracteres=${caracteres} | tramo_sin_comprobar=${sinComprobar} | degradados=${degradados} | ` +
    `ms=${reloj() - inicio}`,
  );
  return out;
}
