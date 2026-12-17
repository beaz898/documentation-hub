import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import Stripe from 'stripe';
import { leerEventoDeStripe } from './stripe-evento';

/**
 * EL WEBHOOK, CERRADO SI FALTA EL SECRETO (arquitecto, 17/12/2026, 09:45). Con el SDK de Stripe de verdad
 * (sin red: firmar y comprobar son locales), y una clave y un secreto de prueba inventados.
 */
const stripe = new Stripe('sk_test_de_prueba', { apiVersion: '2025-02-24.acacia' });
const SECRETO = 'whsec_de_prueba';
const CUERPO = JSON.stringify({
  id: 'evt_de_prueba', object: 'event', type: 'checkout.session.completed',
  data: { object: { metadata: { org_id: '11111111-1111-1111-1111-111111111111', plan: 'business_plus' } } },
});
const firmar = (cuerpo: string, secreto: string) => stripe.webhooks.generateTestHeaderString({ payload: cuerpo, secret: secreto });

describe('leerEventoDeStripe', () => {
  it('CONTROL: un evento bien firmado entra como hoy', () => {
    const r = leerEventoDeStripe(CUERPO, firmar(CUERPO, SECRETO), SECRETO, stripe.webhooks);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.evento.id).toBe('evt_de_prueba');
  });

  it('sin secreto, NO se procesa: 500 (Stripe reintenta), aunque traiga firma y un cuerpo válido', () => {
    for (const secreto of [undefined, '', '   ']) {
      expect(leerEventoDeStripe(CUERPO, firmar(CUERPO, SECRETO), secreto, stripe.webhooks))
        .toEqual({ ok: false, estado: 500, codigo: 'sin_secreto' });
      expect(leerEventoDeStripe(CUERPO, 'cualquier cosa', secreto, stripe.webhooks))
        .toEqual({ ok: false, estado: 500, codigo: 'sin_secreto' });
    }
  });

  it('con secreto y sin firma: 400', () => {
    expect(leerEventoDeStripe(CUERPO, null, SECRETO, stripe.webhooks)).toEqual({ ok: false, estado: 400, codigo: 'sin_firma' });
  });

  it('firmado con otro secreto, o el cuerpo cambiado tras firmar: 400, y el detalle no lleva la firma ni el cuerpo', () => {
    const otra = firmar(CUERPO, 'whsec_otro');
    const r1 = leerEventoDeStripe(CUERPO, otra, SECRETO, stripe.webhooks);
    expect(r1).toMatchObject({ ok: false, estado: 400, codigo: 'firma_invalida' });
    if (!r1.ok) {
      expect(r1.detalle).toMatch(/^error=/);
      expect(r1.detalle).not.toContain(otra.slice(0, 20));
      expect(r1.detalle).not.toContain('business_plus');
    }
    const cambiado = CUERPO.replace('business_plus', 'enterprise');
    expect(leerEventoDeStripe(cambiado, firmar(CUERPO, SECRETO), SECRETO, stripe.webhooks))
      .toMatchObject({ ok: false, estado: 400, codigo: 'firma_invalida' });
  });
});

describe('la ruta del webhook', () => {
  const ruta = readFileSync('app/api/billing/webhook/route.ts', 'utf8');
  it('lee el evento sólo por leerEventoDeStripe, con el secreto de la variable', () => {
    expect(ruta).toContain('leerEventoDeStripe(body, signature, process.env.STRIPE_WEBHOOK_SECRET, getStripe().webhooks)');
    expect(ruta).toMatch(/if \(!lectura\.ok\)[\s\S]{0,200}status: lectura\.estado/);
  });
  it('ya no hay camino sin firma: ni JSON.parse del cuerpo ni constructEvent fuera de la función', () => {
    expect(ruta).not.toMatch(/JSON\.parse\(body\)/);
    expect(ruta).not.toMatch(/constructEvent\(/);
  });
});
