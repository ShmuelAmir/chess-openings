// PROTOTYPE (#140). Variant C, "Thumb dock": every control sits at the bottom. List: content up
// top, a dock above the tabs holding the Study switcher, Filters and Practise. A gap expands in place
// with a half-width board beside its facts, so the list stays scannable. Session: the queue becomes
// named chips you scroll sideways, the prompt sits above the board, and the verdict comes up as a
// tray from the bottom that holds the Book moves and the Next gap button together.
import { useState } from "react";
import { DetailFacts, NewTag, SimMoves, StatusCell, useFixtures, useSession, type Session } from "../recall-loop/shared";
import { Banner, FiltersSheetBody, Sheet, StudiesSheetBody, TabBar, TopBar, type VariantProps } from "./pieces";
import { ResultsList, resultsTitle } from "./results";

function QueueChips({ ses }: { ses: Session }) {
  const s = ses.s!;
  return (
    <div className="ph-chiprow" style={{ padding: "6px 12px" }}>
      {s.queue.map((g, i) => (
        <span key={g.n} className="wf-chip" style={{ borderColor: i === s.idx ? "var(--ink)" : undefined, fontWeight: i === s.idx ? 700 : 400, background: s.results[i] === undefined ? undefined : s.results[i] ? "#e3f3e3" : "#fbe3e3" }}>
          {s.results[i] === undefined ? (i === s.idx ? "▸ " : "") : s.results[i] ? "✓ " : "✗ "}{g.name.split(" – ").pop()}
        </span>
      ))}
    </div>
  );
}

