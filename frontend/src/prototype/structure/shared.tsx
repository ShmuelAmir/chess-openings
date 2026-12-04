// PROTOTYPE: throwaway wireframes for "Page structure and navigation" (#138). Never merged.
// Shared fixtures and wireframe pieces. Each variant owns its own layout and navigation;
// only the content blocks (what a gap, the Progress panel, etc. contain) are shared,
// because the question is where things live, not what's inside them.
import { useState, type ReactNode } from "react";

export type Gap = {
  n: number;
  name: string;
  color: "White" | "Black";
  line: string;
  occ: number;
  due: boolean;
  dueIn?: string;
  played: string;
  book: string;
};

// Copied from the sample account so density matches the real app
export const GAPS: Gap[] = [
  { n: 1, name: "Sicilian Defense – Najdorf", color: "Black", line: "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3", occ: 3, due: true, played: "e6×1, Nc6×1, g6×1", book: "a6" },
  { n: 2, name: "Italian Game – Giuoco Piano", color: "White", line: "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5", occ: 3, due: true, played: "O-O×2, Nc3×1", book: "c3 / d3" },
  { n: 3, name: "Caro-Kann Defense", color: "Black", line: "1.e4 c6 2.d4 d5 3.e5", occ: 2, due: true, played: "c5×1, e6×1", book: "Bf5" },
  { n: 4, name: "Caro-Kann Defense", color: "Black", line: "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4", occ: 2, due: false, dueIn: "Due in 2 days", played: "Nf6×1, Nd7×1", book: "Bf5" },
  { n: 5, name: "Sicilian Defense – Najdorf", color: "Black", line: "1.e4 c5 2.Nf3 d6 3.d4", occ: 1, due: true, played: "Nf6×1", book: "cxd4" },
  { n: 6, name: "London System", color: "White", line: "1.d4 d5 2.Bf4 Nf6 3.e3 c5", occ: 1, due: true, played: "dxc5×1", book: "c3" },
];

export const STUDIES = [
  { id: "it", name: "Italian Game Giuoco Piano", color: "White", gaps: 1, due: 1, miss: "18%" },
  { id: "lo", name: "London System", color: "White", gaps: 2, due: 1, miss: "21%" },
  { id: "ck", name: "Caro Kann Defense", color: "Black", gaps: 2, due: 1, miss: "27%" },
  { id: "na", name: "Sicilian Defense Najdorf", color: "Black", gaps: 2, due: 2, miss: "31%" },
] as const;

export const DUE = GAPS.filter((g) => g.due);

// ---------- primitives ----------

export function Box({ label, children, className = "", style }: { label?: string; children?: ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`wf-box ${className}`} style={style}>
      {label && <div className="wf-label">{label}</div>}
      {children}
    </div>
  );
}

export function Board({ label = "Board" }: { label?: string }) {
  return <div className="wf-board">{label}</div>;
}

export function Chart({ label }: { label: string }) {
  return <div className="wf-chart">{label}</div>;
}

// ---------- content blocks ----------

export function SyncStatus({ compact }: { compact?: boolean }) {
  return compact ? (
    <span className="wf-chip" title="Sync">⟳ 5 min ago</span>
  ) : (
    <span className="wf-muted">
      Last synced 5 min ago · <button className="wf-btn link">Sync</button>
    </span>
  );
}

export function GameFiltersFull({ locked }: { locked?: boolean }) {
  return (
    <div className={`wf-col ${locked ? "wf-locked" : ""}`}>
      <div className="wf-label">Game Filters</div>
      <div className="wf-row" style={{ flexWrap: "wrap", gap: 4 }}>
        <span className="wf-chip">Bullet</span>
        <span className="wf-chip on">Blitz</span>
        <span className="wf-chip on">Rapid</span>
        <span className="wf-chip">Daily</span>
      </div>
      <span className="wf-chip" style={{ alignSelf: "start" }}>Last 3 months ▾</span>
      <span className="wf-chip on" style={{ alignSelf: "start" }}>Rated only</span>
    </div>
  );
}

export function GameFiltersBar({ locked, onOpen }: { locked?: boolean; onOpen?: () => void }) {
  return (
    <div className={`wf-row ${locked ? "wf-locked" : ""}`} style={{ flexWrap: "wrap", gap: 6, alignItems: "center" }}>
      <span className="wf-chip on">Blitz · Rapid ▾</span>
      <span className="wf-chip">Last 3 months ▾</span>
      <span className="wf-chip on">Rated</span>
      {onOpen && <button className="wf-btn" onClick={onOpen}>Filters</button>}
    </div>
  );
}

