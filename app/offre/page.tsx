import { cookies } from "next/headers";
import { readOffer, OFFER_COOKIE } from "@/lib/offer";
import { PRICE_LIFETIME } from "@/lib/admin";
import CheckoutButton from "@/components/CheckoutButton";
import OfferCountdown from "@/components/OfferCountdown";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ton offre personnelle", robots: { index: false } };

export default function OffrePage() {
  const raw = cookies().get(OFFER_COOKIE)?.value;
  const o = readOffer(raw);
  return (
    <main className="offer-wrap">
      <div className="offer-card">
        <a className="offer-brand" href="/"><span className="mk">IF</span> IdeaForge</a>
        {o ? (
          <>
            <span className="offer-eyebrow">🎁 Offre personnelle</span>
            <h1>L&apos;accès à vie à <span className="offer-price">{o.price} €</span> <s>{PRICE_LIFETIME} €</s></h1>
            <p className="offer-sub">Rien que pour toi : toutes les fiches complètes, les plans de lancement et les nouvelles idées chaque semaine, pour un seul paiement.</p>
            <OfferCountdown exp={o.exp} />
            <ul className="offer-list">
              <li>Toutes les fiches complètes : budget, revenus sur 24 mois, concurrents, risques</li>
              <li>Le plan de lancement et le prompt « Lancer avec Claude » pour construire ton produit</li>
              <li>Les nouvelles idées chaque semaine, à vie</li>
              <li>Le pack de 50 prompts prêts à coller</li>
            </ul>
            <CheckoutButton plan="lifetime" label={`Débloquer tout pour ${o.price} €`} redirecting="Redirection vers le paiement…" unavailable="Paiement indisponible pour le moment, réessaie dans un instant." className="btn primary offer-cta" />
            <p className="offer-note">Paiement unique et sécurisé par Stripe, sans abonnement. Satisfait ou remboursé pendant 14 jours.</p>
          </>
        ) : (
          <>
            <span className="offer-eyebrow">⏳ Offre terminée</span>
            <h1>{raw === "expired" ? "Cette offre a expiré" : "Aucune offre en cours"}</h1>
            <p className="offer-sub">Le lien de ton e-mail n&apos;est plus valable. Tu peux toujours débloquer toutes les fiches au prix du moment.</p>
            <a className="btn primary offer-cta" href="/#pricing">Voir les tarifs</a>
          </>
        )}
      </div>
    </main>
  );
}
