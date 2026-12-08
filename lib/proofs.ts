// Preuves de marché vérifiées, affichées en accès libre en haut de chaque fiche.
// - earners : startups du même créneau avec un revenu vérifié par leur fournisseur de paiement (source : TrustMRR, page publique /startup/{slug}.md)
// - reddit : un vrai fil Reddit où quelqu'un décrit le problème (citation exacte, lien vers le fil)
// Données relevées à la main / par agent le jour indiqué (checked). Ne jamais inventer : une fiche sans preuve n'affiche rien.
// Régénéré par scripts/build-proofs.mjs depuis data/proofs.json.
import data from "@/data/proofs.json";

export type Earner = {
  name: string;
  slug: string;
  url: string;
  amount: number; // USD
  period: "mrr" | "30d";
  provider?: string;
  checked: string; // AAAA-MM-JJ
};

export type RedditProof = {
  sub: string;
  title: string;
  quote: string;
  url: string;
  score?: number;
  comments?: number;
  year?: number;
  verified?: boolean;
};

export type Proof = { earners: Earner[]; reddit: RedditProof[] };

const PROOFS = data as Record<string, Proof>;

export function proofOf(id: string): Proof | null {
  const p = PROOFS[id];
  if (!p) return null;
  const earners = (p.earners || []).filter((e) => e.amount > 0).sort((a, b) => b.amount - a.amount).slice(0, 3);
  const reddit = (p.reddit || []).filter((r) => r.verified !== false).slice(0, 2);
  if (!earners.length && !reddit.length) return null;
  return { earners, reddit };
}
