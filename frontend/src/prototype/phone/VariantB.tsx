// PROTOTYPE (#140). Variant B, "Board first, sheet below": in the session the board is pinned at the
// top and everything else lives in a bottom sheet that peeks (status + Next) and expands (queue +
// line). List: a slim header with one Filters button that holds Study and Game Filters together,
// Practise as a floating pill, and a tapped gap opening as a sheet (not expanding in place).
// Tablet: the sheet turns into a side column beside the board, close to desktop.
import { useState } from "react";
import { DetailFacts, NewTag, SimMoves, StatusCell, useFixtures, useSession, type Session } from "../recall-loop/shared";
import { Banner, FiltersSheetBody, Sheet, StudiesSheetBody, TabBar, TopBar, type VariantProps } from "./pieces";
import { ResultsList, resultsTitle } from "./results";

function Feedback({ ses }: { ses: Session }) {
  const g = ses.gap!;
  const a = ses.s!.answered;
  if (a === null) return <div style={{ fontWeight: 600 }}>Move 6 of 6 · Play a Book move for {g.color}</div>;
  if (a) return <div style={{ fontWeight: 600, color: "#2c7a3a" }}>✓ Book move · Due again in 1 day</div>;
  return <div style={{ fontWeight: 600, color: "#b03030" }}>✗ You played {g.played.split("×")[0]} · Book: {g.book}<div className="wf-muted">Fail recorded · Due again now</div></div>;
}

function Queue({ ses }: { ses: Session }) {
  const s = ses.s!;
  return (
    <div className="wf-col" style={{ gap: 0 }}>
      <div className="wf-label">Queue</div>
      {s.queue.map((g, i) => (
        <div key={g.n} className="ph-item" style={{ padding: "6px 4px", fontWeight: i === s.idx ? 700 : 400 }}>
          <span style={{ width: 16 }}>{s.results[i] === undefined ? (i === s.idx ? "▸" : "") : s.results[i] ? "✓" : "✗"}</span>{g.name}
        </div>
      ))}
    </div>
  );
}

