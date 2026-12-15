import type { TarjetaDelArbitro } from './enunciado-del-arbitro';
import { gruposDeLaPuerta } from './la-puerta';
import { esVariante, piezasDeLaVariante } from './variante-por-regla';
import { largo } from './lo-recordado';
import type { DecisionesDelArbitro } from './decisiones-del-arbitro';
import { ladosDe, type Miembro, type Preparacion } from './preparar-con-arbitro';

/** Los pasos 3, 3′ y 4 del identificador con el árbitro (su cabecera, en `identidad-con-arbitro.ts`). */
export const TOPE_DE_GRUPOS = 4;

/** Un grupo de la puerta que hay que preguntar: sus tarjetas, con la clave del miembro como id. */
export interface GrupoAPreguntar { clave: string; tarjetas: TarjetaDelArbitro[] }
export interface GrupoDeLaPuerta { clave: string; miembros: string[]; preguntar: boolean }

export interface Reparto {
  grupos: GrupoDeLaPuerta[];
  preguntas: GrupoAPreguntar[];
  /** Pares que no se juntan en esta pasada: los decididos distintos y los de D2. */
  prohibidos: Set<string>;
  /** Pares ya decididos iguales (dos conocidos que el árbitro ya juntó). */
  yaIguales: Array<[string, string]>;
  /** Pares de la variante (`variante-por-regla.ts`): se juntan por regla, sin preguntar. */
  porVariante: Array<[string, string]>;
  /** La pregunta con que el árbitro juntó un id (`DecisionesDelArbitro.enunciadoDe`), para la marca de la línea. */
  enunciadoDe: (id: string) => string | undefined;
  /** Los pares sin decidir de cada grupo que se pregunta, entre las cabezas de sus piezas de la variante. */
  sinDecidir: Map<string, Array<[string, string]>>;
  cuentas: { gruposDeLaPuerta: number; noJuntaPorDescarte: number; gruposSinLanzarPorTope: number; distintosAnulados: number; porCadena: number; varianteAmbigua: number };
}