export default function VariantC({ noneDue, device }: VariantProps) {
  const { gaps, due } = useFixtures(noneDue);
  const ses = useSession();
  const [open, setOpen] = useState<number | null>(null);
  const [banner, setBanner] = useState(true);
  const [sheet, setSheet] = useState<null | "studies" | "filters">(null);
  const boardMax = device.w >= 700 ? 600 : undefined;

  if (ses.s) {
    const s = ses.s;
    const g = ses.gap!;
    if (s.done)
      return (
        <>
          <div className="ph-scroll">
            <div className="wf-pad" style={{ paddingTop: 32 }}><div className="wf-muted">{s.onDemand ? "Drill done" : "Session done"}</div><div className="wf-h1">{resultsTitle(ses)}</div></div>
            <ResultsList ses={ses} />
          </div>
          <div className="ph-bar"><button className="wf-btn primary big" onClick={ses.close}>Back to Recall view</button></div>
        </>
      );
    return (
      <>
        <div className="wf-row" style={{ padding: "8px 12px 0", alignItems: "center" }}>
          <span className="wf-grow wf-muted">{s.onDemand ? `${g.closed ? "Off-schedule drill · " : "Drill · "}${g.name}` : `Practising: All Studies · ${s.idx + 1} of ${s.queue.length}`}</span>
          <button className="wf-btn link" onClick={ses.stop}>Stop</button>
        </div>
        {!s.onDemand && <QueueChips ses={ses} />}
        <div className="ph-line" style={{ padding: "2px 12px" }}>{g.line} …</div>
        <div style={{ padding: "6px 12px", fontWeight: 700, fontSize: 15 }}>Play a Book move for {g.color} <span className="wf-muted">· move 6</span></div>
        <div style={{ width: "100%", maxWidth: boardMax, alignSelf: "center" }}>
          <div className="wf-board" style={{ borderLeft: "none", borderRight: "none" }}>{s.answered === false ? `arrow shows ${g.book}` : "Board · full width"}</div>
        </div>
        <div className="wf-grow" />
        {s.answered === null ? (
          <div className="ph-bar" style={{ flexWrap: "wrap" }}><span className="wf-muted" style={{ width: "100%", textAlign: "center" }}>Your move on the board</span><SimMoves ses={ses} /></div>
        ) : (
          <div className="ph-tray" style={{ background: s.answered ? "#e3f3e3" : "#fbe3e3" }}>
            {s.answered ? <div className="wf-h2">✓ Book move <span className="wf-muted">· Due again in 1 day</span></div> : (
              <div><div className="wf-h2">✗ Not a Book move</div><div>You played <b>{g.played.split("×")[0]}</b> · Book: <b>{g.book}</b></div><div className="wf-muted">Fail recorded · Due again now</div></div>
            )}
            <button className="wf-btn primary big" onClick={ses.next}>{s.idx + 1 >= s.queue.length ? "See results" : "Next gap"}</button>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <TopBar />
      <div className="ph-scroll">
        <div className="wf-col" style={{ padding: 12, gap: 8 }}>
          <button className="wf-btn link" style={{ alignSelf: "start" }}>Miss Rate 24% ↓ from 29%</button>
          {banner && <Banner onDismiss={() => setBanner(false)} />}
          <div className="wf-tabs"><button className="on">Recall Gaps</button><button>Progress</button></div>
        </div>
        {gaps.map((x) => (
          <div key={x.n}>
            <button className={`ph-row ${open === x.n ? "sel" : ""}`} style={{ opacity: x.closed ? 0.6 : 1 }} onClick={() => setOpen(open === x.n ? null : x.n)}>
              <span className="wf-grow">
                <div className="wf-row" style={{ gap: 6, alignItems: "center" }}><b style={{ fontSize: 14 }}>{x.name}</b><NewTag g={x} /></div>
                <div className="ph-line">{x.line}</div>
              </span>
              <span style={{ textAlign: "right" }}><div style={{ fontWeight: 700 }}>{x.occ}×</div><StatusCell g={x} /></span>
            </button>
            {open === x.n && (
              <div className="wf-col" style={{ padding: 12, borderBottom: "1px solid var(--line)", background: "var(--fill)" }}>
                <div className="wf-row" style={{ alignItems: "start" }}>
                  <div style={{ width: "45%", flex: "none" }}><div className="wf-board" style={{ fontSize: 11 }}>Gap position</div></div>
                  <div className="wf-col wf-grow" style={{ fontSize: 13 }}>
                    <div><div className="wf-label">You played</div><span className="wf-mono">{x.played}</span></div>
                    <div><div className="wf-label">Book</div><span className="wf-mono">{x.book}</span></div>
                  </div>
                </div>
                <DetailFacts g={x} />
                <button className="wf-btn" style={{ minHeight: 44 }} onClick={() => ses.start([x], true)}>{x.due ? "Drill this gap" : "Drill off-schedule"}</button>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="wf-col" style={{ padding: "10px 12px", gap: 8, borderTop: "1.5px solid var(--line)", background: "#fff" }}>
        <div className="wf-row">
          <button className="wf-btn wf-grow" style={{ minHeight: 44, textAlign: "left", fontWeight: 700 }} onClick={() => setSheet("studies")}>All Studies ▾</button>
          <button className="wf-btn" style={{ minHeight: 44 }} onClick={() => setSheet("filters")}>Filters · 3</button>
        </div>
        {due.length > 0 ? (
          <button className="wf-btn primary big" style={{ minHeight: 52 }} onClick={() => ses.start(due)}>Practise {due.length} Due</button>
        ) : (
          <div style={{ textAlign: "center", padding: 8 }}><b>✓ Nothing Due</b> <span className="wf-muted">· next gap Due in 2 days</span></div>
        )}
      </div>
      <TabBar />
      {sheet === "studies" && <Sheet title="Studies" onClose={() => setSheet(null)}><StudiesSheetBody onPick={() => setSheet(null)} /></Sheet>}
      {sheet === "filters" && (
        <Sheet title="Game Filters" onClose={() => setSheet(null)}>
          <FiltersSheetBody />
          <button className="wf-btn primary" style={{ width: "100%", marginTop: 14, minHeight: 44 }} onClick={() => setSheet(null)}>Done</button>
        </Sheet>
      )}
    </>
  );
}

export const answers = {
  name: "Thumb dock",
  board: "Full width in a session, under the queue chips, line and prompt; capped at 600px on tablet. In an expanded gap it's 45% wide beside You played / Book, so the list stays scannable.",
  feedback: "The prompt sits above the board. The verdict comes up as a coloured tray from the bottom with your move, the Book moves and Next gap together. The line is one row above the prompt.",
  filters: "A dock above the tabs: 'All Studies ▾' (opens the Studies sheet) beside 'Filters · 3' (opens the Game Filters sheet). The page's title moves into the dock.",
  thumb: "Everything you tap sits in the bottom third: the Study switcher, Filters, Practise, and in a session the Next gap in the tray. The queue is named chips at the top (read, not tapped).",
  breakpoint: "One, at 900px: below it the phone layout, board capped; from 900px up the desktop sidebar layout, with the sidebar collapsing to icons until 1200px.",
};
