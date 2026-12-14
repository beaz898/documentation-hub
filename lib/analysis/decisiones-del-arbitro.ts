import type { PasadaRecordada } from './lo-recordado';

/**
 * LO QUE EL ÁRBITRO YA DECIDIÓ (fase 2 del identificador, director, 14/12/2026, 16:45): «UN PAR YA DECIDIDO NO CAMBIA
 * NUNCA, NI DE DISTINTOS A IGUALES NI AL REVÉS». Se lee de TODAS las pasadas de la ventana de la memoria
 * (`MAX_PASADAS_RECORDADAS`), no sólo de la más reciente de cada id: así, apagar una pasada y volver a encender no
 * olvida nada, y vuelve a juntar sin preguntar lo que ya se juntó.
 *   · IGUALES: un id absorbido por otro (`hallazgo.juntados`). Desde ahí el absorbido «es» el que lo absorbió
 *     (`canon`), también para los distintos que tuviera.
 *   · DISTINTOS: `hallazgo.distintos`, en cualquiera de los dos ids del par.
 * Si un par saliera a la vez igual y distinto (no puede pasar: lo decidido no se vuelve a preguntar), manda DISTINTOS: en
 * la duda, distintos. Sólo ids opacos: nada de texto del cliente.
 * SALVO UNA COSA, desde la regla de la variante (14/12/2026, 19:45): la regla junta un par aunque tenga un «distintos»
 * guardado (`variante-por-regla.ts`). Desde esa pasada los dos ids acaban en el mismo (`canon`), y un «distintos» entre
 * dos ids del mismo `canon` ya no cuenta: el par es igual.
 */
export interface DecisionesDelArbitro {
  /** El id en que acabó un id (el que lo absorbió, siguiendo la cadena); él mismo si nadie lo absorbió. */
  canon: (id: string) => string;
  /** Lo decidido de un par de ids, o `undefined` si nunca se preguntó. */
  decidido: (a: string, b: string) => 'iguales' | 'distintos' | undefined;
  /** La huella de la pregunta con que el árbitro juntó un id absorbido (`enunciado` del que lo absorbió), si consta. */
  enunciadoDe: (id: string) => string | undefined;
}

export const clavePar = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

export function leerDecisiones(memoria: readonly PasadaRecordada[]): DecisionesDelArbitro {
  const absorbidoEn = new Map<string, string>();
  const enunciadoDe = new Map<string, string>();
  const distintosCrudos: Array<[string, string]> = [];
  for (const pasada of memoria) {
    for (const d of pasada.discrepancias) {
      const h = d.hallazgo;
      if (!h || typeof h.id !== 'string') continue;
      for (const j of Array.isArray(h.juntados) ? h.juntados : []) {
        if (!j || typeof j.id !== 'string' || j.id === h.id) continue;
        // La pregunta, de la pasada más reciente que la tenga: la que volvió a juntar sin preguntar (la marca de las
        // 19:17) no la apuntó.
        if (typeof h.enunciado === 'string' && j.regla !== 'variante' && !enunciadoDe.has(j.id)) enunciadoDe.set(j.id, h.enunciado);
        if (!absorbidoEn.has(j.id)) absorbidoEn.set(j.id, h.id);
      }
      for (const x of Array.isArray(h.distintos) ? h.distintos : []) if (typeof x === 'string' && x !== h.id) distintosCrudos.push([h.id, x]);
    }
  }
  const canon = (id: string): string => {
    const vistos = new Set<string>();
    let x = id;
    while (absorbidoEn.has(x) && !vistos.has(x)) { vistos.add(x); x = absorbidoEn.get(x)!; }
    return x;
  };
  const distintos = new Set(distintosCrudos.filter(([a, b]) => canon(a) !== canon(b)).map(([a, b]) => clavePar(canon(a), canon(b))));
  return {
    canon,
    decidido: (a, b) => {
      const [x, y] = [canon(a), canon(b)];
      if (distintos.has(clavePar(x, y))) return 'distintos';
      return x === y ? 'iguales' : undefined;
    },
    enunciadoDe: id => enunciadoDe.get(id),
  };
}
