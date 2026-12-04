// PROTOTYPE (#142). Variant C, "Sample first": until your own games are analysed, the whole app runs
// on a sample player's data, clearly labelled, so the first visit already shows what a Recall Gap and a
// Practice session are. ONE strip across the top of the main column carries every status and the next
// step (sign in, link, Sync progress, partial Sync, empty Repertoire, Sync result). Nothing else moves.
import type { ReactNode } from "react";
import {
  Chips, FootUser, gapsFor, GapRows, Metric, NothingDue, PhDock, PhResults, PhRows, PhTabbar, PhTabs, PhTop, Progress, Results,
  Side, SYNC_LABEL, SYNC_PCT, SYNC_PROGRESS, Tabs, Totals, type StateKey, type VariantProps,
} from "./shared";

export const NAME = "Sample first";

export const ANSWERS: Record<StateKey, string> = {
  signedOut: "The full Recall view on a sample player, marked SAMPLE. Strip: 'This is a sample player.' One action: Sign in with Lichess. Practise works on the sample.",
  noChesscom: "Sidebar now shows YOUR Studies; the gaps are still the sample's, marked. Strip: Chess.com username + Link.",
  firstSync: "Strip: progress bar by Chess.com month. The sample stays visible but faded underneath until your analysis lands.",
  partial: "Strip, in coral: what failed, 'everything else is up to date', Retry Sync. Same slot as every other status.",
  noGaps: "Pane: an inline card with the totals, celebratory. One Study: Show All Studies. No strip (nothing to fix).",
  nothingDue: "Header, as decided in #139: '✓ Nothing Due · next gap Due in 2 days'.",
  noStudies: "Strip: why the Repertoire is empty plus the fix (Open Lichess Studies ↗ / Manage in Settings). Pane: the sample, so the page still explains itself.",
  syncAfter: "Results page: a slim strip arrives at the top ('Sync finished while you practised · 1 new gap') without moving the results. Back on the Recall view the same strip becomes the 'since last Sync' banner.",
};

function Strip({ tone, children, action }: { tone?: "warn" | "info" | "sample"; children: ReactNode; action?: ReactNode }) {
  return (
    <div className={`es-strip ${tone ?? "info"}`}>
      <div className="vd-grow">{children}</div>
      {action}
    </div>
  );
}

function strip(state: StateKey, sub: number, phone?: boolean): ReactNode {
  switch (state) {
    case "signedOut":
      return <Strip tone="sample" action={<button className={`vd-btn primary ${phone ? "" : "big"}`}>Sign in with Lichess</button>}><b>This is a sample player.</b> {!phone && "Sign in to load your Repertoire from your Lichess Studies."}</Strip>;
    case "noChesscom":
      return (
        <Strip tone="sample" action={<div className="vd-row"><input className="es-input" placeholder="Chess.com username" style={{ width: phone ? 140 : 200 }} /><button className="vd-btn primary">Link</button></div>}>
          <b>Your Repertoire is loaded: 4 Studies.</b> {!phone && "The gaps below are a sample until your Chess.com games are checked."}
        </Strip>
      );
    case "firstSync":
      return <Strip><b>First Sync</b><Progress pct={SYNC_PCT} label={phone ? `Month ${SYNC_PROGRESS.months} of ${SYNC_PROGRESS.of} · ${SYNC_PROGRESS.games} games` : SYNC_LABEL} /></Strip>;
    case "partial":
      return <Strip tone="warn" action={<button className="vd-btn">Retry Sync</button>}><b>Partial Sync:</b> {phone ? "2 Chess.com months failed." : "Chess.com months 2025-03 and 2025-04 failed to load. Everything else is up to date."}</Strip>;
    case "noStudies":
      return (
        <Strip tone="warn" action={<button className="vd-btn primary">{sub === 0 ? "Open Lichess Studies ↗" : "Manage in Settings"}</button>}>
          <b>Your Repertoire is empty.</b> {sub === 0 ? "You don't own any Lichess Studies yet." : "All 5 of your Studies are marked “not repertoire”."} {!phone && "Below is a sample."}
        </Strip>
      );
    case "syncAfter":
      return <Strip action={<button className="vd-link">Dismiss</button>}><b>Since last Sync:</b> 3 new games · 1 new gap · 1 reopened</Strip>;
    default:
      return null;
  }
}

const SAMPLE_STATES: StateKey[] = ["signedOut", "noChesscom", "firstSync", "noStudies"];

