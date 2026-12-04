// PROTOTYPE (#140). Variant A, "Stacked": the research's P10 taken straight. List: a chip row you
// scroll sideways, rows that expand in place with a full-width board, and Practise as a full-width
// bar pinned above the tabs. Session: status strip above a full-width board, line below, one bottom
// action bar; the queue column folds into a segmented progress bar that opens the queue as a sheet.
import { useState } from "react";
import { DetailFacts, NewTag, SimMoves, StatusCell, useFixtures, useSession, type Session } from "../recall-loop/shared";
import { Banner, FiltersSheetBody, Sheet, StudiesSheetBody, TabBar, TopBar, type VariantProps } from "./pieces";
import { ResultsList, resultsTitle } from "./results";

function Strip({ ses }: { ses: Session }) {
  const g = ses.gap!;
  const a = ses.s!.answered;
  if (a === null) return <div className="wf-strip" style={{ fontSize: 14 }}>Move 6 of 6 · Play a Book move for {g.color}</div>;
  if (a) return <div className="wf-strip" style={{ background: "#e3f3e3", fontSize: 14 }}>✓ Book move · Due again in 1 day</div>;
  return <div className="wf-strip" style={{ background: "#fbe3e3", fontSize: 14 }}>✗ You played {g.played.split("×")[0]} · Book: {g.book}<div className="wf-muted">Fail recorded · Due again now</div></div>;
}

function Segments({ ses, onClick }: { ses: Session; onClick: () => void }) {
  const s = ses.s!;
  return (
    <button onClick={onClick} style={{ border: "none", padding: "6px 12px", width: "100%" }} title="Show queue">
      <div className="ph-seg">
        {s.queue.map((_, i) => <span key={i} style={{ background: s.results[i] === undefined ? (i === s.idx ? "var(--ink)" : undefined) : s.results[i] ? "#5bb36a" : "#d65a5a" }} />)}
      </div>
    </button>
  );
}

