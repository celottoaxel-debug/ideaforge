// Lien de l'e-mail de relance : mémorise l'offre personnelle (cookie) puis ouvre la page de l'offre.
import { NextResponse } from "next/server";
import { readOffer, OFFER_COOKIE } from "@/lib/offer";
import { siteUrl } from "@/lib/email/unsubscribe";

export async function GET(request: Request) {
  const c = new URL(request.url).searchParams.get("c") || "";
  const o = readOffer(c, true);
  const res = NextResponse.redirect(`${siteUrl()}/offre`);
  if (o && o.exp > Date.now()) res.cookies.set(OFFER_COOKIE, c, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: Math.ceil((o.exp - Date.now()) / 1000) });
  else res.cookies.set(OFFER_COOKIE, o ? "expired" : "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: o ? 3600 : 0 });
  return res;
}
