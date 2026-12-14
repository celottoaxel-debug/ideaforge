// Réglages de « Mon business » : un seul fichier, facile à modifier.
// (Les limites d'IA et d'e-mails seront ajoutées ici à l'étape 5.)

/** Nombre de business suivis en même temps, selon l'offre (getPlan). */
export const MAX_BUSINESSES: Record<string, number> = {
  free: 0,      // gratuit : démo seulement
  bonus: 1,     // mois membre offert par le parrainage
  lifetime: 1,  // accès à vie
  monthly: 5,   // abonnement mensuel
};

export const maxBusinesses = (plan: string | null) => (plan ? MAX_BUSINESSES[plan] ?? 0 : 0);

/** « Tes 3 priorités de la semaine » : délai minimum entre deux calculs par l'IA (en heures). */
export const PRIORITIES_EVERY_HOURS: Record<string, number> = {
  free: Infinity,
  bonus: 168,     // 1 fois par semaine
  lifetime: 168,  // 1 fois par semaine
  monthly: 0.25,  // à tout moment (garde-fou anti-abus : 15 min entre deux calculs)
};
export const prioritiesEveryHours = (plan: string | null) => (plan ? PRIORITIES_EVERY_HOURS[plan] ?? Infinity : Infinity);

/** Modèle IA économique utilisé par « Mon business » (surclassable par variable d'environnement). */
export const BUSINESS_AI_MODEL = process.env.ANTHROPIC_BUSINESS_MODEL || "claude-haiku-5-5";

/** Point hebdo par e-mail (le lundi) : offres qui le reçoivent. */
export const WEEKLY_DIGEST: Record<string, boolean> = { free: false, bonus: true, lifetime: true, monthly: true };
/** Sans chiffres depuis ce nombre de jours : e-mail de rappel à la place du bilan. */
export const REMINDER_AFTER_DAYS = 14;
/** Après ce nombre de jours sans aucune saisie, on arrête les rappels (pas de harcèlement). */
export const STOP_REMINDERS_AFTER_DAYS = 56;
