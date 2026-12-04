// PROTOTYPE (#142). Variant A, "Front door": until the first Sync has finished, one setup page owns the
// whole screen (no sidebar), a three-step path. Once inside, every empty state is a centred card in the
// Recall view's pane with exactly one button; a partial Sync is a warning banner above the tabs.
import type { ReactNode } from "react";
import {
  Banner, Chips, FootUser, gapsFor, GapRows, HeroBoard, Metric, NothingDue, PhDock, PhResults, PhRows, PhTabbar, PhTabs, PhTop,
  Progress, Results, Side, SINCE, SYNC_LABEL, Tabs, Totals, type StateKey, type Sub, type VariantProps,
} from "./shared";

export const NAME = "Front door";

export const ANSWERS: Record<StateKey, string> = {
  signedOut: "Whole page, no sidebar: the setup path, step 1 of 3. One action: Sign in with Lichess.",
  noChesscom: "Same page, step 2: step 1 ticks off with the Studies Lichess gave us. One action: a Chess.com username field and Link and Sync.",
  firstSync: "Same page, step 3: a progress bar by Chess.com month. No action needed; the page turns into the Recall view when the Sync ends.",
  partial: "Recall view: a warning banner above the tabs names what failed. One action: Retry Sync. The sidebar foot says 'partial'.",
  noGaps: "Recall view pane: a centred card with the totals (no player errors). All Studies: no action beyond Sync. One Study: Show All Studies.",
  nothingDue: "Header, as decided in #139: '✓ Nothing Due · next gap Due in 2 days' in the Practise button's place. The list stays.",
  noStudies: "Recall view pane: a centred card. None owned: Create a Study on Lichess ↗ (then Sync). All marked: Manage in Settings.",
  syncAfter: "Results page: a card under the results says a Sync finished while you practised. Back to Recall view then shows the banner and row tags.",
};

