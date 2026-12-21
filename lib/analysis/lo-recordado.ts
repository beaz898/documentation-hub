import { normalize } from './normalize';
import { posicionDeLaCita, preparar, type LadoPreparado, type PosicionDelHallazgo } from './posicion-de-las-citas';
import { compararLado, esElMismo, esElMismoPorLaCorta, type LadoComparado } from './regla-del-tramo';
import type { FinalAnalysis, IdentidadDelHallazgo } from './tipos-del-analisis-publicado';

/**
 * LO RECORDADO, LA PIEZA COMÚN de la memoria del rápido (`memoria-de-hallazgos.ts`) y de su identificador
 * (`identidad-de-hallazgos.ts`, fase 1, 13/12/2026). Aquí está lo que la memoria hacía antes del identificador, sin
 * cambiar nada: qué se recuerda, la clave de la cita exacta, las posiciones en el texto de AHORA, «el mismo hallazgo»
 * (`esElMismo`) y QUÉ SE QUEDA AL FUNDIR (`elegir`). Las dos decisiones la usan; ninguna la recalcula.
 */
export type Contradiccion = FinalAnalysis['discrepancies'][number];
/** Una pasada guardada: cuándo, y sus contradicciones tal como se guardaron. */
export interface PasadaRecordada { creado: string; discrepancias: Contradiccion[]; /** 3c: el análisis guardado, para no leerlo dos veces. */ id?: string }

export function esRecordable(d: Contradiccion): boolean {
  return d.origen !== 'diff_tabular' && d.confidence !== 'posible'
    && (d.confirmedBy === 'juicio' || d.confirmedBy === 'estructura')
    && !!d.existingDocumentId && !!d.newDocSays?.trim() && !!d.existingDocSays?.trim();
}

/** La cita exacta: el candidato y las dos citas normalizadas. Una tarjeta estable se repite igual en cada pasada. */
export const claveDeLaCita = (d: Contradiccion): string =>
  JSON.stringify([d.existingDocumentId, normalize(d.newDocSays), normalize(d.existingDocSays)]);

/** Lo que decide cuál se queda al fundir: la suma de las dos citas, normalizadas. */
export const largo = (d: Contradiccion): number => normalize(d.newDocSays).length + normalize(d.existingDocSays).length;

/** Una tarjeta recordada que sigue: sus dos citas están en los dos textos de ahora. `puesto`, su sitio en la lista. */
export interface Vivo { d: Contradiccion; desde: string; p: PosicionDelHallazgo; puesto: number; clave: string }

/** Una tarjeta que se enseña, y lo que se le pega al fundir: la fecha más antigua, y el sitio y el grupo de la primera. */
export interface Linea {
  d: Contradiccion; posicion: PosicionDelHallazgo; desde: string; reencontrado: boolean;
  puesto: number; grupo: Contradiccion['grupo']; hallazgo?: IdentidadDelHallazgo;
}

export interface Preparado {
  vivos: Vivo[];
  quitadosPorFrase: number;
  quitadosSinCandidato: number;
  posicion: (d: Contradiccion) => PosicionDelHallazgo;
  /** «El mismo hallazgo» (`esElMismo`), sobre las posiciones de ahora; falso si no se pueden comparar. */
  casan: (a: Contradiccion, pa: PosicionDelHallazgo, b: Contradiccion, pb: PosicionDelHallazgo) => boolean;
  /** Si son el mismo SÓLO por la corta entera dentro (`memoria.fundidos_por_cita_corta`). */
  porLaCorta: (a: Contradiccion, pa: PosicionDelHallazgo, b: Contradiccion, pb: PosicionDelHallazgo) => boolean;
}

const ubicadas = (p: PosicionDelHallazgo) => p.nuevo.estado === 'ubicada' && p.existente.estado === 'ubicada';

