// PROTOTYPE: "First-run and empty states" (#142), map "Redesign the site" (#136). Never merged.
// Pieces every variant may use: the approved shell parts (#138 D, #140 C) in the approved look (#141 C).
// The variants differ in WHERE each state lives and what its one action is; these are just the bricks.
import type { ReactNode } from "react";
import { GAPS, STUDIES, StaticBoard, Spark, type VGap } from "../visual/pieces";
import { THEMES } from "../visual/themes";

export const THEME = THEMES.find((t) => t.key === "C")!;

export type StateKey = "signedOut" | "noChesscom" | "firstSync" | "partial" | "noGaps" | "nothingDue" | "noStudies" | "syncAfter";
export const STATES: { key: StateKey; label: string }[] = [
  { key: "signedOut", label: "Signed out" },
  { key: "noChesscom", label: "No Chess.com" },
  { key: "firstSync", label: "First Sync" },
  { key: "partial", label: "Partial Sync" },
  { key: "noGaps", label: "No gaps" },
  { key: "nothingDue", label: "Nothing Due" },
  { key: "noStudies", label: "No Studies" },
  { key: "syncAfter", label: "Sync after practice" },
];

// Sub-cases some states have: noGaps (All Studies | one Study), noStudies (none owned | all marked),
// syncAfter (results page | back on the Recall view)
export type Sub = 0 | 1;
export const SUBS: Partial<Record<StateKey, [string, string]>> = {
  noGaps: ["All Studies", "One Study"],
  noStudies: ["None owned", "All marked"],
  syncAfter: ["Results page", "Back on Recall view"],
};

export type VariantProps = { state: StateKey; sub: Sub; setSub: (s: Sub) => void; go: (s: StateKey) => void };

export const SYNC_PROGRESS = { months: 14, of: 36, games: 412, month: "2025-10" };

// ---------- desktop shell parts ----------

export function Logo() {
  return <div className="vd-logo"><span className="vd-logo-mark">♞</span> Opening Analyzer</div>;
}

export function Side({ studies, foot, active = "All Studies", dim }: { studies: ReactNode | "list" | "counts"; foot: ReactNode; active?: string; dim?: boolean }) {
  return (
    <aside className={`vd-side ${dim ? "es-dim" : ""}`}>
      <Logo />
      <nav className="vd-nav">
        <a className="on">Recall</a>
        <div className="vd-studies">
          {studies === "list" || studies === "counts" ? (
            <>
              <a className={active === "All Studies" ? "on" : ""}><span>All Studies</span>{studies === "counts" && <span className="vd-count">6</span>}</a>
              {(["White", "Black"] as const).map((c) => (
                <div key={c}>
                  <div className="vd-eyebrow">{c}</div>
                  {STUDIES.filter((s) => s.color === c).map((s) => (
                    <a key={s.name} className={active === s.name ? "on" : ""}><span>{s.name}</span>{studies === "counts" && s.due > 0 && <span className="vd-count">{s.due}</span>}</a>
                  ))}
                </div>
              ))}
            </>
          ) : (
            studies
          )}
        </div>
        <a>Opening Distribution</a>
        <a>Settings</a>
      </nav>
      <div className="vd-account">{foot}</div>
    </aside>
  );
}

export function FootUser({ line }: { line: ReactNode }) {
  return (
    <>
      <div className="vd-avatar">S</div>
      <div className="vd-grow">
        <div className="vd-strong">samplepawn</div>
        <div className="vd-muted">{line}</div>
      </div>
    </>
  );
}

export function Metric({ rate = "24%", games = "76 games", trend = true }: { rate?: string; games?: string; trend?: boolean }) {
  return (
    <div className="vd-metric">
      Miss Rate <b className="vd-num">{rate}</b> {trend && <Spark theme={THEME} />} {trend && <span className="vd-good">↓ from 29%</span>} <span className="vd-muted">· {games}</span>
    </div>
  );
}

export function NothingDue({ center }: { center?: boolean }) {
  return <div className={`vd-nothing ${center ? "center" : ""}`}><b>✓ Nothing Due</b><div className="vd-muted">Next gap Due in 2 days</div></div>;
}

