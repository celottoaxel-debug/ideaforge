import type { Metadata } from "next";
import { _, tm } from "@/lib/tr";
import { getLocale, dict } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { grantFromCheckoutSession } from "@/lib/grant";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
const metadata: Metadata = { title: "Paiement", robots: { index: false, follow: false } };

const PENDING = {
  fr: { title: "Paiement en cours de vérification", sub: "Nous n'avons pas encore la confirmation de Stripe. Recharge cette page dans quelques secondes. Si ça persiste, écris-nous : ton paiement n'est pas perdu.", cta: "Recharger" },
  en: { title: "Verifying your payment", sub: "We don't have Stripe's confirmation yet. Reload this page in a few seconds. If it persists, contact us: your payment is not lost.", cta: "Reload" },
  es: { title: "Verificando tu pago", sub: "Aún no tenemos la confirmación de Stripe. Recarga esta página en unos segundos. Si persiste, escríbenos: tu pago no se ha perdido.", cta: "Recargar" },
} as const;

export default async function SuccessPage({ searchParams }: { searchParams: { session_id?: string; c?: string; mail?: string } }) {
  const locale = getLocale();
  const t = dict(locale);

  // Débloque l'accès directement ici, sans attendre le webhook :
  // on vérifie la session auprès de Stripe et qu'elle appartient bien à l'utilisateur connecté.
  let granted = false;
  let needClaim = false; // redirect() lève une exception : on l'appelle hors du try
  const sessionId = searchParams.session_id;
  if (sessionId) {
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) granted = (await grantFromCheckoutSession(sessionId, user.id)) !== null;
      // Achat sans compte : on crée le compte et on connecte l'acheteur (une seule fois, c=1 évite la boucle).
      else if (!searchParams.c) needClaim = true;
      else if (searchParams.mail) {
        const done = { fr: ["Paiement reçu, merci !", "Ton accès est activé. On vient de t'envoyer un lien de connexion par e-mail : clique dessus pour ouvrir ton compte."], en: ["Payment received, thank you!", "Your access is active. We just emailed you a sign-in link: click it to open your account."], es: ["¡Pago recibido, gracias!", "Tu acceso está activado. Te enviamos un enlace de conexión por correo."] }[locale as "fr" | "en" | "es"] ?? ["Paiement reçu, merci !", "Ton accès est activé. Regarde ta boîte mail pour te connecter."];
        return (<main className="auth-wrap"><div className="auth-card"><div className="brand"><span className="mk">{_("IF")}</span> {_("IdeaForge")}</div><h1>{done[0]}</h1><p className="sub">{done[1]}</p></div></main>);
      }
    } catch (e) {
      console.error("[success] déblocage impossible :", e instanceof Error ? e.message : e);
    }
  }

  if (needClaim && sessionId) redirect(`/api/checkout/claim?session_id=${encodeURIComponent(sessionId)}`);

  if (!granted) {
    const p = PENDING[locale as keyof typeof PENDING] ?? PENDING.fr;
    return (
      <main className="auth-wrap">
        <div className="auth-card">
          <div className="brand"><span className="mk">{_("IF")}</span> {_("IdeaForge")}</div>
          <h1>{p.title}</h1>
          <p className="sub">{p.sub}</p>
          <a className="prov primary" href={sessionId ? `/success?session_id=${encodeURIComponent(sessionId)}` : "/"}>{p.cta}</a>
        </div>
      </main>
    );
  }

  return (
    <main className="auth-wrap">
      <div className="auth-card">
        <div className="brand"><span className="mk">{_("IF")}</span> {_("IdeaForge")}</div>
        <h1>{t.success_title}</h1>
        <p className="sub">{t.success_sub}</p>
        <a className="prov primary" href="/">{t.success_cta}</a>
      </div>
    </main>
  );
}

export const generateMetadata = () => tm(metadata);
