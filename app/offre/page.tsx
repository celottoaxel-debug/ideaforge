import type { Metadata } from "next";
import { _, tm } from "@/lib/tr";
import { cookies } from "next/headers";
import { readOffer, OFFER_COOKIE } from "@/lib/offer";
import { PRICE_LIFETIME } from "@/lib/admin";
import CheckoutButton from "@/components/CheckoutButton";
import OfferCountdown from "@/components/OfferCountdown";

export const dynamic = "force-dynamic";
const metadata: Metadata = { title: "Ton offre personnelle", robots: { index: false } };

export default function OffrePage() {
  const raw = cookies().get(OFFER_COOKIE)?.value;
  const o = readOffer(raw);
  return (
    <main className="offer-wrap">
      <div className="offer-card">
        <a className="offer-brand" href="/"><span className="mk">{_("IF")}</span> {_("IdeaForge")}</a>
        {o ? (
          <>
            <span className="offer-eyebrow">{_("🎁 Offre personnelle")}</span>
            <h1>{_("L'accès à vie à")} <span className="offer-price">{o.price} €</span> <s>{PRICE_LIFETIME} €</s></h1>
            <p className="offer-sub">{_("Rien que pour toi : toutes les fiches complètes, les plans de lancement et les nouvelles idées chaque semaine, pour un seul paiement.")}</p>
            <OfferCountdown exp={o.exp} />
            <ul className="offer-list">
              <li>{_("Toutes les fiches complètes : budget, revenus sur 24 mois, concurrents, risques")}</li>
              <li>{_("Le plan de lancement et le prompt « Lancer avec Claude » pour construire ton produit")}</li>
              <li>{_("Les nouvelles idées chaque semaine, à vie")}</li>
              <li>{_("Le pack de 50 prompts prêts à coller")}</li>
              <li>{_("📈 Mon business : 1 business suivi, prévu vs réel, point hebdo par e-mail et 3 priorités IA chaque semaine")}</li>
            </ul>
            <CheckoutButton plan="lifetime" label={_("Débloquer tout pour {p} €", { p: o.price })} redirecting={_("Redirection vers le paiement…")} unavailable={_("Paiement indisponible pour le moment, réessaie dans un instant.")} className="btn primary offer-cta" />
            <p className="offer-note">{_("Paiement unique et sécurisé par Stripe, sans abonnement. Satisfait ou remboursé pendant 14 jours.")}</p>
          </>
        ) : (
          <>
            <span className="offer-eyebrow">{_("⏳ Offre terminée")}</span>
            <h1>{raw === "expired" ? _("Cette offre a expiré") : _("Aucune offre en cours")}</h1>
            <p className="offer-sub">{_("Le lien de ton e-mail n'est plus valable. Tu peux toujours débloquer toutes les fiches au prix du moment.")}</p>
            <a className="btn primary offer-cta" href="/#pricing">{_("Voir les tarifs")}</a>
          </>
        )}
      </div>
    </main>
  );
}

export const generateMetadata = () => tm(metadata);
