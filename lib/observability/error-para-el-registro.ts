/**
 * UN ERROR, EN EL REGISTRO, SIN SU TEXTO (arquitecto, 17/12/2026, 08:50: el texto del usuario, fuera de los registros).
 *
 * Un error de Postgres, de Stripe, de Pinecone o del modelo puede arrastrar valores: la fila que falló («Failing row
 * contains (…)»), el cuerpo de un evento con el correo del cliente, la respuesta cortada del modelo, la cabecera de una
 * firma. Aquí sólo sale lo que no se puede volver a convertir en texto: el nombre de la clase, el código, el estado HTTP,
 * el tipo del proveedor y la LONGITUD del mensaje.
 *
 * ⚠️ Los campos se leen por nombre y sólo si son cortos y sin espacios (un código, no una frase): un `code` con un valor
 * dentro no sale.
 */

const CORTO = /^[\w.:-]{1,40}$/;

function campo(e: Record<string, unknown>, nombre: string): string | null {
  const v = e[nombre];
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  if (typeof v === 'string' && CORTO.test(v)) return v;
  return null;
}

export function errorParaElRegistro(err: unknown): string {
  if (err === null || err === undefined) return 'error=ninguno';
  if (typeof err !== 'object') return `error=${typeof err} largo=${String(err).length}`;
  const e = err as Record<string, unknown>;
  const nombre = (err instanceof Error ? err.name : campo(e, 'name')) ?? 'objeto';
  const partes = [`error=${CORTO.test(nombre) ? nombre : 'objeto'}`];
  for (const k of ['code', 'status', 'statusCode', 'type']) {
    const v = campo(e, k);
    if (v !== null) partes.push(`${k}=${v}`);
  }
  const mensaje = typeof e.message === 'string' ? e.message : '';
  partes.push(`mensaje=${mensaje.length}c`);
  return partes.join(' ');
}
