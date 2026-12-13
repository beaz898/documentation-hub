import { createHash } from 'node:crypto';
import {
  claveDeLaCita, elegir, esRecordable, largo, lineaDe, pegar,
  type Contradiccion, type Decision, type Linea, type PasadaRecordada, type Preparado,
} from './lo-recordado';
import type { IdentidadDelHallazgo } from './tipos-del-analisis-publicado';

/**
 * EL IDENTIFICADOR DEL HALLAZGO, FASE 1 (plan de Code y decisiones del director, 13/12/2026; sólo backend, sólo el
 * rápido con documento, la IA apagada). Cada tarjeta de prosa que se enseña lleva `hallazgo: { id, alias, por }`:
 * QUÉ ERROR es. LO DECIDIDO NO SE VUELVE A REPARTIR.
 *
 * LA PRIMERA VEZ (ningún id en la ventana): lo de siempre, `elegir` sobre todo lo recordado, y cada tarjeta que se
 * queda recibe un id nuevo y opaco; sus alias, su huella y las de las que se fundieron en ella.
 * DESPUÉS, en este orden:
 *   1. LOS CONOCIDOS: cada id de la ventana. Su tarjeta que se enseña es la de ese id en la pasada MÁS RECIENTE que lo
 *      trae, tal cual: no se vuelve a elegir entre sus variantes (la deuda del 11/12: la que se queda ya no cambia sola).
 *   2. LA CITA EXACTA: una tarjeta (de la ventana o del juez) cuya huella está en los alias de un id es de ese id, sin
 *      preguntar. No se enseña: hace de puente, como hoy.
 *   3. LAS QUE NO SE CONOCEN se reparten entre sí con `elegir` y cada una que se queda se COLOCA: si casa (`esElMismo`)
 *      con LA TARJETA QUE ENSEÑA un id, hereda su id (si casa con varias, el de citas más largas, la regla de hoy); si
 *      no, id nuevo. NUNCA POR CASAR SÓLO CON UNA VARIANTE QUE NO SE ENSEÑA (arquitecto, 13/12, 11:30): con una ancha
 *      fundida entre dos errores distintos, el segundo desaparecería de la pantalla, que es el caso del director del
 *      11/12 por otro camino. Lo del juez, igual. AQUÍ SE ENCHUFARÁ EL ÁRBITRO en la fase 2, en lugar de `esElMismo`.
 *   4. DOS CONOCIDOS NO SE FUNDEN NUNCA, aunque casen (sólo puede pasar tras editar el texto).
 * AL EDITAR (decisión del director, 13/12): si la tarjeta que se enseña ya no está en el texto de ahora y queda otra
 * variante del mismo id, se enseña ésa (`elegir` entre las suyas) con el mismo id (`memoria.ids_cambio_por_edicion`). Si
 * no queda ninguna, el error deja de salir; si el texto vuelve mientras sus pasadas sigan en la ventana, vuelve su id.
 * LOS ALIAS son huellas (sha-256 de `claveDeLaCita`, 16 hexadecimales), no texto del cliente; hasta `TOPE_DE_ALIAS`,
 * quitando primero las que entraron antes y nunca la de la tarjeta que se enseña (`memoria.ids_en_el_tope`).
 * Si una huella está en dos ids (dos rápidos a la vez), manda el de la pasada más reciente (`memoria.ids_alias_en_dos`).
 * `por: 'reglas'`: lo decidieron las reglas; cuando se encienda el árbitro podrá JUNTAR estos ids una vez (director).
 * El 40 %, el mínimo de 20, la identidad y los descartes no cambian.
 */
export const TOPE_DE_ALIAS = 64;

export const huellaDeLaCita = (d: Contradiccion): string => createHash('sha256').update(claveDeLaCita(d)).digest('hex').slice(0, 16);

export interface CuentasDelId {
  nuevos: number; porCitaExacta: number; porRegla: number; cambioPorEdicion: number;
  aliasRecortados: number; enElTope: number; aliasEnDos: number;
}

interface Conocido { id: string; mostrada: string; alias: string[] }
interface Bloque { id: string; previos: string[]; linea: Linea; miembros: number[]; nuevosAlias: string[] }

