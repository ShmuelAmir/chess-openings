// PROTOTYPE: throwaway wireframes for "Recall loop flow on screen" (#139), map #136. Never merged.
// Every variant sits inside the approved structure (#138, variant D): sidebar with the Studies list,
// scoped header, Recall Gaps | Progress tabs, Practice as a full-screen mode. Only the loop differs.
import { useState, type ReactNode } from "react";
import { GAPS as BASE, type Gap } from "../structure/shared";

export type LGap = Gap & { closed?: boolean; isNew?: boolean; reopened?: boolean };

export function useFixtures(noneDue: boolean) {
  const gaps: LGap[] = [
    ...BASE.map((g) => ({
      ...g,
      isNew: g.n === 3 || g.n === 6,
      reopened: g.n === 2,
      ...(noneDue ? { due: false, dueIn: g.n % 2 ? "Due in 2 days" : "Due in 6 days" } : {}),
    })),
    { n: 7, name: "Queen's Gambit Declined", color: "White", line: "1.d4 d5 2.c4 e6 3.Nc3 Nf6", occ: 2, due: false, dueIn: "Closed", closed: true, played: "Bf4×1, Nf3×1", book: "Bg5 / cxd5" },
  ];
  const due = gaps.filter((g) => g.due && !g.closed);
  return { gaps, due };
}

export const CHANGES = { games: 12, newGaps: [3, 6], closed: [7], reopened: [2] };

// ---------- session state ----------

export type Session = ReturnType<typeof useSession>;
type S = { queue: LGap[]; idx: number; results: boolean[]; answered: null | boolean; retrying: boolean; done: boolean; onDemand: boolean };

export function useSession() {
  const [s, set] = useState<S | null>(null);
  const gap = s ? s.queue[Math.min(s.idx, s.queue.length - 1)] : null;
  return {
    s,
    gap,
    active: !!s && !s.done,
    done: !!s?.done,
    start: (queue: LGap[], onDemand = false) => set({ queue, idx: 0, results: [], answered: null, retrying: false, done: false, onDemand }),
    // a retry never turns a recorded fail into a pass: results only grows on the first try
    answer: (pass: boolean) => set((x) => x && { ...x, answered: pass, results: x.retrying ? x.results : [...x.results, pass] }),
    retry: () => set((x) => x && { ...x, answered: null, retrying: true }),
    next: () => set((x) => x && (x.idx + 1 >= x.queue.length ? { ...x, done: true } : { ...x, idx: x.idx + 1, answered: null, retrying: false })),
    stop: () => set((x) => x && { ...x, done: true }),
    close: () => set(null),
  };
}

// ---------- pieces ----------

export function Strip({ ses }: { ses: Session }) {
  const g = ses.gap!;
  const a = ses.s!.answered;
  const retry = ses.s!.retrying;
  if (a === null)
    return <div className="wf-strip">{retry && <span className="wf-muted">Retry (the fail stays recorded) · </span>}Move 6 of 6 · Play a Book move for {g.color}</div>;
  if (a) return <div className="wf-strip" style={{ background: "#e3f3e3" }}>✓ Book move{retry ? "" : " · Due again in 1 day"}</div>;
  return <div className="wf-strip" style={{ background: "#fbe3e3" }}>✗ You played {g.played.split("×")[0]} · Book: {g.book}<div className="wf-muted">Fail recorded at move 6 · Due again now</div></div>;
}

export function DrillBoard({ ses }: { ses: Session }) {
  const a = ses.s?.answered;
  return <div className="wf-board">{a === false ? `Board · arrow shows Book move ${ses.gap!.book}` : a ? "Board · your move ✓" : "Board · line replayed to move 6"}</div>;
}

export function SimMoves({ ses }: { ses: Session }) {
  return (
    <>
      <button className="wf-btn" onClick={() => ses.answer(true)}>(sim) play Book move</button>
      <button className="wf-btn" onClick={() => ses.answer(false)}>(sim) play wrong move</button>
    </>
  );
}

export function Chips({ ses }: { ses: Session }) {
  const s = ses.s!;
  return (
    <div className="wf-row" style={{ gap: 4, alignItems: "center" }}>
      <span className="wf-muted">{Math.min(s.idx + 1, s.queue.length)} / {s.queue.length}</span>
      {s.queue.map((_, i) => (
        <span key={i} className="wf-chip" style={{ padding: "0 6px", background: s.results[i] === undefined ? undefined : s.results[i] ? "#cfe8cf" : "#f3c6c6" }}>
          {s.results[i] === undefined ? (i === s.idx ? "•" : " ") : s.results[i] ? "✓" : "✗"}
        </span>
      ))}
    </div>
  );
}

