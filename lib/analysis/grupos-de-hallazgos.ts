import { randomUUID } from 'node:crypto';
import { mergeCounters, type PipelineCounters } from './counters';
import { posicionDeLaCita, preparar, type LadoPreparado, type PosicionDeLaCita } from './posicion-de-las-citas';
import { alcanzaLaCitaDelGrupo, compararLado, llegaElLado } from './regla-del-tramo';
import type { Aparicion } from './ubicar-cita';
import type { FinalAnalysis, GrupoDeProsa } from './tipos-del-analisis-publicado';

/**
 * LOS GRUPOS DE PROSA, FASE 1: EL SERVIDOR, SIN CAMBIO VISIBLE (director, 08/12/2026).
 *
 * POR QUÉ. Con la memoria, NOR-10 enseña 16 contradicciones y siete son el mismo conflicto del §2.1 citado con frases
 * distintas: ningún par llega al 40 % en los dos lados (no son el mismo hallazgo), pero cada uno comparte una frase
 * entera con otro en UNO de los lados. Agrupar es cómo se ENSEÑAN y se cuentan; la identidad no se toca.
 *
 * EL CRITERIO. Dos contradicciones van al mismo grupo si son contra el mismo candidato y llegan en ALGUNO de los dos
 * lados (`llegaElLado`, de `regla-del-tramo.ts`: la misma regla del lado que la identidad, que exige los dos; el 40 %
 * o, desde el 10/12, una cita de 20 a 39 que está entera dentro de la otra, en el mismo sitio). Los grupos se encadenan. Se calcula
 * con TODAS, descartadas o no: el marcado va después y no lo mira. Ninguna tarjeta se quita, se funde ni cambia de
 * sitio: sólo gana el campo `grupo`.
 * FUERA: las filas de tabla (ya tienen su `groupId`, F-88), sin campo. SUELTA (grupo de una): la que no se puede
 * comparar, porque alguna de sus dos citas no está en el texto de ahora, mide menos de 20 caracteres normalizados
 * (`CITA_MINIMA_DE_LA_CORTA`; hasta el 10/12 era la cita mínima de 40), o su candidato no tiene texto hoy
 * (`grupos.sueltas_sin_comparar`).
 *
 * EL IDENTIFICADOR Y EL TÍTULO NO CAMBIAN ENTRE PASADAS mientras siga la tarjeta más antigua del grupo (la de
 * `memoria.desde` menor; a igual fecha, la primera de la lista). El título es el suyo, y la memoria la enseña tal cual
 * (`memoria-de-hallazgos.ts`, la tarjeta estable). El id es el `grupo.id` que ella trae de la pasada anterior
 * (`grupos.ids_heredados`); si no trae ninguno, o ya lo ha tomado un grupo más antiguo (un grupo que se partió), se
 * crea uno nuevo, opaco: no se deriva del contenido, para no fabricar una segunda identidad.
 *
 * UN PROBLEMA NO SE PARTE SOLO (director, 11/12/2026). Dos tarjetas que estaban en el mismo problema siguen en él:
 * (a) en la misma pasada, las que la memoria fundió siguen haciendo de puente (`puentes`, como si se agrupara antes de
 * fundir); (b) en las siguientes, las que traen guardado el mismo `grupo.id` van juntas. El caso: NOR-11, 11/12, el
 * lugar partido en dos tras fundir las tarjetas que lo unían (las dos que quedaron comparten el 39,8 % y el 35,0 %).
 *
 * FASE 2a (director, 08/12/2026): EL SITIO Y LA FRASE, para que la pantalla ordene y junte sin medir nada. `sitio` es
 * dónde empieza el grupo en el texto analizado (el primer carácter normalizado de la primera aparición de sus citas del
 * analizado), UNA sola medida: la de aquí, sobre el mismo texto con el que se agrupa. Sin cita del analizado ubicada,
 * sin sitio. `frase` junta dentro del grupo los puntos que llegan al 40 % por el lado del analizado (encadenados): la
 * pantalla enseña esa frase una vez. Se numeran 0, 1… por su sitio.
 */
type Contradiccion = FinalAnalysis['discrepancies'][number];

const ubicada = (p: PosicionDeLaCita): p is Extract<PosicionDeLaCita, { estado: 'ubicada' }> => p.estado === 'ubicada';

interface Comparable { i: number; candidato: string; n: readonly Aparicion[]; e: readonly Aparicion[] }

