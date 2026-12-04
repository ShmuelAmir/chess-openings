// PROTOTYPE (#139). Variant D, the approved mix: A's landing (header Practise button, "✓ Nothing
// Due" line, gap details expanding in place, the what-changed banner and row tags) around C's
// Practice session (queue column, no retry, results page) and C's on-demand drill ("Drill this gap"
// or "Drill off-schedule", same focus mode with no queue column).
import { useState } from "react";
import { DetailFacts, DrillBoard, Filters, FocusTop, Line, NewTag, Shell, SimMoves, StatusCell, Strip, Tabs, useFixtures, useSession, CHANGES } from "./shared";

export default function VariantD({ noneDue }: { noneDue: boolean }) {
  const { gaps, due } = useFixtures(noneDue);
  const ses = useSession();
  const [open, setOpen] = useState<number | null>(null);
  const [banner, setBanner] = useState(true);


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

  return (
    <Shell due={due.length}>
      <div className="wf-col" style={{ maxWidth: 900 }}>
        <div className="wf-row" style={{ alignItems: "center" }}>
          <div className="wf-grow">
            <div className="wf-h1">All Studies</div>
            <button className="wf-btn link">Miss Rate 24% ↓ from 29%</button>
          </div>
          {due.length > 0 ? (
            <button className="wf-btn primary big" onClick={() => ses.start(due)}>Practise {due.length} Due</button>
          ) : (
            <div style={{ textAlign: "right" }}><div className="wf-h2">✓ Nothing Due</div><div className="wf-muted">Next gap Due in 2 days</div></div>
          )}
        </div>
        <Filters />
        {banner && (
          <div className="wf-box fill wf-row" style={{ alignItems: "center" }}>
            <span className="wf-grow"><b>Since last Sync:</b> {CHANGES.games} new games · {CHANGES.newGaps.length} new gaps · {CHANGES.reopened.length} reopened · {CHANGES.closed.length} Closed</span>
            <button className="wf-btn link" onClick={() => setBanner(false)}>Dismiss</button>
          </div>
        )}
        <Tabs />
        <div className="wf-muted">6 Open · 1 Closed · ranked by occurrences</div>
        {gaps.map((g) => (
          <div key={g.n} className="wf-col" style={{ gap: 0 }}>
            <button className={`wf-gap ${open === g.n ? "sel" : ""}`} onClick={() => setOpen(open === g.n ? null : g.n)} style={{ opacity: g.closed ? 0.6 : 1 }}>
              <span className="n">{g.n}</span>
              <span className="wf-grow">
                <div className="wf-row" style={{ gap: 6, alignItems: "center" }}><span className="wf-h2" style={{ fontSize: 14 }}>{g.name}</span><NewTag g={g} /></div>
                <div className="wf-mono">{g.line}</div>
              </span>
              <span style={{ textAlign: "right" }}><div style={{ fontWeight: 700 }}>{g.occ}×</div><StatusCell g={g} /></span>
              <span className="wf-muted">{open === g.n ? "▴" : "▾"}</span>
            </button>
            {open === g.n && (
              <div className="wf-row" style={{ border: "1.5px solid var(--ink)", borderTop: "none", padding: 12, alignItems: "start", borderRadius: "0 0 6px 6px" }}>
                <div style={{ width: 240 }}><div className="wf-board">Gap position</div></div>
                <div className="wf-col wf-grow">
                  <DetailFacts g={g} />
                  <button className="wf-btn" style={{ alignSelf: "start" }} onClick={() => ses.start([g], true)}>{g.due ? "Drill this gap" : "Drill off-schedule"}</button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </Shell>
  );
}

export const answers = {
  name: "Approved: A's landing + C's session",
  primary: "(A) One 'Practise N Due' button in the header. With nothing Due it is replaced (not greyed out) by '✓ Nothing Due · next gap Due in 2 days'.",
  session: "(C) The queue sits in a column left of the board, ticking ✓ / ✗. On a fail the strip and an arrow show the Book moves; 'Next gap' is the only way on (no retry). Ends on a results page listing every gap and when it's Due again; one action, 'Back to Recall view'.",
  onDemand: "(C) From the expanded gap: 'Drill this gap' if Due, 'Drill off-schedule' if not or if Closed. Same focus mode, no queue column, its own one-row results page.",
  detail: "(A) Expands in place inside the list: board on the left, facts on the right, the drill button.",
  sync: "Dismissible banner above the tabs with the counts, plus New / Reopened / Closed tags on the rows.",
};
