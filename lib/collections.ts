import type { Idea } from "@/lib/types";
import { ideaFacts } from "@/lib/seo";

// Pages thématiques /idees/[slug] : chaque page cible une recherche précise,
// avec un texte d'introduction unique, la liste chiffrée des idées et une FAQ.
export type Collection = {
  slug: string;
  h1: string;
  label: string;          // nom court (cartes, liens)
  question: string;       // intertitre-question au-dessus de la liste (IA et Google)
  title: string;          // balise <title> (≤ 48 caractères, « · IdeaForge » est ajouté)
  description: string;    // meta description
  intro: string[];        // paragraphes uniques
  filter: (it: Idea) => boolean;
  faq: { q: string; a: string }[];
  textUpdated?: string;   // révision du texte propre à cette page (sinon COLLECTIONS_TEXT_UPDATED)
  // Sélection mise en avant (calculée sur les fiches) : ex. idées accessibles qui visent la France.
  focus?: { title: string; text: string; filter: (it: Idea) => boolean };
  // Tableau récapitulatif en tête de page (idée · pour qui · prix moyen · budget), calculé sur les fiches.
  table?: { title: string; text: string };
};

// Dernière révision du texte des pages thématiques (à changer quand l'intro ou la FAQ change).
export const COLLECTIONS_TEXT_UPDATED = "2026-12-16";

/** Date réelle de mise à jour d'une page thématique : dernière idée ajoutée à la liste, ou dernière révision du texte. */
export function collectionUpdatedAt(ideas: { created_at?: string | null }[], textUpdated?: string): Date {
  const times = ideas.map((it) => (it.created_at ? +new Date(it.created_at) : 0)).filter((t) => Number.isFinite(t) && t > 0);
  return new Date(Math.max(+new Date(textUpdated || COLLECTIONS_TEXT_UPDATED), ...times));
}

const weeks = (it: Idea) => {
  const m = (it.delai || "").match(/(\d+)\s*(?:–|-)?\s*(\d+)?\s*sem/);
  return m ? Number(m[2] || m[1]) : 99;
};
const LOCAL = /Services|Restauration|Artisanat|Écologie|Bien-être|Événementiel|E-commerce|Éducation/;

