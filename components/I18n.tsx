"use client";

import { createContext, useCallback, useContext } from "react";

type Vars = Record<string, string | number>;
const Ctx = createContext<Record<string, string>>({});

/** Fournit aux composants « client » les traductions de leurs textes (préparées côté serveur). */
export function I18nProvider({ map, children }: { map: Record<string, string>; children: React.ReactNode }) {
  return <Ctx.Provider value={map}>{children}</Ctx.Provider>;
}

const fill = (s: string, vars?: Vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s);

/** const _ = useTx(); puis _("Texte français") : renvoie la traduction si elle existe. */
export function useTx() {
  const map = useContext(Ctx);
  return useCallback((s: string, vars?: Vars) => {
    const core = s.trim();
    const t = map[core];
    return fill(t == null ? s : s.replace(core, t), vars);
  }, [map]);
}