export default function VariantA({ noneDue, device }: VariantProps) {
  const { gaps, due } = useFixtures(noneDue);
  const ses = useSession();
  const [open, setOpen] = useState<number | null>(null);
  const [banner, setBanner] = useState(true);
  const [sheet, setSheet] = useState<null | "studies" | "filters" | "queue">(null);
  const boardMax = device.w >= 700 ? 560 : undefined;

  if (ses.s) {
    const s = ses.s;
    if (s.done)
      return (
        <>
          <div className="wf-topbar"><span className="wf-h2 wf-grow">{s.onDemand ? "Drill done" : "Session done"}</span></div>
          <div className="ph-scroll">
            <div className="wf-pad"><div className="wf-h1">{resultsTitle(ses)}</div></div>
            <ResultsList ses={ses} />
          </div>
          <div className="ph-bar"><button className="wf-btn primary" onClick={ses.close}>Back to Recall view</button></div>
        </>
      );
    return (
      <>
        <div className="wf-topbar" style={{ padding: "8px 12px" }}>
          <button className="wf-btn" onClick={ses.stop}>✕</button>
          <span className="wf-grow" style={{ fontWeight: 600, fontSize: 14 }}>{s.onDemand ? `${ses.gap!.closed ? "Off-schedule · " : ""}${ses.gap!.name}` : "Practising: All Studies"}</span>
          {!s.onDemand && <span className="wf-muted">{s.idx + 1} / {s.queue.length}</span>}
        </div>
        {!s.onDemand && <Segments ses={ses} onClick={() => setSheet("queue")} />}
        <div className="ph-scroll wf-col" style={{ gap: 8, padding: "4px 0" }}>
          <div style={{ padding: "0 12px" }}><Strip ses={ses} /></div>
          <div style={{ width: "100%", maxWidth: boardMax, alignSelf: "center" }}>
            <div className="wf-board" style={{ borderLeft: "none", borderRight: "none" }}>{s.answered === false ? `arrow shows ${ses.gap!.book}` : "Board · full width"}</div>
          </div>
          <div className="ph-line" style={{ padding: "0 12px" }}>{ses.gap!.line} …</div>
          {s.answered === null && <div className="wf-row" style={{ padding: "0 12px", flexWrap: "wrap" }}><SimMoves ses={ses} /></div>}
        </div>
        <div className="ph-bar">
          <button className="wf-btn primary" disabled={s.answered === null} onClick={ses.next}>{s.answered === null ? "Your move" : s.idx + 1 >= s.queue.length ? "See results" : "Next gap"}</button>
        </div>
        {sheet === "queue" && (
          <Sheet title="Queue" onClose={() => setSheet(null)}>
            {s.queue.map((g, i) => (
              <div key={g.n} className="ph-item" style={{ fontWeight: i === s.idx ? 700 : 400 }}>
                <span style={{ width: 16 }}>{s.results[i] === undefined ? (i === s.idx ? "▸" : "") : s.results[i] ? "✓" : "✗"}</span>{g.name}
              </div>
            ))}
          </Sheet>
        )}
      </>
    );
  }

  return (
    <>
      <TopBar />
      <div className="ph-scroll">
        <div className="wf-col" style={{ padding: 12, gap: 10 }}>
          <div>
            <button style={{ border: "none", padding: 0 }} onClick={() => setSheet("studies")}><span className="wf-h1">All Studies ▾</span></button>
            <div><button className="wf-btn link">Miss Rate 24% ↓ from 29%</button></div>
          </div>
          <div className="ph-chiprow">
            <button className="wf-chip on" onClick={() => setSheet("filters")}>Blitz · Rapid ▾</button>
            <button className="wf-chip" onClick={() => setSheet("filters")}>Last 3 months ▾</button>
            <button className="wf-chip on" onClick={() => setSheet("filters")}>Rated ▾</button>
          </div>
          {banner && <Banner onDismiss={() => setBanner(false)} />}
          <div className="wf-tabs"><button className="on">Recall Gaps</button><button>Progress</button></div>
        </div>
        {gaps.map((g) => (
          <div key={g.n}>
            <button className={`ph-row ${open === g.n ? "sel" : ""}`} style={{ opacity: g.closed ? 0.6 : 1 }} onClick={() => setOpen(open === g.n ? null : g.n)}>
              <span className="wf-grow">
                <div className="wf-row" style={{ gap: 6, alignItems: "center" }}><b style={{ fontSize: 14 }}>{g.name}</b><NewTag g={g} /></div>
                <div className="ph-line">{g.line}</div>
              </span>
              <span style={{ textAlign: "right" }}><div style={{ fontWeight: 700 }}>{g.occ}×</div><StatusCell g={g} /></span>
            </button>
            {open === g.n && (
              <div className="wf-col" style={{ padding: "0 0 12px", borderBottom: "1px solid var(--line)", background: "var(--fill)" }}>
                <div style={{ width: "100%", maxWidth: boardMax, alignSelf: "center" }}><div className="wf-board">Gap position · full width</div></div>
                <div style={{ padding: "0 12px" }} className="wf-col">
                  <DetailFacts g={g} />
                  <button className="wf-btn" style={{ minHeight: 44 }} onClick={() => ses.start([g], true)}>{g.due ? "Drill this gap" : "Drill off-schedule"}</button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="ph-bar">
        {due.length > 0 ? (
          <button className="wf-btn primary big" onClick={() => ses.start(due)}>Practise {due.length} Due</button>
        ) : (
          <div style={{ flex: 1, textAlign: "center", padding: 6 }}><b>✓ Nothing Due</b> <span className="wf-muted">· next gap Due in 2 days</span></div>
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
  name: "Stacked",
  board: "Full width, edge to edge, in the page flow. Tablet: capped at 560px and centred. The gap's position board is full width too when a row expands.",
  feedback: "Status strip above the board (prompt, then ✓ or ✗ with your move and the Book moves). Line under the board, one row cut off with an ellipsis.",
  filters: "Title 'All Studies ▾' opens the Studies sheet. Game Filters are a chip row you scroll sideways; any chip opens one Game Filters sheet.",
  thumb: "Practise N Due is a full-width bar pinned above the tabs. In a session the only control is the bottom action bar ('Next gap'); Stop is ✕ at top left, out of reach on purpose. The queue folds into a segmented bar that opens as a sheet.",
  breakpoint: "One: below 1024px it's this phone layout (tablet portrait included, board capped); at 1024px and up it's the desktop sidebar layout.",
};
