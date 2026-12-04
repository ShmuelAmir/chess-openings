// PROTOTYPE: "Mid-width layout, 900–1200px" (#147), map "Redesign the site" (#136).
// Three answers for the band between the 900px phone breakpoint and full desktop, on /prototype/midwidth:
//   ?variant=A|B|C   ?width=900|1024|1200|1440   ?page=recall|progress|session|results|openings|settings
// Every page renders inside a frame of the chosen width; container queries (midwidth.css) do the reflow,
// so the bar can flip widths without resizing the window. 1440 is the approved desktop, for reference.
// The look is #141 C; Recall screens reuse the visual prototype, the other two panes reuse #144 (live sample data).
// Throwaway: lives on the prototype/mid-width branch, never merged.
import { useEffect, useState } from "react";
import { THEMES } from "../visual/themes";
import { Desktop, useSession, type Screen } from "../visual/screens";
import { GAPS, STUDIES } from "../visual/pieces";
import { useDistribution, useSettings, lastSynced, type Settings } from "../distset/shared";
import { DistA } from "../distset/Distribution";
import { SetD } from "../distset/Settings";
import { useUser } from "../../user/UserContext";
import "../structure/prototype.css";
import "../visual/visual.css";
import "../distset/distset.css";
import "./midwidth.css";

type Variant = "A" | "B" | "C";
type Page = Screen | "openings" | "settings";
const VARIANTS: Variant[] = ["A", "B", "C"];
const WIDTHS = [900, 1024, 1200, 1440];
const PAGES: Page[] = ["recall", "progress", "session", "results", "openings", "settings"];
const theme = THEMES.find((t) => t.key === "C")!;
const DUE = GAPS.filter((g) => g.due).length;

const NOTES: Record<Variant, { name: string; notes: string[] }> = {
  A: {
    name: "Icon rail",
    notes: [
      "Below 1100px the sidebar becomes a 72px rail: icons for Recall (Due badge), Opening Distribution, Settings; Sync and avatar at the foot.",
      "The Studies list moves into a flyout from the Recall icon (click it while on Recall).",
      "Recall view: unchanged apart from the narrower pane. Progress keeps two panels.",
      "Practice: the queue column becomes a row of chips above the board; the board grows.",
      "Opening Distribution: four tiles and the 2×2 grid down to 1000px; below that, 2×2 tiles and one chart per row.",
      "Settings: the grid down to 1000px; below that, Accounts | Sync side by side on top, Studies full width under them.",
    ],
  },
  B: {
    name: "Keep the sidebar",
    notes: [
      "The full 248px sidebar stays at every width ≥ 900px: the Studies list never hides.",
      "The pane pays instead: tighter padding, the Practise button wraps under the title when it must.",
      "Progress: one panel per row below 1100px.",
      "Practice (no sidebar there): the queue column shrinks to a 52px strip of numbered marks (✓ / ✗ under each); the current gap's name stays above the verdict.",
      "Opening Distribution: 2×2 tiles and one chart per row for the whole band.",
      "Settings: one column (Studies, then Accounts, then Sync), max 720px.",
    ],
  },
  C: {
    name: "Top bar",
    notes: [
      "Below 1100px the sidebar becomes a top bar: logo, Recall · Opening Distribution · Settings as pills, Sync and avatar on the right.",
      "The Studies list becomes the Recall title: “All Studies ▾” opens a menu with Due counts.",
      "The pane gets the full width, so the desktop layouts survive almost unchanged.",
      "Practice: two columns, board left; the queue moves under the verdict in the right column.",
      "Opening Distribution: four tiles and the 2×2 grid down to 900px.",
      "Settings: the desktop grid down to 900px.",
    ],
  },
};

function read() {
  const sp = new URLSearchParams(window.location.search);
  const v = sp.get("variant") as Variant;
  const w = Number(sp.get("width"));
  const p = sp.get("page") as Page;
  return { v: VARIANTS.includes(v) ? v : "A", w: WIDTHS.includes(w) ? w : 1024, page: PAGES.includes(p) ? p : "recall" };
}

// ---------- shells ----------

type Go = (p: Page) => void;
const isRecall = (p: Page) => p === "recall" || p === "progress";

