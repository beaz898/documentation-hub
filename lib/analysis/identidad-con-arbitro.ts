import { HUELLA_DE_LA_PREGUNTA, type TarjetaDelArbitro } from './enunciado-del-arbitro';
import { huellaDeLaCita, TOPE_DE_ALIAS } from './identidad-de-hallazgos';
import type { IdentidadDelHallazgo, JuntadoAlHallazgo } from './identidad-del-hallazgo';
import { gruposDeLaPuerta, type LadosDeLaTarjeta } from './la-puerta';
import { esVariante, piezasDeLaVariante } from './variante-por-regla';
import {
  claveDeLaCita, elegir, esRecordable, largo, lineaDe, pegar,
  type Contradiccion, type Decision, type Linea, type PasadaRecordada, type Preparado,
} from './lo-recordado';
import type { DecisionesDelArbitro } from './decisiones-del-arbitro';
import type { PosicionDelHallazgo } from './posicion-de-las-citas';

/**
 * EL IDENTIFICADOR CON EL ÁRBITRO (fase 2, director, 14/12/2026, 16:45). Es el camino ENCENDIDO; el apagado es la fase 1
 * (`identidad-de-hallazgos.ts`) tras deshacer lo juntado (`deshacer-lo-juntado.ts`). Para las tarjetas de prosa:
 *   1. LOS CONOCIDOS, como en la fase 1: cada id enseña su tarjeta de la pasada más reciente.
 *   2. LA CITA EXACTA (b del director): una tarjeta cuya huella está en los alias de un id es de ese id, sin preguntar; y
 *      dos tarjetas desconocidas con la misma huella son una.
 *   3. LA PUERTA (a): por candidato, sobre las que enseñan los conocidos y las desconocidas (`la-puerta.ts`). Fuera de la
 *      puerta, errores distintos sin preguntar. EL 40 % Y LA OPCIÓN C YA NO DECIDEN AQUÍ (d): ni `elegir` entre
 *      desconocidas ni colocar con `esElMismo`. (`elegir` sólo escoge qué variante enseña un id editado, como hoy.)
 *   3′. LA VARIANTE, POR REGLA (a′, director, 14/12, 19:45; `variante-por-regla.ts`), antes del árbitro: lo que junta no
 *      se pregunta, manda sobre un «distintos» guardado y al árbitro le llega como una sola tarjeta (la cabeza de su
 *      pieza, la de citas más largas). D2 vale entre dos ids. El juntado lleva `regla: 'variante'`: apagar no lo deshace.
 *   4. EL ÁRBITRO (c), sólo en los grupos de la puerta con algún par SIN DECIDIR (`decisiones-del-arbitro.ts`). D2 DEL
 *      DIRECTOR: un par con una tarjeta descartada y otra que no NO SE PREGUNTA y no se junta (quedan dos líneas). Como
 *      mucho `TOPE_DE_GRUPOS` grupos por pasada; el resto, a la siguiente.
 *   5. LO QUE SE JUNTA: lo ya decidido igual, y lo que junta el árbitro en un grupo con respuesta. Nunca un par decidido
 *      distinto ni uno de D2. Sin respuesta válida (fallida, cortada o ilegible: `null`), de ese grupo no se junta nada
 *      nuevo y sus pares siguen sin decidir. Con respuesta, cada par sin decidir queda decidido: igual si acaba en el
 *      mismo id, distinto si no. UN PAR DECIDIDO NO CAMBIA NUNCA: no se vuelve a preguntar.
 *   6. AL JUNTAR DOS O MÁS IDS se enseña la tarjeta de citas más largas, y SOBREVIVE SU ID (así deshacer devuelve a cada
 *      tarjeta el suyo). Los demás pasan a `juntados` con su tarjeta entera (D1 (a)), y sus alias al superviviente. La
 *      línea conserva la fecha más antigua y el sitio y el grupo de la primera, como `pegar`. Una desconocida que se
 *      junta con un conocido es un alias suyo: la tarjeta que enseña el conocido no cambia.
 * Todo id que pasó por un reparto con respuesta queda `por: 'arbitro'`, con la huella de la pregunta; y lo que se vuelve
 * a juntar por una decisión suya o lleva juntados suyos, con la pregunta con que se juntaron (la marca de e), 19:17).
 */
