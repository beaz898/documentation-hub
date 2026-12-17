import type Stripe from 'stripe';
import { errorParaElRegistro } from '@/lib/observability/error-para-el-registro';

/**
 * LA LECTURA DE UN EVENTO DE STRIPE, CERRADA SI FALTA EL SECRETO (arquitecto, 17/12/2026, 09:45).
 *
 * Antes, sin `STRIPE_WEBHOOK_SECRET` el webhook aceptaba el cuerpo sin comprobar la firma
 * (`JSON.parse(body)`), y la organización sale de `metadata.org_id` del propio evento: con la
 * variable ausente, cualquiera podía darse un plan o créditos.
 * Ahora, sin secreto no se procesa ningún evento: 500, para que Stripe reintente y no se pierda
 * nada cuando se ponga la variable. Con el secreto, lo de siempre: firma válida o 400.
 * Es una guarda que depende de configuración ajena, así que falla CERRADA.
 */
export type LecturaDelEvento =
  | { ok: true; evento: Stripe.Event }
  | { ok: false; estado: 400 | 500; codigo: 'sin_secreto' | 'sin_firma' | 'firma_invalida'; detalle?: string };

export function leerEventoDeStripe(
  cuerpo: string,
  firma: string | null,
  secreto: string | undefined,
  webhooks: Pick<Stripe['webhooks'], 'constructEvent'>,
): LecturaDelEvento {
  if (!secreto || secreto.trim() === '') return { ok: false, estado: 500, codigo: 'sin_secreto' };
  if (!firma) return { ok: false, estado: 400, codigo: 'sin_firma' };
  try {
    return { ok: true, evento: webhooks.constructEvent(cuerpo, firma, secreto) };
  } catch (err) {
    return { ok: false, estado: 400, codigo: 'firma_invalida', detalle: errorParaElRegistro(err) };
  }
}
