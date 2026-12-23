import type { UsageLogEntry } from '@/lib/usage-logger';
import type { MotivoDeRef } from '@/lib/subida/referencia';
import { huellaDelTexto } from './comparaciones-de-parejas';
import { FRASE_DEL_FICHERO_CADUCADO } from './frase-de-la-cola';

/**
 * «SEGUIR COMPARANDO» (arquitecto, 22/12/2026, 16:55 y 22:30, y 23/12, 08:20; commit 4c-1). La petición es un rápido con
 * la marca `seguirComparando: true`: la tanda siguiente de la cola, con el mismo texto. Lo que se decide aquí se decide
 * ANTES DE COBRAR (`consumeCredits`, en `app/api/analyze-v2/route.ts`):
 * · con el texto en la petición (la ventana de mejora y la bandeja), su huella tiene que ser la del último análisis, que
 *   la respuesta entregó (`analysis.huellaDelAnalizado`) y la petición devuelve. Si no coincide, o no viene, no se sigue
 *   (falla cerrado). «El mismo texto» lo decide `huellaDelTexto`, la misma que decide qué está ya comparado;
 * · sin texto (la ventana de resultados del chat, que manda el fichero subido) no se comprueba: ese texto no se puede
 *   editar, y el servidor lee el fichero después de cobrar (límite aceptado; arquitecto, 22/12, 22:30, punto 4).
 * Sin la marca, nada cambia.
 */

/** ¿Es una petición de seguir? Sólo con la marca exacta, y nunca en el exhaustivo, que no tiene cola. */
export function esSeguirComparando(p: { seguirComparando?: unknown; exhaustive?: unknown }): boolean {
  return p.seguirComparando === true && p.exhaustive !== true;
}

/** PURA: ¿se rechaza porque el texto no es el del último análisis? */
export function elTextoHaCambiado(p: { sigue: boolean; texto: unknown; huella: unknown }): boolean {
  // La misma condición con la que la ruta decide que analiza el texto y no el fichero.
  if (!p.sigue || typeof p.texto !== 'string' || !p.texto) return false;
  return p.huella !== huellaDelTexto(p.texto);
}

/** El mensaje de una subida que ya no vale: al seguir, la caducada tiene el suyo; lo demás, el de siempre. */
export function mensajeDeLaSubida(p: { sigue: boolean; motivo: MotivoDeRef; mensaje: string }): string {
  return p.sigue && p.motivo === 'caducada' ? FRASE_DEL_FICHERO_CADUCADO : p.mensaje;
}

/** El nombre con el que se cuenta el rechazo en `usage_logs.error_message` (claude/Contrato_Contadores.md). */
export const SEGUIR_TEXTO_CAMBIADO = 'cola.seguir_texto_cambiado';

/**
 * La fila del rechazo. Va a `usage_logs` y no a `pipeline_counters` porque no hay análisis que la lleve, como la avería
 * del limitador (`usage-logger.ts`). `success: false`: no gasta cuota. Sin nombre de fichero ni texto.
 */
export function filaDeTextoCambiado(p: { userId: string; orgId: string; latencyMs: number }): UsageLogEntry {
  return {
    userId: p.userId, orgId: p.orgId, endpoint: '/api/analyze-v2', model: 'ninguno', inputTokens: 0, outputTokens: 0,
    latencyMs: p.latencyMs, success: false, creditsConsumed: 0, errorMessage: SEGUIR_TEXTO_CAMBIADO,
  };
}