export const TOPE_DE_GRUPOS = 4;
export const TOPE_DE_JUNTADOS = 16;
export const TOPE_DE_DISTINTOS = 64;

/** Un miembro de la puerta: la tarjeta que enseña un conocido, una recordada sin id, o una del juez sin id. */
export interface Miembro {
  clave: string;
  d: Contradiccion;
  p: PosicionDelHallazgo;
  huella: string;
  conocido?: number;
  vivo?: number;
  juez?: true;
  /** Las del juez con la misma huella que ésta: sólo hacen de puente. */
  iguales: Contradiccion[];
}
interface Bloque { id: string; marcas: IdentidadDelHallazgo; previos: string[]; linea: Linea }

export interface Preparacion {
  bloques: Bloque[];
  miembros: Miembro[];
  puentes: Contradiccion[];
  fundidosPorLaCorta: number;
  cuentas: { porCitaExacta: number; aliasEnDos: number; cambioPorEdicion: number };
}

const ladosDe = (m: Pick<Miembro, 'd' | 'p'>): LadosDeLaTarjeta => ({
  analizado: m.p.nuevo.estado === 'ubicada' ? { apariciones: m.p.nuevo.apariciones, cita: m.d.newDocSays } : null,
  candidato: m.p.existente.estado === 'ubicada' ? { apariciones: m.p.existente.apariciones, cita: m.d.existingDocSays } : null,
});

