import { huellaDeLaCita } from './identidad-de-hallazgos';
import type { IdentidadDelHallazgo } from './identidad-del-hallazgo';
import type { LadosDeLaTarjeta } from './la-puerta';
import {
  claveDeLaCita, elegir, esRecordable, lineaDe, pegar,
  type Contradiccion, type Linea, type PasadaRecordada, type Preparado,
} from './lo-recordado';
import type { PosicionDelHallazgo } from './posicion-de-las-citas';
import { absorbidosPorLaVariante, tarjetasDeDentro } from './tarjetas-de-dentro';

/** Los pasos 1 y 2 del identificador con el árbitro (su cabecera, en `identidad-con-arbitro.ts`). */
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
/** `dentro`: las tarjetas de sus juntados y sus absorbidas en toda la ventana, con su posición de ahora (`tarjetas-de-dentro.ts`). */
interface Bloque { id: string; marcas: IdentidadDelHallazgo; previos: string[]; linea: Linea; dentro: Array<{ d: Contradiccion; p: PosicionDelHallazgo }> }

export interface Preparacion {
  bloques: Bloque[];
  miembros: Miembro[];
  puentes: Contradiccion[];
  fundidosPorLaCorta: number;
  cuentas: { porCitaExacta: number; aliasEnDos: number; cambioPorEdicion: number };
}


export const ladosDe = (m: Pick<Miembro, 'd' | 'p'>): LadosDeLaTarjeta => ({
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
  // apagada lo trae suelto antes y es un conocido más. Los de la VARIANTE, en toda la ventana (d, 15/12/2026): apagar no
  // los deshace, así que la pasada apagada no los trae (`absorbidosPorLaVariante`).
  const absorbidos = absorbidosPorLaVariante(memoria);
  for (const pasada of memoria) {
    for (const d of pasada.discrepancias) {
      const h = d.hallazgo;
      if (!h || typeof h.id !== 'string' || !esRecordable(d) || conocidos.has(h.id) || absorbidos.has(h.id)) continue;
      if (Array.isArray(h.juntados)) for (const j of h.juntados) if (j && typeof j.id === 'string' && !conocidos.has(j.id) && !absorbidos.has(j.id)) absorbidos.set(j.id, h.id);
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
  const deDentro = tarjetasDeDentro(memoria, absorbidos);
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
    const h0 = huellaDeLaCita(linea.d);
    const dentro = (deDentro.get(id) ?? []).filter(d => huellaDeLaCita(d) !== h0).map(d => ({ d, p: prep.posicion(d) }));
    bloques.push({ id, marcas: c.marcas, previos: c.alias, linea, dentro });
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
