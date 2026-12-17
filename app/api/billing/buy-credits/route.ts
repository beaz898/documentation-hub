import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';
import { getAuthenticatedUserHybrid } from '@/lib/supabase-server';
import { resolverOrg } from '@/lib/org';
import { respuestaDeOrgNoResuelta } from '@/lib/org-respuesta';
import { getStripe, CREDIT_PACK_PRICE_IDS } from '@/lib/stripe';
import { errorParaElRegistro } from '@/lib/observability/error-para-el-registro';

/**
 * POST /api/billing/buy-credits
 *
 * Crea una sesión de Stripe Checkout para comprar créditos extra.
 * Solo accesible por Admin.
 *
 * Body: { pack: 'pack_500' }
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUserHybrid(req);
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

    const supabase = createServiceClient();

    const orgR = await resolverOrg(supabase, user.id);
    if (!orgR.resuelta) return respuestaDeOrgNoResuelta(orgR);
    const org = orgR.org;
    if (org.role !== 'admin') {
      return NextResponse.json({ error: 'Solo los administradores pueden comprar créditos.' }, { status: 403 });
    }

    const body = await req.json();
    const packId = body.pack as string;

    const pack = CREDIT_PACK_PRICE_IDS[packId];
    if (!pack) {
      return NextResponse.json({ error: `Pack inválido: ${packId}` }, { status: 400 });
    }

    // Obtener o crear customer de Stripe
    const { data: orgData } = await supabase
      .from('organizations')
      .select('stripe_customer_id')
      .eq('id', org.orgId)
      .single();

    const stripe = getStripe();
    let customerId = orgData?.stripe_customer_id;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email || undefined,
        metadata: { org_id: org.orgId },
      });
      customerId = customer.id;
      await supabase
        .from('organizations')
        .update({ stripe_customer_id: customerId })
        .eq('id', org.orgId);
    }

    const origin = req.headers.get('origin') || process.env.NEXT_PUBLIC_APP_URL || '';

    // Crear sesión de Checkout para pago único
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'payment',
      payment_method_types: ['card'],
      line_items: [{ price: pack.priceId, quantity: 1 }],
      success_url: `${origin}/settings/billing?credits=success&amount=${pack.credits}`,
      cancel_url: `${origin}/settings/billing?credits=cancelled`,
      locale: 'es',
      metadata: {
        org_id: org.orgId,
        type: 'credit_pack',
        pack_id: packId,
        credits: pack.credits.toString(),
      },
    });

    console.log(`[billing/buy-credits] Session created for org ${org.orgId}, pack ${packId} (${pack.credits} credits)`);

    return NextResponse.json({
      success: true,
      url: session.url,
    });
  } catch (error: unknown) {
    console.error(`Error in /api/billing/buy-credits: ${errorParaElRegistro(error)}`);
    const message = error instanceof Error ? error.message : 'Error interno';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
