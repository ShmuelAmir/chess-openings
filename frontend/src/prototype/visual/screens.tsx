// PROTOTYPE (#141). The approved screens, marked up once with vd-* classes; each direction styles them
// in visual.css. Desktop: #138 D (sidebar, scoped header, tabs) and #139 D (queue column, no retry,
// results page). Phone: #140 C ("Thumb dock").
import { useState, type ReactNode } from "react";
import { DrillBoard, GAPS, gapFen, MissDepthChart, MissRateChart, Spark, StaticBoard, STUDIES, type VGap, type Verdict } from "./pieces";
import type { Theme } from "./themes";

export type Screen = "recall" | "progress" | "session" | "results";
type Nav = { screen: Screen; go: (s: Screen) => void; noneDue: boolean };
// PROTOTYPE (#148): swaps in a gap-detail variant
export type DetailRenderer = (a: { theme: Theme; g: VGap; onDrill: () => void; phone: boolean }) => ReactNode;

function useGaps(noneDue: boolean) {
  const gaps = noneDue ? GAPS.map((g) => (g.tag === "Closed" ? g : { ...g, due: false, dueIn: g.n % 2 ? "Due in 2 days" : "Due in 6 days" })) : GAPS;
  return { gaps, due: gaps.filter((g) => g.due) };
}

// ---------- session state, shared by desktop and phone ----------

export function useSession(noneDue: boolean) {
  const { due } = useGaps(noneDue);
  const queue = due.length ? due : GAPS.slice(0, 3);
  const [idx, setIdx] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const [verdict, setVerdict] = useState<Verdict>(null);
  return {
    queue,
    idx,
    results,
    verdict,
    gap: queue[idx]!,
    move: (v: Verdict) => {
      setVerdict(v);
      if (v) setResults((r) => [...r, v.pass]);
    },
    next: () => {
      setVerdict(null);
      setIdx((i) => Math.min(i + 1, queue.length - 1));
    },
    last: idx + 1 >= queue.length,
    reset: () => {
      setIdx(0);
      setResults([]);
      setVerdict(null);
    },
  };
}
type Ses = ReturnType<typeof useSession>;

function Tag({ g }: { g: VGap }) {
  return g.tag ? <span className={`vd-tag vd-tag-${g.tag.toLowerCase()}`}>{g.tag}</span> : null;
}

function Status({ g }: { g: VGap }) {
  return g.due ? <span className="vd-due">Due</span> : <span className="vd-muted">{g.dueIn}</span>;
}

function Line({ text, cut }: { text: string; cut?: boolean }) {
  return <span className={`vd-line ${cut ? "cut" : ""}`}>{text}</span>;
}

function Verdict({ ses }: { ses: Ses }) {
  const g = ses.gap;
  const v = ses.verdict;
  if (!v) return <div className="vd-strip">Play a Book move for {g.color === "white" ? "White" : "Black"} <span className="vd-muted">· move {gapFen(g).split(" ")[5]}</span></div>;
  if (v.pass) return <div className="vd-strip pass"><b>✓ Book move</b> <span>· Due again in 1 day</span></div>;
  return (
    <div className="vd-strip fail">
      <b>✗ Not a Book move</b>
      <div>You played <span className="vd-mono">{v.played}</span> · Book: <span className="vd-mono">{g.book.join(" / ")}</span></div>
      <div className="vd-muted-on">Fail recorded · Due again now</div>
    </div>
  );
}

// ---------- desktop ----------

function Sidebar({ dueCount }: { dueCount: number }) {
  return (
    <aside className="vd-side">
      <div className="vd-logo"><span className="vd-logo-mark">♞</span> Opening Analyzer</div>
      <nav className="vd-nav">
        <a className="on">Recall</a>
        <div className="vd-studies">
          <a className="on"><span>All Studies</span>{dueCount > 0 && <span className="vd-count">{dueCount}</span>}</a>
          {(["White", "Black"] as const).map((c) => (
            <div key={c}>
              <div className="vd-eyebrow">{c}</div>
              {STUDIES.filter((s) => s.color === c).map((s) => (
                <a key={s.name}><span>{s.name}</span>{dueCount > 0 && <span className="vd-count">{s.due}</span>}</a>
              ))}
            </div>
          ))}
        </div>
        <a>Opening Distribution</a>
        <a>Settings</a>
      </nav>
      <div className="vd-account">
        <div className="vd-avatar">S</div>
        <div>
          <div className="vd-strong">samplepawn</div>
          <div className="vd-muted">Synced 5 min ago · <a className="vd-link">Sync</a></div>
        </div>
      </div>
    </aside>
  );
}