export default function VariantB({ noneDue, device }: VariantProps) {
  const { gaps, due } = useFixtures(noneDue);
  const ses = useSession();
  const [detail, setDetail] = useState<number | null>(null);
  const [banner, setBanner] = useState(true);
  const [sheet, setSheet] = useState<null | "studies" | "filters">(null);
  const [expanded, setExpanded] = useState(false);
  const tablet = device.w >= 700;

  if (ses.s) {
    const s = ses.s;
    if (s.done)
      return (
        <>
          <div className="wf-topbar"><span className="wf-h2 wf-grow">{s.onDemand ? "Drill done" : "Session done"}</span></div>
          <div className="ph-scroll">
            <div className="wf-pad"><div className="wf-h1">{resultsTitle(ses)}</div></div>
            <ResultsList ses={ses} />
            <div className="wf-pad"><button className="wf-btn primary big" style={{ width: "100%" }} onClick={ses.close}>Back to Recall view</button></div>
          </div>
        </>
      );
    const action = s.answered === null ? <div className="wf-row" style={{ flexWrap: "wrap" }}><SimMoves ses={ses} /></div> : <button className="wf-btn primary big" style={{ width: "100%" }} onClick={ses.next}>{s.idx + 1 >= s.queue.length ? "See results" : "Next gap"}</button>;
    const top = (
      <div className="wf-row" style={{ padding: "8px 12px", alignItems: "center" }}>
        <span className="wf-grow" style={{ fontSize: 13, fontWeight: 600 }}>{s.onDemand ? ses.gap!.name : `Practising · ${s.idx + 1} of ${s.queue.length}`}</span>
        <button className="wf-btn link" onClick={ses.stop}>Stop</button>
      </div>
    );
    const board = <div className="wf-board" style={{ borderLeft: "none", borderRight: "none" }}>{s.answered === false ? `arrow shows ${ses.gap!.book}` : "Board · pinned at top"}</div>;
    if (tablet)
      return (
        <>
          {top}
          <div className="wf-row" style={{ padding: 12, alignItems: "start" }}>
            <div style={{ width: "60%" }}>{board}</div>
            <div className="wf-col wf-grow"><Feedback ses={ses} /><div className="ph-line" style={{ whiteSpace: "normal" }}>{ses.gap!.line} …</div>{action}{!s.onDemand && <Queue ses={ses} />}</div>
          </div>
        </>
      );
    return (
      <>
        {top}
        {board}
        <div className="wf-grow" />
        <div className="wf-sheet" style={{ position: "relative", boxShadow: "0 -6px 20px #0002", padding: "14px 12px" }}>
          <button onClick={() => setExpanded(!expanded)} style={{ border: "none", width: "100%", padding: 0 }}><div className="ph-handle" style={{ margin: "0 auto 8px" }} /></button>
          <div className="wf-col" style={{ gap: 10 }}>
            <Feedback ses={ses} />
            {action}
            {expanded && (
              <>
                <div className="ph-line" style={{ whiteSpace: "normal" }}>{ses.gap!.line} …</div>
                {!s.onDemand && <Queue ses={ses} />}
              </>
            )}
            {!expanded && <button className="wf-btn link" onClick={() => setExpanded(true)} style={{ alignSelf: "center", fontSize: 12 }}>Line{s.onDemand ? "" : " and queue"} ▴</button>}
          </div>
        </div>
      </>
    );
  }

  const g = gaps.find((x) => x.n === detail);
  return (
    <>
      <TopBar />
      <div className="ph-scroll" style={{ paddingBottom: 80 }}>
        <div className="wf-col" style={{ padding: 12, gap: 8 }}>
          <div className="wf-row" style={{ alignItems: "center" }}>
            <span className="wf-grow">
              <div className="wf-h1" style={{ fontSize: 20 }}>All Studies</div>
              <button className="wf-btn link" style={{ fontSize: 12 }}>Miss Rate 24% ↓ from 29%</button>
            </span>
            <button className="wf-btn" style={{ minHeight: 40 }} onClick={() => setSheet("filters")}>⚲ Filters · 3</button>
          </div>
          {banner && <Banner onDismiss={() => setBanner(false)} />}
          <div className="wf-tabs"><button className="on">Recall Gaps</button><button>Progress</button></div>
        </div>
        {gaps.map((x) => (
          <button key={x.n} className="ph-row" style={{ opacity: x.closed ? 0.6 : 1 }} onClick={() => setDetail(x.n)}>
            <span className="wf-grow">
              <div className="wf-row" style={{ gap: 6, alignItems: "center" }}><b style={{ fontSize: 14 }}>{x.name}</b><NewTag g={x} /></div>
              <div className="ph-line">{x.line}</div>
            </span>
            <span style={{ textAlign: "right" }}><div style={{ fontWeight: 700 }}>{x.occ}×</div><StatusCell g={x} /></span>
            <span className="wf-muted">›</span>
          </button>
        ))}
        {noneDue && <div className="wf-pad wf-muted" style={{ textAlign: "center" }}>✓ Nothing Due · next gap Due in 2 days</div>}
      </div>
      {due.length > 0 ? (
        <button className="wf-btn primary ph-fab" onClick={() => ses.start(due)}>▶ Practise {due.length} Due</button>
      ) : (
        <div className="ph-fab wf-box" style={{ fontWeight: 600, fontSize: 14 }}>✓ Nothing Due · 2 days</div>
      )}
      <TabBar />
      {sheet === "filters" && (
        <Sheet title="Filters" onClose={() => setSheet(null)} tall>
          <div className="wf-label">Study</div>
          <StudiesSheetBody onPick={() => undefined} />
          <div style={{ height: 14 }} />
          <FiltersSheetBody />
          <button className="wf-btn primary" style={{ width: "100%", marginTop: 14, minHeight: 44 }} onClick={() => setSheet(null)}>Show 7 gaps</button>
        </Sheet>
      )}
      {sheet === "studies" && <Sheet onClose={() => setSheet(null)}><StudiesSheetBody onPick={() => setSheet(null)} /></Sheet>}
      {g && (
        <Sheet onClose={() => setDetail(null)} tall>
          <div className="wf-row" style={{ alignItems: "center", marginBottom: 8 }}><b className="wf-grow">{g.name}</b><NewTag g={g} /><StatusCell g={g} /></div>
          <div style={{ width: "70%", margin: "0 auto 10px" }}><div className="wf-board">Gap position</div></div>
          <DetailFacts g={g} />
          <button className="wf-btn primary big" style={{ width: "100%", marginTop: 12 }} onClick={() => { setDetail(null); ses.start([g], true); }}>{g.due ? "Drill this gap" : "Drill off-schedule"}</button>
        </Sheet>
      )}
    </>
  );
}

export const answers = {
  name: "Board first, sheet below",
  board: "Full width and pinned under a slim top line, so it never moves. Tablet: 60% wide with a side column, close to the desktop layout.",
  feedback: "In a bottom sheet under the board. Its peek holds the prompt or verdict and the one action; drag it up for the line and the queue.",
  filters: "One 'Filters · 3' button opens one sheet holding the Study list and the Game Filters. The title doesn't open anything. Breaks with #138, where tapping the title opens the Studies sheet.",
  thumb: "Practise is a floating pill above the tabs. Next gap is the big button in the sheet's peek. A tapped gap opens as a sheet with Drill at its foot, not expanding in place (breaks with #139 on phone).",
  breakpoint: "Two: below 700px phone; 700–1023px tablet (board and side column, no sidebar, bottom tabs kept); 1024px and up desktop.",
};
