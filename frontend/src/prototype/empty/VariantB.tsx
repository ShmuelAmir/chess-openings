// PROTOTYPE (#142). Variant B, "Shell checklist": the approved shell is there from the first visit, even
// signed out. The header's Practise slot (the phone dock's on phone) ALWAYS holds the one next action,
// setup steps included. Account and Sync status live in the sidebar foot; the pane shows what's
// missing in place (a checklist, skeleton rows, a note inside the Studies list).
import {
  Banner, Chips, FootUser, gapsFor, GapRows, Metric, NothingDue, PhDock, PhResults, PhRows, PhTabbar, PhTabs, PhTop, Progress,
  Results, Side, SINCE, Skeleton, SYNC_LABEL, SYNC_PCT, SYNC_PROGRESS, Tabs, Totals, type StateKey, type VariantProps,
} from "./shared";

export const NAME = "Shell checklist";

export const ANSWERS: Record<StateKey, string> = {
  signedOut: "The real shell, greyed. Header slot: Sign in with Lichess. Pane: a 3-step checklist over ghosted skeleton rows. Sidebar foot: “Not signed in”.",
  noChesscom: "Header slot becomes a Chess.com username field + Link. The sidebar already lists your Studies (from Lichess), without counts. Foot: 'No Chess.com account · Link'.",
  firstSync: "Header slot: a progress bar instead of Practise. Pane: skeleton rows under the progress line. Foot: 'Syncing… 412 games'.",
  partial: "Sidebar foot only: '⚠ Partial Sync · Retry' in coral, plus the Miss Rate line notes '2 months missing'. No banner: the list stays usable.",
  noGaps: "Header slot: 'No Recall Gaps' (no button). Tabs stay, so Progress is reachable. The list pane holds one row with the totals. One Study: a 'Show All Studies' link.",
  nothingDue: "Header slot, as decided in #139: '✓ Nothing Due · next gap Due in 2 days'.",
  noStudies: "The sidebar's Studies list itself says why it's empty. Header slot: the fix (Open Lichess Studies ↗ / Manage in Settings). Pane: checklist with that step open.",
  syncAfter: "Results page: the Back to Recall view button carries a badge '1 new gap'. Nothing else interrupts the results. The Recall view then shows the banner and tags.",
};

function Checklist({ step, phone, warn }: { step: 1 | 2 | 3 | 4; phone?: boolean; warn?: string }) {
  const items = [
    ["Sign in with Lichess", "Loads your Repertoire from your Lichess Studies"],
    ["Link your Chess.com account", "The games to check against it"],
    ["First Sync", "Finds your Recall Gaps"],
  ];
  return (
    <div className={`es-check ${phone ? "ph" : ""}`}>
      <div className="vd-eyebrow">{warn ? "Your Repertoire is empty" : `Get set up · ${Math.min(step, 4) - 1} of 3`}</div>
      {items.map(([t, d], i) => {
        const st = warn ? (i === 0 ? "now warn" : "done") : i + 1 < step ? "done" : i + 1 === step ? "now" : "later";
        return (
          <div key={t} className={`es-check-item ${st}`}>
            <span className="es-stepn">{st === "done" ? "✓" : warn ? "!" : i + 1}</span>
            <div><div className="vd-strong">{warn && i === 0 ? "Signed in, but no Studies count" : t}</div><div className="vd-muted">{warn && i === 0 ? warn : d}</div></div>
          </div>
        );
      })}
    </div>
  );
}

const STUDIES_NOTE = { 0: "You don't own any Lichess Studies yet.", 1: "All 5 of your Studies are marked “not repertoire”." } as const;

