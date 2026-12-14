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
