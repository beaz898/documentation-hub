import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { errorParaElRegistro } from './error-para-el-registro';

/**
 * EL TEXTO DEL USUARIO, FUERA DE LOS REGISTROS (arquitecto, 17/12/2026, 08:50).
 * Dos cosas: `errorParaElRegistro` no deja salir valores, y los sitios conocidos no vuelven a escribir texto.
 */

describe('errorParaElRegistro', () => {
  it('un error de Postgres con la fila dentro: sale el código y la longitud, no la fila', () => {
    const e = { code: '23502', message: 'null value in column "x" violates not-null constraint', details: 'Failing row contains (ana@ejemplo.es, secreto-de-prueba).' };
    const r = errorParaElRegistro(e);
    expect(r).toBe(`error=objeto code=23502 mensaje=${e.message.length}c`);
    expect(r).not.toContain('ana@');
    expect(r).not.toContain('Failing');
  });

  it('un error de Stripe con la cabecera de la firma y el cuerpo del evento: ninguno de los dos sale', () => {
    const e = Object.assign(new Error('No signatures found matching the expected signature for payload.'), {
      type: 'StripeSignatureVerificationError', header: 't=1,v1=cabecera-de-prueba', payload: '{"email":"cliente@ejemplo.es"}', statusCode: 400,
    });
    const r = errorParaElRegistro(e);
    expect(r).toContain('statusCode=400');
    expect(r).toContain('type=StripeSignatureVerificationError');
    expect(r).not.toContain('cabecera-de-prueba');
    expect(r).not.toContain('cliente@');
  });

  it('la respuesta cortada del modelo no sale aunque viaje en el error', () => {
    const e = Object.assign(new Error('respuesta cortada por max_tokens (juez)'), { textoParcial: 'La clínica de Chamberí guarda los residuos…' });
    expect(errorParaElRegistro(e)).not.toContain('Chamberí');
  });

  it('un code que no es un código (lleva espacios o es largo) no sale', () => {
    expect(errorParaElRegistro({ code: 'la fila de Ana López' })).toBe('error=objeto mensaje=0c');
    expect(errorParaElRegistro({ code: 'x'.repeat(41) })).toBe('error=objeto mensaje=0c');
  });

  it('lo que no es un objeto, por su tipo y su longitud', () => {
    expect(errorParaElRegistro('texto del cliente')).toBe('error=string largo=17');
    expect(errorParaElRegistro(undefined)).toBe('error=ninguno');
  });
});

/** Los sitios conocidos, con lo que ya no pueden escribir. */
const PROHIBIDO: Array<[string, RegExp, string]> = [
  ['lib/rag.ts', /console\.\w+\([^\n]*\$\{question\}/, 'la pregunta del chat'],
  ['lib/rag.ts', /console\.\w+\([^\n]*\$\{searchQuery\}/, 'la reescritura de la pregunta'],
  ['lib/llm/anthropic-client.ts', /console\.\w+\([^\n]*\.text\.slice\(/, 'el principio de la respuesta ilegible'],
  ['lib/analysis/judge.ts', /(Says|evidence|evidenceInNewDoc)[^\n]*\.slice\(0, 200\)/, 'las citas de los dos documentos'],
  ['app/api/improve/route.ts', /console\.\w+\([^\n]*match\[1\]\.slice\(/, 'el bloque de reemplazo del modelo'],
  ['app/api/team/invite/route.ts', /console\.\w+\([^\n]*invitation\.token/, 'el token de la invitación'],
  ['app/api/team/invite/route.ts', /console\.\w+\([^\n]*\$\{email\}/, 'el correo invitado'],
  ['app/api/team/accept-invite/route.ts', /console\.\w+\([^\n]*user\.email/, 'el correo del usuario'],
  ['app/api/org/setup/route.ts', /console\.\w+\([^\n]*"\$\{orgName\}"/, 'el nombre de la organización'],
  ['app/api/billing/webhook/route.ts', /console\.error\('\[webhook\] Signature verification failed:', err\)/, 'la firma y el cuerpo del evento'],
  ['app/api/drive/callback/route.ts', /console\.error\([^\n]*, insertError\)/, 'la fila de la conexión'],
];

/** Los errores que pueden arrastrar texto: se escriben por `errorParaElRegistro`, nunca enteros. */
const POR_EL_RESUMEN: Array<[string, string]> = [
  ['lib/analysis/double-check.ts', '[double-check] Sonnet falló'],
  ['lib/analysis/rerank.ts', '[rerank] LLM failed'],
  ['lib/analysis/synthesize.ts', '[synthesize] LLM failed'],
  ['lib/analysis/verify-findings.ts', '[verify-findings] Falló lote'],
  ['app/api/admin/examen/analizar.ts', '[examen] ${etiqueta}'],
  ['app/api/analyze-v2/route.ts', '[analyze-v2] Error creando job'],
  ['app/api/documentation-gaps/route.ts', '[DOC_GAPS] Insert error'],
  ['app/api/feedback/route.ts', '[FEEDBACK] Insert error'],
  ['app/api/team/invite/route.ts', '[team/invite] Insert error'],
  ['app/api/org/setup/route.ts', '[org/setup] Failed to create organization'],
  ['app/api/billing/webhook/route.ts', '[webhook] Signature verification failed'],
  ['app/api/drive/callback/route.ts', 'Error saving drive connection'],
  ['app/api/billing/checkout/route.ts', 'Error in /api/billing/checkout'],
  ['app/api/billing/buy-credits/route.ts', 'Error in /api/billing/buy-credits'],
  ['app/api/billing/portal/route.ts', 'Error in /api/billing/portal'],
  ['app/api/improve/route.ts', '[IMPROVE] Failed to parse REPLACEMENT block'],
];

describe('los sitios conocidos no vuelven a escribir texto', () => {
  it.each(PROHIBIDO)('%s no escribe %s', (fichero, patron) => {
    expect(readFileSync(fichero, 'utf8')).not.toMatch(patron);
  });

  it.each(POR_EL_RESUMEN)('%s escribe «%s» por errorParaElRegistro', (fichero, etiqueta) => {
    const linea = readFileSync(fichero, 'utf8').split('\n').find(l => l.includes(etiqueta) && /console\./.test(l));
    expect(linea, `no está la línea «${etiqueta}»`).toBeDefined();
    expect(linea).toMatch(/errorParaElRegistro\(/);
  });

  it('CONTROL POSITIVO: los patrones casan con la forma vieja de cada línea', () => {
    const viejas = [
      'console.log(`[RAG] Query rewritten for search: "${question}" → "${searchQuery}"`);',
      "console.warn('[callAnthropicJson] Parse failed, retrying. head:', r1.text.slice(0, 200));",
      '`nuevo="${(c.newDocSays || \'\').slice(0, 200)}"',
      "console.error('[IMPROVE] Failed to parse REPLACEMENT block:', e, match[1].slice(0, 200));",
      'console.log(`[team/invite] Invitation created for ${email} — token: ${invitation.token}`);',
      'console.log(`[accept-invite] User ${user.id} (${user.email}) joined org`);',
      'console.log(`[org/setup] Created org "${orgName}" (${newOrg.id})`);',
      "console.error('[webhook] Signature verification failed:', err);",
      "console.error('Error saving drive connection:', insertError);",
    ];
    const casan = PROHIBIDO.filter(([, patron]) => viejas.some(v => patron.test(v))).length;
    expect(casan).toBe(PROHIBIDO.length);
  });
});
