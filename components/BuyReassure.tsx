import { _ } from "@/lib/tr";
import { legal } from "@/lib/legal";
import { SAMPLE_HREF } from "@/lib/sample";

// Rassure au moment de payer : garantie bien visible + réponses aux objections fréquentes.
// `compact` : version courte pour le mur payant des fiches.
export default function BuyReassure({ compact = false, sample = true }: { compact?: boolean; sample?: boolean }) {
  const email = legal.email();
  const faq = [
    { q: _("Je suis débutant, c'est pour moi ?"), a: _("Oui. Les fiches sont écrites pour des débutants : budget de départ, étapes semaine par semaine et un prompt prêt à coller pour construire le produit avec l'IA, même si tu ne codes pas.") },
    { q: _("Qu'est-ce que j'ai de plus qu'avec ChatGPT ?"), a: _("ChatGPT te répond au cas par cas. Ici, chaque fiche suit la même méthode de calcul, détaillée dans « Hypothèses & méthode », et renvoie vers des sources que tu peux vérifier : concurrents réels, tendance Google, discussions Reddit.") },
    { q: _("Les idées ne sont-elles pas déjà prises ?"), a: _("Des concurrents qui gagnent déjà de l'argent, c'est souvent la preuve qu'il y a un marché. Chaque fiche les liste pour que tu choisisses ton angle en connaissance de cause.") },
    { q: _("Est-ce un abonnement caché ?"), a: _("Non. L'accès à vie est un paiement unique via Stripe : rien ne sera prélevé ensuite. Seule la formule mensuelle est un abonnement, résiliable en 1 clic depuis ton compte.") },
    { q: _("Comment me faire rembourser ?"), a: _("Écris à {e} dans les 14 jours suivant l'achat : remboursement intégral, sans justification, même si tu as déjà lu les fiches.", { e: email }) },
  ];
  return (
    <div className={"reassure" + (compact ? " compact" : "")}>
      <div className="reassure-g">
        <span className="reassure-ico" aria-hidden="true">🛡️</span>
        <div>
          <b>{_("Garantie 14 jours satisfait ou remboursé")}</b>
          <span>{_("Sur simple e-mail, même si tu as déjà lu les fiches. Aucune question.")}</span>
        </div>
      </div>
      {sample && <a className="reassure-sample" href={SAMPLE_HREF}>{_("👀 Voir un exemple de fiche complète")}</a>}
      <div className="reassure-faq">
        {faq.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}
      </div>
    </div>
  );
}