export const parDe = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** Pasos 3 y 4: los grupos de la puerta por candidato, y cuáles se preguntan. `descartadas`, las claves descartadas. */
export function repartirEnLaPuerta(prepa: Preparacion, decisiones: DecisionesDelArbitro, descartadas: ReadonlySet<string>): Reparto {
  const porCandidato = new Map<string, Miembro[]>();
  for (const m of prepa.miembros) {
    const c = m.d.existingDocumentId ?? '';
    porCandidato.set(c, [...(porCandidato.get(c) ?? []), m]);
  }
  const r: Reparto = {
    grupos: [], preguntas: [], prohibidos: new Set(), yaIguales: [], porVariante: [], sinDecidir: new Map(), enunciadoDe: decisiones.enunciadoDe,
    cuentas: { gruposDeLaPuerta: 0, noJuntaPorDescarte: 0, gruposSinLanzarPorTope: 0, distintosAnulados: 0, porCadena: 0, varianteAmbigua: 0 },
  };
  const idDe = (m: Miembro) => (m.conocido !== undefined ? prepa.bloques[m.conocido].id : undefined);
  const d2 = (x: Miembro, y: Miembro) => descartadas.has(x.clave) !== descartadas.has(y.clave)
    && (r.prohibidos.add(parDe(x.clave, y.clave)), r.cuentas.noJuntaPorDescarte += 1, true);
  for (const ms of porCandidato.values()) {
    for (const g of gruposDeLaPuerta(ms.map(ladosDe))) {
      if (g.length < 2) continue;
      const suyos = g.map(i => ms[i]);
      const clave = `g${r.grupos.length + 1}`;
      r.cuentas.gruposDeLaPuerta += 1;
      // LA VARIANTE (a′), por regla y antes de nada, y manda sobre un «distintos» guardado. Desde el 15/12 (a, director):
      //   · ENTRE DOS IDS, por TODAS sus tarjetas: cada una de uno (la que enseña y las de dentro: juntados y absorbidas de
      //     la ventana, `tarjetas-de-dentro.ts`) es variante de cada una del otro, del mismo candidato, y sin D2;
      //   · CON UNA SIN ID, por la que el id enseña, como hasta ahora (un recorte dentro de la que se enseña no esconde nada);
      //   · UNA AMBIGUA (variante de dos que entre sí no lo son) no se junta por la regla con ninguna (`piezasDeLaVariante`).
      // D2 vale entre dos ids y entre dos que no se juntan por la regla. Una variante con una sin id no mira los descartes
      // (lo mismo que la cita exacta); si no se junta por la regla, se miran, como antes de a′.
      const cartas = (m: Miembro) => [{ d: m.d, p: m.p }, ...(m.conocido !== undefined ? prepa.bloques[m.conocido].dentro : [])];
      const porTodas = (x: Miembro, y: Miembro) => cartas(x).every(a => cartas(y).every(b =>
        a.d.existingDocumentId === b.d.existingDocumentId && esVariante(ladosDe(a), ladosDe(b))));
      const pares = suyos.flatMap((x, a) => suyos.slice(a + 1).map(y => {
        const variante = esVariante(ladosDe(x), ladosDe(y));
        const dosIds = !!(idDe(x) && idDe(y));
        const cerrado = (variante ? dosIds : true) && d2(x, y);
        return { x, y, variante: variante && !cerrado && (!dosIds || porTodas(x, y)), cerrado, sinMirarD2: variante && !dosIds };
      }));
      const piezas = piezasDeLaVariante(
        suyos.map(m => m.clave), pares.filter(q => q.variante).map(q => [q.x.clave, q.y.clave] as const),
        k => largo(suyos.find(m => m.clave === k)!.d),
      );
      r.cuentas.varianteAmbigua += piezas.ambiguas;
      r.porVariante.push(...piezas.pares);
      r.cuentas.porCadena += piezas.porCadena;
      // Entre piezas, como hasta ahora, y se pregunta el par de sus cabezas. Dentro, un «distintos» guardado se anula.
      const entre = new Map<string, { par: [string, string]; cerrado: boolean; abierto: boolean }>();
      for (const { x, y, cerrado: yaCerrado, sinMirarD2 } of pares) {
        const [ix, iy] = [idDe(x), idDe(y)];
        if (piezas.pieza(x.clave) === piezas.pieza(y.clave)) {
          if (ix && iy && decisiones.decidido(ix, iy) === 'distintos') r.cuentas.distintosAnulados += 1;
          continue;
        }
        const cerrado = yaCerrado || (sinMirarD2 && d2(x, y));
        const cabezas: [string, string] = [piezas.cabezaDe(x.clave), piezas.cabezaDe(y.clave)];
        const e = entre.get(parDe(...cabezas)) ?? { par: cabezas, cerrado: false, abierto: false };
        entre.set(parDe(...cabezas), e);
        if (cerrado || r.prohibidos.has(parDe(x.clave, y.clave))) { e.cerrado = true; continue; }
        const ya = ix && iy ? decisiones.decidido(ix, iy) : undefined;
        if (ya === 'distintos') { r.prohibidos.add(parDe(x.clave, y.clave)); e.cerrado = true; }
        else if (ya === 'iguales') { r.yaIguales.push([x.clave, y.clave]); e.cerrado = true; }
        else e.abierto = true;
      }
      const sinDecidir = [...entre.values()].filter(e => e.abierto && !e.cerrado).map(e => e.par);
      const preguntar = sinDecidir.length > 0 && r.preguntas.length < TOPE_DE_GRUPOS;
      if (sinDecidir.length > 0 && !preguntar) r.cuentas.gruposSinLanzarPorTope += 1;
      r.grupos.push({ clave, miembros: suyos.map(m => m.clave), preguntar });
      if (preguntar) {
        r.sinDecidir.set(clave, sinDecidir);
        const cabezas = suyos.filter(m => piezas.cabezaDe(m.clave) === m.clave);
        r.preguntas.push({ clave, tarjetas: cabezas.map(m => ({ id: m.clave, titulo: m.d.topic, analizado: m.d.newDocSays, candidato: m.d.existingDocSays })) });
      }
    }
  }
  return r;
}
