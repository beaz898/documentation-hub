/**
 * LA CUENTA DE PROBLEMAS, EN UN SOLO SITIO (director y arquitecto, 08/12/2026, fase 2a de los grupos). La usan la
 * bandeja (`problemas-de-la-bandeja.ts`) y, en la fase 2b, el modal: una sola cuenta, no dos.
 *
 * QUÉ ES UN PROBLEMA, sobre las contradicciones de un análisis ya marcado (`dismissed` lo pone el marcado):
 *   · un grupo de prosa (`grupo.id`, `grupos-de-hallazgos.ts`) con al menos un punto sin descartar. Un grupo con todo
 *     descartado no cuenta;
 *   · una tarjeta sin `grupo` cuenta una: la de prosa guardada antes de los grupos o del exhaustivo (un grupo de una),
 *     y cada fila de tabla, que nunca lleva `grupo` (su `groupId` es otra cosa) y en pantalla ya es una caja suelta;
 *   · las «posible» no cuentan: el modal no las enseña.
 * Sin importaciones: la importa también el navegador.
 */
export interface PuntoQueCuenta {
  confidence?: string;
  dismissed?: boolean;
  grupo?: { id: string };
}

export function contarProblemas(discrepancias: readonly PuntoQueCuenta[]): number {
  const activos = new Set<string>();
  discrepancias.forEach((d, i) => {
    if (d.confidence === 'posible' || d.dismissed) return;
    activos.add(d.grupo?.id ? `grupo:${d.grupo.id}` : `tarjeta:${i}`);
  });
  return activos.size;
}