export function Chips() {
  return (
    <div className="vd-chips">
      <span className="vd-chip on">Blitz · Rapid ▾</span>
      <span className="vd-chip">Last 3 months ▾</span>
      <span className="vd-chip on">Rated only</span>
    </div>
  );
}

export function Tabs({ count }: { count?: number | string }) {
  return (
    <div className="vd-tabs">
      <button className="on">Recall Gaps {count !== undefined && <span className="vd-count">{count}</span>}</button>
      <button>Progress</button>
    </div>
  );
}

export function gapsFor(mode: "due" | "none" | "tagged") {
  if (mode === "none") return GAPS.map((g) => (g.tag === "Closed" ? g : { ...g, due: false, dueIn: g.n % 2 ? "Due in 2 days" : "Due in 6 days", tag: undefined }));
  if (mode === "tagged") return GAPS;
  return GAPS.map((g) => ({ ...g, tag: g.tag === "Closed" ? g.tag : undefined }));
}

export function GapRows({ gaps, ghost }: { gaps: VGap[]; ghost?: boolean }) {
  return (
    <div className={`vd-list ${ghost ? "es-ghost" : ""}`}>
      {gaps.map((g) => (
        <div key={g.n} className={`vd-gap ${g.tag === "Closed" ? "closed" : ""}`}>
          <div className="vd-gap-row">
            <span className="vd-gap-n">{g.n}</span>
            <span className="vd-gap-main">
              <span className="vd-gap-name">{g.name} {g.tag && <span className={`vd-tag vd-tag-${g.tag.toLowerCase()}`}>{g.tag}</span>}</span>
              <span className="vd-line">{g.line}</span>
            </span>
            <span className="vd-gap-occ"><b className="vd-num">{g.occ}×</b></span>
            <span className="vd-gap-status">{g.due ? <span className="vd-due">Due</span> : <span className="vd-muted">{g.dueIn}</span>}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function Skeleton({ n = 5 }: { n?: number }) {
  return (
    <div className="vd-list">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="vd-gap es-skel"><div className="vd-gap-row"><span className="vd-gap-n" /><span className="vd-gap-main"><span className="es-bar" style={{ width: `${40 + ((i * 17) % 35)}%` }} /><span className="es-bar thin" style={{ width: `${55 + ((i * 23) % 30)}%` }} /></span></div></div>
      ))}
    </div>
  );
}

export function Progress({ pct, label }: { pct: number; label: ReactNode }) {
  return (
    <div className="es-progress">
      <div className="es-progress-track"><div className="es-progress-fill" style={{ width: `${pct}%` }} /></div>
      <div className="vd-muted">{label}</div>
    </div>
  );
}

export const SYNC_LABEL = `Fetching Chess.com games · ${SYNC_PROGRESS.month} · month ${SYNC_PROGRESS.months} of ${SYNC_PROGRESS.of} · ${SYNC_PROGRESS.games} games so far`;
export const SYNC_PCT = Math.round((SYNC_PROGRESS.months / SYNC_PROGRESS.of) * 100);

// The totals a "no Recall Gaps" state can still show: Deviations that aren't player errors
export function Totals({ games = 76, opp = 31, done = 45 }: { games?: number; opp?: number; done?: number }) {
  return (
    <div className="es-totals">
      <div><b className="vd-num">{games}</b><span className="vd-muted">games analysed</span></div>
      <div><b className="vd-num vd-good">0</b><span className="vd-muted">player errors</span></div>
      <div><b className="vd-num">{opp}</b><span className="vd-muted">opponent left book</span></div>
      <div><b className="vd-num">{done}</b><span className="vd-muted">book completed</span></div>
    </div>
  );
}

export function Results({ extra, back }: { extra?: ReactNode; back?: ReactNode }) {
  const rows = GAPS.filter((g) => g.due).slice(0, 4);
  const res = [true, false, true, true];
  return (
    <div className="vd-focus">
      <div className="vd-focusbar"><span className="vd-strong">Practice session done</span></div>
      <div className="vd-results">
        <div className="vd-eyebrow">Results</div>
        <h1 className="vd-h1 xl">3 of 4 passed</h1>
        <div className="vd-reslist">
          {rows.map((q, i) => (
            <div key={q.n} className={`vd-res ${res[i] ? "pass" : "fail"}`}>
              <span className="vd-qmark">{res[i] ? "✓" : "✗"}</span>
              <span className="vd-grow"><span className="vd-strong">{q.name}</span><br /><span className="vd-line">{q.line}</span></span>
              <span className="vd-muted">{res[i] ? "Due again in 1 day" : "Due again now"}</span>
            </div>
          ))}
        </div>
        {extra}
        <div>{back ?? <button className="vd-btn primary big">Back to Recall view</button>}</div>
      </div>
    </div>
  );
}

export const SINCE = "Since last Sync: 3 new games · 1 new gap · 1 reopened";

export function Banner({ children, tone, action }: { children: ReactNode; tone?: "warn"; action?: ReactNode }) {
  return (
    <div className={`vd-banner ${tone === "warn" ? "es-warn" : ""}`}>
      <span>{children}</span>
      {action ?? <button className="vd-link">Dismiss</button>}
    </div>
  );
}

export function HeroBoard({ width = 300 }: { width?: number }) {
  return <StaticBoard theme={THEME} gap={GAPS[0]!} width={width} />;
}

// ---------- phone shell parts ----------

export function PhTop({ right }: { right?: ReactNode }) {
  return <div className="vd-ph-top"><span className="vd-logo-mark">♞</span><span className="vd-grow" />{right ?? <span className="vd-chip">⟳ 5 min ago</span>}</div>;
}

export function PhTabbar() {
  return <div className="vd-ph-tabbar"><button className="on">Recall</button><button>Distribution</button><button>Settings</button></div>;
}

export function PhRows({ gaps, ghost }: { gaps: VGap[]; ghost?: boolean }) {
  return (
    <div className={`vd-list ph ${ghost ? "es-ghost" : ""}`}>
      {gaps.map((g) => (
        <div key={g.n} className={`vd-gap ${g.tag === "Closed" ? "closed" : ""}`}>
          <div className="vd-gap-row">
            <span className="vd-gap-main">
              <span className="vd-gap-name">{g.name} {g.tag && <span className={`vd-tag vd-tag-${g.tag.toLowerCase()}`}>{g.tag}</span>}</span>
              <span className="vd-line cut">{g.line}</span>
            </span>
            <span className="vd-gap-side"><b className="vd-num">{g.occ}×</b>{g.due ? <span className="vd-due">Due</span> : <span className="vd-muted">{g.dueIn}</span>}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function PhTabs() {
  return (
    <div className="vd-tabs" style={{ margin: "0 12px" }}>
      <button className="on">Recall Gaps</button>
      <button>Progress</button>
    </div>
  );
}

export function PhDock({ study = "All Studies ▾", children }: { study?: string; children: ReactNode }) {
  return (
    <div className="vd-ph-dock col">
      <div className="vd-row">
        <button className="vd-btn grow left">{study}</button>
        <button className="vd-btn">Filters · 3</button>
      </div>
      {children}
    </div>
  );
}

export function PhResults({ extra, back }: { extra?: ReactNode; back?: ReactNode }) {
  const rows = GAPS.filter((g) => g.due).slice(0, 4);
  const res = [true, false, true, true];
  return (
    <div className="vd-ph">
      <div className="vd-ph-scroll" style={{ padding: 16 }}>
        <div className="vd-eyebrow">Session done</div>
        <h1 className="vd-h1 xl">3 of 4 passed</h1>
        <div className="vd-reslist">
          {rows.map((q, i) => (
            <div key={q.n} className={`vd-res ${res[i] ? "pass" : "fail"}`}>
              <span className="vd-qmark">{res[i] ? "✓" : "✗"}</span>
              <span className="vd-grow"><span className="vd-strong">{q.name}</span><br /><span className="vd-muted">{res[i] ? "Due again in 1 day" : "Due again now"}</span></span>
            </div>
          ))}
        </div>
        {extra}
      </div>
      <div className="vd-ph-dock">{back ?? <button className="vd-btn primary big full">Back to Recall view</button>}</div>
    </div>
  );
}
