import type { Contradiccion, PasadaRecordada } from './lo-recordado';

/**
 * DESHACER LO QUE JUNTÓ EL ÁRBITRO (fase 2 del identificador, director, 14/12/2026, 16:45; D1 (a) del arquitecto). Es lo
 * único que cambia en el camino APAGADO: antes de la decisión de la fase 1, cada id absorbido (`hallazgo.juntados`)
 * vuelve a ser una tarjeta suya en la misma pasada, con su id, sus alias y su fecha, y sus alias salen de los del que lo
 * absorbió. Desde ahí decide la fase 1 como siempre: la tarjeta se comprueba contra el texto de ahora como cualquier
 * recordada, y si sus citas ya no están, no sale. Las marcas del árbitro no pasan a la salida: la fase 1 escribe el
 * `hallazgo` de nuevo, con `por: 'reglas'`.
 * Al juntar sobrevive el id de la tarjeta que se enseña (`identidad-con-arbitro.ts`, paso 6), así que deshacer devuelve a
 * cada tarjeta el suyo: la que se enseñaba conserva el de la línea, y cada juntada vuelve con el que tenía.
 * SIN NINGÚN `juntados` EN LA VENTANA, DEVUELVE LAS MISMAS PASADAS, LAS MISMAS (el mismo objeto): apagado y sin marcas del
 * árbitro, la salida es la de hoy.
 * LO QUE JUNTÓ LA REGLA DE LA VARIANTE (`regla: 'variante'`, 14/12/2026, 19:45) NO SE DESHACE: la regla del tramo de la
 * fase 1 lo juntaría igual (`variante-por-regla.ts`). Esa juntada no vuelve, y sus alias se quedan en el que la absorbió.
 * Y COMO LA FASE 1 NO FUNDE NUNCA DOS IDS CONOCIDOS (su regla 4), la tarjeta del absorbido que quede en una pasada MÁS
 * ANTIGUA saldría con su id de antes: en esas pasadas se le pone el id del que lo absorbió (`reetiquetados`). Sólo si la
 * pasada más reciente que nombra al absorbido es la de esa juntada.
 */
export function deshacerLoJuntado(memoria: PasadaRecordada[]): { memoria: PasadaRecordada[]; deshechos: number; reetiquetados: number } {
  const conJuntados = (d: Contradiccion) => Array.isArray(d.hallazgo?.juntados) && d.hallazgo!.juntados!.length > 0;
  if (!memoria.some(p => p.discrepancias.some(conJuntados))) return { memoria, deshechos: 0, reetiquetados: 0 };
  // De la más reciente a la más antigua: a quién pasa cada id absorbido por la variante, para las pasadas de detrás.
  const pasaA = new Map<string, string>();
  const nombrados = new Set<string>();
  const canon = (id: string, n = 0): string => (pasaA.has(id) && n < 64 ? canon(pasaA.get(id)!, n + 1) : id);
  let reetiquetados = 0;
  const reetiquetada = memoria.map(pasada => {
    const propias = pasada.discrepancias.map(d => {
      const id = d.hallazgo?.id;
      if (typeof id !== 'string' || !pasaA.has(id)) return d;
      reetiquetados += 1;
      return { ...d, hallazgo: { ...d.hallazgo!, id: canon(id) } };
    });
    const deEsta: string[] = [];
    for (const d of pasada.discrepancias) {
      if (typeof d.hallazgo?.id === 'string') deEsta.push(d.hallazgo.id);
      for (const j of conJuntados(d) ? d.hallazgo!.juntados! : []) {
        if (!j || typeof j.id !== 'string') continue;
        deEsta.push(j.id);
        if (j.regla === 'variante' && !nombrados.has(j.id) && !pasaA.has(j.id)) pasaA.set(j.id, d.hallazgo!.id);
      }
    }
    for (const id of deEsta) nombrados.add(id);
    return propias.some((d, i) => d !== pasada.discrepancias[i]) ? { ...pasada, discrepancias: propias } : pasada;
  });
  let deshechos = 0;
  const nueva = reetiquetada.map(pasada => {
    if (!pasada.discrepancias.some(conJuntados)) return pasada;
    const vueltas: Contradiccion[] = [];
    const propias = pasada.discrepancias.map(d => {
      if (!conJuntados(d)) return d;
      const h = d.hallazgo!;
      const vuelven = h.juntados!.filter(j => j && j.regla !== 'variante');
      const deLosJuntados = new Set(vuelven.flatMap(j => (Array.isArray(j.alias) ? j.alias : [])));
      for (const j of vuelven) {
        if (typeof j.id !== 'string' || !j.tarjeta) continue;
        deshechos += 1;
        vueltas.push({
          ...j.tarjeta,
          memoria: { encontradaPorElJuez: false, desde: j.desde },
          hallazgo: { id: j.id, alias: Array.isArray(j.alias) ? [...j.alias] : [], por: 'reglas' },
        });
      }
      const { juntados: _j, distintos: _d, enunciado: _e, ...resto } = h;
      return { ...d, hallazgo: { ...resto, alias: h.alias.filter((a, i) => i === 0 || !deLosJuntados.has(a)) } };
    });
    return { ...pasada, discrepancias: [...propias, ...vueltas] };
  });
  return { memoria: nueva, deshechos, reetiquetados };
}
