import { huellaDeLaCita } from './identidad-de-hallazgos';
import { esRecordable, type Contradiccion, type PasadaRecordada } from './lo-recordado';

/**
 * LO QUE UN ID LLEVA DENTRO, EN TODA LA VENTANA (15/12/2026, encargo del arquitecto de la tarde: a) y d)).
 *
 * d) LOS ABSORBIDOS POR LA VARIANTE. Un juntado con `regla: 'variante'` no lo deshace apagar, pero la fase 1 reescribe el
 * `hallazgo` sin `juntados`: tras una pasada apagada, el absorbido volvía como conocido desde una pasada más vieja
 * (`arbitro.alias_en_dos` 1 en NOR-11 a las 08:54, y la variante lo juntaba otra vez). Desde aquí, un id va absorbido por
 * la variante si ALGUNA pasada de la ventana lo lleva así en los juntados de otro y NINGUNA MÁS RECIENTE lo enseña como
 * tarjeta propia. Los del árbitro siguen como estaban (`preparar-con-arbitro.ts`): los nombra la pasada más reciente del
 * que absorbe, y apagar los devuelve como tarjetas, así que vuelven a ser conocidos.
 *
 * a) LAS TARJETAS DE DENTRO. Para la regla de la variante entre dos ids (`repartir-en-la-puerta.ts`), cada id lleva,
 * además de la que enseña, las tarjetas de sus `juntados` y de sus `absorbidas` de TODAS las pasadas de la ventana (las de
 * un id que absorbió, también: van al que lo absorbió, en cadena). Una vez cada cita. Leer de más sólo puede impedir que
 * la regla junte dos ids (y entonces decide el árbitro); nunca hace que junte.
 */
export function absorbidosPorLaVariante(memoria: readonly PasadaRecordada[]): Map<string, string> {
  const absorbidos = new Map<string, string>();
  const enseñados = new Set<string>();
  for (const pasada of memoria) {
    const deEsta: string[] = [];
    for (const d of pasada.discrepancias) {
      const h = d.hallazgo;
      if (!h || typeof h.id !== 'string' || !esRecordable(d)) continue;
      deEsta.push(h.id);
      for (const j of Array.isArray(h.juntados) ? h.juntados : []) {
        if (j && typeof j.id === 'string' && j.regla === 'variante' && !enseñados.has(j.id) && !absorbidos.has(j.id)) absorbidos.set(j.id, h.id);
      }
    }
    for (const id of deEsta) enseñados.add(id);
  }
  return absorbidos;
}

/** Por cada id (el que queda al final de la cadena de `absorbidos`), sus tarjetas de dentro, una vez cada cita. */
export function tarjetasDeDentro(memoria: readonly PasadaRecordada[], absorbidos: ReadonlyMap<string, string>): Map<string, Contradiccion[]> {
  const canon = (id: string, n = 0): string => (absorbidos.has(id) && n < 64 ? canon(absorbidos.get(id)!, n + 1) : id);
  const out = new Map<string, Contradiccion[]>();
  const vistas = new Map<string, Set<string>>();
  const poner = (id: string, d: Contradiccion) => {
    const c = canon(id);
    const ya = vistas.get(c) ?? new Set<string>();
    const h = huellaDeLaCita(d);
    if (ya.has(h)) return;
    ya.add(h);
    vistas.set(c, ya);
    out.set(c, [...(out.get(c) ?? []), d]);
  };
  for (const pasada of memoria) {
    for (const d of pasada.discrepancias) {
      const h = d.hallazgo;
      if (!h || typeof h.id !== 'string') continue;
      for (const j of Array.isArray(h.juntados) ? h.juntados : []) if (j && j.tarjeta) poner(h.id, j.tarjeta);
      for (const a of Array.isArray(h.absorbidas) ? h.absorbidas : []) if (a && a.tarjeta) poner(h.id, a.tarjeta);
    }
  }
  return out;
}