export function Line({ gap }: { gap: LGap }) {
  return <div className="wf-box"><div className="wf-label">Line</div><div className="wf-mono">{gap.line} …</div></div>;
}

export function NewTag({ g }: { g: LGap }) {
  if (g.isNew) return <span className="wf-chip" style={{ padding: "0 6px", borderColor: "#3b6fd8", color: "#3b6fd8" }}>New</span>;
  if (g.reopened) return <span className="wf-chip" style={{ padding: "0 6px" }}>Reopened</span>;
  if (g.closed) return <span className="wf-chip" style={{ padding: "0 6px" }}>Closed</span>;
  return null;
}

export function StatusCell({ g }: { g: LGap }) {
  return g.closed ? <span className="wf-muted">Closed</span> : g.due ? <span className="wf-due">Due</span> : <span className="wf-muted">{g.dueIn}</span>;
}

export function DetailFacts({ g }: { g: LGap }) {
  return (
    <div className="wf-col">
      <div className="wf-row">
        <div className="wf-box wf-grow"><div className="wf-label">You played</div><span className="wf-mono">{g.played}</span></div>
        <div className="wf-box wf-grow"><div className="wf-label">Book moves</div><span className="wf-mono">{g.book}</span></div>
      </div>
      <div className="wf-box"><div className="wf-label">Occurrences ({g.occ} games)</div><div className="wf-muted">2026-12-03 · rapid · win ↗<br />2026-11-28 · blitz · loss ↗</div></div>
      <div className="wf-muted">{g.closed ? "Closed: Book move in 2 real games since last miss" : "Open · 0/2 since last miss"} · <button className="wf-btn link">Open in study ↗</button></div>
    </div>
  );
}

// ---------- shell: variant D's sidebar, kept fixed so only the loop varies ----------

export function Shell({ due, children, syncFoot }: { due: number; children: ReactNode; syncFoot?: ReactNode }) {
  const studies = [["Italian Game Giuoco Piano", 1], ["London System", 1], ["Caro Kann Defense", 1], ["Sicilian Defense Najdorf", 2]] as const;
  return (
    <div className="wf-row wf-grow" style={{ gap: 0 }}>
      <div className="wf-sidebar" style={{ width: 240 }}>
        <div className="wf-logo" style={{ marginBottom: 12 }}>♟ Opening Analyzer</div>
        <button className="wf-navlink on">Recall</button>
        <div style={{ paddingLeft: 8 }} className="wf-col">
          <div className="wf-row" style={{ gap: 6, padding: "4px 10px", fontSize: 13, fontWeight: 600 }}><span className="wf-grow">All Studies</span>{due > 0 && <span className="wf-due">{due}</span>}</div>
          {studies.map(([n, d]) => (
            <div key={n} className="wf-row" style={{ gap: 6, padding: "2px 10px", fontSize: 13 }}><span className="wf-grow">{n}</span>{due > 0 && <span className="wf-due">{d}</span>}</div>
          ))}
        </div>
        <div style={{ height: 8 }} />
        <button className="wf-navlink">Opening Distribution</button>
        <button className="wf-navlink">Settings</button>
        <div style={{ marginTop: "auto" }}>
          <div className="wf-box"><div className="wf-muted">samplepawn (Chess.com)</div><span className="wf-muted">Last synced 5 min ago · <button className="wf-btn link">Sync</button></span>{syncFoot}</div>
        </div>
      </div>
      <div className="wf-col wf-pad wf-grow" style={{ padding: 20 }}>{children}</div>
    </div>
  );
}

export function Tabs() {
  return (
    <div className="wf-tabs">
      <button className="on">Recall Gaps</button>
      <button>Progress</button>
    </div>
  );
}

export function Filters() {
  return (
    <div className="wf-row" style={{ flexWrap: "wrap", gap: 6 }}>
      <span className="wf-chip on">Blitz · Rapid ▾</span><span className="wf-chip">Last 3 months ▾</span><span className="wf-chip on">Rated</span>
    </div>
  );
}

export function FocusTop({ title, right, onStop }: { title: ReactNode; right?: ReactNode; onStop?: () => void }) {
  return (
    <div className="wf-topbar">
      <span className="wf-h2 wf-grow">{title}</span>
      {right}
      {onStop && <button className="wf-btn" onClick={onStop}>Stop</button>}
    </div>
  );
}