/** Las posiciones, y lo recordado que sigue, sin repetir la misma cita exacta (la fecha `desde`, la más antigua). */
export function prepararLoRecordado(a: {
  memoria: PasadaRecordada[]; documento: string | null; analizado: string; candidatos: ReadonlyMap<string, string>;
}): Preparado {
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
  const compararLados = (x: Contradiccion, px: PosicionDelHallazgo, y: Contradiccion, py: PosicionDelHallazgo): [LadoComparado, LadoComparado] | null => {
    if (x.existingDocumentId !== y.existingDocumentId) return null;
    if (px.nuevo.estado !== 'ubicada' || px.existente.estado !== 'ubicada' || py.nuevo.estado !== 'ubicada' || py.existente.estado !== 'ubicada') return null;
    return [
      compararLado({ apariciones: px.nuevo.apariciones, cita: x.newDocSays }, { apariciones: py.nuevo.apariciones, cita: y.newDocSays }),
      compararLado({ apariciones: px.existente.apariciones, cita: x.existingDocSays }, { apariciones: py.existente.apariciones, cita: y.existingDocSays }),
    ];
  };

  const porClave = new Map<string, { d: Contradiccion; desde: string; clave: string }>();
  for (const pasada of a.memoria) {
    for (const d of pasada.discrepancias) {
      if (!esRecordable(d)) continue;
      const desde = d.memoria?.desde ?? pasada.creado;
      const clave = claveDeLaCita(d);
      const visto = porClave.get(clave);
      if (visto) { if (desde < visto.desde) visto.desde = desde; continue; }
      porClave.set(clave, { d, desde, clave });
    }
  }
  let quitadosPorFrase = 0;
  let quitadosSinCandidato = 0;
  const vivos: Vivo[] = [];
  for (const { d, desde, clave } of porClave.values()) {
    if (!delCandidato(d.existingDocumentId)) { quitadosSinCandidato += 1; continue; }
    const p = posicion(d);
    if (!ubicadas(p)) { quitadosPorFrase += 1; continue; }
    vivos.push({ d, desde, p, puesto: vivos.length, clave });
  }
  return {
    vivos, quitadosPorFrase, quitadosSinCandidato, posicion,
    casan: (x, px, y, py) => { const l = compararLados(x, px, y, py); return !!l && esElMismo(l[0], l[1]); },
    porLaCorta: (x, px, y, py) => { const l = compararLados(x, px, y, py); return !!l && esElMismoPorLaCorta(l[0], l[1]); },
  };
}

/**
 * QUÉ SE QUEDA (director, 11/12/2026, corrección de la C): el mayor número de tarjetas distintas entre sí. De las que
 * quedan por colocar se queda la que CASA CON MENOS de las que quedan por colocar, y las que casan con ella se funden
 * en ella; se repite hasta acabar. A igualdad, la de citas más largas (la suma de las dos); si sigue el empate, la
 * clave de la cita, que no depende del orden de la lista. Así una ancha con dos estrechas distintas dentro deja las
 * dos estrechas, y una ancha con recortes de sí misma se queda ella. Sobre `indices` de `vivos`; devuelve, en el orden
 * en que se eligen, la que se queda y las que se funden en ella.
 */
export function elegir(prep: Preparado, indices: readonly number[]): Array<{ i: number; fundidas: number[] }> {
  const v = prep.vivos;
  const casa = new Map<number, Set<number>>(indices.map(i => [i, new Set(indices.filter(j => j !== i && prep.casan(v[i].d, v[i].p, v[j].d, v[j].p)))]));
  const pendientes = new Set(indices);
  const conCuantas = (i: number) => [...casa.get(i)!].filter(j => pendientes.has(j)).length;
  const vaAntes = (i: number, j: number): boolean => {
    const ci = conCuantas(i), cj = conCuantas(j);
    if (ci !== cj) return ci < cj;
    const li = largo(v[i].d), lj = largo(v[j].d);
    if (li !== lj) return li > lj;
    return v[i].clave < v[j].clave;
  };
  const out: Array<{ i: number; fundidas: number[] }> = [];
  while (pendientes.size > 0) {
    const i = [...pendientes].reduce((m, j) => (vaAntes(j, m) ? j : m));
    const fundidas = [...pendientes].filter(j => casa.get(i)!.has(j));
    for (const j of [i, ...fundidas]) pendientes.delete(j);
    out.push({ i, fundidas });
  }
  return out;
}

