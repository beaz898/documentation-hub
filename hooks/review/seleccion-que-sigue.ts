/**
 * LA SELECCIÓN TRAS UNA RECARGA QUE NO LA VACÍA (director, 10/12/2026: al cerrar «Mejorar con IA» la bandeja vuelve a
 * pedir la lista sin perder lo marcado). Se queda lo que sigue en la lista; lo que ya no está se suelta, para que el
 * recuento y el coste de la tanda no cuenten documentos que no se ven. Si no se suelta nada, devuelve LA MISMA
 * selección: sin un Set nuevo no hay repintado.
 */
export function seleccionQueSigue(prev: ReadonlySet<string>, idsDeLaLista: readonly string[]): Set<string> {
  const siguen = new Set(idsDeLaLista);
  const next = new Set([...prev].filter((id) => siguen.has(id)));
  return next.size === prev.size ? (prev as Set<string>) : next;
}
