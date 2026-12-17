import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';
import { getAuthenticatedUserHybrid } from '@/lib/supabase-server';
import { resolverOrg } from '@/lib/org';
import { respuestaDeOrgNoResuelta } from '@/lib/org-respuesta';
import { getStripe } from '@/lib/stripe';
import { errorParaElRegistro } from '@/lib/observability/error-para-el-registro';

/**
 * POST /api/billing/portal
 *
 * Crea una sesión del portal de cliente de Stripe.
 * Permite al usuario ver facturas, cambiar método de pago y cancelar.
 * Solo accesible por Admin.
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
      return NextResponse.json({ error: 'Solo los administradores pueden gestionar la facturación.' }, { status: 403 });
    }

    // Obtener customer ID
    const { data: orgData } = await supabase
      .from('organizations')
      .select('stripe_customer_id')
      .eq('id', org.orgId)
      .single();

    if (!orgData?.stripe_customer_id) {
      return NextResponse.json(
        { error: 'No hay suscripción activa. Contrata un plan primero.' },
        { status: 400 }
      );
    }

    const stripe = getStripe();
    const origin = req.headers.get('origin') || process.env.NEXT_PUBLIC_APP_URL || '';

    const portalSession = await stripe.billingPortal.sessions.create({
      customer: orgData.stripe_customer_id,
      return_url: `${origin}/chat`,
      locale: 'es',
    });

    return NextResponse.json({
      success: true,
      url: portalSession.url,
    });
  } catch (error: unknown) {
    console.error(`Error in /api/billing/portal: ${errorParaElRegistro(error)}`);
    const message = error instanceof Error ? error.message : 'Error interno';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