export function agrupar(a: {
  discrepancias: Contradiccion[];
  analizado: string;
  candidatos: ReadonlyMap<string, string>;
  nuevoId: () => string;
  /** Las que la memoria fundió en esta pasada (`recordar`, `puentes`): unen grupos y no se enseñan ni se cuentan. */
  puentes?: Contradiccion[];
}): { discrepancies: Contradiccion[]; tarjetas: number; grupos: number; mayor: number; contadores: PipelineCounters } {
  const analizado = preparar({ texto: a.analizado, trozos: [] });
  const lados = new Map<string, LadoPreparado>();
  const delCandidato = (id: string): LadoPreparado | null => {
    const t = a.candidatos.get(id);
    if (t === undefined) return null;
    if (!lados.has(id)) lados.set(id, preparar({ texto: t, trozos: [] }));
    return lados.get(id)!;
  };

  // Las que se enseñan son las `n` primeras; detrás, los puentes.
  const todas = [...a.discrepancias, ...(a.puentes ?? [])];
  const n = a.discrepancias.length;
  const nodos: number[] = [];
  const prosa: number[] = [];
  const comparables: Comparable[] = [];
  const sitioDe = new Map<number, number>();
  let sinComparar = 0;
  todas.forEach((d, i) => {
    if (d.origen === 'diff_tabular') return;
    nodos.push(i);
    if (i < n) prosa.push(i);
    const lado = d.existingDocumentId ? delCandidato(d.existingDocumentId) : null;
    const caben = alcanzaLaCitaDelGrupo(d.newDocSays ?? '') && alcanzaLaCitaDelGrupo(d.existingDocSays ?? '');
    const pn = posicionDeLaCita(analizado, d.newDocSays ?? '');
    if (ubicada(pn)) sitioDe.set(i, Math.min(...pn.apariciones.map(x => x.normalizado.inicio)));
    const pe = posicionDeLaCita(lado, d.existingDocSays ?? '');
    if (!lado || !caben || !ubicada(pn) || !ubicada(pe)) { if (i < n) sinComparar += 1; return; }
    comparables.push({ i, candidato: d.existingDocumentId!, n: pn.apariciones, e: pe.apariciones });
  });

  // Encadenar: cada par que llega en algún lado une sus dos grupos; si llega por el del analizado y las dos se enseñan,
  // también sus frases.
  const raiz = new Map<number, number>(nodos.map(i => [i, i]));
  const buscar = (x: number): number => { const r = raiz.get(x)!; return r === x ? x : buscar(r); };
  const raizDeFrase = new Map<number, number>(nodos.map(i => [i, i]));
  const buscarFrase = (x: number): number => { const r = raizDeFrase.get(x)!; return r === x ? x : buscarFrase(r); };
  // UN PROBLEMA NO SE PARTE SOLO (director, 11/12/2026): las que traen guardado el mismo problema (`grupo.id` de su
  // pasada) siguen juntas, aunque ya no esté en la lista la tarjeta que las unía.
  const conEseId = new Map<string, number>();
  for (const i of nodos) {
    const id = todas[i].grupo?.id;
    if (!id) continue;
    const otra = conEseId.get(id);
    if (otra === undefined) conEseId.set(id, i);
    else raiz.set(buscar(i), buscar(otra));
  }
  for (let p = 0; p < comparables.length; p++) {
    for (let q = p + 1; q < comparables.length; q++) {
      const x = comparables[p], y = comparables[q];
      if (x.candidato !== y.candidato) continue;
      const dx = todas[x.i], dy = todas[y.i];
      const porElAnalizado = llegaElLado(compararLado({ apariciones: x.n, cita: dx.newDocSays }, { apariciones: y.n, cita: dy.newDocSays }));
      if (porElAnalizado
        || llegaElLado(compararLado({ apariciones: x.e, cita: dx.existingDocSays }, { apariciones: y.e, cita: dy.existingDocSays }))) {
        raiz.set(buscar(y.i), buscar(x.i));
      }
      // LOS PUENTES UNEN PROBLEMAS, NO FRASES (arquitecto, 11/12): la frase se calcula sólo con las que se enseñan
      // (`i < n`). Un puente con la frase entera unía la firma y la retirada de NOR-10 en una sola línea.
      if (porElAnalizado && x.i < n && y.i < n) raizDeFrase.set(buscarFrase(y.i), buscarFrase(x.i));
    }
  }
  const miembros = new Map<number, number[]>();
  for (const i of prosa) miembros.set(buscar(i), [...(miembros.get(buscar(i)) ?? []), i]);

  // La más antigua de cada grupo: `memoria.desde` menor; a igual fecha (o sin fecha), la primera de la lista.
  const desde = (i: number) => a.discrepancias[i].memoria?.desde ?? '￿';
  const antigua = (g: number[]) => g.reduce((m, i) => (desde(i) < desde(m) ? i : m));
  const ordenados = [...miembros.values()].sort((g, h) => {
    const x = antigua(g), y = antigua(h);
    return desde(x) < desde(y) ? -1 : desde(x) > desde(y) ? 1 : x - y;
  });
  // El sitio de un conjunto de tarjetas: el menor de los suyos (Infinity si ninguna está ubicada en el analizado).
  const sitio = (g: number[]) => g.reduce((m, i) => Math.min(m, sitioDe.get(i) ?? Infinity), Infinity);
  const usados = new Set<string>();
  const grupoDe = new Map<number, GrupoDeProsa>();
  let heredados = 0;
  for (const g of ordenados) {
    const vieja = a.discrepancias[antigua(g)];
    const previo = vieja.grupo?.id;
    const id = previo && !usados.has(previo) ? previo : a.nuevoId();
    if (id === previo) heredados += 1;
    usados.add(id);
    const frases = new Map<number, number[]>();
    for (const i of g) frases.set(buscarFrase(i), [...(frases.get(buscarFrase(i)) ?? []), i]);
    // Dos frases distintas no empiezan en el mismo carácter (llegarían al 40 %), y un grupo de varias está ubicado entero.
    const enOrden = [...frases.values()].sort((f, h) => sitio(f) - sitio(h));
    const delGrupo = sitio(g);
    enOrden.forEach((f, frase) => {
      for (const i of f) grupoDe.set(i, { id, titulo: vieja.topic, ...(delGrupo < Infinity ? { sitio: delGrupo } : {}), frase });
    });
  }

  return {
    discrepancies: a.discrepancias.map((d, i) => (grupoDe.has(i) ? { ...d, grupo: grupoDe.get(i)! } : d)),
    tarjetas: prosa.length,
    grupos: miembros.size,
    mayor: Math.max(0, ...[...miembros.values()].map(g => g.length)),
    contadores: { 'grupos.sueltas_sin_comparar': sinComparar, 'grupos.ids_heredados': heredados },
  };
}