function Setup({ step, phone }: { step: 1 | 2 | 3; phone?: boolean }) {
  const steps = [
    { t: "Sign in with Lichess", d: "Your Repertoire comes from the Lichess Studies you own.", done: "Signed in as samplepawn · 4 Studies (2 White, 2 Black)" },
    { t: "Link your Chess.com account", d: "Its games are checked against your Repertoire.", done: "Linked: samplepawn on Chess.com" },
    { t: "First Sync", d: "Fetches your games and finds your Recall Gaps.", done: "" },
  ];
  return (
    <div className={phone ? "es-setup ph" : "es-setup"}>
      <div className="es-setup-copy">
        <div className="vd-logo" style={{ padding: 0 }}><span className="vd-logo-mark">♞</span> Opening Analyzer</div>
        <h1 className="vd-h1 xl" style={{ marginBottom: 8 }}>Find where you leave your Repertoire</h1>
        <p className="vd-muted" style={{ fontSize: 15, marginTop: 0 }}>Every game is checked for the first move that wasn't in your prepared lines. Each place you go wrong becomes a Recall Gap you can drill.</p>
        <ol className="es-steps">
          {steps.map((s, i) => {
            const n = (i + 1) as 1 | 2 | 3;
            const st = n < step ? "done" : n === step ? "now" : "later";
            return (
              <li key={s.t} className={st}>
                <span className="es-stepn">{st === "done" ? "✓" : n}</span>
                <div className="vd-grow">
                  <div className="vd-strong">{s.t}</div>
                  <div className="vd-muted">{st === "done" ? s.done : s.d}</div>
                  {st === "now" && n === 1 && <button className="vd-btn primary big" style={{ marginTop: 10 }}>Sign in with Lichess</button>}
                  {st === "now" && n === 2 && (
                    <div className="vd-row" style={{ marginTop: 10 }}>
                      <input className="es-input" placeholder="Chess.com username" defaultValue="" />
                      <button className="vd-btn primary">Link and Sync</button>
                    </div>
                  )}
                  {st === "now" && n === 3 && (
                    <div style={{ marginTop: 10 }}>
                      <Progress pct={36} label={SYNC_LABEL} />
                      <div className="vd-muted" style={{ marginTop: 6 }}>You can close this tab; the Sync keeps going.</div>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
      {!phone && <div className="es-setup-art"><HeroBoard width={340} /><div className="vd-muted" style={{ textAlign: "center", marginTop: 10 }}>A Recall Gap: you played e6 here; your Book move is a6.</div></div>}
    </div>
  );
}

function Card({ icon, title, body, action }: { icon: string; title: string; body: ReactNode; action?: ReactNode }) {
  return (
    <div className="es-card">
      <div className="es-card-icon">{icon}</div>
      <h2 className="es-card-title">{title}</h2>
      <div className="vd-muted es-card-body">{body}</div>
      {action && <div style={{ marginTop: 16 }}>{action}</div>}
    </div>
  );
}

function noGapsCard(sub: Sub) {
  return sub === 0 ? (
    <Card icon="✓" title="No Recall Gaps" body={<>In 76 analysed games you never left your Repertoire first. Gaps appear here when you do.<Totals /></>} />
  ) : (
    <Card icon="✓" title="No Recall Gaps in London System" body={<>In 18 games through this Study you never left it first.<Totals games={18} opp={7} done={11} /></>} action={<button className="vd-btn primary">Show All Studies</button>} />
  );
}

function noStudiesCard(sub: Sub) {
  return sub === 0 ? (
    <Card icon="♜" title="Your Repertoire is empty" body="You don't own any Lichess Studies yet. Your Repertoire is built from them: one Study per opening, its first chapter's orientation sets the color." action={<button className="vd-btn primary">Create a Study on Lichess ↗</button>} />
  ) : (
    <Card icon="♜" title="Your Repertoire is empty" body="All 5 of your Lichess Studies are marked “not repertoire”, so none of them count." action={<button className="vd-btn primary">Manage Studies in Settings</button>} />
  );
}

export function Desktop({ state, sub }: VariantProps) {
  if (state === "signedOut") return <Setup step={1} />;
  if (state === "noChesscom") return <Setup step={2} />;
  if (state === "firstSync") return <Setup step={3} />;
  if (state === "syncAfter" && sub === 0)
    return <Results extra={<div className="es-card inline"><b>A Sync finished while you practised.</b> <span className="vd-muted">3 new games · 1 new gap · 1 reopened. You'll see them on the Recall view.</span></div>} />;

  const partial = state === "partial";
  const noStudies = state === "noStudies";
  const noGaps = state === "noGaps";
  const nothing = state === "nothingDue" || noGaps;
  return (
    <div className="vd-app">
      <Side
        studies={noStudies ? <div className="vd-muted" style={{ padding: "6px 10px" }}>No Studies</div> : noGaps ? "list" : "counts"}
        active={noGaps && sub === 1 ? "London System" : "All Studies"}
        foot={<FootUser line={partial ? <><span className="vd-bad">⚠ Partial Sync</span> · <a className="vd-link">Retry</a></> : <>Synced 5 min ago · <a className="vd-link">Sync</a></>} />}
      />
      <main className="vd-main">
        <header className="vd-head">
          <div>
            <h1 className="vd-h1">{noGaps && sub === 1 ? "London System" : "All Studies"}</h1>
            {noStudies ? <div className="vd-metric vd-muted">No Repertoire to check games against</div> : <Metric rate={noGaps ? "0%" : "24%"} trend={!noGaps} games={noGaps && sub === 1 ? "18 games" : "76 games"} />}
          </div>
          {noStudies ? null : nothing ? (noGaps ? null : <NothingDue />) : <button className="vd-btn primary big">Practise 5 Due</button>}
        </header>
        {!noStudies && <Chips />}
        {partial && <Banner tone="warn" action={<button className="vd-btn">Retry Sync</button>}><b>Partial Sync:</b> Chess.com months 2025-03 and 2025-04 failed to load. Everything else is up to date; the next Sync retries them.</Banner>}
        {state === "syncAfter" && <Banner>{SINCE}</Banner>}
        {noStudies ? noStudiesCard(sub) : noGaps ? noGapsCard(sub) : (
          <>
            <Tabs count={6} />
            <GapRows gaps={gapsFor(state === "nothingDue" ? "none" : state === "syncAfter" ? "tagged" : "due")} />
          </>
        )}
      </main>
    </div>
  );
}

export function Phone({ state, sub }: VariantProps) {
  if (state === "signedOut" || state === "noChesscom" || state === "firstSync")
    return <div className="vd-ph"><div className="vd-ph-scroll"><Setup phone step={state === "signedOut" ? 1 : state === "noChesscom" ? 2 : 3} /></div></div>;
  if (state === "syncAfter" && sub === 0)
    return <PhResults extra={<div className="es-card inline"><b>A Sync finished while you practised.</b> <span className="vd-muted">1 new gap · 1 reopened.</span></div>} />;

  const noGaps = state === "noGaps";
  const noStudies = state === "noStudies";
  return (
    <div className="vd-ph">
      <PhTop right={state === "partial" ? <span className="vd-chip vd-bad">⚠ Partial</span> : undefined} />
      <div className="vd-ph-scroll">
        {!noStudies && <div style={{ padding: "12px 12px 8px" }}><Metric rate={noGaps ? "0%" : "24%"} trend={!noGaps} games="" /></div>}
        {state === "partial" && <div style={{ padding: "0 12px" }}><Banner tone="warn" action={<button className="vd-link">Retry</button>}><b>Partial Sync:</b> 2 Chess.com months failed.</Banner></div>}
        {state === "syncAfter" && <div style={{ padding: "0 12px" }}><Banner>1 new gap · 1 reopened</Banner></div>}
        {noStudies ? <div style={{ padding: 12 }}>{noStudiesCard(sub)}</div> : noGaps ? <div style={{ padding: 12 }}>{noGapsCard(sub)}</div> : (
          <>
            <PhTabs />
            <PhRows gaps={gapsFor(state === "nothingDue" ? "none" : state === "syncAfter" ? "tagged" : "due")} />
          </>
        )}
      </div>
      {!noStudies && (
        <PhDock study={noGaps && sub === 1 ? "London System ▾" : "All Studies ▾"}>
          {state === "nothingDue" ? <NothingDue center /> : noGaps ? null : <button className="vd-btn primary big full">Practise 5 Due</button>}
        </PhDock>
      )}
      <PhTabbar />
    </div>
  );
}
