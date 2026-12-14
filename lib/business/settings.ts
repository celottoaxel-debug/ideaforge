// Réglages de « Mon business » : UN SEUL fichier, facile à modifier.
// Les clés sont celles de getPlan() : free, bonus (mois offert par le parrainage), lifetime, monthly.

export type BusinessLimits = {
  businesses: number;          // business suivis en même temps (0 = démo seulement)
  digest: boolean;             // point hebdo par e-mail le lundi
  prioritiesEveryHours: number; // délai minimum entre deux calculs des 3 priorités par l'IA
};

export const BUSINESS_LIMITS: Record<string, BusinessLimits> = {
  free:     { businesses: 0, digest: false, prioritiesEveryHours: Infinity }, // démo avec chiffres d'exemple
  bonus:    { businesses: 1, digest: true,  prioritiesEveryHours: 168 },      // comme l'accès à vie
  lifetime: { businesses: 1, digest: true,  prioritiesEveryHours: 168 },      // 1 business, priorités 1 fois par semaine
  monthly:  { businesses: 5, digest: true,  prioritiesEveryHours: 0.25 },     // 5 business, priorités à tout moment (15 min mini, anti-abus)
};

export const limitsOf = (plan: string | null): BusinessLimits => BUSINESS_LIMITS[plan ?? "free"] ?? BUSINESS_LIMITS.free;
export const maxBusinesses = (plan: string | null) => limitsOf(plan).businesses;
export const prioritiesEveryHours = (plan: string | null) => limitsOf(plan).prioritiesEveryHours;
export const hasDigest = (plan: string | null) => limitsOf(plan).digest;

/** « Mon plan de contenu » : limites par mois calendaire (complétées et affichées à l'étape 5). */
export type ContentLimits = { plansPerMonth: number; regensPerMonth: number; aiCallsPerMonth: number };
export const CONTENT_LIMITS: Record<string, ContentLimits> = {
  free:     { plansPerMonth: 0, regensPerMonth: 0, aiCallsPerMonth: 0 },          // exemple de 7 jours en démo
  bonus:    { plansPerMonth: 1, regensPerMonth: 10, aiCallsPerMonth: 80 },
  lifetime: { plansPerMonth: 1, regensPerMonth: 10, aiCallsPerMonth: 80 },        // 1 plan de 30 jours + 10 régénérations
  monthly:  { plansPerMonth: Infinity, regensPerMonth: Infinity, aiCallsPerMonth: 400 }, // illimité, garde-fou anti-abus : 400 appels IA / mois
};
export const contentLimitsOf = (plan: string | null): ContentLimits => CONTENT_LIMITS[plan ?? "free"] ?? CONTENT_LIMITS.free;

/** Modèle IA économique utilisé par « Mon business » (surclassable par variable d'environnement). */
export const BUSINESS_AI_MODEL = process.env.ANTHROPIC_BUSINESS_MODEL || "claude-haiku-5-5";

/** Sans chiffres depuis ce nombre de jours : e-mail de rappel à la place du bilan. */
export const REMINDER_AFTER_DAYS = 14;
/** Après ce nombre de jours sans aucune saisie, on arrête les rappels (pas de harcèlement). */
export const STOP_REMINDERS_AFTER_DAYS = 56;