/** Pasos 1 y 2: los conocidos con sus tarjetas, y los miembros que irán a la puerta. */
export function prepararConArbitro(prep: Preparado, memoria: PasadaRecordada[], nuevas: readonly Contradiccion[]): Preparacion {
  const v = prep.vivos;
  const cuentas = { porCitaExacta: 0, aliasEnDos: 0, cambioPorEdicion: 0 };
  const conocidos = new Map<string, { marcas: IdentidadDelHallazgo; mostrada: string; alias: string[] }>();
  // Un id que va en los `juntados` de otro, en la pasada más reciente que los nombra, ya no es un conocido: sus
  // tarjetas viejas son del que lo absorbió (sus huellas están en los alias de aquél). Si después se apagó, la pasada
  // apagada lo trae suelto antes y es un conocido más.
  const absorbidos = new Set<string>();
  for (const pasada of memoria) {
    for (const d of pasada.discrepancias) {
      const h = d.hallazgo;
      if (!h || typeof h.id !== 'string' || !esRecordable(d) || conocidos.has(h.id) || absorbidos.has(h.id)) continue;
      if (Array.isArray(h.juntados)) for (const j of h.juntados) if (j && typeof j.id === 'string' && !conocidos.has(j.id)) absorbidos.add(j.id);
      const alias = Array.isArray(h.alias) ? h.alias.filter((x): x is string => typeof x === 'string') : [];
      const propia = huellaDeLaCita(d);
      conocidos.set(h.id, { marcas: h, mostrada: claveDeLaCita(d), alias: alias.includes(propia) ? alias : [propia, ...alias] });
    }
  }
  const aliasDe = new Map<string, string>();
  const enDos = new Set<string>();
  const anotar = (h: string, id: string) => { const ya = aliasDe.get(h); if (ya === undefined) aliasDe.set(h, id); else if (ya !== id) enDos.add(h); };
  for (const [id, c] of conocidos) anotar(c.alias[0], id);
  for (const [id, c] of conocidos) for (const h of c.alias.slice(1)) anotar(h, id);
  cuentas.aliasEnDos = enDos.size;

  const huellaDe = v.map(x => huellaDeLaCita(x.d));
  const idDe = huellaDe.map(h => aliasDe.get(h));
  const puentes: Contradiccion[] = [];
  let fundidosPorLaCorta = 0;
  const bloques: Bloque[] = [];
  const delBloque = new Map<string, number>();
  for (const [id, c] of conocidos) {
    const suyos = v.map((_, i) => i).filter(i => idDe[i] === id);
    if (suyos.length === 0) continue;
    let i = suyos.find(j => v[j].clave === c.mostrada);
    if (i === undefined) { cuentas.cambioPorEdicion += 1; i = elegir(prep, suyos)[0].i; }
    const linea = lineaDe(prep, i);
    for (const j of suyos) {
      if (j === i) continue;
      puentes.push(v[j].d);
      if (prep.porLaCorta(linea.d, linea.posicion, v[j].d, v[j].p)) fundidosPorLaCorta += 1;
      pegar(linea, v[j]);
    }
    for (const h of c.alias) if (!delBloque.has(h)) delBloque.set(h, bloques.length);
    bloques.push({ id, marcas: c.marcas, previos: c.alias, linea });
  }

  const miembros: Miembro[] = bloques.map((b, k) => ({ clave: `c${k}`, d: b.linea.d, p: b.linea.posicion, huella: huellaDeLaCita(b.linea.d), conocido: k, iguales: [] }));
  const porHuella = new Map<string, Miembro>();
  v.forEach((x, i) => {
    if (idDe[i] !== undefined) return;
    const m: Miembro = { clave: `v${i}`, d: x.d, p: x.p, huella: huellaDe[i], vivo: i, iguales: [] };
    porHuella.set(m.huella, m);
    miembros.push(m);
  });
  nuevas.forEach((d, n) => {
    if (d.origen === 'diff_tabular') return;
    const h = huellaDeLaCita(d);
    const k = delBloque.get(h);
    if (k !== undefined) { cuentas.porCitaExacta += 1; bloques[k].linea.reencontrado = true; puentes.push(d); return; }
    const ya = porHuella.get(h);
    if (ya) { ya.iguales.push(d); return; }
    const m: Miembro = { clave: `j${n}`, d, p: prep.posicion(d), huella: h, juez: true, iguales: [] };
    porHuella.set(h, m);
    miembros.push(m);
  });
  return { bloques, miembros, puentes, fundidosPorLaCorta, cuentas };
}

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
  cuentas: { gruposDeLaPuerta: number; noJuntaPorDescarte: number; gruposSinLanzarPorTope: number; distintosAnulados: number; porCadena: number };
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
    cuentas: { gruposDeLaPuerta: 0, noJuntaPorDescarte: 0, gruposSinLanzarPorTope: 0, distintosAnulados: 0, porCadena: 0 },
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
      // LA VARIANTE (a′), por regla y antes de nada, y manda sobre un «distintos» guardado. D2 vale entre dos ids, y entre
      // dos que no son variante, como hasta ahora. Una variante con una sin id no mira los descartes: es lo mismo que hoy
      // la cita exacta, que da una tarjeta a su id sin mirarlos. Pero la cadena no salta un D2 entre dos ids: se une como
      // se unirá al decidir, mirando los prohibidos.
      const pares = suyos.flatMap((x, a) => suyos.slice(a + 1).map(y => {
        const variante = esVariante(ladosDe(x), ladosDe(y));
        const cerrado = (variante ? !!(idDe(x) && idDe(y)) : true) && d2(x, y);
        return { x, y, variante: variante && !cerrado, cerrado };
      }));
      const piezas = piezasDeLaVariante(
        suyos.map(m => m.clave), pares.filter(q => q.variante).map(q => [q.x.clave, q.y.clave] as const),
        k => largo(suyos.find(m => m.clave === k)!.d), (a, b) => r.prohibidos.has(parDe(a, b)),
      );
      r.porVariante.push(...piezas.pares);
      r.cuentas.porCadena += piezas.porCadena;
      // Entre piezas, como hasta ahora, y se pregunta el par de sus cabezas. Dentro, un «distintos» guardado se anula.
      const entre = new Map<string, { par: [string, string]; cerrado: boolean; abierto: boolean }>();
      for (const { x, y, cerrado } of pares) {
        const [ix, iy] = [idDe(x), idDe(y)];
        if (piezas.pieza(x.clave) === piezas.pieza(y.clave)) {
          if (ix && iy && decisiones.decidido(ix, iy) === 'distintos') r.cuentas.distintosAnulados += 1;
          continue;
        }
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

export interface CuentasDelArbitro {
  idsJuntados: number; aliasPorArbitro: number; idsNuevos: number; paresIguales: number; paresDistintos: number;
  contraLoRecordado: number; juntadosRecortados: number; distintosRecortados: number; aliasRecortados: number; enElTope: number;
  /** Tarjetas que juntó la regla de la variante (con id y sin él): las uniones que hizo. */
  juntadasPorVariante: number;
}

/** Pasos 5 y 6: con las respuestas (la intersección de las tres por grupo, o `null`), quién es quién. */
export function decidirConArbitro(
  prep: Preparado, prepa: Preparacion, reparto: Reparto, respuestas: ReadonlyMap<string, string[][] | null>,
  nuevas: readonly Contradiccion[], ahora: string, nuevoId: () => string,
): Decision & { cuentas: CuentasDelArbitro } {
  const c: CuentasDelArbitro = { idsJuntados: 0, aliasPorArbitro: 0, idsNuevos: 0, paresIguales: 0, paresDistintos: 0, contraLoRecordado: 0, juntadosRecortados: 0, distintosRecortados: 0, aliasRecortados: 0, enElTope: 0, juntadasPorVariante: 0 };
  const raiz = new Map(prepa.miembros.map(m => [m.clave, m.clave]));
  const buscar = (x: string): string => (raiz.get(x) === x ? x : buscar(raiz.get(x)!));
  const unir = (a: string, b: string): boolean => {
    const [ra, rb] = [buscar(a), buscar(b)];
    if (ra === rb) return true;
    const xs = prepa.miembros.filter(m => buscar(m.clave) === ra);
    const ys = prepa.miembros.filter(m => buscar(m.clave) === rb);
    if (xs.some(x => ys.some(y => reparto.prohibidos.has(parDe(x.clave, y.clave))))) return false;
    raiz.set(rb, ra);
    return true;
  };
  // Primero la variante (por regla), con su propia cuenta de quién va con quién: lo que junte después el árbitro no lo es.
  const raizV = new Map(prepa.miembros.map(m => [m.clave, m.clave]));
  const buscarV = (x: string): string => (raizV.get(x) === x ? x : buscarV(raizV.get(x)!));
  for (const [a, b] of reparto.porVariante) {
    const antes = buscar(a) !== buscar(b);
    if (!unir(a, b)) continue;
    if (antes) c.juntadasPorVariante += 1;
    raizV.set(buscarV(b), buscarV(a));
  }
  // Lo ya decidido igual: al juntarlo, el que no se enseña queda en `juntados` sin la marca de la variante, y por eso
  // la línea sale por el árbitro, con su pregunta (abajo, `suyos`).
  for (const [a, b] of reparto.yaIguales) unir(a, b);
  const conRespuesta = new Set<string>();
  for (const g of reparto.grupos) {
    const errores = g.preguntar ? respuestas.get(g.clave) : undefined;
    if (!errores) continue;
    for (const m of g.miembros) conRespuesta.add(m);
    // Cada par del error, no sólo el primero con los demás: si el primero no puede juntarse con nadie (D2), los otros
    // sí pueden entre ellos.
    for (const e of errores) for (let x = 0; x < e.length; x++) for (let y = x + 1; y < e.length; y++) if (!unir(e[x], e[y])) c.contraLoRecordado += 1;
  }

  const finales = new Map<string, Miembro[]>();
  for (const m of prepa.miembros) finales.set(buscar(m.clave), [...(finales.get(buscar(m.clave)) ?? []), m]);
  const puentes = [...prepa.puentes];
  const lineas: Linea[] = [];
  const nuevaDe = new Map<Contradiccion, Contradiccion>();
  const idFinal = new Map<string, string>();
  const salidas: Array<{ hallazgo: IdentidadDelHallazgo; destino: { hallazgo?: IdentidadDelHallazgo }; distintos: Set<string> }> = [];
  const deLaVivo = (vivo: number) => prep.vivos[vivo];

  for (const ms of finales.values()) {
    const conocidosM = ms.filter(m => m.conocido !== undefined);
    const conocidos = conocidosM.map(m => prepa.bloques[m.conocido!]);
    const claveDe = (b: (typeof conocidos)[number]) => conocidosM[conocidos.indexOf(b)].clave;
    const desconocidos = ms.filter(m => m.conocido === undefined);
    const marcas = conocidos.map(b => b.marcas);
    let id: string;
    let destino: { hallazgo?: IdentidadDelHallazgo };
    let previos: string[];
    const nuevosAlias: string[] = [];
    const juntados: JuntadoAlHallazgo[] = marcas.flatMap(h => (Array.isArray(h.juntados) ? h.juntados : []));
    const distintos = new Set(marcas.flatMap(h => (Array.isArray(h.distintos) ? h.distintos : [])));
    if (conocidos.length > 0) {
      const enseña = conocidos.reduce((a, b) => (largo(b.linea.d) > largo(a.linea.d) ? b : a));
      const linea = enseña.linea;
      id = enseña.id;
      const h0 = huellaDeLaCita(linea.d);
      previos = [h0, ...enseña.previos.filter(h => h !== h0)];
      const piezaDeLaQueSeEnseña = buscarV(claveDe(enseña));
      for (const o of conocidos) {
        if (o === enseña) continue;
        c.idsJuntados += 1;
        const { hallazgo: _h, memoria: _m, posicion: _p, ...tarjeta } = o.linea.d;
        const regla = buscarV(claveDe(o)) === piezaDeLaQueSeEnseña ? { regla: 'variante' as const } : {};
        juntados.push({ id: o.id, alias: [...o.previos], desde: o.linea.desde, cuando: ahora, tarjeta, ...regla });
        nuevosAlias.push(...o.previos);
        puentes.push(o.linea.d);
        if (o.linea.desde < linea.desde) linea.desde = o.linea.desde;
        if (o.linea.puesto < linea.puesto) { linea.puesto = o.linea.puesto; linea.grupo = o.linea.grupo; }
        if (o.linea.reencontrado) linea.reencontrado = true;
      }
      for (const u of desconocidos) {
        if (buscarV(u.clave) !== piezaDeLaQueSeEnseña) c.aliasPorArbitro += 1;
        nuevosAlias.push(u.huella);
        puentes.push(u.d, ...u.iguales);
        if (u.vivo !== undefined) pegar(linea, deLaVivo(u.vivo));
        if (u.juez || u.iguales.length > 0) linea.reencontrado = true;
      }
      lineas.push(linea);
      destino = linea;
    } else {
      const enseña = desconocidos.reduce((a, b) => (largo(b.d) > largo(a.d) ? b : a));
      id = nuevoId();
      c.idsNuevos += 1;
      previos = [enseña.huella];
      const delJuez = desconocidos.some(u => u.juez || u.iguales.length > 0);
      if (enseña.vivo !== undefined) {
        const linea = lineaDe(prep, enseña.vivo);
        for (const u of desconocidos) if (u !== enseña && u.vivo !== undefined) pegar(linea, deLaVivo(u.vivo));
        if (delJuez) linea.reencontrado = true;
        lineas.push(linea);
        destino = linea;
      } else {
        const nueva: Contradiccion = { ...enseña.d, memoria: { encontradaPorElJuez: true, desde: ahora } };
        nuevaDe.set(enseña.d, nueva);
        destino = nueva;
      }
      for (const u of desconocidos) {
        if (u !== enseña) { nuevosAlias.push(u.huella); puentes.push(u.d); }
        puentes.push(...u.iguales);
      }
    }
    for (const m of ms) idFinal.set(m.clave, id);
    const suyos = juntados.filter(j => j.regla !== 'variante');
    const porArbitro = ms.some(m => conRespuesta.has(m.clave)) || marcas.some(h => h.por === 'arbitro') || suyos.length > 0;
    const enunciado = ms.some(m => conRespuesta.has(m.clave))
      ? HUELLA_DE_LA_PREGUNTA
      : marcas.find(h => h.enunciado)?.enunciado ?? suyos.map(j => reparto.enunciadoDe(j.id)).find(e => e !== undefined);
    const sobranJ = Math.max(0, juntados.length - TOPE_DE_JUNTADOS);
    c.juntadosRecortados += sobranJ;
    const hallazgo: IdentidadDelHallazgo = {
      id, alias: cerrar(previos, nuevosAlias, c), por: porArbitro ? 'arbitro' : 'reglas',
      ...(enunciado ? { enunciado } : {}),
      ...(juntados.length > 0 ? { juntados: juntados.slice(sobranJ) } : {}),
    };
    for (const j of juntados) distintos.delete(j.id);
    salidas.push({ hallazgo, destino, distintos });
  }

  // Los pares sin decidir de los grupos con respuesta quedan decididos, en ids.
  const nuevosDistintos = new Map<string, Set<string>>();
  for (const [clave, pares] of reparto.sinDecidir) {
    if (!respuestas.get(clave)) continue;
    for (const [x, y] of pares) {
      const [ix, iy] = [idFinal.get(x)!, idFinal.get(y)!];
      if (ix === iy) { c.paresIguales += 1; continue; }
      c.paresDistintos += 1;
      for (const [a, b] of [[ix, iy], [iy, ix]]) nuevosDistintos.set(a, new Set([...(nuevosDistintos.get(a) ?? []), b]));
    }
  }
  for (const s of salidas) {
    const todos = [...s.distintos, ...(nuevosDistintos.get(s.hallazgo.id) ?? [])].filter((x, i, xs) => x !== s.hallazgo.id && xs.indexOf(x) === i);
    const sobran = Math.max(0, todos.length - TOPE_DE_DISTINTOS);
    c.distintosRecortados += sobran;
    s.destino.hallazgo = todos.length > 0 ? { ...s.hallazgo, distintos: todos.slice(sobran) } : s.hallazgo;
  }

  // Lo que trae el juez, en su orden: las de tabla tal cual (con la marca, como la fase 1) y las prosa que quedan nuevas.
  const lasNuevas: Contradiccion[] = [];
  for (const d of nuevas) {
    if (d.origen === 'diff_tabular') lasNuevas.push({ ...d, memoria: { encontradaPorElJuez: true, desde: ahora } });
    else if (nuevaDe.has(d)) lasNuevas.push(nuevaDe.get(d)!);
  }
  return { lineas, nuevas: lasNuevas, puentes, fundidosPorLaCorta: prepa.fundidosPorLaCorta, cuentas: c };
}

/** Los alias: los de antes (la que se enseña, primero) y detrás los de esta pasada; con el tope, fuera los que entraron antes. */
function cerrar(previos: readonly string[], nuevos: readonly string[], c: CuentasDelArbitro): string[] {
  const todos: string[] = [];
  for (const h of [...previos, ...nuevos]) if (!todos.includes(h)) todos.push(h);
  if (todos.length <= TOPE_DE_ALIAS) return todos;
  c.enElTope += 1;
  let sobran = todos.length - TOPE_DE_ALIAS;
  c.aliasRecortados += sobran;
  return todos.filter((_, i) => (sobran > 0 && i !== 0 ? (sobran -= 1, false) : true));
}
