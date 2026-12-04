// PROTOTYPE (#139). Variant C, "The queue is the list": the Recall Gaps tab splits into a Due section
// (the session's queue, in order, with Practise at its head) and the rest; a Practice session shows
// that same queue in a column beside the board and ends on a full summary page; a gap's details are
// a separate view; what changed since the last Sync is a card that opens from the sidebar's Sync foot.
import { useState } from "react";
import { DetailFacts, DrillBoard, Filters, FocusTop, Line, NewTag, Shell, SimMoves, StatusCell, Strip, Tabs, useFixtures, useSession, CHANGES, type LGap } from "./shared";

export default function VariantC({ noneDue }: { noneDue: boolean }) {
  const { gaps, due } = useFixtures(noneDue);
  const ses = useSession();
  const [view, setView] = useState<number | null>(null);
  const [changes, setChanges] = useState(false);

  if (ses.s) {
    const s = ses.s;
    if (s.done) {
      return (
        <>
          <FocusTop title={s.onDemand ? "Off-schedule drill done" : "Practice session done"} />
          <div className="wf-col" style={{ margin: "40px auto", width: 620 }}>
            <div className="wf-h1">{s.results.filter(Boolean).length} of {s.results.length} passed</div>
            <div className="wf-col" style={{ gap: 4 }}>
              {s.queue.map((g, i) => (
                <div key={g.n} className="wf-row wf-box" style={{ padding: 8 }}>
                  <span style={{ width: 20 }}>{s.results[i] === undefined ? "–" : s.results[i] ? "✓" : "✗"}</span>
                  <span className="wf-grow">{g.name}</span>
                  <span className="wf-muted">{s.results[i] === undefined ? "not reached · still Due" : s.results[i] ? (g.closed ? "stays Closed" : "Due again in 1 day") : "failed at move 6 · Due again now"}</span>
                </div>
              ))}
            </div>
            <div className="wf-row">
              <button className="wf-btn primary big" onClick={() => { ses.close(); }}>Back to Recall view</button>
            </div>
          </div>
        </>
      );
    }
    return (
      <>
        <FocusTop title={s.onDemand ? <>Off-schedule drill · {ses.gap!.name}{ses.gap!.closed ? " · Closed" : ""}</> : "Practising: All Studies"} onStop={ses.stop} />
        <div className="wf-row wf-pad" style={{ alignItems: "start", justifyContent: "center", paddingTop: 24 }}>
          {!s.onDemand && (
            <div className="wf-col" style={{ width: 220, gap: 4 }}>
              <div className="wf-label">Queue</div>
              {s.queue.map((g, i) => (
                <div key={g.n} className="wf-row" style={{ gap: 6, padding: "4px 6px", borderRadius: 4, fontSize: 13, background: i === s.idx ? "var(--fill)" : undefined, fontWeight: i === s.idx ? 700 : 400 }}>
                  <span style={{ width: 14 }}>{s.results[i] === undefined ? (i === s.idx ? "▸" : "") : s.results[i] ? "✓" : "✗"}</span>
                  <span className="wf-grow">{g.name}</span>
                </div>
              ))}
            </div>
          )}
          <div style={{ width: 480 }}><DrillBoard ses={ses} /></div>
          <div className="wf-col" style={{ width: 300 }}>
            <Strip ses={ses} />
            <Line gap={ses.gap!} />
            <div className="wf-row">{s.answered === null ? <SimMoves ses={ses} /> : <button className="wf-btn primary" onClick={ses.next}>{s.idx + 1 >= s.queue.length ? "See results" : "Next gap"}</button>}</div>
          </div>
        </div>
      </>
    );
  }

  const gap = gaps.find((g) => g.n === view);
  const notDue = gaps.filter((g) => !due.includes(g));

  const row = (g: LGap, i?: number) => (
    <button key={g.n} className="wf-gap" onClick={() => setView(g.n)} style={{ opacity: g.closed ? 0.6 : 1 }}>
      <span className="n">{i !== undefined ? i + 1 : ""}</span>
      <span className="wf-grow"><div className="wf-row" style={{ gap: 6, alignItems: "center" }}><span className="wf-h2" style={{ fontSize: 14 }}>{g.name}</span><NewTag g={g} /></div><div className="wf-mono">{g.line}</div></span>
      <span style={{ textAlign: "right" }}><div style={{ fontWeight: 700 }}>{g.occ}×</div><StatusCell g={g} /></span>
    </button>
  );

  const syncFoot = (
    <div style={{ position: "relative", marginTop: 6 }}>
      <button className="wf-btn" style={{ width: "100%", fontSize: 12 }} onClick={() => setChanges(!changes)}>What changed ● </button>
      {changes && (
        <div className="wf-box" style={{ position: "absolute", left: "105%", bottom: 0, width: 300, zIndex: 3, boxShadow: "0 8px 24px #0002" }}>
          <div className="wf-h2">Since last Sync</div>
          <div className="wf-muted">{CHANGES.games} new games analysed</div>
          {gaps.filter((g) => g.isNew || g.reopened || g.closed).map((g) => (
            <button key={g.n} className="wf-btn link" style={{ display: "block", marginTop: 4 }} onClick={() => { setView(g.n); setChanges(false); }}>
              {g.isNew ? "New" : g.reopened ? "Reopened" : "Closed"}: {g.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <Shell due={due.length} syncFoot={syncFoot}>
      {gap ? (
        <div className="wf-col" style={{ maxWidth: 900 }}>
          <button className="wf-btn link" onClick={() => setView(null)}>‹ All gaps</button>
          <div className="wf-row" style={{ alignItems: "center" }}><div className="wf-h1 wf-grow">{gap.name}</div><NewTag g={gap} /><StatusCell g={gap} /></div>
          <div className="wf-row" style={{ alignItems: "start" }}>
            <div style={{ width: 380 }}><div className="wf-board">Gap position</div></div>
            <div className="wf-col wf-grow">
              <div className="wf-mono">{gap.line} …</div>
              <button className="wf-btn primary" style={{ alignSelf: "start" }} onClick={() => ses.start([gap], true)}>{gap.due ? "Drill this gap" : "Drill off-schedule"}</button>
              <DetailFacts g={gap} />
            </div>
          </div>
        </div>
      ) : (
        <div className="wf-col" style={{ maxWidth: 900 }}>
          <div><div className="wf-h1">All Studies</div><button className="wf-btn link">Miss Rate 24% ↓ from 29%</button></div>
          <Filters />
          <Tabs />
          <div className="wf-box" style={{ borderColor: "var(--ink)" }}>
            <div className="wf-row" style={{ alignItems: "center", marginBottom: 8 }}>
              <div className="wf-h2 wf-grow">Due now · {due.length}</div>
              {due.length > 0 && <button className="wf-btn primary big" onClick={() => ses.start(due)}>Practise these {due.length}</button>}
            </div>
            {due.length > 0 ? <div className="wf-col" style={{ gap: 6 }}>{due.map((g, i) => row(g, i))}</div> : <div className="wf-muted">Nothing Due: you've drilled everything on schedule. Next gap Due in 2 days.</div>}
          </div>
          <div className="wf-label">Not Due · Closed</div>
          <div className="wf-col" style={{ gap: 6 }}>{notDue.map((g) => row(g))}</div>
        </div>
      )}
    </Shell>
  );
}

export const answers = {
  name: "The queue is the list",
  primary: "The Recall Gaps tab opens on a 'Due now · 5' section, which is the session's queue in order, with 'Practise these 5' at its head. With nothing Due the section stays, holding one sentence: 'Nothing Due · next gap Due in 2 days'.",
  session: "The same queue sits in a column left of the board, ticking ✓ / ✗ as you go. On a fail the strip and an arrow show the Book moves, and 'Next gap' is the only way on (no retry). Ends on a summary page listing every gap and when it's Due again; the only action is 'Back to Recall view'.",
  onDemand: "From the gap's own view: 'Drill this gap' if Due, 'Drill off-schedule' if not or if Closed. Same focus mode, no queue column, and its own one-row summary.",
  detail: "A separate view replacing the list, with a back link (what #138's prototype had).",
  sync: "A 'What changed ●' button at the sidebar's Sync foot opens a card: new games, then each New / Reopened / Closed gap as a link to its view.",
};
