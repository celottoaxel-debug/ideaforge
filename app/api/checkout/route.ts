import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { stripe } from "@/lib/stripe";
import { cookies } from "next/headers";
import { attachReferral, hasReferralDiscount, ensureReferralCoupon, REF_COOKIE } from "@/lib/referral";
import { launchStatus, ensureLaunchCoupon } from "@/lib/launch";
import { readOffer, ensureOfferCoupon, OFFER_COOKIE } from "@/lib/offer";
import { logFunnel, currentVisitor } from "@/lib/funnel";
import { getLocale } from "@/lib/i18n";

// Phrase affichée sous le bouton de paiement Stripe, dans la langue du visiteur.
const SUBMIT_MSG = {
  fr: "Garantie 14 jours satisfait ou remboursé, sur simple e-mail. Accès immédiat après paiement.",
  en: "14-day money-back guarantee, just send an email. Instant access after payment.",
  es: "Garantía de 14 días: satisfecho o reembolsado, con un simple correo. Acceso inmediato tras el pago.",
} as const;

// Crée une session de paiement Stripe.
// body: { plan: "lifetime" | "monthly" }.
// Connecté ou non : sans compte, Stripe demande l'e-mail, et le compte est créé au paiement
// (lib/grant.ts) puis la personne est connectée automatiquement (/api/checkout/claim).
export async function POST(request: Request) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  let plan: "lifetime" | "monthly" = "lifetime";
  try {
    const body = await request.json();
    if (body?.plan === "monthly") plan = "monthly";
  } catch {}

  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const price = plan === "monthly"
    ? process.env.STRIPE_MONTHLY_PRICE_ID
    : process.env.STRIPE_LIFETIME_PRICE_ID;

  if (!price) {
    return NextResponse.json({ error: "price_not_configured" }, { status: 500 });
  }

  // Parrainage : rattache le compte si besoin, puis -20 % automatique sur la 1re commande.
  const ref = cookies().get(REF_COOKIE)?.value;
  if (ref && user) await attachReferral(user.id, ref);
  // Offre de lancement (99 € au lieu de 129 €, 50 premiers) : prioritaire car plus avantageuse que -20 % ;
  // sinon, -20 % pour un filleul. Stripe n'accepte qu'un seul coupon par paiement.
  let coupon: string | null = null;
  // Offre personnelle (relance par e-mail) : réservée à l'e-mail qui l'a reçue, valable jusqu'à son expiration.
  const offer = plan === "lifetime" ? readOffer(cookies().get(OFFER_COOKIE)?.value) : null;
  const offerOk = !!offer && (!user?.email || user.email.toLowerCase() === offer.email);
  const launch = await launchStatus();
  if (offerOk && offer && (!launch.active || offer.price < launch.price)) coupon = await ensureOfferCoupon(offer.price);
  if (!coupon && plan === "lifetime" && launch.active) coupon = await ensureLaunchCoupon();
  if (!coupon && user && (await hasReferralDiscount(user.id))) coupon = await ensureReferralCoupon();

  // Funnel : identifiant anonyme du visiteur, transmis à Stripe pour relier le paiement à la visite.
  const fv = currentVisitor() ?? "";
  const locale = getLocale();

  try {
    const session = await stripe.checkout.sessions.create({
      mode: plan === "monthly" ? "subscription" : "payment",
      line_items: [{ price, quantity: 1 }],
      ...(user
        ? { client_reference_id: user.id, customer_email: user.email ?? undefined, metadata: { user_id: user.id, plan, fv } }
        : { metadata: { plan, guest: "1", fv }, ...(offerOk && offer ? { customer_email: offer.email } : {}), ...(plan === "lifetime" ? { customer_creation: "always" as const } : {}) }),
      // Rassure au moment de payer : la garantie s'affiche sous le bouton Stripe.
      custom_text: { submit: { message: SUBMIT_MSG[locale] } },
      // Page Stripe dans la même langue que le site.
      locale,
      success_url: `${site}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${site}/#pricing`,
      // Stripe n'accepte pas un coupon imposé ET la saisie d'un code promo en même temps.
      ...(coupon ? { discounts: [{ coupon }] } : { allow_promotion_codes: true }),
      // Expire au bout de 2 h sans paiement => Stripe envoie checkout.session.expired => e-mail de relance.
      expires_at: Math.floor(Date.now() / 1000) + 2 * 60 * 60,
      // Pour retrouver l'utilisateur quand l'abonnement mensuel est résilié.
      ...(plan === "monthly" ? { subscription_data: { metadata: { ...(user ? { user_id: user.id } : { guest: "1" }), plan } } } : {}),
    });
    await logFunnel("checkout_start", {
      visitor: fv || null,
      plan,
      userId: user?.id ?? null,
      email: user?.email ?? null,
      ref: session.id,
      meta: { coupon: coupon ?? null, guest: !user, livemode: session.livemode },
    });
    return NextResponse.json({ url: session.url });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "stripe_error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
