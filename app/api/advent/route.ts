// Données du calendrier de l'Avent (cases déjà ouvertes seulement) + statut membre du visiteur.
import { NextResponse } from "next/server";
import { adventDays } from "@/lib/advent";
import { getPlan, isMember } from "@/lib/plan";

export const dynamic = "force-dynamic";

export async function GET() {
  const [advent, plan] = await Promise.all([adventDays().catch(() => null), getPlan().catch(() => null)]);
  if (!advent) return NextResponse.json({ active: false }, { headers: { "Cache-Control": "private, no-store" } });
  return NextResponse.json({ active: true, ...advent, member: isMember(plan) }, { headers: { "Cache-Control": "private, no-store" } });
}