function FullSide({ page, go, s }: { page: Page; go: Go; s: Settings }) {
  const { state } = useUser();
  const name = state.status === "linked" ? state.lichessUser.username : "…";
  return (
    <aside className="vd-side mw-full">
      <div className="vd-logo"><span className="vd-logo-mark">♞</span> Opening Analyzer</div>
      <nav className="vd-nav">
        <a className={isRecall(page) ? "on ds-on" : ""} onClick={() => go("recall")}>Recall</a>
        <div className="vd-studies">
          <a className={isRecall(page) ? "on" : ""}><span>All Studies</span><span className="vd-count">{DUE}</span></a>
          {STUDIES.map((st) => <a key={st.name}><span>{st.name}</span>{st.due > 0 && <span className="vd-count">{st.due}</span>}</a>)}
        </div>
        <a className={page === "openings" ? "on ds-on" : ""} onClick={() => go("openings")}>Opening Distribution</a>
        <a className={page === "settings" ? "on ds-on" : ""} onClick={() => go("settings")}>Settings</a>
      </nav>
      <div className="vd-account">
        <div className="vd-avatar">{name.charAt(0).toUpperCase()}</div>
        <div className="vd-grow">
          <div className="vd-strong">{name}</div>
          <div className="vd-muted">{s.sync.syncing ? "Syncing…" : `Synced ${lastSynced(s.sync)}`}</div>
        </div>
        <button className="vd-btn" style={{ padding: "4px 10px" }} onClick={s.sync.startSync} disabled={s.sync.syncing}>⟳</button>
      </div>
    </aside>
  );
}

function Rail({ page, go, s }: { page: Page; go: Go; s: Settings }) {
  const [fly, setFly] = useState(false);
  const { state } = useUser();
  const name = state.status === "linked" ? state.lichessUser.username : "…";
  return (
    <aside className="mw-rail">
      <span className="vd-logo-mark">♞</span>
      <button className={`mw-rail-btn ${isRecall(page) ? "on" : ""}`} title="Recall" onClick={() => (isRecall(page) ? setFly(!fly) : go("recall"))}>
        <span className="mw-ico">◎</span><span className="mw-rail-label">Recall</span>
        <span className="vd-count mw-badge">{DUE}</span>
      </button>
      <button className={`mw-rail-btn ${page === "openings" ? "on" : ""}`} title="Opening Distribution" onClick={() => go("openings")}>
        <span className="mw-ico">▦</span><span className="mw-rail-label">Openings</span>
      </button>
      <button className={`mw-rail-btn ${page === "settings" ? "on" : ""}`} title="Settings" onClick={() => go("settings")}>
        <span className="mw-ico">⚙</span><span className="mw-rail-label">Settings</span>
      </button>
      <span className="vd-grow" />
      <button className="mw-rail-btn" title={s.sync.syncing ? "Syncing…" : `Synced ${lastSynced(s.sync)} · Sync now`} onClick={s.sync.startSync}>
        <span className="mw-ico">⟳</span><span className="mw-rail-label">{s.sync.syncing ? "…" : "Sync"}</span>
      </button>
      <div className="vd-avatar" title={name}>{name.charAt(0).toUpperCase()}</div>
      {fly && (
        <div className="mw-fly">
          <div className="vd-eyebrow">Studies</div>
          <nav className="vd-studies" style={{ padding: 0 }}>
            <a className="on" onClick={() => setFly(false)}><span>All Studies</span><span className="vd-count">{DUE}</span></a>
            {STUDIES.map((st) => <a key={st.name} onClick={() => setFly(false)}><span>{st.name}</span>{st.due > 0 && <span className="vd-count">{st.due}</span>}</a>)}
          </nav>
        </div>
      )}
    </aside>
  );
}

function TopBar({ page, go, s }: { page: Page; go: Go; s: Settings }) {
  const { state } = useUser();
  const name = state.status === "linked" ? state.lichessUser.username : "…";
  return (
    <header className="mw-top">
      <span className="vd-logo-mark">♞</span>
      <nav className="mw-top-nav">
        <button className={isRecall(page) ? "on" : ""} onClick={() => go("recall")}>Recall <span className="vd-count">{DUE}</span></button>
        <button className={page === "openings" ? "on" : ""} onClick={() => go("openings")}>Opening Distribution</button>
        <button className={page === "settings" ? "on" : ""} onClick={() => go("settings")}>Settings</button>
      </nav>
      <span className="vd-grow" />
      <span className="vd-muted">{s.sync.syncing ? "Syncing…" : `Synced ${lastSynced(s.sync)}`}</span>
      <button className="vd-btn" style={{ padding: "4px 10px" }} onClick={s.sync.startSync} disabled={s.sync.syncing}>⟳</button>
      <div className="vd-avatar">{name.charAt(0).toUpperCase()}</div>
    </header>
  );
}

function Shell({ v, page, go, s }: { v: Variant; page: Page; go: Go; s: Settings }) {
  return (
    <>
      <FullSide page={page} go={go} s={s} />
      {v === "A" && <Rail page={page} go={go} s={s} />}
      {v === "C" && <TopBar page={page} go={go} s={s} />}
    </>
  );
}