/** La línea de la que se queda; quita del contenido el marcado de los descartes. */
export function lineaDe(prep: Preparado, i: number): Linea {
  const { d, p, desde, puesto } = prep.vivos[i];
  const { dismissed: _d, descartesQueLoReconocen: _q, ...limpio } = d as Contradiccion & { dismissed?: boolean; descartesQueLoReconocen?: string[] };
  return { d: limpio, posicion: p, desde, reencontrado: false, puesto, grupo: d.grupo };
}

/** Lo que se le pega a la que se queda de cada fundida: la fecha más antigua, y el sitio y el grupo de la primera. */
export function pegar(l: Linea, f: Vivo): void {
  if (f.desde < l.desde) l.desde = f.desde;
  if (f.puesto < l.puesto) { l.puesto = f.puesto; l.grupo = f.d.grupo; }
}

/** Lo que se devuelve: lo recordado en el orden de la lista, y lo nuevo detrás. */
export function armar(lineas: readonly Linea[], nuevas: readonly Contradiccion[]): Contradiccion[] {
  return [
    ...[...lineas].sort((x, y) => x.puesto - y.puesto).map(r => {
      const { grupo: _g, hallazgo: _h, ...sinGrupo } = r.d;
      return {
        ...sinGrupo, ...(r.grupo ? { grupo: r.grupo } : {}), posicion: r.posicion,
        memoria: { encontradaPorElJuez: r.reencontrado, desde: r.desde }, ...(r.hallazgo ? { hallazgo: r.hallazgo } : {}),
      };
    }),
    ...nuevas,
  ];
}

/** Una decisión de la memoria: las líneas, lo nuevo del juez, las fundidas (que hacen de puente) y cuántas por la corta. */
export interface Decision { lineas: Linea[]; nuevas: Contradiccion[]; puentes: Contradiccion[]; fundidosPorLaCorta: number }

/**
 * LA DECISIÓN SIN IDENTIFICADOR: la de antes del 13/12, tal cual. Reparte todo lo recordado con `elegir`, y lo que trae
 * el juez, si casa con varias de las que se quedan, marca reencontrada la de citas más largas; si no casa, es nuevo.
 * Es la que sale si la del identificador falla, y contra la que ésta cuenta líneas de más y de menos.
 */
export function decidirSinIds(prep: Preparado, nuevas: readonly Contradiccion[], ahora: string): Decision {
  const puentes: Contradiccion[] = [];
  let fundidosPorLaCorta = 0;
  const lineas = elegir(prep, prep.vivos.map((_, i) => i)).map(({ i, fundidas }) => {
    const v = prep.vivos[i];
    const l = lineaDe(prep, i);
    for (const j of fundidas) {
      const f = prep.vivos[j];
      puentes.push(f.d);
      if (prep.porLaCorta(v.d, v.p, f.d, f.p)) fundidosPorLaCorta += 1;
      pegar(l, f);
    }
    return l;
  });
  const lasNuevas: Contradiccion[] = [];
  for (const d of nuevas) {
    const p = d.origen === 'diff_tabular' ? null : prep.posicion(d);
    const suyo = p ? lineas.filter(r => prep.casan(r.d, r.posicion, d, p))
      .reduce<Linea | undefined>((m, r) => (!m || largo(r.d) > largo(m.d) ? r : m), undefined) : undefined;
    if (suyo) { suyo.reencontrado = true; puentes.push(d); if (prep.porLaCorta(suyo.d, suyo.posicion, d, p!)) fundidosPorLaCorta += 1; continue; }
    lasNuevas.push({ ...d, memoria: { encontradaPorElJuez: true, desde: ahora } });
  }
  return { lineas, nuevas: lasNuevas, puentes, fundidosPorLaCorta };
}
