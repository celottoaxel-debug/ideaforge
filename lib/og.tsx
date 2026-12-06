import { ImageResponse } from "next/og";

// Image de partage (Google Discover, réseaux, aperçus IA) aux couleurs du site clair.
export const OG_SIZE = { width: 1200, height: 630 };

export function ogCard(o: { kicker: string; title: string; sub?: string; stats?: [string, string][] }) {
  const t = o.title.length > 90 ? o.title.slice(0, 88).replace(/\s+\S*$/, "") + "…" : o.title;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#f2f3ef", padding: 64, fontFamily: "sans-serif", color: "#0c1512" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 54, height: 54, borderRadius: 14, background: "#003d30", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, fontWeight: 800 }}>IF</div>
            <div style={{ fontSize: 30, fontWeight: 700 }}>IdeaForge</div>
          </div>
          <div style={{ display: "flex", fontSize: 20, color: "#127a4b", fontWeight: 700, textTransform: "uppercase", letterSpacing: 2, background: "#e1f1e7", padding: "8px 16px", borderRadius: 999 }}>{o.kicker}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: t.length > 60 ? 54 : 64, fontWeight: 800, lineHeight: 1.08, letterSpacing: -1.5, display: "flex" }}>{t}</div>
          {o.sub && <div style={{ fontSize: 28, color: "#44554f", display: "flex" }}>{o.sub}</div>}
        </div>
        {o.stats && o.stats.length ? (
          <div style={{ display: "flex", gap: 16 }}>
            {o.stats.map(([k, v]) => (
              <div key={k} style={{ display: "flex", flexDirection: "column", background: "#fff", border: "2px solid #dcded7", borderRadius: 20, padding: "16px 24px", flex: 1 }}>
                <div style={{ fontSize: 19, color: "#5f6e67", textTransform: "uppercase", letterSpacing: 1.5 }}>{k}</div>
                <div style={{ fontSize: 32, fontWeight: 800, color: "#0f7a4a" }}>{v}</div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ display: "flex", fontSize: 24, color: "#5f6e67" }}>ideaforges.io · idées de business chiffrées</div>
        )}
      </div>
    ),
    OG_SIZE,
  );
}