function Header({ theme, due, nav, ses, title }: { theme: Theme; due: VGap[]; nav: Nav; ses: Ses; title?: ReactNode }) {
  return (
    <>
      <header className="vd-head">
        <div>
          {title ?? <h1 className="vd-h1">All Studies</h1>}
          <div className="vd-metric">
            Miss Rate <b className="vd-num">24%</b> <Spark theme={theme} /> <span className="vd-good">↓ from 29%</span> <span className="vd-muted">· 76 games</span>
          </div>
        </div>
        {due.length > 0 ? (
          <button className="vd-btn primary big" onClick={() => { ses.reset(); nav.go("session"); }}>Practise {due.length} Due</button>
        ) : (
          <div className="vd-nothing"><b>✓ Nothing Due</b><div className="vd-muted">Next gap Due in 2 days</div></div>
        )}
      </header>
      <div className="vd-chips">
        <span className="vd-chip on">Blitz · Rapid ▾</span>
        <span className="vd-chip">Last 3 months ▾</span>
        <span className="vd-chip on">Rated only</span>
      </div>
    </>
  );
}

function GapRow({ theme, g, open, onToggle, onDrill, detail }: { theme: Theme; g: VGap; open: boolean; onToggle: () => void; onDrill: () => void; detail?: DetailRenderer }) {
  return (
    <div className={`vd-gap ${open ? "open" : ""} ${g.tag === "Closed" ? "closed" : ""}`}>
      <button className="vd-gap-row" onClick={onToggle}>
        <span className="vd-gap-n">{g.n}</span>
        <span className="vd-gap-main">
          <span className="vd-gap-name">{g.name} <Tag g={g} /></span>
          <Line text={g.line} />
        </span>
        <span className="vd-gap-played vd-mono">{g.played}</span>
        <span className="vd-gap-book vd-mono">{g.book.join(" / ")}</span>
        <span className="vd-gap-occ"><b className="vd-num">{g.occ}×</b></span>
        <span className="vd-gap-status"><Status g={g} /></span>
      </button>
      {open && detail && detail({ theme, g, onDrill, phone: false })}
      {open && !detail && (
        <div className="vd-gap-detail">
          <StaticBoard theme={theme} gap={g} width={240} />
          <div className="vd-facts">
            <div className="vd-factrow">
              <div><div className="vd-eyebrow">You played</div><div className="vd-mono vd-bad">{g.played}</div></div>
              <div><div className="vd-eyebrow">Book moves</div><div className="vd-mono vd-good">{g.book.join(" / ")}</div></div>
            </div>
            <div>
              <div className="vd-eyebrow">Occurrences · {g.occ} games</div>
              <div className="vd-games">
                <div><span className="vd-mono">2026-12-03</span> · rapid · played e6 · <span className="vd-good">win</span> ↗</div>
                <div><span className="vd-mono">2026-11-28</span> · blitz · played Nc6 · <span className="vd-bad">loss</span> ↗</div>
              </div>
            </div>
            <div className="vd-muted">{g.tag === "Closed" ? "Closed: Book move in 2 real games since last miss" : "Open · 0/2 since last miss"} · <a className="vd-link">Open in study ↗</a></div>
            <div><button className="vd-btn" onClick={onDrill}>{g.due ? "Drill this gap" : "Drill off-schedule"}</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

function Progress({ theme }: { theme: Theme }) {
  return (
    <div className="vd-progress">
      <div className="vd-headline">
        <div className="vd-big vd-num">24%</div>
        <div><div className="vd-strong">Miss Rate, last 3 months</div><div className="vd-good">↓ 5 points since you started practising</div></div>
      </div>
      <div className="vd-panels">
        <section className="vd-panel">
          <div className="vd-panel-title">Miss Rate by month</div>
          <MissRateChart theme={theme} />
        </section>
        <section className="vd-panel">
          <div className="vd-panel-title">Miss Depth <span className="vd-muted">· which move you leave the Book on</span></div>
          <MissDepthChart theme={theme} height={180} />
        </section>
      </div>
    </div>
  );
}

// side and title: the mid-width prototype (#147) swaps in its own shell and Study switcher
export function Desktop({ theme, nav, ses, side, title, detail }: { theme: Theme; nav: Nav; ses: Ses; side?: ReactNode; title?: ReactNode; detail?: DetailRenderer }) {
  const { gaps, due } = useGaps(nav.noneDue);
  const [open, setOpen] = useState<number | null>(1);
  const [banner, setBanner] = useState(true);

  if (nav.screen === "session") {
    const g = ses.gap;
    return (
      <div className="vd-focus">
        <div className="vd-focusbar">
          <span className="vd-strong">Practising: All Studies</span>
          <span className="vd-muted">{ses.idx + 1} of {ses.queue.length}</span>
          <span className="vd-grow" />
          <button className="vd-btn ghost" onClick={() => nav.go("results")}>Stop</button>
        </div>
        <div className="vd-session">
          <div className="vd-queue">
            <div className="vd-eyebrow">Queue</div>
            {ses.queue.map((q, i) => (
              <div key={q.n} className={`vd-qitem ${i === ses.idx ? "on" : ""} ${ses.results[i] === true ? "pass" : ses.results[i] === false ? "fail" : ""}`}>
                <span className="vd-qmark">{ses.results[i] === undefined ? (i === ses.idx ? "▸" : "") : ses.results[i] ? "✓" : "✗"}</span>
                <span>{q.name}</span>
              </div>
            ))}
          </div>
          <div className="vd-boardcol">
            <DrillBoard key={`${theme.key}-${g.n}`} theme={theme} gap={g} verdict={ses.verdict} onMove={ses.move} />
          </div>
          <div className="vd-sidecol">
            <div className="vd-gapname">{g.name}</div>
            <Verdict ses={ses} />
            <div className="vd-panel tight"><div className="vd-eyebrow">Line</div><Line text={`${g.line} …`} /></div>
            {ses.verdict && <button className="vd-btn primary big" onClick={() => (ses.last ? nav.go("results") : ses.next())}>{ses.last ? "See results" : "Next gap"}</button>}
            {!ses.verdict && <div className="vd-muted">Drag or click a piece. Try a wrong move too.</div>}
          </div>
        </div>
      </div>
    );
  }

  if (nav.screen === "results") {
    const passed = ses.results.filter(Boolean).length;
    return (
      <div className="vd-focus">
        <div className="vd-focusbar"><span className="vd-strong">Practice session done</span></div>
        <div className="vd-results">
          <div className="vd-eyebrow">Results</div>
          <h1 className="vd-h1 xl">{passed} of {ses.results.length || ses.queue.length} passed</h1>
          <div className="vd-reslist">
            {ses.queue.map((q, i) => (
              <div key={q.n} className={`vd-res ${ses.results[i] === true ? "pass" : ses.results[i] === false ? "fail" : ""}`}>
                <span className="vd-qmark">{ses.results[i] === undefined ? "–" : ses.results[i] ? "✓" : "✗"}</span>
                <span className="vd-grow"><span className="vd-strong">{q.name}</span><br /><Line text={q.line} /></span>
                <span className="vd-muted">{ses.results[i] === undefined ? "Not reached · still Due" : ses.results[i] ? "Due again in 1 day" : "Due again now"}</span>
              </div>
            ))}
          </div>
          <div><button className="vd-btn primary big" onClick={() => nav.go("recall")}>Back to Recall view</button></div>
        </div>
      </div>
    );
  }

  return (
    <div className="vd-app">
      {side ?? <Sidebar dueCount={due.length} />}
      <main className="vd-main">
        <Header theme={theme} due={due} nav={nav} ses={ses} title={title} />
        {banner && (
          <div className="vd-banner">
            <span><b>Since last Sync:</b> 12 new games · 2 new gaps · 1 reopened · 1 Closed</span>
            <button className="vd-link" onClick={() => setBanner(false)}>Dismiss</button>
          </div>
        )}
        <div className="vd-tabs">
          <button className={nav.screen === "recall" ? "on" : ""} onClick={() => nav.go("recall")}>Recall Gaps <span className="vd-count">6</span></button>
          <button className={nav.screen === "progress" ? "on" : ""} onClick={() => nav.go("progress")}>Progress</button>
        </div>
        {nav.screen === "progress" ? (
          <Progress theme={theme} />
        ) : (
          <div className="vd-list">
            <div className="vd-listhead">
              <span className="vd-gap-n">#</span>
              <span className="vd-gap-main">Recall Gap</span>
              <span className="vd-gap-played">You played</span>
              <span className="vd-gap-book">Book</span>
              <span className="vd-gap-occ">Seen</span>
              <span className="vd-gap-status">Status</span>
            </div>
            {gaps.map((g) => (
              <GapRow key={g.n} theme={theme} g={g} open={open === g.n} onToggle={() => setOpen(open === g.n ? null : g.n)} onDrill={() => { ses.reset(); nav.go("session"); }} detail={detail} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

// ---------- phone (#140 C, "Thumb dock") ----------

export function Phone({ theme, nav, ses, detail }: { theme: Theme; nav: Nav; ses: Ses; detail?: DetailRenderer }) {
  const { gaps, due } = useGaps(nav.noneDue);
  const [open, setOpen] = useState<number | null>(detail ? 1 : null);

  if (nav.screen === "session" || nav.screen === "results") {
    if (nav.screen === "results") {
      return (
        <div className="vd-ph">
          <div className="vd-ph-scroll" style={{ padding: 16 }}>
            <div className="vd-eyebrow">Session done</div>
            <h1 className="vd-h1 xl">{ses.results.filter(Boolean).length} of {ses.results.length || ses.queue.length} passed</h1>
            <div className="vd-reslist">
              {ses.queue.map((q, i) => (
                <div key={q.n} className={`vd-res ${ses.results[i] === true ? "pass" : ses.results[i] === false ? "fail" : ""}`}>
                  <span className="vd-qmark">{ses.results[i] === undefined ? "–" : ses.results[i] ? "✓" : "✗"}</span>
                  <span className="vd-grow"><span className="vd-strong">{q.name}</span><br /><span className="vd-muted">{ses.results[i] === undefined ? "Not reached" : ses.results[i] ? "Due again in 1 day" : "Due again now"}</span></span>
                </div>
              ))}
            </div>
          </div>
          <div className="vd-ph-dock"><button className="vd-btn primary big full" onClick={() => nav.go("recall")}>Back to Recall view</button></div>
        </div>
      );
    }
    const g = ses.gap;
    return (
      <div className="vd-ph">
        <div className="vd-ph-sesbar"><span className="vd-muted">Practising · {ses.idx + 1} of {ses.queue.length}</span><span className="vd-grow" /><button className="vd-link" onClick={() => nav.go("results")}>Stop</button></div>
        <div className="vd-ph-chips">
          {ses.queue.map((q, i) => (
            <span key={q.n} className={`vd-chip ${i === ses.idx ? "on" : ""} ${ses.results[i] === true ? "pass" : ses.results[i] === false ? "fail" : ""}`}>{ses.results[i] === undefined ? "" : ses.results[i] ? "✓ " : "✗ "}{q.name.split(" – ").pop()}</span>
          ))}
        </div>
        <div style={{ padding: "4px 12px" }}><Line text={`${g.line} …`} cut /></div>
        <div className="vd-ph-prompt">Play a Book move for {g.color === "white" ? "White" : "Black"}</div>
        <DrillBoard key={`ph-${theme.key}-${g.n}`} theme={{ ...theme, board: { ...theme.board, radius: 0 } }} gap={g} verdict={ses.verdict} onMove={ses.move} />
        <div className="vd-grow" />
        {ses.verdict ? (
          <div className={`vd-ph-tray ${ses.verdict.pass ? "pass" : "fail"}`}>
            <Verdict ses={ses} />
            <button className="vd-btn primary big full" onClick={() => (ses.last ? nav.go("results") : ses.next())}>{ses.last ? "See results" : "Next gap"}</button>
          </div>
        ) : (
          <div className="vd-ph-dock"><span className="vd-muted" style={{ textAlign: "center", width: "100%" }}>Your move on the board</span></div>
        )}
      </div>
    );
  }

  return (
    <div className="vd-ph">
      <div className="vd-ph-top"><span className="vd-logo-mark">♞</span><span className="vd-grow" /><span className="vd-chip">⟳ 5 min ago</span></div>
      <div className="vd-ph-scroll">
        <div style={{ padding: "12px 12px 8px" }}>
          <div className="vd-metric">Miss Rate <b className="vd-num">24%</b> <Spark theme={theme} /> <span className="vd-good">↓ from 29%</span></div>
        </div>
        <div className="vd-tabs" style={{ margin: "0 12px" }}>
          <button className={nav.screen === "recall" ? "on" : ""} onClick={() => nav.go("recall")}>Recall Gaps</button>
          <button className={nav.screen === "progress" ? "on" : ""} onClick={() => nav.go("progress")}>Progress</button>
        </div>
        {nav.screen === "progress" ? (
          <div style={{ padding: 12 }} className="vd-progress">
            <div className="vd-headline"><div className="vd-big vd-num">24%</div><div className="vd-good">↓ 5 points</div></div>
            <section className="vd-panel"><div className="vd-panel-title">Miss Rate by month</div><MissRateChart theme={theme} height={150} /></section>
            <section className="vd-panel"><div className="vd-panel-title">Miss Depth</div><MissDepthChart theme={theme} height={130} /></section>
          </div>
        ) : (
          <div className="vd-list ph">
            {gaps.map((g) => (
              <div key={g.n} className={`vd-gap ${open === g.n ? "open" : ""} ${g.tag === "Closed" ? "closed" : ""}`}>
                <button className="vd-gap-row" onClick={() => setOpen(open === g.n ? null : g.n)}>
                  <span className="vd-gap-main">
                    <span className="vd-gap-name">{g.name} <Tag g={g} /></span>
                    <Line text={g.line} cut />
                  </span>
                  <span className="vd-gap-side"><b className="vd-num">{g.occ}×</b><Status g={g} /></span>
                </button>
                {open === g.n && detail && detail({ theme, g, onDrill: () => { ses.reset(); nav.go("session"); }, phone: true })}
                {open === g.n && !detail && (
                  <div className="vd-gap-detail ph">
                    <StaticBoard theme={theme} gap={g} width="45%" />
                    <div className="vd-facts">
                      <div><div className="vd-eyebrow">You played</div><div className="vd-mono vd-bad">{g.played}</div></div>
                      <div><div className="vd-eyebrow">Book</div><div className="vd-mono vd-good">{g.book.join(" / ")}</div></div>
                      <button className="vd-btn" onClick={() => { ses.reset(); nav.go("session"); }}>{g.due ? "Drill this gap" : "Drill off-schedule"}</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="vd-ph-dock col">
        <div className="vd-row">
          <button className="vd-btn grow left">All Studies ▾</button>
          <button className="vd-btn">Filters · 3</button>
        </div>
        {due.length > 0 ? (
          <button className="vd-btn primary big full" onClick={() => { ses.reset(); nav.go("session"); }}>Practise {due.length} Due</button>
        ) : (
          <div className="vd-nothing center"><b>✓ Nothing Due</b> <span className="vd-muted">· next in 2 days</span></div>
        )}
      </div>
      <div className="vd-ph-tabbar"><button className="on">Recall</button><button>Distribution</button><button>Settings</button></div>
    </div>
  );
}