export function Desktop({ state, sub }: VariantProps) {
  if (state === "syncAfter" && sub === 0) return <Results back={<button className="vd-btn primary big">Back to Recall view <span className="es-badge">1 new gap</span></button>} />;

  const setup = state === "signedOut" || state === "noChesscom" || state === "firstSync";
  const signedOut = state === "signedOut";
  const noStudies = state === "noStudies";
  const noGaps = state === "noGaps";

  const foot = signedOut ? (
    <><div className="vd-avatar">?</div><div className="vd-muted">Not signed in</div></>
  ) : state === "noChesscom" ? (
    <FootUser line={<>No Chess.com account · <a className="vd-link">Link</a></>} />
  ) : state === "firstSync" ? (
    <FootUser line={<>Syncing… {SYNC_PROGRESS.games} games</>} />
  ) : state === "partial" ? (
    <FootUser line={<><span className="vd-bad">⚠ Partial Sync</span> · <a className="vd-link">Retry</a></>} />
  ) : (
    <FootUser line={<>Synced 5 min ago · <a className="vd-link">Sync</a></>} />
  );

  const studies = signedOut ? (
    <div className="vd-muted" style={{ padding: "6px 10px" }}>Sign in to load your Studies</div>
  ) : noStudies ? (
    <div className="es-sidenote">
      <div className="vd-strong">No Studies</div>
      <div className="vd-muted">{STUDIES_NOTE[sub]}</div>
    </div>
  ) : setup ? "list" : noGaps ? "list" : "counts";

  const slot = signedOut ? (
    <button className="vd-btn primary big">Sign in with Lichess</button>
  ) : state === "noChesscom" ? (
    <div className="vd-row"><input className="es-input" placeholder="Chess.com username" /><button className="vd-btn primary big">Link</button></div>
  ) : state === "firstSync" ? (
    <div style={{ width: 320 }}><Progress pct={SYNC_PCT} label={`First Sync · month ${SYNC_PROGRESS.months} of ${SYNC_PROGRESS.of}`} /></div>
  ) : noStudies ? (
    sub === 0 ? <button className="vd-btn primary big">Open Lichess Studies ↗</button> : <button className="vd-btn primary big">Manage in Settings</button>
  ) : noGaps ? (
    <div className="vd-nothing"><b>No Recall Gaps</b><div className="vd-muted">Nothing to practise</div></div>
  ) : state === "nothingDue" ? (
    <NothingDue />
  ) : (
    <button className="vd-btn primary big">Practise 5 Due</button>
  );

  return (
    <div className="vd-app">
      <Side studies={studies} foot={foot} dim={signedOut} active={noGaps && sub === 1 ? "London System" : "All Studies"} />
      <main className="vd-main">
        <header className="vd-head">
          <div>
            <h1 className="vd-h1">{noGaps && sub === 1 ? "London System" : "All Studies"}</h1>
            {setup || noStudies ? (
              <div className="vd-metric vd-muted">Miss Rate <b className="vd-num">–</b> · {state === "firstSync" ? `${SYNC_PROGRESS.games} games fetched, analysis runs when the Sync ends` : "no games yet"}</div>
            ) : (
              <Metric rate={noGaps ? "0%" : "24%"} trend={!noGaps} games={state === "partial" ? "70 games · 2 months missing" : noGaps && sub === 1 ? "18 games" : "76 games"} />
            )}
          </div>
          {slot}
        </header>
        <Chips />
        {state === "syncAfter" && <Banner>{SINCE}</Banner>}
        <Tabs count={setup || noStudies ? undefined : noGaps ? 0 : 6} />
        {setup || noStudies ? (
          <div className="es-under">
            <Checklist step={signedOut ? 1 : state === "noChesscom" ? 2 : 3} warn={noStudies ? STUDIES_NOTE[sub] : undefined} />
            {state === "firstSync" ? <><div className="vd-muted" style={{ margin: "4px 0 8px" }}>{SYNC_LABEL}</div><Skeleton /></> : <Skeleton n={4} />}
          </div>
        ) : noGaps ? (
          <div className="es-emptyrow">
            <div><b>No Recall Gaps{sub === 1 ? " in London System" : ""}.</b> <span className="vd-muted">You haven't left your Repertoire first in any analysed game{sub === 1 ? " through this Study" : ""}.</span></div>
            <Totals games={sub === 1 ? 18 : 76} opp={sub === 1 ? 7 : 31} done={sub === 1 ? 11 : 45} />
            {sub === 1 && <a className="vd-link">Show All Studies</a>}
          </div>
        ) : (
          <GapRows gaps={gapsFor(state === "nothingDue" ? "none" : state === "syncAfter" ? "tagged" : "due")} />
        )}
      </main>
    </div>
  );
}