export function decidirConIds(
  prep: Preparado, memoria: PasadaRecordada[], nuevas: readonly Contradiccion[], ahora: string, nuevoId: () => string,
): Decision & { cuentas: CuentasDelId } {
  const v = prep.vivos;
  const cuentas: CuentasDelId = { nuevos: 0, porCitaExacta: 0, porRegla: 0, cambioPorEdicion: 0, aliasRecortados: 0, enElTope: 0, aliasEnDos: 0 };

  // 1. Los conocidos, de la pasada más reciente a la más antigua: la primera vez que sale un id manda.
  const conocidos = new Map<string, Conocido>();
  for (const pasada of memoria) {
    for (const d of pasada.discrepancias) {
      const id = d.hallazgo?.id;
      if (!id || typeof id !== 'string' || !esRecordable(d) || conocidos.has(id)) continue;
      const alias = Array.isArray(d.hallazgo?.alias) ? d.hallazgo.alias.filter((h): h is string => typeof h === 'string') : [];
      const h = huellaDeLaCita(d);
      conocidos.set(id, { id, mostrada: claveDeLaCita(d), alias: alias.includes(h) ? alias : [h, ...alias] });
    }
  }
  // La huella de la que enseña cada id es suya antes que alias de nadie; luego los alias, el más reciente primero.
  const aliasDe = new Map<string, string>();
  const enDos = new Set<string>();
  const anotar = (h: string, id: string) => {
    const ya = aliasDe.get(h);
    if (ya === undefined) aliasDe.set(h, id); else if (ya !== id) enDos.add(h);
  };
  for (const c of conocidos.values()) anotar(c.alias[0], c.id);
  for (const c of conocidos.values()) for (const h of c.alias.slice(1)) anotar(h, c.id);
  cuentas.aliasEnDos = enDos.size;

  const huellaDe = v.map(x => huellaDeLaCita(x.d));
  const idDe = huellaDe.map(h => aliasDe.get(h));
  const puentes: Contradiccion[] = [];
  let fundidosPorLaCorta = 0;
  const fundir = (l: Linea, j: number) => {
    const f = v[j];
    puentes.push(f.d);
    if (prep.porLaCorta(l.d, l.posicion, f.d, f.p)) fundidosPorLaCorta += 1;
    pegar(l, f);
  };

  // La tarjeta que enseña cada conocido: la suya, si sigue; si no (editado), otra de las suyas; si ninguna, no sale.
  const bloques: Bloque[] = [];
  for (const c of conocidos.values()) {
    const miembros = v.map((_, i) => i).filter(i => idDe[i] === c.id);
    if (miembros.length === 0) continue;
    let i = miembros.find(j => v[j].clave === c.mostrada);
    if (i === undefined) { cuentas.cambioPorEdicion += 1; i = elegir(prep, miembros)[0].i; }
    const linea = lineaDe(prep, i);
    for (const j of miembros) if (j !== i) fundir(linea, j);
    bloques.push({ id: c.id, previos: c.alias, linea, miembros, nuevosAlias: [] });
  }
  const deLosConocidos = bloques.length;
  // Sólo con la que enseña el id, nunca con sus variantes (regla 3, arriba).
  const casaCon = (b: Bloque, d: Contradiccion, p: Linea['posicion']) => prep.casan(b.linea.d, b.linea.posicion, d, p);
  const elDeCitasMasLargas = (bs: Bloque[]) => bs.reduce<Bloque | undefined>((m, b) => (!m || largo(b.linea.d) > largo(m.linea.d) ? b : m), undefined);

  // 3. Las que no se conocen: se reparten entre sí, y cada una que se queda se coloca entre los conocidos.
  const desconocidas = v.map((_, i) => i).filter(i => idDe[i] === undefined);
  for (const { i, fundidas } of elegir(prep, desconocidas)) {
    const suyo = elDeCitasMasLargas(bloques.slice(0, deLosConocidos).filter(b => casaCon(b, v[i].d, v[i].p)));
    if (suyo) {
      for (const j of [i, ...fundidas]) { fundir(suyo.linea, j); suyo.miembros.push(j); suyo.nuevosAlias.push(huellaDe[j]); }
      cuentas.porRegla += 1 + fundidas.length;
      continue;
    }
    const linea = lineaDe(prep, i);
    for (const j of fundidas) fundir(linea, j);
    bloques.push({ id: nuevoId(), previos: [], linea, miembros: [i, ...fundidas], nuevosAlias: [i, ...fundidas].map(j => huellaDe[j]) });
    cuentas.nuevos += 1;
  }

  // Lo que trae el juez: por la cita exacta, o colocado; si no, nuevo.
  const lasNuevas: Contradiccion[] = [];
  const delBloque = new Map<string, Bloque>();
  for (const b of bloques) for (const h of [...b.previos, ...b.nuevosAlias]) if (!delBloque.has(h)) delBloque.set(h, b);
  for (const d of nuevas) {
    if (d.origen === 'diff_tabular') { lasNuevas.push({ ...d, memoria: { encontradaPorElJuez: true, desde: ahora } }); continue; }
    const p = prep.posicion(d);
    const h = huellaDeLaCita(d);
    let b = delBloque.get(h);
    if (b) cuentas.porCitaExacta += 1;
    else {
      b = elDeCitasMasLargas(bloques.filter(x => casaCon(x, d, p)));
      if (b) { cuentas.porRegla += 1; b.nuevosAlias.push(h); delBloque.set(h, b); }
    }
    if (b) {
      b.linea.reencontrado = true;
      puentes.push(d);
      if (prep.porLaCorta(b.linea.d, b.linea.posicion, d, p)) fundidosPorLaCorta += 1;
      continue;
    }
    // (Una cita exacta de un id que hoy no sale no puede llegar: si el juez la cita, está en el texto, y su id saldría.)
    cuentas.nuevos += 1;
    lasNuevas.push({ ...d, memoria: { encontradaPorElJuez: true, desde: ahora }, hallazgo: { id: nuevoId(), alias: [h], por: 'reglas' } });
  }

  for (const b of bloques) {
    const h = huellaDeLaCita(b.linea.d);
    b.linea.hallazgo = { id: b.id, alias: cerrar(b.previos, b.nuevosAlias, h, cuentas), por: 'reglas' } satisfies IdentidadDelHallazgo;
  }
  return { lineas: bloques.map(b => b.linea), nuevas: lasNuevas, puentes, fundidosPorLaCorta, cuentas };
}

/** Los alias de un id: los de antes, y detrás los de esta pasada; con el tope, fuera los que entraron antes. */
function cerrar(previos: readonly string[], nuevos: readonly string[], laQueSeEnsena: string, cuentas: CuentasDelId): string[] {
  const todos = [...previos];
  for (const h of [laQueSeEnsena, ...nuevos]) if (!todos.includes(h)) todos.push(h);
  if (todos.length <= TOPE_DE_ALIAS) return todos;
  cuentas.enElTope += 1;
  let sobran = todos.length - TOPE_DE_ALIAS;
  cuentas.aliasRecortados += sobran;
  return todos.filter(h => (sobran > 0 && h !== laQueSeEnsena ? (sobran -= 1, false) : true));
}
