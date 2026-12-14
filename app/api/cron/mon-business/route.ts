import { NextResponse } from "next/server";
import { runBusinessDigest } from "@/lib/business/digest";
import { emailEnabled } from "@/lib/email/resend";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

// Chaque lundi matin (voir vercel.json) : point hebdo « Mon business » par e-mail.
// Protégé par CRON_SECRET. Test : ?dry=1 (rien n'est envoyé, renvoie les e-mails préparés),
// ?only=<id du business>&to=<adresse> pour s'envoyer un seul e-mail de test.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const url = new URL(request.url);
  const dry = url.searchParams.get("dry") === "1";
  if (!dry && !emailEnabled()) return NextResponse.json({ skipped: true, reason: "missing RESEND_API_KEY" });
  const r = await runBusinessDigest({ dry, only: url.searchParams.get("only") || undefined, to: url.searchParams.get("to") || undefined });
  return NextResponse.json({ ok: true, ...r.stats, previews: dry ? r.previews.map((e) => ({ to: e.to, kind: e.kind, subject: e.subject, text: e.text })) : undefined });
}
