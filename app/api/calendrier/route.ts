// Données du calendrier de l'Avent (cases déjà ouvertes seulement) + statut membre du visiteur.
import { NextResponse } from "next/server";
import { adventDays } from "@/lib/advent";
import { getPlan, isMember } from "@/lib/plan";
import { trReady, tx } from "@/lib/tr";
import { locIdea } from "@/lib/tr-content";

export const dynamic = "force-dynamic";

export async function GET() {
  const [advent, plan] = await Promise.all([adventDays().catch(() => null), getPlan().catch(() => null)]);
  if (!advent) return NextResponse.json({ active: false }, { headers: { "Cache-Control": "private, no-store" } });
  await trReady();
  const _ = tx();
  const days = advent.days.map((d) => locIdea(d, _));
  return NextResponse.json({ active: true, ...advent, days, member: isMember(plan) }, { headers: { "Cache-Control": "private, no-store" } });
}
