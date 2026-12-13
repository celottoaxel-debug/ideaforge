import { NextResponse } from "next/server";
import { headers } from "next/headers";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { grantFromCheckoutSession } from "@/lib/grant";
import { onCheckoutExpired, onSubscriptionEnded } from "@/lib/email/flows";
import { logFunnel } from "@/lib/funnel";

export const dynamic = "force-dynamic";

// Webhook Stripe : à l'achat réussi, passe profiles.plan = 'lifetime' (ou 'monthly').
// Utilise le corps BRUT (text) pour vérifier la signature.
export async function POST(request: Request) {
  const body = await request.text();
  const sig = headers().get("stripe-signature");
  if (!sig) return NextResponse.json({ error: "no_signature" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "bad_signature";
    console.error("[stripe webhook] signature invalide :", msg);
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  try {
    // Paiement réussi (carte) ou paiement différé finalement réussi (virement, etc.).
    if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
      const s = event.data.object as Stripe.Checkout.Session;
      await grantFromCheckoutSession(s);
      // Funnel : vente confirmée par Stripe (une seule ligne par session, même si Stripe rejoue l'événement).
      if (s.payment_status === "paid" || s.payment_status === "no_payment_required") {
        // Source : celle enregistrée à l'ouverture du paiement (le webhook vient des serveurs de Stripe, pas du visiteur).
        const fv = s.metadata?.fv || null;
        await logFunnel("paid", {
          visitor: fv,
          source: fv ? undefined : "Inconnu",
          plan: s.metadata?.plan === "monthly" ? "monthly" : "lifetime",
          userId: s.client_reference_id || s.metadata?.user_id || null,
          email: s.customer_details?.email ?? s.customer_email,
          ref: s.id,
          meta: { amount: s.amount_total, currency: s.currency, livemode: s.livemode },
        });
      }
    }

    // Paiement abandonné : la session Stripe a expiré sans paiement => e-mail de relance.
    if (event.type === "checkout.session.expired") {
      const s = event.data.object as Stripe.Checkout.Session;
      await onCheckoutExpired(s.client_reference_id || s.metadata?.user_id);
    }

    // Fin d'abonnement mensuel : on repasse en free (sauf si la personne a aussi l'accès à vie).
    if (event.type === "customer.subscription.deleted") {
      const sub = event.data.object as Stripe.Subscription;
      const userId = sub.metadata?.user_id;
      if (userId) await onSubscriptionEnded(userId);
    }
  } catch (e) {
    // 500 => Stripe réessaiera automatiquement.
    const msg = e instanceof Error ? e.message : "grant_failed";
    console.error("[stripe webhook]", event.type, msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
