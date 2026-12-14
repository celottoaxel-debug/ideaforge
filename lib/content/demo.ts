// Exemple de 7 jours pour les comptes gratuits (démo fixe, aucun appel IA, aucune donnée en base).
// Idée de la fiche exemple : chatbot FAQ pour petits sites. Aucun chiffre inventé.
import type { Detail } from "./detail";
import { mondayOf } from "@/lib/business/track";

type T = (s: string, vars?: Record<string, string | number>) => string;

export function demoWeek(_: T) {
  const mon = mondayOf();
  const day = (n: number) => { const d = new Date(mon + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const reel: Detail = {
    format: "reel", cta_type: "partages",
    hooks: [_("Tes visiteurs te posent toujours les mêmes 5 questions. Voici lesquelles."), _("Personne ne lit ta page FAQ. Voilà ce qu'ils font à la place.")],
    script: [
      { t: "0–3 s", see: _("Toi face caméra, téléphone qui vibre de notifications"), say: _("Tes visiteurs te posent toujours les mêmes questions."), screen: _("Les mêmes 5 questions") },
      { t: "3–6 s", see: _("Gros plan sur une boîte mail pleine"), say: _("Je te montre comment y répondre une fois pour toutes."), screen: _("Réponds une seule fois") },
      { t: "6–15 s", see: _("Liste qui s'affiche question par question"), say: _("Les horaires, les prix, la livraison, le délai, et comment te contacter."), screen: _("Horaires · prix · livraison") },
      { t: "15–30 s", see: _("Démo du chatbot sur un petit site, réponse instantanée"), say: _("Un chatbot entraîné sur ton site y répond tout seul, même la nuit."), screen: _("Réponse en direct") },
      { t: "30–35 s", see: _("Retour face caméra"), say: _("Et toi, tu gardes ton temps pour les vraies demandes."), screen: _("Ton temps pour l'essentiel") },
      { t: "35–40 s", see: _("Texte plein écran"), say: _("Envoie ça à quelqu'un qui a un site et qui croule sous les e-mails."), screen: _("Envoie-le à un ami qui a un site") },
    ],
    cta: _("Envoie ça à quelqu'un qui a un site et qui croule sous les e-mails."),
    cover: _("Les 5 questions répétitives"),
    caption: _("Tes visiteurs te posent toujours les mêmes questions.\nHoraires, prix, livraison, délais, contact : ce sont elles qui remplissent ta boîte mail.\nUn chatbot entraîné sur ton site y répond à ta place, de jour comme de nuit.\nEnvoie ça à quelqu'un qui a un site et qui croule sous les e-mails."),
    hashtags: ["#petiteentreprise", "#entrepreneur", "#chatbot", "#sitewebpro", "#serviceclient"],
  };
  return [
    { id: "demo-1", day: day(1), time: "12:30", network: "instagram", format: "reel", goal: "visibilite", title: _("Les 5 questions que tes visiteurs posent tous les jours"), angle: _("Hook « liste » : les questions qui remplissent ta boîte mail"), status: "a_faire", detail: reel },
    { id: "demo-2", day: day(2), time: "12:30", network: "linkedin", format: "post", goal: "confiance", title: _("Comment un petit site répond à ses clients pendant la nuit"), angle: _("Hook « démonstration » : une question posée à 23 h, la réponse en direct"), status: "a_faire", detail: null },
    { id: "demo-3", day: day(3), time: "18:30", network: "instagram", format: "carrousel", goal: "vente", title: _("Chatbot FAQ ou formulaire de contact : le duel"), angle: _("Hook « duel » : ce que vit ton visiteur dans les deux cas"), status: "a_faire", detail: null },
    { id: "demo-4", day: day(4), time: "19:30", network: "instagram", format: "story", goal: "confiance", title: _("Sondage : combien d'e-mails répétitifs reçois-tu par semaine ?"), angle: _("Sticker sondage, puis une réponse en coulisses"), status: "a_faire", detail: null },
    { id: "demo-5", day: day(6), time: "12:00", network: "tiktok", format: "reel", goal: "visibilite", title: _("L'erreur qui fait fuir les visiteurs de ton site"), angle: _("Hook « erreur » : une question sans réponse, un visiteur qui part"), status: "a_faire", detail: null },
  ];
}
