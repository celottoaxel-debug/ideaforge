// Panel admin : relancer les inscrits gratuits avec une offre personnelle (aperçu, test, envoi).
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAdminEmail, PRICE_LIFETIME } from "@/lib/admin";
import { freeLeads, offerMail, sendOffers, ensureOfferCoupon } from "@/lib/offer";
import { sendEmailDetailed } from "@/lib/email/resend";

export async function POST(request: Request) {
  const { data: { user } } = await createClient().auth.getUser();
  if (!user || !isAdminEmail(user.email)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  let b: { action?: string; price?: number; hours?: number; emails?: string[] } = {};
  try { b = await request.json(); } catch {}
  const price = Math.round(Number(b.price));
  const hours = Math.round(Number(b.hours));
  if (b.action !== "leads" && (!(price >= 19 && price < PRICE_LIFETIME) || !(hours >= 1 && hours <= 24 * 14))) {
    return NextResponse.json({ error: `Prix entre 19 € et ${PRICE_LIFETIME - 1} €, durée entre 1 h et 14 jours.` }, { status: 400 });
  }
  try {
    if (b.action === "leads") return NextResponse.json({ leads: await freeLeads() });
    if (b.action === "preview") return NextResponse.json({ html: offerMail(user.email!, "fr", price, hours).html });
    if (b.action === "test") {
      await ensureOfferCoupon(price);
      const r = await sendEmailDetailed({ ...offerMail(user.email!, "fr", price, hours), tag: "offer_test" });
      return NextResponse.json(r.ok ? { ok: true } : { error: r.error || "Envoi impossible" });
    }
    if (b.action === "send" && Array.isArray(b.emails) && b.emails.length && b.emails.length <= 500) {
      return NextResponse.json({ ok: true, ...(await sendOffers(b.emails.map(String), price, hours)) });
    }
    return NextResponse.json({ error: "Action inconnue" }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
