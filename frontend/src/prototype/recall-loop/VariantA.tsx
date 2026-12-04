// PROTOTYPE (#139). Variant A, "List with expand in place": the header button is the one primary
// action; a gap's details expand inside the list; a Practice session ends on a summary card; an
// on-demand drill uses the same focus mode with a queue of one and returns to the gap; what changed
// since the last Sync is a dismissible banner above the tabs, plus New/Reopened tags in the list.
import { useState } from "react";
import { Chips, DetailFacts, DrillBoard, Filters, FocusTop, Line, NewTag, Shell, SimMoves, StatusCell, Strip, Tabs, useFixtures, useSession, CHANGES } from "./shared";

export default function VariantA({ noneDue }: { noneDue: boolean }) {
  const { gaps, due } = useFixtures(noneDue);
  const ses = useSession();
  const [open, setOpen] = useState<number | null>(null);
  const [banner, setBanner] = useState(true);

  if (ses.s) {
    const s = ses.s;
    if (s.done) {
      const passed = s.results.filter(Boolean).length;
      const failed = s.queue.filter((_, i) => s.results[i] === false);
      return (
        <>
          <FocusTop title={s.onDemand ? "Drill done" : "Practice session done"} />
          <div className="wf-col" style={{ margin: "48px auto", width: 520 }}>
            <div className="wf-h1">{s.onDemand ? (s.results[0] ? "✓ Passed" : "✗ Failed") : `${passed} passed · ${failed.length} failed`}</div>
            {!s.onDemand && failed.length > 0 && (
              <div className="wf-box"><div className="wf-label">Failed: Due again now</div>{failed.map((g) => <div key={g.n}>{g.name} <span className="wf-muted">· move 6</span></div>)}</div>
            )}
            {!s.onDemand && s.results.length < s.queue.length && <div className="wf-muted">Stopped with {s.queue.length - s.results.length} still Due</div>}
            <div className="wf-muted">{s.onDemand && s.queue[0]?.closed ? "Recorded. The gap stays Closed: only real games close or reopen it." : "Next gap Due in 1 day"}</div>
            <div className="wf-row">
              <button className="wf-btn primary big" onClick={ses.close}>{s.onDemand ? "Back to the gap" : "Back to Recall view"}</button>
              {!s.onDemand && failed.length > 0 && <button className="wf-btn" onClick={() => ses.start(failed)}>Drill the {failed.length} failed again</button>}
            </div>
          </div>
        </>
      );
    }
    return (
      <>
        <FocusTop title={s.onDemand ? `Drilling one gap: ${ses.gap!.name}${ses.gap!.closed ? " (Closed)" : ""}` : "Practising: All Studies"} right={!s.onDemand && <Chips ses={ses} />} onStop={ses.stop} />
        <div className="wf-row wf-pad" style={{ alignItems: "start", justifyContent: "center", paddingTop: 32 }}>
          <div style={{ width: 520 }}><DrillBoard ses={ses} /></div>
          <div className="wf-col" style={{ width: 320 }}>
            <Strip ses={ses} />
            <Line gap={ses.gap!} />
            <div className="wf-row" style={{ flexWrap: "wrap" }}>
              {s.answered === null ? <SimMoves ses={ses} /> : (
                <>
                  <button className="wf-btn primary" onClick={ses.next}>{s.onDemand || s.idx + 1 >= s.queue.length ? "Finish" : "Next gap"}</button>
                  {s.answered === false && <button className="wf-btn" onClick={ses.retry}>Try again</button>}
                </>
              )}
            </div>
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
                  <button className="wf-btn" style={{ alignSelf: "start" }} onClick={() => ses.start([g], true)}>Drill this gap</button>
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
  name: "List with expand in place",
  primary: "One 'Practise N Due' button in the header. With nothing Due it is replaced (not greyed out) by '✓ Nothing Due · next gap Due in 2 days'.",
  session: "Counter and result chips in the top bar; the status strip by the board turns red on a fail, names your move and the Book moves, and an arrow shows the Book move on the board. 'Try again' replays, but the fail stays recorded. Ends on a summary card: passed/failed, the failed gaps (Due again now), 'Back to Recall view', 'Drill the failed again'.",
  onDemand: "Same focus mode, queue of one, no counter, title names the gap (and 'Closed'). Ends on a one-line result, then back to the gap. A Closed gap is told it stays Closed.",
  detail: "Expands in place inside the list: board on the left, facts on the right, 'Drill this gap'.",
  sync: "Dismissible banner above the tabs with the counts, plus New / Reopened / Closed tags on the rows.",
};
