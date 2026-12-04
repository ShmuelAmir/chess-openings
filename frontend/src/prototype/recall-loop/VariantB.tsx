// PROTOTYPE (#139). Variant B, "Next-up card + side panel": the primary action is a card naming the
// first gap the session will start on; the list and the selected gap sit side by side; a Practice
// session has no summary page and drops you back on the list with the results marked on the rows;
// an on-demand drill runs inside the side panel, not in focus mode; what changed since the last Sync
// is a group at the top of the list.
import { useState } from "react";
import { DetailFacts, DrillBoard, Filters, FocusTop, Line, NewTag, Shell, SimMoves, StatusCell, Strip, Tabs, useFixtures, useSession, CHANGES, type LGap } from "./shared";

export default function VariantB({ noneDue }: { noneDue: boolean }) {
  const { gaps, due } = useFixtures(noneDue);
  const ses = useSession(); // full Practice session
  const one = useSession(); // on-demand drill, in the side panel
  const [sel, setSel] = useState<number>(gaps[0]!.n);
  const [last, setLast] = useState<null | { results: Record<number, boolean>; stoppedEarly: number }>(null);

  if (ses.s && !ses.done) {
    const s = ses.s;
    const pct = (s.results.length / s.queue.length) * 100;
    return (
      <>
        <FocusTop title={<>Practising All Studies · gap {s.idx + 1} of {s.queue.length}</>} onStop={() => finish()} />
        <div style={{ height: 4, background: "var(--fill)" }}><div style={{ height: 4, width: `${pct}%`, background: "var(--ink)" }} /></div>
        <div className="wf-row wf-pad" style={{ alignItems: "start", justifyContent: "center", paddingTop: 32 }}>
          <div style={{ width: 520 }}><DrillBoard ses={ses} /></div>
          <div className="wf-col" style={{ width: 320 }}>
            <Strip ses={ses} />
            <Line gap={ses.gap!} />
            <div className="wf-row">{s.answered === null ? <SimMoves ses={ses} /> : <button className="wf-btn primary" onClick={() => (s.idx + 1 >= s.queue.length ? finish() : ses.next())}>{s.idx + 1 >= s.queue.length ? "Done" : "Next gap →"}</button>}</div>
          </div>
        </div>
      </>
    );
  }

  function finish() {
    const s = ses.s!;
    const results: Record<number, boolean> = {};
    s.queue.forEach((g, i) => { if (s.results[i] !== undefined) results[g.n] = s.results[i]!; });
    setLast({ results, stoppedEarly: s.queue.length - s.results.length });
    ses.close();
  }

  const gap = gaps.find((g) => g.n === sel)!;
  const failedN = last ? Object.values(last.results).filter((r) => !r).length : 0;
  const passedN = last ? Object.values(last.results).filter(Boolean).length : 0;
  const changed = gaps.filter((g) => g.isNew || g.reopened || CHANGES.closed.includes(g.n));
  const rest = gaps.filter((g) => !changed.includes(g));

  const row = (g: LGap) => (
    <button key={g.n} className={`wf-gap ${sel === g.n ? "sel" : ""}`} onClick={() => { setSel(g.n); one.close(); }} style={{ opacity: g.closed ? 0.6 : 1 }}>
      <span className="n">{g.n}</span>
      <span className="wf-grow">
        <div className="wf-row" style={{ gap: 6, alignItems: "center" }}><span className="wf-h2" style={{ fontSize: 14 }}>{g.name}</span><NewTag g={g} /></div>
        <div className="wf-mono" style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{g.line}</div>
      </span>
      <span style={{ textAlign: "right" }}>
        {last && last.results[g.n] !== undefined ? (last.results[g.n] ? <span style={{ color: "green", fontWeight: 700 }}>✓ passed</span> : <span style={{ color: "#c33", fontWeight: 700 }}>✗ Due again</span>) : <StatusCell g={g} />}
      </span>
    </button>
  );

  return (
    <Shell due={due.length} syncFoot={<div className="wf-muted" style={{ marginTop: 4 }}>+{CHANGES.newGaps.length} gaps since last Sync</div>}>
      <div className="wf-col">
        <div className="wf-row" style={{ alignItems: "end" }}>
          <div className="wf-grow"><div className="wf-h1">All Studies</div><button className="wf-btn link">Miss Rate 24% ↓ from 29%</button></div>
        </div>
        {due.length > 0 ? (
          <div className="wf-box fill wf-row" style={{ alignItems: "center" }}>
            <div style={{ width: 72 }}><div className="wf-board" style={{ fontSize: 10 }}>pos</div></div>
            <div className="wf-grow">
              <div className="wf-h2">{due.length} Recall Gaps Due</div>
              <div className="wf-muted">Starts with {due[0]!.name}, move 6 · then {due.slice(1, 3).map((g) => g.name.split(" –")[0]).join(", ")}…</div>
            </div>
            <button className="wf-btn primary big" onClick={() => { setLast(null); ses.start(due); }}>Practise</button>
          </div>
        ) : (
          <div className="wf-box dashed wf-row" style={{ alignItems: "center" }}>
            <div className="wf-grow"><div className="wf-h2">Nothing Due</div><div className="wf-muted">Next: {gaps[0]!.name}, {gaps[0]!.dueIn?.toLowerCase()}. Pick any gap to drill it anyway.</div></div>
          </div>
        )}
        {last && (
          <div className="wf-row" style={{ alignItems: "center" }}>
            <span className="wf-grow"><b>Session:</b> {passedN} passed · {failedN} failed{last.stoppedEarly ? ` · stopped with ${last.stoppedEarly} still Due` : ""} · marked on the rows below</span>
            <button className="wf-btn link" onClick={() => setLast(null)}>Clear</button>
          </div>
        )}
        <Filters />
        <Tabs />
        <div className="wf-row" style={{ alignItems: "start" }}>
          <div className="wf-col" style={{ width: 420, gap: 6 }}>
            <div className="wf-label">Since last Sync · {CHANGES.games} new games</div>
            {changed.map(row)}
            <div className="wf-label" style={{ marginTop: 8 }}>All gaps · ranked</div>
            {rest.map(row)}
          </div>
          <div className="wf-col wf-grow wf-box" style={{ position: "sticky", top: 0 }}>
            <div className="wf-row" style={{ alignItems: "center" }}><div className="wf-h2 wf-grow">{gap.name}</div><NewTag g={gap} /></div>
            {one.s && !one.done ? (
              <>
                <Strip ses={one} />
                <DrillBoard ses={one} />
                <div className="wf-row">{one.s.answered === null ? <SimMoves ses={one} /> : <><button className="wf-btn primary" onClick={one.close}>Done</button>{one.s.answered === false && <button className="wf-btn" onClick={one.retry}>Try again</button>}</>}<button className="wf-btn link" onClick={one.close}>Cancel</button></div>
                {gap.closed && <div className="wf-muted">Recorded as a Drill Attempt. It stays Closed: only real games close or reopen a gap.</div>}
              </>
            ) : (
              <>
                <div className="wf-row" style={{ alignItems: "start" }}>
                  <div style={{ width: 200 }}><div className="wf-board">Gap position</div></div>
                  <div className="wf-col wf-grow"><div className="wf-mono">{gap.line} …</div><button className="wf-btn" style={{ alignSelf: "start" }} onClick={() => one.start([gap], true)}>Drill here</button></div>
                </div>
                <DetailFacts g={gap} />
              </>
            )}
          </div>
        </div>
      </div>
    </Shell>
  );
}

export const answers = {
  name: "Next-up card + side panel",
  primary: "A card above the list: '5 Recall Gaps Due · starts with Najdorf, move 6' and a Practise button. With nothing Due the card turns dashed: 'Nothing Due · next: … in 2 days · pick any gap to drill it anyway'.",
  session: "Plain 'gap 3 of 5' plus a thin progress bar, no chips. The strip by the board shows pass/fail and the Book moves. No summary page: the session drops you back on the Recall view, which shows a one-line session result and marks each row ✓ passed / ✗ Due again.",
  onDemand: "Not a mode at all: 'Drill here' turns the side panel into a small board and strip. Nothing leaves the Recall view.",
  detail: "Master–detail: the list on the left, the selected gap's details in a sticky panel on the right.",
  sync: "A 'Since last Sync · 12 new games' group at the top of the list holding the New / Reopened / Closed gaps, and '+2 gaps' at the sidebar's Sync foot.",
};
