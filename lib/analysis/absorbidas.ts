import type { AbsorbidaPorElHallazgo, IdentidadDelHallazgo } from './identidad-del-hallazgo';
import type { LadosDeLaTarjeta } from './la-puerta';
import type { Contradiccion } from './lo-recordado';
import type { PosicionDelHallazgo } from './posicion-de-las-citas';
import { contiene } from './variante-por-regla';

/**
 * LAS ABSORBIDAS (e, 15/12/2026; propuesta de Code del 14/12, 19:05, y encargo del arquitecto del 15/12, tarde). Cuando
 * una tarjeta SIN ID se junta con un id (por la variante o por el árbitro), hoy queda sólo su huella en los alias. Desde
 * aquí queda además SU TARJETA ENTERA en `hallazgo.absorbidas`, con su huella y cuándo se juntó, y se arrastra de pasada
 * en pasada como los `juntados`. Es texto del cliente que ya estaba en este mismo jsonb (la tarjeta del juez de esa
 * pasada), y tiene dos lectores: la regla de la variante entre dos ids, que compara todas sus tarjetas
 * (`repartir-en-la-puerta.ts`), y la auditoría (SQL_CHG_18).
 * El tope, el de los juntados: `TOPE_DE_ABSORBIDAS`; fuera las que entraron antes (`arbitro.absorbidas_recortadas`).
 * La que pasa a enseñarse no se queda dentro de sí misma.
 * `arbitro.absorbidas_mas_anchas`: las que CONTIENEN a la que se enseña (`contiene`, en los dos lados). Es lo que haría
 * el paso 2 (director, 15/12, tarde: la línea pasa a enseñar la larga), que no está construido.
 */
export const TOPE_DE_ABSORBIDAS = 16;

export interface CuentasDeLasAbsorbidas { absorbidasRecortadas: number; absorbidasMasAnchas: number }

const lados = (d: Contradiccion, p: PosicionDelHallazgo): LadosDeLaTarjeta => ({
  analizado: p.nuevo.estado === 'ubicada' ? { apariciones: p.nuevo.apariciones, cita: d.newDocSays } : null,
  candidato: p.existente.estado === 'ubicada' ? { apariciones: p.existente.apariciones, cita: d.existingDocSays } : null,
});

/** Las que ya llevaban los ids de la línea, en su orden; si dos llevaban la misma huella, una vez. */
export function lasDe(marcas: readonly IdentidadDelHallazgo[]): AbsorbidaPorElHallazgo[] {
  const todas = marcas.flatMap(h => (Array.isArray(h.absorbidas) ? h.absorbidas.filter(a => a && typeof a.huella === 'string' && a.tarjeta) : []));
  return todas.filter((a, i) => todas.findIndex(b => b.huella === a.huella) === i);
}

/** Añade una sin id, si su huella no estaba ya. */
export function absorber(lista: AbsorbidaPorElHallazgo[], d: Contradiccion, huella: string, cuando: string, porVariante: boolean): void {
  if (lista.some(a => a.huella === huella)) return;
  const { hallazgo: _h, memoria: _m, posicion: _p, ...tarjeta } = d;
  lista.push({ huella, cuando, tarjeta, ...(porVariante ? { regla: 'variante' as const } : {}) });
}

/** Las que se guardan con la línea: sin la que se enseña, con el tope; y cuántas la contienen. */
export function cerrarAbsorbidas(
  lista: readonly AbsorbidaPorElHallazgo[], ensenada: { huella: string; d: Contradiccion; p: PosicionDelHallazgo },
  posicion: (d: Contradiccion) => PosicionDelHallazgo, c: CuentasDeLasAbsorbidas,
): AbsorbidaPorElHallazgo[] {
  const sin = lista.filter(a => a.huella !== ensenada.huella);
  const sobran = Math.max(0, sin.length - TOPE_DE_ABSORBIDAS);
  c.absorbidasRecortadas += sobran;
  const quedan = sin.slice(sobran);
  const la = lados(ensenada.d, ensenada.p);
  c.absorbidasMasAnchas += quedan.filter(a => contiene(lados(a.tarjeta, posicion(a.tarjeta)), la)).length;
  return quedan;
}
