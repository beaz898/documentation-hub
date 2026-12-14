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
 */
export function deshacerLoJuntado(memoria: PasadaRecordada[]): { memoria: PasadaRecordada[]; deshechos: number } {
  const conJuntados = (d: Contradiccion) => Array.isArray(d.hallazgo?.juntados) && d.hallazgo!.juntados!.length > 0;
  if (!memoria.some(p => p.discrepancias.some(conJuntados))) return { memoria, deshechos: 0 };
  let deshechos = 0;
  const nueva = memoria.map(pasada => {
    if (!pasada.discrepancias.some(conJuntados)) return pasada;
    const vueltas: Contradiccion[] = [];
    const propias = pasada.discrepancias.map(d => {
      if (!conJuntados(d)) return d;
      const h = d.hallazgo!;
      const deLosJuntados = new Set(h.juntados!.flatMap(j => (Array.isArray(j.alias) ? j.alias : [])));
      for (const j of h.juntados!) {
        if (!j || typeof j.id !== 'string' || !j.tarjeta) continue;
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
  return { memoria: nueva, deshechos };
}