export function Phone({ state, sub }: VariantProps) {
  if (state === "syncAfter" && sub === 0) return <PhResults back={<button className="vd-btn primary big full">Back to Recall view <span className="es-badge">1 new gap</span></button>} />;
  const setup = state === "signedOut" || state === "noChesscom" || state === "firstSync";
  const noStudies = state === "noStudies";
  const noGaps = state === "noGaps";

  const action = state === "signedOut" ? (
    <button className="vd-btn primary big full">Sign in with Lichess</button>
  ) : state === "noChesscom" ? (
    <div className="vd-row"><input className="es-input grow" placeholder="Chess.com username" /><button className="vd-btn primary big">Link</button></div>
  ) : state === "firstSync" ? (
    <Progress pct={SYNC_PCT} label={`First Sync · month ${SYNC_PROGRESS.months} of ${SYNC_PROGRESS.of}`} />
  ) : noStudies ? (
    <button className="vd-btn primary big full">{sub === 0 ? "Open Lichess Studies ↗" : "Manage in Settings"}</button>
  ) : noGaps ? (
    <div className="vd-nothing center"><b>No Recall Gaps</b></div>
  ) : state === "nothingDue" ? (
    <NothingDue center />
  ) : (
    <button className="vd-btn primary big full">Practise 5 Due</button>
  );

  return (
    <div className="vd-ph">
      <PhTop right={state === "partial" ? <span className="vd-chip vd-bad">⚠ Partial · Retry</span> : state === "signedOut" ? <span /> : state === "firstSync" ? <span className="vd-chip">Syncing…</span> : undefined} />
      <div className="vd-ph-scroll">
        <div style={{ padding: "12px 12px 8px" }}>
          {setup || noStudies ? <div className="vd-metric vd-muted">Miss Rate <b className="vd-num">–</b> · no games yet</div> : <Metric rate={noGaps ? "0%" : "24%"} trend={!noGaps} games={state === "partial" ? "2 months missing" : ""} />}
        </div>
        {state === "syncAfter" && <div style={{ padding: "0 12px" }}><Banner>1 new gap · 1 reopened</Banner></div>}
        <PhTabs />
        {setup || noStudies ? (
          <div style={{ padding: 12 }}>
            <Checklist phone step={state === "signedOut" ? 1 : state === "noChesscom" ? 2 : 3} warn={noStudies ? STUDIES_NOTE[sub] : undefined} />
            <Skeleton n={3} />
          </div>
        ) : noGaps ? (
          <div style={{ padding: 12 }}><div className="es-emptyrow"><b>No Recall Gaps{sub === 1 ? " in London System" : ""}.</b><Totals games={sub === 1 ? 18 : 76} opp={sub === 1 ? 7 : 31} done={sub === 1 ? 11 : 45} />{sub === 1 && <a className="vd-link">Show All Studies</a>}</div></div>
        ) : (
          <PhRows gaps={gapsFor(state === "nothingDue" ? "none" : state === "syncAfter" ? "tagged" : "due")} />
        )}
      </div>
      <PhDock study={noStudies ? "No Studies ▾" : state === "signedOut" ? "Studies ▾" : noGaps && sub === 1 ? "London System ▾" : "All Studies ▾"}>{action}</PhDock>
      <PhTabbar />
    </div>
  );
}
