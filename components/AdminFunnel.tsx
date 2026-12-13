import { getFunnelStats, STEPS, rate } from "@/lib/funnel-stats";

const nf = (n: number) => n.toLocaleString("fr-FR");
type Stats = Awaited<ReturnType<typeof getFunnelStats>>;

function Steps({ s }: { s: Stats }) {
  const top = s.total.visitors || 1;
  return (
    <div className="card fn-card">
      <b>{s.days} derniers jours</b>
      <div className="fn-steps">
        {STEPS.map((st, i) => {
          const v = s.total[st.key];
          const prev = i > 0 ? s.total[STEPS[i - 1].key] : 0;
          return (
            <div key={st.key}>
              {i > 0 && <div className="fn-rate">↓ {rate(prev, v)} passent à l&apos;étape suivante</div>}
              <div className="fn-step">
                <i style={{ width: `${Math.max(2, (v / top) * 100)}%` }} />
                <span className="fn-label">{st.label}</span>
                <span className="mono fn-num">{nf(v)}</span>
              </div>
            </div>
          );
        })}
      </div>
      <p className="fn-foot">De la visite à la vente : <b>{rate(s.total.visitors, s.total.sales)}</b></p>
      {s.notes.map((n) => <p key={n} className="fn-foot">{n}</p>)}
    </div>
  );
}

function Sources({ s }: { s: Stats }) {
  return (
    <div className="card" style={{ marginTop: 14 }}>
      <b>Par source, {s.days} derniers jours</b>
      {s.sources.length === 0 ? <p className="vis-empty">Pas encore de données.</p> : (
        <div className="tablewrap" style={{ marginTop: 8 }}><table className="atable"><thead><tr>
          <th>Source</th>{STEPS.map((st) => <th key={st.key}>{st.label.replace(/ \(.*\)$/, "")}</th>)}<th>Visite → contact</th>
        </tr></thead><tbody>
          {s.sources.map((r) => (
            <tr key={r.source}>
              <td>{r.source}</td>
              {STEPS.map((st) => <td key={st.key} className="mono">{nf(r[st.key])}</td>)}
              <td className="mono">{rate(r.visitors, r.contacts)}</td>
            </tr>
          ))}
        </tbody></table></div>
      )}
    </div>
  );
}

// Section « Funnel » du panel admin : où les visiteurs décrochent, sur 7 et 30 jours.
export default async function AdminFunnel() {
  let s7: Stats | null = null, s30: Stats | null = null, err = "";
  try { [s7, s30] = await Promise.all([getFunnelStats(7), getFunnelStats(30)]); } catch (e) { err = e instanceof Error ? e.message : "Erreur"; }

  return (
    <section style={{ marginTop: 34 }}>
      <h2 style={{ fontSize: 20, margin: "0 0 12px" }}>Funnel</h2>
      {err && <div className="admin-warn">⚠️ Funnel indisponible : {err}</div>}
      {s7 && s30 && (
        <>
          <div className="fn-grid"><Steps s={s7} /><Steps s={s30} /></div>
          <Sources s={s30} />
          <Sources s={s7} />
          <p style={{ color: "var(--ink-3)", fontSize: 12.5, marginTop: 8 }}>
            Contacts = adresses distinctes (newsletter, quiz, comptes créés). Clics « acheter » mesurés depuis le 13/12/2026.
            Paiements commencés et ventes lus chez Stripe. Ton compte admin et les paiements test sont exclus.
            « Inconnue » = étape faite avant le suivi des sources, ou visiteur revenu un autre jour.
          </p>
        </>
      )}
    </section>
  );
}