/** Si agrupar falla, cada tarjeta de prosa va sola, con el id que traiga si no está repetido. */
export function solas(discrepancias: Contradiccion[], nuevoId: () => string): Contradiccion[] {
  const usados = new Set<string>();
  return discrepancias.map(d => {
    if (d.origen === 'diff_tabular') return d;
    const previo = d.grupo?.id;
    const id = previo && !usados.has(previo) ? previo : nuevoId();
    usados.add(id);
    return { ...d, grupo: { id, titulo: d.topic, frase: 0 } };
  });
}

/**
 * LO QUE LLAMA LA RUTA, después de la memoria y antes del portero, el marcado y el guardado (que así lo guarda, y la
 * bandeja lo lee sin recalcular). NO LANZA: si la lectura de los candidatos o la decisión fallan, cada tarjeta va
 * sola, con `grupos.fallo: 1`, y el registro dice sólo el tipo del error. El registro, sólo números.
 */
export async function agruparSinTumbar(
  analysis: FinalAnalysis,
  p: {
    analizado: string; leerCandidatos: (ids: string[]) => Promise<Map<string, string>>; nuevoId?: () => string;
    /** Las fundidas por la memoria en esta pasada (`recordarSinTumbar`): sólo unen grupos. */
    puentes?: Contradiccion[];
  },
): Promise<FinalAnalysis> {
  const nuevoId = p.nuevoId ?? randomUUID;
  try {
    // Los candidatos de las que se enseñan bastan: un puente sólo une tarjetas de su mismo candidato.
    const ids = [...new Set(analysis.discrepancies.filter(d => d.origen !== 'diff_tabular' && d.existingDocumentId).map(d => d.existingDocumentId!))];
    const candidatos = await p.leerCandidatos(ids);
    const r = agrupar({ discrepancias: analysis.discrepancies, analizado: p.analizado, candidatos, nuevoId, puentes: p.puentes });
    const c = r.contadores;
    console.log(`[grupos] tarjetas=${r.tarjetas} | grupos=${r.grupos} | mayor=${r.mayor} | sueltas_sin_comparar=${c['grupos.sueltas_sin_comparar']} | ids_heredados=${c['grupos.ids_heredados']}`);
    return { ...analysis, discrepancies: r.discrepancies, pipelineCounters: mergeCounters(analysis.pipelineCounters, { ...c, 'grupos.fallo': 0 }) };
  } catch (e) {
    console.warn(`[grupos] falló (${e instanceof Error ? e.name : 'error'}): cada tarjeta va sola`);
    return { ...analysis, discrepancies: solas(analysis.discrepancies, nuevoId), pipelineCounters: mergeCounters(analysis.pipelineCounters, { 'grupos.fallo': 1 }) };
  }
}
