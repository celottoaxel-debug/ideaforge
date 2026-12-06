import type { Metadata } from "next";
import { _, tm } from "@/lib/tr";
import { LegalPage, V } from "@/components/LegalPage";
import { legal } from "@/lib/legal";

export const dynamic = "force-dynamic";
const metadata: Metadata = { title: "Mentions légales", description: "Mentions légales du site IdeaForge (ideaforges.io) : éditeur, hébergeurs, propriété intellectuelle.", alternates: { canonical: "/mentions-legales" } };

export default function MentionsLegales() {
  return (
    <LegalPage title={_("Mentions légales")} updated={legal.updated} current="/mentions-legales">
      <p>{_("Conformément à l’article 6 de la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l’économie numérique (LCEN), voici les informations relatives à l’éditeur et aux hébergeurs du site")} {legal.brand} ({legal.domain}).</p>

      <h2>{_("Éditeur du site")}</h2>
      <ul>
        <li><b>{_("Éditeur :")}</b> <V>{legal.publisher()}</V>{_(", exerçant sous le nom commercial")} {legal.brand}</li>
        <li><b>{_("Forme juridique :")}</b> <V>{legal.status()}</V></li>
        <li><b>{_("SIRET :")}</b> <V>{legal.siret()}</V></li>
        <li><b>{_("Adresse :")}</b> <V>{legal.address()}</V></li>
        <li><b>{_("E-mail :")}</b> <V>{legal.email()}</V></li>
        {legal.phone() && <li><b>{_("Téléphone :")}</b> {legal.phone()}</li>}
        <li><b>{_("TVA :")}</b> <V>{legal.vat()}</V></li>
        <li><b>{_("Directeur de la publication :")}</b> <V>{legal.director()}</V></li>
      </ul>

      <h2>{_("Hébergement")}</h2>
      <ul>
        <li><b>{_("Site web :")}</b> {_("Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis — vercel.com")}</li>
        <li><b>{_("Base de données et comptes :")}</b> {_("Supabase Inc. — données hébergées dans l’Union européenne (Paris, région AWS eu-west-3) — supabase.com")}</li>
        <li><b>{_("Paiements :")}</b> {_("Stripe Payments Europe Ltd., 1 Grand Canal Street Lower, Dublin 2, Irlande — stripe.com")}</li>
      </ul>

      <h2>{_("Contenus du site")}</h2>
      <p>{_("Les fiches, dossiers, projections financières, scores et plans publiés sur")} {legal.brand} {_("sont des analyses et des estimations fournies à titre informatif. Ils ne constituent ni un conseil en investissement, ni un conseil juridique, fiscal ou comptable, ni une garantie de résultat. Une partie des contenus (idées découvertes automatiquement, rapports du validateur, idées générées) est produite à l’aide d’outils d’intelligence artificielle et peut contenir des erreurs. Les chiffres attribués à des entreprises tierces proviennent de déclarations publiques et peuvent avoir évolué.")}</p>
      <p>{_("Les marques et noms d’entreprises cités (concurrents, références de marché) appartiennent à leurs titulaires respectifs et ne sont mentionnés qu’à titre d’information ; leur citation n’implique aucun partenariat.")}</p>

      <h2>{_("Propriété intellectuelle")}</h2>
      <p>{_("La marque")} {legal.brand}{_(", le logo, la charte graphique, les textes, les fiches, les dossiers, les graphiques et le code du site sont protégés. Toute reproduction, republication ou revente, totale ou partielle, sans autorisation écrite est interdite. Vous restez libre de vous inspirer des idées présentées pour créer votre propre activité : c’est l’objet du service.")}</p>

      <h2>{_("Contact")}</h2>
      <p>{_("Pour toute question, signalement de contenu ou demande concernant vos données :")} <V>{legal.email()}</V>.</p>
    </LegalPage>
  );
}

export const generateMetadata = () => tm(metadata);
