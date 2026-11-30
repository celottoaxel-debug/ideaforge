import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { grantFromCheckoutSession } from "@/lib/grant";
import { sendEmailDetailed, emailEnabled } from "@/lib/email/resend";
import { loginLinkEmail, lang } from "@/lib/email/templates";
import { SITE } from "@/lib/seo";

export const dynamic = "force-dynamic";

// Après un achat SANS compte : donne l'accès (compte créé avec l'e-mail Stripe) puis connecte
// directement l'acheteur dans ce navigateur. Réservé aux sessions payées de moins de 24 h.
// En cas d'échec de la connexion automatique, un lien de connexion est envoyé par e-mail.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const id = searchParams.get("session_id") || "";
  const back = (extra = "") => NextResponse.redirect(`${origin}/success?session_id=${encodeURIComponent(id)}&c=1${extra}`);
  if (!id.startsWith("cs_")) return NextResponse.redirect(`${origin}/`);

  let email: string | null = null;
  try {
    const session = await stripe.checkout.sessions.retrieve(id);
    if (session.metadata?.guest !== "1") return back();
    if (Date.now() / 1000 - session.created > 24 * 3600) return back("&old=1");
    const plan = await grantFromCheckoutSession(session);
    if (!plan) return back();
    email = (session.customer_details?.email ?? session.customer_email ?? "").toLowerCase() || null;
    if (!email) return back();

    const admin = createAdminClient();
    const gen = await admin.auth.admin.generateLink({ type: "magiclink", email });
    const hash = gen.data?.properties?.hashed_token;
    if (hash) {
      const { error } = await createClient().auth.verifyOtp({ token_hash: hash, type: "magiclink" });
      if (!error) return back();
    }
  } catch (e) {
    console.error("[claim]", e instanceof Error ? e.message : e);
  }

  // Repli : lien de connexion par e-mail (l'accès est déjà donné au compte).
  if (email && emailEnabled()) {
    try {
      const gen = await createAdminClient().auth.admin.generateLink({ type: "magiclink", email });
      const hash = gen.data?.properties?.hashed_token;
      if (hash) {
        const m = loginLinkEmail(lang("fr"), `${SITE}/auth/confirm?token_hash=${encodeURIComponent(hash)}&type=magiclink`, SITE);
        await sendEmailDetailed({ to: email, subject: m.subject, html: m.html, text: m.text, tag: "login" });
      }
    } catch {}
  }
  return back("&mail=1");
}
