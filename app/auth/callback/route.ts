import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { onSignIn } from "@/lib/email/flows";
import { logFunnel } from "@/lib/funnel";
import { cookies } from "next/headers";
import { attachReferral, REF_COOKIE } from "@/lib/referral";

// Callback OAuth / lien magique : échange le code contre une session.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const saved = cookies().get("if_next")?.value;
  let next = searchParams.get("next") ?? (saved ? decodeURIComponent(saved) : "/");
  if (!next.startsWith("/") || next.startsWith("//")) next = "/";

  if (code) {
    const supabase = createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // Première connexion : e-mail de bienvenue + alerte admin (ne fait rien les fois suivantes).
      if (data?.user) await onSignIn(data.user.id, data.user.app_metadata?.provider as string | undefined);
      // Inscription (compte créé il y a moins de 3 jours) : une seule ligne par compte dans le funnel.
      if (data?.user && Date.now() - new Date(data.user.created_at).getTime() < 3 * 86_400_000) {
        await logFunnel("signup", { userId: data.user.id, email: data.user.email, ref: data.user.id, meta: { via: data.user.app_metadata?.provider ?? "oauth" } });
      }
      // Venu par un lien de parrainage : on rattache le compte à son parrain.
      const ref = cookies().get(REF_COOKIE)?.value;
      if (data?.user && ref) await attachReferral(data.user.id, ref);
      const res = NextResponse.redirect(`${origin}${next}`);
      if (saved) res.cookies.set("if_next", "", { maxAge: 0, path: "/" });
      return res;
    }
  }
  return NextResponse.redirect(`${origin}/login?error=auth`);
}