export function StudiesList({ selected, onSelect, showMiss }: { selected?: string | null; onSelect?: (id: string | null) => void; showMiss?: boolean }) {
  return (
    <div className="wf-col" style={{ gap: 6 }}>
      {(["White", "Black"] as const).map((color) => (
        <div key={color} className="wf-col" style={{ gap: 4 }}>
          <div className="wf-label">{color === "White" ? "○ White" : "● Black"}</div>
          {STUDIES.filter((s) => s.color === color).map((s) => (
            <button key={s.id} className={`wf-gap ${selected === s.id ? "sel" : ""}`} style={{ padding: "6px 8px" }} onClick={() => onSelect?.(selected === s.id ? null : s.id)}>
              <span className="wf-grow">{s.name}</span>
              {showMiss && <span className="wf-muted">{s.miss}</span>}
              <span className="wf-muted">{s.gaps}</span>
              {s.due > 0 && <span className="wf-due">{s.due} Due</span>}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

export function GapRow({ gap, selected, onClick, children }: { gap: Gap; selected?: boolean; onClick?: () => void; children?: ReactNode }) {
  return (
    <div className="wf-col" style={{ gap: 0 }}>
      <button className={`wf-gap ${selected ? "sel" : ""}`} onClick={onClick}>
        <span className="n">{gap.n}</span>
        <span className="wf-grow">
          <div className="wf-h2" style={{ fontSize: 14 }}>{gap.name}</div>
          <div className="wf-mono">{gap.line}</div>
        </span>
        <span style={{ textAlign: "right" }}>
          <div style={{ fontWeight: 700 }}>{gap.occ}×</div>
          {gap.due ? <span className="wf-due">Due</span> : <span className="wf-muted">{gap.dueIn}</span>}
        </span>
      </button>
      {children}
    </div>
  );
}

export function GapDetailBody({ gap, onDrill, board = true }: { gap: Gap; onDrill: () => void; board?: boolean }) {
  return (
    <div className="wf-col">
      {board && <Board label="Board at gap position" />}
      <div className="wf-mono">{gap.line} …</div>
      <button className="wf-btn primary" onClick={onDrill}>Drill this gap</button>
      <div className="wf-row">
        <Box label="You played" className="wf-grow"><span className="wf-mono">{gap.played}</span></Box>
        <Box label="Book moves" className="wf-grow"><span className="wf-mono">{gap.book}</span></Box>
      </div>
      <Box label="Occurrences (games)"><div className="wf-muted">2026-12-03 · rapid · win<br />2026-11-28 · blitz · loss</div></Box>
      <div className="wf-muted">0/2 since last miss · Open · Studies: {gap.name}</div>
    </div>
  );
}

export function MissRateHeadline({ onOpen, open }: { onOpen?: () => void; open?: boolean }) {
  return (
    <button className="wf-gap" style={{ alignItems: "center" }} onClick={onOpen}>
      <span className="wf-grow">
        <span className="wf-label" style={{ display: "block", marginBottom: 0 }}>Miss Rate</span>
        <b>24%</b> <span className="wf-spark" /> <span className="wf-muted">↓ from 29% · 76 games</span>
      </span>
      <span className="wf-muted">{open ? "Close" : "Progress panel ›"}</span>
    </button>
  );
}

export function TotalsLine() {
  return <div className="wf-muted">6 Open · 1 Closed · opponent left book 11 · book completed 10</div>;
}

export function ProgressBody({ onClose }: { onClose?: () => void }) {
  return (
    <div className="wf-col">
      <div className="wf-row" style={{ alignItems: "center" }}>
        <div className="wf-h2 wf-grow">Progress panel · last 12 months</div>
        {onClose && <button className="wf-btn" onClick={onClose}>Close</button>}
      </div>
      <Chart label="Monthly Miss Rate" />
      <Chart label="Miss Depth by month (2nd…10th+)" />
    </div>
  );
}

export function DueHero({ onPractise, compact }: { onPractise: () => void; compact?: boolean }) {
  return (
    <Box className="fill" style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
      <div className="wf-grow">
        <div className={compact ? "wf-h1" : "wf-big"}>{DUE.length} Due</div>
        <div className="wf-muted">Recall Gaps to drill now · next one Due in 2 days</div>
      </div>
      <button className="wf-btn primary big" onClick={onPractise}>Practise</button>
    </Box>
  );
}

export function DistributionBody({ phone }: { phone?: boolean }) {
  return (
    <div className={phone ? "wf-col" : "wf-row"}>
      <Box label="Opening Distribution filters" style={phone ? undefined : { width: 240 }}>
        <div className="wf-col">
          <div className="wf-row" style={{ flexWrap: "wrap", gap: 4 }}>
            <span className="wf-chip">Bullet</span><span className="wf-chip on">Blitz</span><span className="wf-chip on">Rapid</span><span className="wf-chip">Daily</span>
          </div>
          <div className="wf-row" style={{ gap: 4 }}><span className="wf-chip on">Both</span><span className="wf-chip">White</span><span className="wf-chip">Black</span></div>
          <span className="wf-chip" style={{ alignSelf: "start" }}>Nov 2026 → Dec 2026</span>
          <span className="wf-chip on" style={{ alignSelf: "start" }}>Rated only</span>
        </div>
      </Box>
      <div className="wf-col wf-grow">
        <Box label="Most played (Chess.com opening label)"><Chart label="Bar chart" /></Box>
        <Box label="Score by opening"><Chart label="Results chart" /></Box>
      </div>
    </div>
  );
}

export function NotRepertoireBody() {
  return (
    <Box label="Studies: not repertoire">
      <div className="wf-col" style={{ gap: 6 }}>
        <div className="wf-muted">Every study you own is part of your Repertoire. Mark scratch studies "not repertoire".</div>
        {["Italian Game Giuoco Piano", "London System", "Caro Kann Defense", "Sicilian Defense Najdorf", "Endgame scratchpad"].map((s, i) => (
          <div key={s} className="wf-row" style={{ justifyContent: "space-between" }}>
            <span>{s}</span><span className={`wf-chip ${i === 4 ? "on" : ""}`}>Not repertoire</span>
          </div>
        ))}
      </div>
    </Box>
  );
}

export function AccountBody() {
  return (
    <Box label="Accounts and Sync">
      <div className="wf-col" style={{ gap: 8 }}>
        <div className="wf-row" style={{ justifyContent: "space-between" }}><span>Lichess: <b>sample</b></span><button className="wf-btn">Sign out</button></div>
        <div className="wf-row" style={{ justifyContent: "space-between" }}><span>Linked Chess.com account: <b>samplepawn</b></span><button className="wf-btn">Change</button></div>
        <div className="wf-row" style={{ justifyContent: "space-between" }}><span className="wf-muted">412 games · last Sync 5 min ago</span><button className="wf-btn">Sync now</button></div>
      </div>
    </Box>
  );
}

// ---------- practice (contents only; layout is each variant's) ----------

export type Practice = ReturnType<typeof usePractice>;

export function usePractice(queue: Gap[] = DUE) {
  const [state, setState] = useState<null | { idx: number; results: boolean[]; answered: null | boolean; done: boolean }>(null);
  return {
    active: state !== null && !state.done,
    done: state?.done ?? false,
    gap: state ? queue[Math.min(state.idx, queue.length - 1)] : null,
    idx: state?.idx ?? 0,
    total: queue.length,
    results: state?.results ?? [],
    answered: state?.answered ?? null,
    start: () => setState({ idx: 0, results: [], answered: null, done: false }),
    answer: (pass: boolean) => setState((s) => s && { ...s, answered: pass, results: [...s.results, pass] }),
    next: () => setState((s) => s && (s.idx + 1 >= queue.length ? { ...s, done: true } : { ...s, idx: s.idx + 1, answered: null })),
    stop: () => setState((s) => s && { ...s, done: true }),
    close: () => setState(null),
  };
}

export function StatusStrip({ p }: { p: Practice }) {
  if (!p.gap) return null;
  return (
    <div className="wf-strip">
      {p.answered === null && <>Move 6 of 6 · Play a Book move for {p.gap.color}</>}
      {p.answered === true && <>✓ Book move · Due again in 1 day</>}
      {p.answered === false && <>✗ Not a Book move · Book: {p.gap.book}</>}
    </div>
  );
}

export function ResultChips({ p }: { p: Practice }) {
  return (
    <div className="wf-row" style={{ gap: 4, alignItems: "center" }}>
      <span className="wf-muted">{Math.min(p.idx + 1, p.total)} / {p.total}</span>
      {Array.from({ length: p.total }, (_, i) => (
        <span key={i} className="wf-chip" style={{ padding: "0 6px", background: p.results[i] === undefined ? undefined : p.results[i] ? "#cfe8cf" : "#f3c6c6" }}>
          {p.results[i] === undefined ? (i === p.idx ? "•" : " ") : p.results[i] ? "✓" : "✗"}
        </span>
      ))}
    </div>
  );
}

export function DrillControls({ p }: { p: Practice }) {
  return p.answered === null ? (
    <>
      <button className="wf-btn" onClick={() => p.answer(true)}>(sim) play Book move</button>
      <button className="wf-btn" onClick={() => p.answer(false)}>(sim) play wrong move</button>
    </>
  ) : (
    <button className="wf-btn primary" onClick={p.next}>Next gap</button>
  );
}

export function SummaryBody({ p, onBack }: { p: Practice; onBack: () => void }) {
  const passed = p.results.filter(Boolean).length;
  const failed = p.results.length - passed;
  return (
    <div className="wf-col" style={{ alignItems: "start" }}>
      <div className="wf-h1">Practice session done</div>
      <div><b>{passed}</b> passed · <b>{failed}</b> failed (Due again now)</div>
      <div className="wf-muted">Next gap Due in 1 day</div>
      <button className="wf-btn primary big" onClick={() => { p.close(); onBack(); }}>Back to Recall view</button>
    </div>
  );
}