/** C's Recall title below 1100px: the Studies list as a menu on the title. */
function StudyTitle() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <h1 className="vd-h1 mw-title-full">All Studies</h1>
      <div className="mw-title-compact">
        <button className="vd-h1 mw-switch" onClick={() => setOpen(!open)}>All Studies <span className="mw-caret">▾</span></button>
        {open && (
          <div className="mw-menu">
            <nav className="vd-studies" style={{ padding: 0 }}>
              <a className="on" onClick={() => setOpen(false)}><span>All Studies</span><span className="vd-count">{DUE}</span></a>
              {(["White", "Black"] as const).map((c) => (
                <div key={c}>
                  <div className="vd-eyebrow">{c}</div>
                  {STUDIES.filter((st) => st.color === c).map((st) => <a key={st.name} onClick={() => setOpen(false)}><span>{st.name}</span>{st.due > 0 && <span className="vd-count">{st.due}</span>}</a>)}
                </div>
              ))}
            </nav>
          </div>
        )}
      </div>
    </>
  );
}

// ---------- the stage ----------

function Stage({ v, page, go }: { v: Variant; page: Page; go: Go }) {
  const ses = useSession(false);
  const dist = useDistribution();
  const s = useSettings();
  const nav = { screen: (isRecall(page) || page === "session" || page === "results" ? page : "recall") as Screen, go: (sc: Screen) => go(sc), noneDue: false };

  if (page === "openings" || page === "settings") {
    return (
      <div className="vd-app">
        <Shell v={v} page={page} go={go} s={s} />
        <main className="ds-main">{page === "openings" ? <DistA dist={dist} phone={false} /> : <SetD s={s} phone={false} />}</main>
      </div>
    );
  }
  return <Desktop theme={theme} nav={nav} ses={ses} side={<Shell v={v} page={page} go={go} s={s} />} title={v === "C" ? <StudyTitle /> : undefined} />;
}

export default function MidWidthPrototype() {
  const [st, setSt] = useState(read);
  const [notes, setNotes] = useState(new URLSearchParams(window.location.search).get("notes") !== "off");
  const { state } = useUser();

  const go = (next: Partial<typeof st>) => {
    const s = { ...st, ...next };
    window.history.replaceState(null, "", `?${new URLSearchParams({ variant: s.v, width: String(s.w), page: s.page })}`);
    setSt(s);
  };
  const step = (d: number) => go({ v: VARIANTS[(VARIANTS.indexOf(st.v) + d + VARIANTS.length) % VARIANTS.length]! });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const n = NOTES[st.v];
  return (
    <div className="wf mw-stage">
      <div className="mw-ruler">{st.w}px{st.w >= 1100 ? " · full desktop layout" : ` · ${n.name}`}</div>
      <div className="mw-frame" style={{ width: st.w }}>
        <div className={`vd vd-C mw mw-${st.v}`}>
          {state.status === "linked" ? <Stage key={st.v} v={st.v} page={st.page} go={(page) => go({ page })} /> : <div className="ds-loading">Loading the sample account…</div>}
        </div>
      </div>
      {notes && (
        <dl className="wf-answers" style={{ top: 16, bottom: "auto", width: 340, maxHeight: "calc(100vh - 110px)", overflow: "auto" }}>
          <div style={{ fontWeight: 800 }}>{st.v}: {n.name}</div>
          {n.notes.map((t) => <dd key={t} style={{ margin: "6px 0" }}>• {t}</dd>)}
          <dd className="ds-note-foot">The shell switches at 1100px in every variant; 1200 and 1440 show the approved desktop. Drag the browser narrower than the frame and it scrolls sideways.</dd>
        </dl>
      )}
      {import.meta.env.MODE !== "production" && (
        <div className="wf-switcher" style={{ flexWrap: "wrap", justifyContent: "center", maxWidth: 1000 }}>
          <button onClick={() => step(-1)}>←</button>
          <span>{st.v} ({n.name})</span>
          <button onClick={() => step(1)}>→</button>
          <span style={{ opacity: 0.6 }}>|</span>
          {WIDTHS.map((w) => <button key={w} className={st.w === w ? "on" : ""} onClick={() => go({ w })}>{w}</button>)}
          <span style={{ opacity: 0.6 }}>|</span>
          {PAGES.map((p) => <button key={p} className={st.page === p ? "on" : ""} onClick={() => go({ page: p })}>{p}</button>)}
          <button className={notes ? "on" : ""} onClick={() => setNotes(!notes)}>Notes</button>
        </div>
      )}
    </div>
  );
}