export function Desktop({ state, sub }: VariantProps) {
  if (state === "syncAfter" && sub === 0)
    return (
      <div style={{ position: "relative" }}>
        <div className="es-toast"><b>Sync finished while you practised</b> · 1 new gap · 1 reopened</div>
        <Results />
      </div>
    );
  const sample = SAMPLE_STATES.includes(state);
  const noGaps = state === "noGaps";
  return (
    <div className="vd-app">
      <Side
        studies={state === "signedOut" || state === "noStudies" ? "counts" /* the sample's Studies */ : noGaps || sample ? "list" : "counts"}
        active={noGaps && sub === 1 ? "London System" : "All Studies"}
        foot={state === "signedOut" ? <><div className="vd-avatar">?</div><div className="vd-muted">Not signed in</div></> : <FootUser line={state === "firstSync" ? "Syncing…" : state === "noChesscom" ? "No Chess.com account" : state === "partial" ? <span className="vd-bad">⚠ Partial Sync</span> : <>Synced 5 min ago · <a className="vd-link">Sync</a></>} />}
      />
      <main className="vd-main">
        {strip(state, sub)}
        <header className="vd-head">
          <div>
            <h1 className="vd-h1">{noGaps && sub === 1 ? "London System" : "All Studies"} {sample && <span className="es-sample-tag">Sample</span>}</h1>
            <Metric rate={noGaps ? "0%" : "24%"} trend={!noGaps} games={noGaps && sub === 1 ? "18 games" : "76 games"} />
          </div>
          {noGaps ? null : state === "nothingDue" ? <NothingDue /> : <button className={`vd-btn ${sample ? "" : "primary"} big`}>{sample ? "Try a sample drill" : "Practise 5 Due"}</button>}
        </header>
        <Chips />
        {noGaps ? (
          <div className="es-card left">
            <div className="es-card-icon">🎯</div>
            <h2 className="es-card-title">No Recall Gaps{sub === 1 ? " in London System" : ""}</h2>
            <div className="vd-muted">You never left your Repertoire first in these games. Opponents left book, or you played past the end of your lines.</div>
            <Totals games={sub === 1 ? 18 : 76} opp={sub === 1 ? 7 : 31} done={sub === 1 ? 11 : 45} />
            {sub === 1 && <button className="vd-btn primary" style={{ marginTop: 12 }}>Show All Studies</button>}
          </div>
        ) : (
          <>
            <Tabs count={6} />
            <div className={state === "firstSync" ? "es-faded" : ""}>
              <GapRows gaps={gapsFor(state === "nothingDue" ? "none" : state === "syncAfter" ? "tagged" : "due")} />
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export function Phone({ state, sub }: VariantProps) {
  if (state === "syncAfter" && sub === 0)
    return <PhResults extra={<div className="es-toast ph"><b>Sync finished</b> · 1 new gap</div>} />;
  const sample = SAMPLE_STATES.includes(state);
  const noGaps = state === "noGaps";
  const s = strip(state, sub, true);
  return (
    <div className="vd-ph">
      <PhTop right={sample ? <span className="es-sample-tag">Sample</span> : undefined} />
      {s && <div className="es-ph-strip">{s}</div>}
      <div className="vd-ph-scroll">
        <div style={{ padding: "12px 12px 8px" }}><Metric rate={noGaps ? "0%" : "24%"} trend={!noGaps} games="" /></div>
        {noGaps ? (
          <div style={{ padding: 12 }}>
            <div className="es-card left">
              <h2 className="es-card-title">No Recall Gaps{sub === 1 ? " in London System" : ""}</h2>
              <Totals games={sub === 1 ? 18 : 76} opp={sub === 1 ? 7 : 31} done={sub === 1 ? 11 : 45} />
              {sub === 1 && <button className="vd-btn primary" style={{ marginTop: 12 }}>Show All Studies</button>}
            </div>
          </div>
        ) : (
          <>
            <PhTabs />
            <div className={state === "firstSync" ? "es-faded" : ""}><PhRows gaps={gapsFor(state === "nothingDue" ? "none" : state === "syncAfter" ? "tagged" : "due")} /></div>
          </>
        )}
      </div>
      <PhDock study={noGaps && sub === 1 ? "London System ▾" : "All Studies ▾"}>
        {noGaps ? null : state === "nothingDue" ? <NothingDue center /> : <button className={`vd-btn ${sample ? "" : "primary"} big full`}>{sample ? "Try a sample drill" : "Practise 5 Due"}</button>}
      </PhDock>
      <PhTabbar />
    </div>
  );
}
