import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { sourceOf, visitorHash, logFunnel, CLIENT_EVENTS, type FunnelEvent } from "@/lib/funnel";

export const dynamic = "force-dynamic";

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|whatsapp|telegram|discord|lighthouse|headless|vercel|curl|wget|python|axios|node-fetch|monitor|uptime/i;

function device(ua: string) {
  if (/ipad|tablet/i.test(ua)) return "Tablette";
  if (/mobi|iphone|android/i.test(ua)) return "Mobile";
  return "Ordinateur";
}
function browser(ua: string) {
  if (/edg\//i.test(ua)) return "Edge";
  if (/opr\//i.test(ua)) return "Opera";
  if (/firefox/i.test(ua)) return "Firefox";
  if (/chrome|crios/i.test(ua)) return "Chrome";
  if (/safari/i.test(ua)) return "Safari";
  return "Autre";
}

// Enregistre une page vue. Aucun cookie ni adresse IP stockés : le visiteur est un hachage
// (IP + navigateur + date + secret) qui change chaque jour, comme les outils de mesure respectueux de la vie privée.
export async function POST(request: Request) {
  try {
    const h = headers();
    const ua = h.get("user-agent") || "";
    if (!ua || BOT.test(ua)) return new Response(null, { status: 204 });

    let body: { p?: string; r?: string; u?: string; e?: string; plan?: string } = {};
    try { body = JSON.parse(await request.text()); } catch {}
    const path = String(body.p || "/").split("?")[0].slice(0, 200);
    if (!path.startsWith("/") || path.startsWith("/api") || path.startsWith("/admin")) return new Response(null, { status: 204 });

    const self = (process.env.NEXT_PUBLIC_SITE_URL || "https://ideaforges.io").replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*$/, "");
    const ip = (h.get("x-forwarded-for") || "").split(",")[0].trim();
    const visitor = visitorHash(ip, ua);

    // Étape du funnel envoyée par le navigateur (début / fin du quiz, clic sur un bouton d'achat)
    if (body.e) {
      const event = String(body.e) as FunnelEvent;
      if (!CLIENT_EVENTS.includes(event)) return new Response(null, { status: 204 });
      let user: { id: string; email?: string } | null = null;
      try { user = (await createClient().auth.getUser()).data.user; } catch {}
      await logFunnel(event, {
        visitor,
        path,
        plan: body.plan === "monthly" || body.plan === "lifetime" ? body.plan : null,
        userId: user?.id ?? null,
        email: user?.email ?? null,
      });
      return new Response(null, { status: 204 });
    }
    let city = h.get("x-vercel-ip-city") || null;
    try { if (city) city = decodeURIComponent(city); } catch {}

    await createAdminClient().from("page_views").insert({
      path,
      source: sourceOf(String(body.r || ""), String(body.u || ""), self),
      referrer: body.r ? String(body.r).slice(0, 300) : null,
      country: h.get("x-vercel-ip-country") || null,
      city,
      device: device(ua),
      browser: browser(ua),
      visitor,
    });
  } catch (e) {
    console.error("[track]", e);
  }
  return new Response(null, { status: 204 });
}