export const COLLECTIONS: Collection[] = [
  {
    slug: "idees-business-ia",
    h1: "Idées de business avec l'IA",
    label: "Business avec l'IA",
    question: "Quelles idées de business lancer avec l'IA ?",
    title: "Idées de business IA à lancer en 2027",
    description: "Agents IA, micro-SaaS et outils verticaux à lancer en 2027 : budget, revenus projetés et concurrents pour chaque idée.",
    intro: [
      "L'intelligence artificielle a fait chuter le coût de construction d'un logiciel : un fondateur seul peut aujourd'hui lancer un agent qui rédige, trie, répond au téléphone ou prépare des documents, là où il fallait une équipe il y a trois ans.",
      "Les idées ci-dessous ont un point commun : elles vendent un résultat concret (des appels qui ne sont plus manqués, des tickets résolus, des rendez-vous décrochés) à des clients qui paient déjà pour le problème. Chaque fiche détaille le budget de départ, le revenu projeté sur 24 mois, les concurrents et les risques, comme les coûts d'IA ou la fiabilité des réponses.",
      "Si tu débutes en France, les clients les plus simples à rencontrer sont souvent les artisans, les commerçants, les TPE et les professions libérales : beaucoup font encore à la main leurs devis, leurs relances ou le suivi de leurs appels. Une idée qui leur fait gagner du temps sur une seule de ces tâches se vend plus facilement qu'un outil d'IA généraliste. Attention : certaines idées de cette liste visent d'abord un marché étranger (États-Unis, Espagne…) ; c'est indiqué sur leur carte.",
    ],
    textUpdated: "2027-01-01",
    table: {
      title: "Quelles idées de business IA lancer en premier : pour qui, pour combien ?",
      text: "Les 8 idées de cette page au revenu projeté le plus élevé, avec le client visé, le revenu moyen par client et par mois (moyenne des offres de la grille, offre gratuite comprise quand il y en a une), le budget de départ et le marché visé (FR = France), tels que calculés dans le dossier de chaque idée. Quand le prix est fixé par praticien, par salarié ou par siège, c'est indiqué ; quand la grille mélange un paiement unique (pack, document…) et un abonnement, le type de tarif est précisé.",
    },
    focus: {
      title: "Quelles idées IA lancer en France quand on débute ?",
      text: "Idées de cette page qui visent le marché français et dont la difficulté est accessible, classées du budget de départ le plus bas au plus élevé.",
      filter: (it) => (!it.markets || /\bFR\b/.test(it.markets)) && (it.difficulty ?? 3) <= 2,
    },
    filter: (it) => /\bIA\b|agent|GPT|intelligence artificielle/i.test([it.title, it.pitch, ...(it.tags || [])].join(" ")),
    faq: [
      { q: "Faut-il savoir coder pour lancer un business IA ?", a: "Plus forcément. Les outils de génération d'applications (Lovable, Bolt, Claude) permettent de construire un premier produit en quelques semaines. Pour un produit qui manipule des données sensibles, un développeur reste conseillé pour la sécurité." },
      { q: "Quel est le principal risque d'un business basé sur l'IA ?", a: "La dépendance aux fournisseurs de modèles : leurs prix et leurs capacités changent vite. Les meilleures idées se protègent par une spécialisation métier, des données propres au client et une intégration dans ses outils." },
      { q: "Combien coûtent les appels à l'IA ?", a: "De quelques centimes à quelques euros par client et par mois selon l'usage. Les dossiers IdeaForge intègrent ce coût dans la marge brute de chaque idée." },
      { q: "Quelle idée de business IA lancer en France quand on débute ?", a: "Choisis un métier que tu peux rencontrer facilement (artisans, commerçants, cabinets libéraux) et une seule tâche répétitive qu'il fait encore à la main : répondre aux appels manqués, préparer les devis, relancer les impayés. La section « Quelles idées IA lancer en France quand on débute ? » de cette page liste les idées accessibles qui visent le marché français, avec leur budget de départ." },
      { q: "Peut-on lancer un business IA sans créer de logiciel ?", a: "Oui. Installer et paramétrer des outils existants (agent téléphonique, automatisations, assistant de rédaction) pour quelques clients locaux permet de vérifier que la demande existe avant de construire son propre produit. C'est aussi une façon de financer le développement avec les premiers revenus." },
      { q: "Quelles règles respecter avec les données des clients ?", a: "En France et dans l'Union européenne, le RGPD s'applique dès que ton outil traite des données personnelles (noms, numéros, messages). Choisis des fournisseurs qui hébergent ou protègent les données en Europe, informe les personnes concernées et fais valider ton cas par un professionnel si les données sont sensibles (santé, finances)." },
    ],
  },
  {
    slug: "idees-micro-saas",
    h1: "Idées de micro-SaaS rentables",
    label: "Micro-SaaS",
    question: "Quel micro-SaaS lancer seul en 2027 ?",
    title: "Idées de micro-SaaS rentables à lancer seul",
    description: "Des micro-SaaS à lancer seul ou à deux : petit budget, abonnement, revenus récurrents. Prix conseillés et premiers clients pour chaque idée.",
    intro: [
      "Un micro-SaaS est un petit logiciel en ligne, vendu par abonnement, qui règle un problème précis pour une niche précise. Il se construit en quelques semaines, se gère seul et peut générer de quelques centaines à plusieurs dizaines de milliers d'euros par mois.",
      "La sélection ci-dessous privilégie les idées accessibles techniquement, avec une demande prouvée par des acteurs qui publient leurs revenus. Pour chacune, tu trouveras une grille de prix en trois offres, le nombre de clients à atteindre pour vivre de ton produit et les canaux pour trouver les premiers utilisateurs.",
    ],
    textUpdated: "2027-01-01",
    table: {
      title: "Quels micro-SaaS lancer en premier : pour qui, pour combien ?",
      text: "Les 8 idées de cette page au revenu projeté le plus élevé, avec le client visé, le revenu moyen par client et par mois (moyenne des offres de la grille, offre gratuite comprise quand il y en a une), le budget de départ et le marché visé (FR = France), tels que calculés dans le dossier de chaque idée.",
    },
    focus: {
      title: "Quel micro-SaaS lancer en France quand on débute ?",
      text: "Micro-SaaS de cette page qui visent le marché français (clients que tu peux rencontrer et démarcher en français), classés du budget de départ le plus bas au plus élevé.",
      filter: (it) => !it.markets || /\bFR\b/.test(it.markets),
    },
    filter: (it) => it.sector === "Micro-SaaS / IA" && (it.difficulty ?? 2) <= 2,
    faq: [
      { q: "Quel micro-SaaS lancer en France quand on débute ?", a: "Un outil pour une profession que tu peux joindre facilement en français (artisans, commerçants, cabinets libéraux, petites agences), qui règle une seule tâche qu'elle fait encore à la main. La section « Quel micro-SaaS lancer en France quand on débute ? » de cette page liste les micro-SaaS qui visent le marché français, du budget de départ le plus bas au plus élevé ; certaines idées de la liste complète visent d'abord l'étranger, c'est indiqué sur leur carte." },
      { q: "Combien de clients faut-il pour vivre d'un micro-SaaS ?", a: "À 29 € par mois, environ 140 clients donnent 4 000 € de revenu mensuel. Chaque fiche calcule ce nombre selon le prix moyen réel de l'idée." },
      { q: "Combien de temps pour lancer un micro-SaaS ?", a: "Entre 4 et 10 semaines pour une première version payante si l'on se concentre sur une seule fonction cœur." },
      { q: "Comment trouver ses premiers clients ?", a: "Les canaux les plus efficaces au départ sont le SEO sur des recherches précises, les communautés de la cible et la prospection directe. Chaque fiche propose une répartition chiffrée des canaux." },
    ],
  },
  {
    slug: "idees-saas-b2b",
    h1: "Idées de SaaS B2B à fort potentiel",
    label: "SaaS B2B",
    question: "Quel SaaS B2B lancer pour les PME ?",
    title: "Idées de SaaS B2B à fort potentiel",
    description: "Logiciels B2B pour PME : conformité, RH, finance, santé. Taille de marché, grille tarifaire, cycle de vente et projection sur 2 ans.",
    intro: [
      "Les logiciels vendus aux entreprises ont deux atouts : des clients qui restent longtemps (souvent plusieurs années) et des paniers élevés. En contrepartie, ils demandent plus de budget et un cycle de vente plus long.",
      "Les idées de cette page visent des marchés où des leaders ont déjà prouvé la demande, comme Pennylane, Factorial ou Doctolib, mais où des segments restent mal servis : petites entreprises, métiers spécifiques, pays moins couverts. Chaque dossier montre le temps nécessaire pour rembourser la mise de départ, souvent plus long qu'un micro-SaaS mais pour une activité plus solide.",
    ],
    textUpdated: "2026-12-24",
    table: {
      title: "Quels SaaS B2B lancer en premier : pour qui, pour combien ?",
      text: "Les 8 idées de cette page au revenu projeté le plus élevé, avec l'entreprise cliente visée, le revenu moyen par client et par mois (moyenne des offres de la grille, offre gratuite comprise quand il y en a une), le budget de départ et le marché visé (FR = France), tels que calculés dans le dossier de chaque idée. Quand le prix est fixé par salarié ou par siège, c'est indiqué : l'entreprise cliente paie ce montant multiplié par son nombre de salariés ou de sièges.",
    },
    filter: (it) => it.sector === "Tech / SaaS",
    faq: [
      { q: "Quel budget pour lancer un SaaS B2B ?", a: "Selon les idées, de 1 500 € pour une première version ciblée à plus de 20 000 € pour un logiciel métier réglementé (santé, finance)." },
      { q: "Pourquoi le B2B est-il intéressant ?", a: "Les entreprises changent rarement de logiciel une fois installé : le taux de départ mensuel est souvent de 1 à 3 %, contre 5 à 10 % pour une application grand public." },
    ],
  },
  {
    slug: "idees-business-petit-budget",
    h1: "Idées de business à lancer avec moins de 1 000 €",
    label: "Petit budget",
    question: "Quel business lancer avec moins de 1 000 € ?",
    title: "Idées de business avec petit budget",
    description: "Lancer un business sans gros investissement : idées accessibles avec moins de 1 000 €, revenus estimés, délai de lancement et premiers clients.",
    intro: [
      "Pas besoin de lever des fonds ni d'emprunter pour démarrer : beaucoup d'activités en ligne se lancent avec un ordinateur, quelques abonnements à des outils et du temps.",
      "Toutes les idées de cette page ont un budget de départ minimum inférieur ou égal à 1 000 €. Pour chacune, le dossier détaille comment répartir ce budget, en combien de mois l'activité devient rentable et combien de clients il faut pour atteindre un premier revenu significatif.",
    ],
    textUpdated: "2026-12-20",
    focus: {
      title: "Quelles idées lancer en France avec le plus petit budget ?",
      text: "Idées de cette page qui visent le marché français et dont la difficulté est accessible, classées du budget de départ le plus bas au plus élevé.",
      filter: (it) => (!it.markets || /\bFR\b/.test(it.markets)) && (it.difficulty ?? 3) <= 2,
    },
    filter: (it) => (it.budget_min ?? 99_999) <= 1000,
    faq: [
      { q: "Peut-on vraiment lancer un business avec moins de 1 000 € ?", a: "Oui, à condition de construire soi-même (avec l'aide de l'IA) et de miser sur des canaux d'acquisition gratuits comme le contenu, le SEO et la prospection." },
      { q: "Quel statut choisir pour démarrer ?", a: "En France, la micro-entreprise est le statut le plus simple pour tester une activité. Fais-toi confirmer le choix par un expert-comptable selon ta situation." },
    ],
  },
  {
    slug: "idees-business-rentables-rapidement",
    h1: "Idées de business rapides à lancer",
    label: "Lancement rapide",
    question: "Quel business lancer en moins de 2 mois ?",
    title: "Idées de business rapides à lancer",
    description: "Des idées de business qui se lancent en moins de 8 semaines : délai, budget, revenus projetés et premières étapes détaillées.",
    intro: [
      "Le meilleur moyen de valider une idée est de la mettre vite face à de vrais clients. Les activités de cette page peuvent être lancées en 8 semaines ou moins, avec une première version simple mais vendable.",
      "Pour chaque idée, la feuille de route de 12 semaines découpe le lancement en étapes concrètes, et le dossier indique le mois à partir duquel le résultat mensuel devient positif dans le scénario réaliste.",
    ],
    filter: (it) => weeks(it) <= 8,
    faq: [
      { q: "Comment lancer en moins de 2 mois ?", a: "En limitant la première version à une seule fonction qui règle le problème principal, en utilisant des outils existants (paiement, hébergement, e-mails) et en cherchant ses premiers clients dès la première semaine." },
    ],
  },
  {
    slug: "idees-business-a-lancer-seul",
    h1: "Idées de business à lancer seul",
    label: "Solopreneur",
    question: "Quel business lancer quand on est seul ?",
    title: "Idées de business pour solopreneur",
    description: "Idées d'entreprise pour solopreneurs : difficulté accessible, budget limité, gestion possible seul. Revenus estimés et plan de lancement.",
    intro: [
      "Lancer seul, c'est garder 100 % des décisions et des revenus, mais aussi tout porter : produit, vente, support. Les idées de cette page sont choisies pour rester gérables par une seule personne, avec une difficulté accessible et un budget de départ de 3 000 € maximum.",
      "Chaque dossier précise le temps de mise en route, les tâches à automatiser en priorité et le nombre de clients nécessaires pour en vivre.",
    ],
    textUpdated: "2027-01-01",
    focus: {
      title: "Quelles idées lancer seul en France en moins de 2 mois ?",
      text: "Idées de cette page qui visent le marché français et se lancent en 8 semaines ou moins selon leur dossier, classées du budget de départ le plus bas au plus élevé.",
      filter: (it) => (!it.markets || /\bFR\b/.test(it.markets)) && weeks(it) <= 8,
    },
    filter: (it) => (it.difficulty ?? 3) <= 2 && (it.budget_min ?? 99_999) <= 3000,
    faq: [
      { q: "Quel business lancer seul en 2027 ?", a: "Les micro-SaaS de niche, les services packagés (vidéo, conciergerie) et les outils pour une profession précise sont les plus adaptés : ils se vendent sans équipe commerciale." },
    ],
  },
  {
    slug: "idees-business-local",
    h1: "Idées de business local et de services",
    label: "Business local",
    question: "Quel business local ouvrir près de chez soi ?",
    title: "Idées de business local et de services",
    description: "Idées d'activités locales : services, commerce, artisanat, restauration, écologie. Investissement, panier moyen, clients et risques.",
    intro: [
      "Toutes les bonnes idées ne sont pas des logiciels. Les activités de proximité (services à domicile, ateliers, commerces ambulants, agences locales) profitent d'une concurrence souvent faible hors des grandes villes et d'une clientèle fidèle.",
      "Les dossiers de ces idées raisonnent en panier moyen, en fréquence d'achat et en coûts fixes (local, matériel, déplacements), pour montrer honnêtement le temps nécessaire avant de rembourser l'investissement de départ.",
    ],
    textUpdated: "2026-12-31",
    focus: {
      title: "Quel business local lancer avec un petit budget ?",
      text: "Idées de cette page dont le budget de départ estimé ne dépasse pas 10 000 € (milieu de la fourchette indiquée dans le dossier), du plus bas au plus élevé. Le budget réel dépend de ta ville et du matériel que tu as déjà.",
      filter: (it) => ideaFacts(it).budgetNum <= 10_000,
    },
    filter: (it) => LOCAL.test(it.sector) && !it.is_ai,
    faq: [
      { q: "Quel business local lancer avec un petit budget ?", a: "Une activité de service qui se passe de boutique : cours de langue en micro-groupes, conciergerie de locations courte durée ou contenu vidéo pour artisans. Ce sont les trois idées locales au budget de départ le plus bas du catalogue IdeaForge, parce qu'elles demandent surtout du temps et peu de matériel. Un commerce, un atelier ou une activité alimentaire demande un investissement plus élevé." },
      { q: "Quel business local est le plus rentable ?", a: "Ceux qui combinent une clientèle récurrente (abonnements, contrats avec des professionnels) et des coûts fixes maîtrisés. Les dossiers comparent ces deux points pour chaque idée." },
    ],
  },
  {
    slug: "idees-revenus-recurrents",
    h1: "Idées de business à revenus récurrents",
    label: "Revenus récurrents",
    question: "Comment créer un revenu récurrent par abonnement ?",
    title: "Idées de business par abonnement",
    description: "Construire un revenu prévisible : idées de business par abonnement, prix conseillés, taux de départ et valeur d'un client sur sa durée de vie.",
    intro: [
      "Un revenu récurrent, c'est un client qui paie chaque mois sans qu'il faille le reconvaincre. C'est le modèle le plus valorisé par les investisseurs et le plus confortable pour un fondateur.",
      "Les idées de cette page reposent sur un abonnement. Leurs dossiers calculent la valeur d'un client sur toute sa durée de vie (LTV), le coût pour l'acquérir (CAC) et le ratio entre les deux, l'indicateur clé d'une activité récurrente saine.",
    ],
    textUpdated: "2026-12-26",
    table: {
      title: "Quels business par abonnement lancer en premier : pour qui, pour combien ?",
      text: "Les 8 idées de cette page au revenu projeté le plus élevé, avec le client visé, le revenu moyen par client et par mois (moyenne des offres de la grille, offre gratuite comprise quand il y en a une), le budget de départ et le marché visé (FR = France), tels que calculés dans le dossier de chaque idée. Quand le prix est fixé par salarié, par siège ou par praticien, c'est indiqué : le client paie ce montant multiplié par ce nombre.",
    },
    filter: (it) => ideaFacts(it).kind === "saas" && /récurrent|abonnement|SaaS/i.test([it.model, it.revenue, it.sector, ...(it.tags || [])].join(" ")),
    faq: [
      { q: "Qu'est-ce qu'un bon ratio LTV / CAC ?", a: "Au moins 3 : un client doit rapporter trois fois ce qu'il a coûté à acquérir. Chaque dossier IdeaForge affiche ce ratio." },
    ],
  },
  {
    slug: "idees-business-en-ligne",
    h1: "Idées de business en ligne à lancer en 2027",
    label: "Business en ligne",
    question: "Quel business en ligne lancer en 2027 ?",
    title: "Idées de business en ligne rentables",
    description: "Idées de business 100 % en ligne : SaaS, outils IA, e-commerce et services numériques. Budget, revenus projetés et plan de lancement pour chacune.",
    intro: [
      "Un business en ligne se lance sans local, sans stock dans la plupart des cas, et peut vendre partout en France et en Europe dès le premier jour. C'est le format le plus accessible pour démarrer à côté d'un emploi ou seul.",
      "Les idées de cette page se vendent et se livrent entièrement sur Internet : logiciels par abonnement, outils d'IA pour une profession précise, boutiques spécialisées et services numériques. Chaque fiche donne le budget de départ, le revenu mensuel projeté et les canaux pour trouver les premiers clients.",
    ],
    textUpdated: "2027-01-01",
    filter: (it) => !LOCAL.test(it.sector || "") || /SaaS|IA|E-commerce/.test(it.sector || ""),
    faq: [
      { q: "Quel business en ligne est le plus rentable ?", a: "Les logiciels par abonnement pour une profession précise (micro-SaaS B2B) affichent souvent les meilleures marges : une fois le produit construit, chaque nouveau client coûte peu à servir. Les fiches IdeaForge comparent la marge et le revenu projeté de chaque idée." },
      { q: "Peut-on lancer un business en ligne sans savoir coder ?", a: "Oui. Les outils d'IA et de no-code permettent de construire une première version en quelques semaines, et chaque fiche propose un prompt prêt à coller pour démarrer." },
      { q: "Combien faut-il pour lancer un business en ligne ?", a: "Beaucoup d'idées de cette page démarrent avec moins de 1 000 € : un nom de domaine, un hébergement, quelques outils et du temps. Le budget précis est indiqué sur chaque fiche." },
    ],
  },
  {
    slug: "idees-agents-ia",
    h1: "Idées de business avec des agents IA",
    label: "Agents IA",
    question: "Quel agent IA lancer comme business ?",
    title: "Idées de business avec des agents IA",
    description: "Agents IA à lancer comme business en 2027 : ce qu'ils automatisent, pour qui, à quel prix. Budget, revenus projetés et concurrents chiffrés.",
    intro: [
      "Un agent IA ne se contente pas de répondre à une question : il enchaîne des tâches à la place de l'utilisateur, comme remplir un dossier, trier des documents, relancer un client ou préparer un rendez-vous. C'est une catégorie de produits récente, qui évolue vite.",
      "Les idées de cette page sont des agents spécialisés pour un métier ou une obligation précise. C'est ce qui les rend vendables : le client paie pour un résultat (un dossier prêt, une conformité tenue, des heures gagnées), pas pour une technologie. Chaque fiche chiffre le coût de l'IA dans la marge.",
    ],
    textUpdated: "2027-01-01",
    filter: (it) => /\bagent/i.test(`${it.title} ${it.pitch || ""}`),
    faq: [
      { q: "Qu'est-ce qu'un agent IA ?", a: "C'est un logiciel qui utilise un modèle d'IA pour réaliser une suite d'actions à la place de l'utilisateur, avec des outils (e-mails, documents, logiciels métier) et des règles fixées à l'avance." },
      { q: "Un agent IA peut-il être un business rentable ?", a: "Oui, s'il vise une tâche coûteuse et répétitive pour une profession précise. Le prix se justifie par le temps gagné, et les fiches IdeaForge estiment la marge après le coût des appels à l'IA." },
      { q: "Faut-il être développeur pour créer un agent IA ?", a: "Une première version peut se construire avec des outils d'IA et un prompt bien conçu. Pour manipuler des données sensibles ou des paiements, l'avis d'un développeur reste recommandé." },
    ],
  },
  {
    slug: "idees-business-etudiant",
    h1: "Idées de business pour étudiant",
    label: "Étudiant",
    question: "Quel business lancer quand on est étudiant ?",
    title: "Idées de business pour étudiant",
    description: "Idées de business pour étudiants : moins de 1 000 € pour démarrer, difficulté accessible, compatibles avec les cours. Revenus et premières étapes.",
    intro: [
      "Être étudiant est un bon moment pour se lancer : peu de charges, du temps par périodes et le droit à l'erreur. Le statut de micro-entrepreneur est compatible avec les études et permet de facturer rapidement.",
      "Les idées de cette page demandent moins de 1 000 € pour démarrer et un niveau de difficulté accessible. Chaque fiche découpe le lancement en étapes courtes, faciles à caser entre deux semestres, et indique le nombre de clients nécessaire pour un premier revenu.",
    ],
    filter: (it) => (it.budget_min ?? 99_999) <= 1000 && (it.difficulty ?? 3) <= 2,
    faq: [
      { q: "Un étudiant peut-il créer une entreprise ?", a: "Oui. En France, un étudiant peut créer une micro-entreprise, y compris en étant à la charge de ses parents. Vérifie l'impact sur tes bourses ou aides avec ton établissement ou un conseiller." },
      { q: "Quel business lancer avec peu de temps ?", a: "Un produit ou un service qui se vend en ligne et demande peu de suivi client : un outil simple pour une profession, un service packagé ou un contenu payant. Les fiches indiquent le temps de mise en route." },
    ],
  },
  {
    slug: "idees-business-ecologique",
    h1: "Idées de business écologique et durable",
    label: "Écologique",
    question: "Quel business écologique lancer ?",
    title: "Idées de business écologique et durable",
    description: "Idées de business écologique : réemploi, énergie, conformité environnementale et circuits courts. Budget, revenus projetés et réglementation.",
    intro: [
      "Les obligations environnementales se multiplient pour les entreprises (bilan carbone, éco-organismes, tri, rénovation énergétique) et beaucoup cherchent des solutions simples pour s'y conformer. C'est un marché porté par la loi, pas seulement par les convictions.",
      "Les idées de cette page répondent à ces besoins : outils de conformité, réemploi, économies d'énergie, services locaux durables. Chaque fiche cite la réglementation qui crée la demande et chiffre le budget de départ et le revenu projeté.",
    ],
    filter: (it) => /Écologie/.test(it.sector || "") || /carbone|recycl|réemploi|énergie|éco-organisme|RSE|CSRD/i.test(`${it.title} ${it.pitch || ""}`),
    faq: [
      { q: "Un business écologique peut-il être rentable ?", a: "Oui, surtout quand il aide les entreprises à respecter une obligation légale : la demande est garantie par la réglementation et les clients ont un budget dédié." },
      { q: "Quelles aides pour lancer un business écologique ?", a: "Selon le projet, l'ADEME, Bpifrance et les régions proposent des aides et des appels à projets. Renseigne-toi auprès de ta CCI ou de ton réseau d'accompagnement local." },
    ],
  },
  {
    slug: "idees-business-espagne",
    h1: "Idées de business en Espagne",
    label: "Espagne",
    question: "Quel business lancer en Espagne ?",
    title: "Idées de business qui marchent en Espagne",
    description: "Opportunités sur le marché espagnol : indépendants, marchés publics, padel, copropriétés, restauration. Idées chiffrées et acteurs locaux.",
    intro: [
      "L'Espagne compte plus de 3 millions de travailleurs indépendants et plusieurs scale-ups qui ont prouvé des marchés entiers (Factorial, TravelPerk, Playtomic). Beaucoup de niches restent pourtant mal équipées.",
      "Les idées de cette page sont pensées pour le marché espagnol et souvent transposables en Amérique latine. Chaque dossier cite les acteurs locaux de référence et les spécificités du pays.",
    ],
    filter: (it) => it.id.startsWith("es-") || /ES · LATAM/.test(it.markets || ""),
    faq: [
      { q: "Faut-il parler espagnol pour lancer en Espagne ?", a: "Pour un produit et un support de qualité, oui, ou s'associer à quelqu'un qui le parle : les clients attendent une expérience entièrement en espagnol." },
    ],
  },
  {
    slug: "idees-business-usa",
    h1: "Idées de business inspirées du marché américain",
    label: "Inspiré des États-Unis",
    question: "Quels modèles américains adapter en Europe ?",
    title: "Idées de business venues des États-Unis",
    description: "Des modèles qui rapportent déjà aux États-Unis, à adapter en France et en Europe : API, outils pour créateurs, productivité.",
    intro: [
      "Beaucoup de logiciels rentables naissent aux États-Unis avant d'arriver, parfois des années plus tard, en Europe. Adapter un modèle qui a déjà prouvé sa demande réduit fortement le risque.",
      "Les idées de cette page s'inspirent d'outils américains qui publient leurs revenus. Leurs dossiers indiquent ce qu'il faut adapter : langue, conformité RGPD, moyens de paiement et prix.",
    ],
    filter: (it) => it.id.startsWith("us-"),
    faq: [
      { q: "Copier une idée américaine, est-ce une bonne stratégie ?", a: "Oui, si l'on adapte vraiment le produit au marché local (langue, réglementation, habitudes) au lieu de traduire simplement l'interface." },
    ],
  },
];

export const findCollection = (slug: string) => COLLECTIONS.find((c) => c.slug === slug);

// Collections dont fait partie une idée (pour le maillage interne).
export function collectionsOf(it: Idea) {
  return COLLECTIONS.filter((c) => { try { return c.filter(it); } catch { return false; } });
}
