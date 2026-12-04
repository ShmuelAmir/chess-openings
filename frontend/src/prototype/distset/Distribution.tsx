// PROTOTYPE (#144). Three Opening Distribution panes, structurally different, on the live sample data.
// A: dashboard of panels. B: one explorer table with filters in a side panel. C: a headline and one chart at a time.
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { OpeningDistribution } from "../../backend/backend";
import { bestRate, CH, describeFilters, PRESETS, RatePill, SERIES, Spark, TIME_CLASSES, tick, tooltip, trendOf, WdlBar, type Dist } from "./shared";

export type DistProps = { dist: Dist; phone: boolean };

export const DIST_ANSWERS: Record<string, { name: string; notes: string[] }> = {
  A: {
    name: "Dashboard",
    notes: [
      "Game Filters as one row of pills under the title; they apply at once (no Apply button).",
      "Four headline tiles, then a 2×2 grid of chart panels, then the full table.",
      "Results are a stacked win/draw/loss bar in mint / grey / coral; families are a donut with a legend list.",
      "Phone: filters behind one 'Filters · N' button, everything stacks, the table scrolls sideways.",
    ],
  },
  B: {
    name: "Explorer table",
    notes: [
      "One list of openings is the page. Each row: games with a bar, a win/draw/loss bar, score pill and a monthly sparkline.",
      "A row expands in place to that opening's month-by-month games and its numbers.",
      "Family chips above the list narrow it; a sort switch (Most played / Best / Worst score).",
      "Game Filters in a white panel on the right; on phone, a dock button opens them as a sheet.",
    ],
  },
  C: {
    name: "One chart at a time",
    notes: [
      "A headline sentence answers 'what do I play and how do I do?' straight from the data.",
      "Filters fold into one summary line with an Edit button.",
      "A segmented control picks one question (Most played · Results · Families · Over time), shown as one big chart with a one-line caption.",
      "The table sits under the chart. Phone: same order, the control scrolls sideways, the table becomes a list.",
    ],
  },
};

// ---------- the Game Filters' controls ----------

function FilterControls({ dist, stack }: { dist: Dist; stack?: boolean }) {
  const { filters: f, set, toggleTc } = dist;
  const group = (label: string, body: React.ReactNode) =>
    stack ? (
      <div className="ds-fgroup"><div className="vd-eyebrow">{label}</div>{body}</div>
    ) : (
      <>{body}<span className="ds-fsep" /></>
    );
  return (
    <div className={stack ? "ds-filters stack" : "ds-filters"}>
      {group(
        "Date range",
        <div className="ds-pills">
          {PRESETS.map((p) => <button key={p.key} className={`vd-chip ${f.preset === p.key ? "on" : ""}`} onClick={() => set({ preset: p.key })}>{p.label}</button>)}
          {f.preset === "custom" && (
            <span className="ds-months">
              <input type="month" value={f.from} onChange={(e) => set({ from: e.target.value })} /> → <input type="month" value={f.to} onChange={(e) => set({ to: e.target.value })} />
            </span>
          )}
        </div>,
      )}
      {group(
        "Time control",
        <div className="ds-pills">
          {TIME_CLASSES.map((t) => <button key={t.id} className={`vd-chip ${f.tc.includes(t.id) ? "on" : ""}`} onClick={() => toggleTc(t.id)}>{t.label}</button>)}
        </div>,
      )}
      {group(
        "Color",
        <div className="ds-seg">
          {(["both", "white", "black"] as const).map((c) => <button key={c} className={f.color === c ? "on" : ""} onClick={() => set({ color: c })}>{c === "both" ? "Both" : c === "white" ? "♔ White" : "♚ Black"}</button>)}
        </div>,
      )}
      {stack ? (
        <label className="ds-check"><input type="checkbox" checked={f.rated} onChange={(e) => set({ rated: e.target.checked })} /> Rated games only</label>
      ) : (
        <button className={`vd-chip ${f.rated ? "on" : ""}`} onClick={() => set({ rated: !f.rated })}>Rated only</button>
      )}
    </div>
  );
}

function activeCount(dist: Dist) {
  const f = dist.filters;
  return 1 + (f.tc.length < 4 ? 1 : 0) + (f.color !== "both" ? 1 : 0) + (f.rated ? 1 : 0);
}

function Status({ dist }: { dist: Dist }) {
  if (dist.filters.tc.length === 0) return <div className="ds-empty">Pick at least one time control.</div>;
  if (dist.error) return <div className="ds-empty bad">{dist.error}</div>;
  if (!dist.data) return <div className="ds-empty">Loading the Opening Distribution…</div>;
  if (dist.data.total_games === 0) return <div className="ds-empty"><b>No games in these Game Filters.</b><br />Try a longer date range or more time controls.</div>;
  return null;
}

// ---------- charts in #141 C's style ----------

function MostPlayed({ d, n, height }: { d: OpeningDistribution; n: number; height?: number }) {
  const rows = d.top_openings.slice(0, n);
  return (
    <ResponsiveContainer width="100%" height={height ?? Math.max(220, rows.length * 30)}>
      <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }} barCategoryGap={6}>
        <CartesianGrid stroke={CH.grid} horizontal={false} />
        <XAxis type="number" tick={tick} axisLine={false} tickLine={false} allowDecimals={false} />
        <YAxis type="category" dataKey="opening" width={170} tick={{ ...tick, fill: "#1b1d3a", fontSize: 12 }} axisLine={false} tickLine={false} />
        <Tooltip {...tooltip} cursor={{ fill: CH.grid }} formatter={(v) => [v, "Games"]} />
        <Bar dataKey="games" radius={[0, 6, 6, 0]} isAnimationActive={false}>
          {rows.map((r, i) => <Cell key={r.opening} fill={i === 0 ? CH.accent : CH.tint} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function Results({ d, n, height }: { d: OpeningDistribution; n: number; height?: number }) {
  const rows = d.top_openings.slice(0, n);
  return (
    <ResponsiveContainer width="100%" height={height ?? Math.max(220, rows.length * 30)}>
      <BarChart data={rows} layout="vertical" stackOffset="expand" margin={{ top: 0, right: 16, left: 0, bottom: 0 }} barCategoryGap={6}>
        <XAxis type="number" tick={tick} axisLine={false} tickLine={false} tickFormatter={(v: number) => `${Math.round(v * 100)}%`} />
        <YAxis type="category" dataKey="opening" width={170} tick={{ ...tick, fill: "#1b1d3a", fontSize: 12 }} axisLine={false} tickLine={false} />
        <Tooltip {...tooltip} cursor={{ fill: CH.grid }} />
        <Legend iconType="circle" wrapperStyle={{ fontFamily: CH.font, fontSize: 12 }} />
        <Bar dataKey="wins" name="Wins" stackId="r" fill={CH.win} radius={[6, 0, 0, 6]} isAnimationActive={false} />
        <Bar dataKey="draws" name="Draws" stackId="r" fill={CH.draw} isAnimationActive={false} />
        <Bar dataKey="losses" name="Losses" stackId="r" fill={CH.loss} radius={[0, 6, 6, 0]} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function Families({ d, height = 240, legend = true }: { d: OpeningDistribution; height?: number; legend?: boolean }) {
  const total = d.categories.reduce((s, c) => s + c.count, 0) || 1;
  return (
    <div className="ds-donut">
      <div style={{ width: height, height, position: "relative", flex: "none" }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={d.categories} dataKey="count" nameKey="category" innerRadius="62%" outerRadius="100%" paddingAngle={2} cornerRadius={6} stroke="none" isAnimationActive={false}>
              {d.categories.map((c, i) => <Cell key={c.category} fill={SERIES[i % SERIES.length]} />)}
            </Pie>
            <Tooltip {...tooltip} formatter={(v, n) => [`${String(v)} games`, n]} />
          </PieChart>
        </ResponsiveContainer>
        <div className="ds-donut-mid"><b className="vd-num">{d.total_games}</b><span className="vd-muted">games</span></div>
      </div>
      {legend && (
        <ul className="ds-legend">
          {d.categories.map((c, i) => (
            <li key={c.category}><i style={{ background: SERIES[i % SERIES.length] }} /><span className="vd-grow">{c.category}</span><b className="vd-num">{Math.round((c.count / total) * 100)}%</b></li>
          ))}
        </ul>
      )}
    </div>
  );
}

function OverTime({ d, height = 260 }: { d: OpeningDistribution; height?: number }) {
  if (d.trends.length === 0) return <div className="ds-empty">Not enough months for a trend.</div>;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={d.trends} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
        <CartesianGrid stroke={CH.grid} vertical={false} />
        <XAxis dataKey="month" tick={tick} axisLine={false} tickLine={false} />
        <YAxis tick={tick} axisLine={false} tickLine={false} allowDecimals={false} />
        <Tooltip {...tooltip} />
        <Legend iconType="circle" wrapperStyle={{ fontFamily: CH.font, fontSize: 12 }} />
        {d.top_opening_names.map((name, i) => (
          <Line key={name} type="monotone" dataKey={name} stroke={SERIES[i % SERIES.length]} strokeWidth={i === 0 ? 3.5 : 2.25} dot={{ r: i === 0 ? 4 : 3, fill: "#fff", strokeWidth: 2 }} isAnimationActive={false} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

function Table({ d, n }: { d: OpeningDistribution; n: number }) {
  return (
    <div className="ds-tablewrap">
      <table className="ds-table">
        <thead><tr><th>Chess.com opening label</th><th>Games</th><th>W</th><th>D</th><th>L</th><th>Results</th><th>Score</th></tr></thead>
        <tbody>
          {d.top_openings.slice(0, n).map((r) => (
            <tr key={r.opening}>
              <td className="vd-strong">{r.opening}</td>
              <td className="vd-num">{r.games}</td>
              <td className="vd-num vd-good">{r.wins}</td>
              <td className="vd-num vd-muted">{r.draws}</td>
              <td className="vd-num" style={{ color: CH.loss }}>{r.losses}</td>
              <td style={{ width: 120 }}><WdlBar w={r.wins} d={r.draws} l={r.losses} /></td>
              <td><RatePill rate={r.win_rate} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ShowAll({ d, all, setAll }: { d: OpeningDistribution; all: boolean; setAll: (b: boolean) => void }) {
  if (d.top_openings.length <= 10) return null;
  return (
    <div className="ds-seg small">
      <button className={!all ? "on" : ""} onClick={() => setAll(false)}>Top 10</button>
      <button className={all ? "on" : ""} onClick={() => setAll(true)}>All {d.top_openings.length}</button>
    </div>
  );
}

// ---------- A: dashboard ----------

export function DistA({ dist, phone }: DistProps) {
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState(false);
  const d = dist.data;
  const n = all ? 999 : 10;
  const best = d && bestRate(d);
  const status = Status({ dist });
  return (
    <div className={phone ? "ds-ph-pad" : "ds-pane"}>
      {!phone && (
        <div className="ds-title">
          <div><div className="vd-eyebrow">By Chess.com opening label</div><h1 className="vd-h1">Opening Distribution</h1></div>
        </div>
      )}
      {phone ? (
        <>
          <button className="vd-btn full left" onClick={() => setOpen(!open)}>Filters · {activeCount(dist)} <span className="vd-grow" />{open ? "▴" : "▾"}</button>
          {open && <div className="ds-card" style={{ marginTop: 8 }}><FilterControls dist={dist} stack /></div>}
        </>
      ) : (
        <FilterControls dist={dist} />
      )}
      {status ?? (d && (
        <>
          <div className={`ds-tiles ${phone ? "ph" : ""} ${dist.loading ? "ds-stale" : ""}`}>
            <div className="ds-tile"><span className="vd-eyebrow">Games</span><b className="vd-num">{d.total_games}</b></div>
            <div className="ds-tile"><span className="vd-eyebrow">Openings</span><b className="vd-num">{d.unique_openings}</b></div>
            <div className="ds-tile"><span className="vd-eyebrow">Most played</span><b className="sm">{d.top_openings[0]?.opening ?? "—"}</b></div>
            <div className="ds-tile"><span className="vd-eyebrow">Best score (5+ games)</span><b className="sm">{best ? <>{best.opening} <RatePill rate={best.win_rate} /></> : "—"}</b></div>
          </div>
          <div className={`ds-grid ${phone ? "ph" : ""} ${dist.loading ? "ds-stale" : ""}`}>
            <section className="ds-card"><div className="ds-card-head"><b>Most played</b><ShowAll d={d} all={all} setAll={setAll} /></div><MostPlayed d={d} n={n} /></section>
            <section className="ds-card"><div className="ds-card-head"><b>Results by opening</b></div><Results d={d} n={n} /></section>
            <section className="ds-card"><div className="ds-card-head"><b>Opening families</b></div><Families d={d} height={phone ? 150 : 200} /></section>
            <section className="ds-card"><div className="ds-card-head"><b>Top 5 over time</b></div><OverTime d={d} height={phone ? 220 : 260} /></section>
          </div>
          <section className="ds-card" style={{ marginTop: 14 }}><div className="ds-card-head"><b>Every opening</b><ShowAll d={d} all={all} setAll={setAll} /></div><Table d={d} n={n} /></section>
        </>
      ))}
    </div>
  );
}

// ---------- B: explorer table ----------

type Sort = "games" | "best" | "worst";

export function DistB({ dist, phone }: DistProps) {
  const [fam, setFam] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>("games");
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const d = dist.data;
  const status = Status({ dist });

  const list = (d: OpeningDistribution) => {
    const rows = d.top_openings.filter((r) => !fam || familyOf(r.opening) === fam);
    const sorted = [...rows];
    if (sort === "best") sorted.sort((a, b) => b.win_rate - a.win_rate || b.games - a.games);
    if (sort === "worst") sorted.sort((a, b) => a.win_rate - b.win_rate || b.games - a.games);
    return sorted;
  };
  const max = d ? Math.max(1, ...d.top_openings.map((r) => r.games)) : 1;
  const f = describeFilters(dist.filters);

  const rows = d && (
    <div className="vd-list">
      {list(d).map((r) => {
        const tr = trendOf(d, r.opening);
        const isOpen = openRow === r.opening;
        return (
          <div key={r.opening} className={`vd-gap ${isOpen ? "open" : ""}`}>
            <button className={`ds-xrow ${phone ? "ph" : ""}`} onClick={() => setOpenRow(isOpen ? null : r.opening)}>
              <span className="ds-xname">{r.opening}</span>
              <span className="ds-xgames"><b className="vd-num">{r.games}</b><span className="ds-gbar"><span style={{ width: `${(r.games / max) * 100}%` }} /></span></span>
              <span className="ds-xwdl"><WdlBar w={r.wins} d={r.draws} l={r.losses} /><span className="vd-muted vd-num">{r.wins} / {r.draws} / {r.losses}</span></span>
              <RatePill rate={r.win_rate} />
              {!phone && <span className="ds-xspark">{tr ? <Spark values={tr} /> : <span className="vd-muted">—</span>}</span>}
            </button>
            {isOpen && (
              <div className="vd-gap-detail" style={{ flexDirection: phone ? "column" : "row" }}>
                <div style={{ flex: 1, minWidth: 0, width: "100%" }}>
                  <div className="vd-eyebrow">Games by month</div>
                  {tr ? (
                    <ResponsiveContainer width="100%" height={140}>
                      <BarChart data={d.trends.map((m) => ({ m: m.month, n: Number(m[r.opening] ?? 0) }))} margin={{ top: 6, right: 6, left: -26, bottom: 0 }}>
                        <CartesianGrid stroke={CH.grid} vertical={false} />
                        <XAxis dataKey="m" tick={tick} axisLine={false} tickLine={false} />
                        <YAxis tick={tick} axisLine={false} tickLine={false} allowDecimals={false} />
                        <Bar dataKey="n" fill={CH.accent} radius={[6, 6, 0, 0]} isAnimationActive={false} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="vd-muted">The monthly trend covers only the 5 most played openings.</p>
                  )}
                </div>
                <div className="ds-facts">
                  <div><span className="vd-eyebrow">Wins</span><b className="vd-num vd-good">{r.wins}</b></div>
                  <div><span className="vd-eyebrow">Draws</span><b className="vd-num">{r.draws}</b></div>
                  <div><span className="vd-eyebrow">Losses</span><b className="vd-num" style={{ color: CH.loss }}>{r.losses}</b></div>
                  <div><span className="vd-eyebrow">Share of games</span><b className="vd-num">{Math.round((r.games / d.total_games) * 100)}%</b></div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  const fams = d && (
    <div className={`ds-pills ${phone ? "ds-scrollx" : ""}`} style={{ marginBottom: 10 }}>
      <button className={`vd-chip ${!fam ? "on" : ""}`} onClick={() => setFam(null)}>All {d.unique_openings}</button>
      {d.categories.map((c) => <button key={c.category} className={`vd-chip ${fam === c.category ? "on" : ""}`} onClick={() => setFam(c.category)}>{c.category} <span className="vd-muted" style={{ marginLeft: 4 }}>{c.count}</span></button>)}
    </div>
  );
  const sorter = (
    <div className="ds-seg small">
      {(["games", "best", "worst"] as const).map((s) => <button key={s} className={sort === s ? "on" : ""} onClick={() => setSort(s)}>{s === "games" ? "Most played" : s === "best" ? "Best score" : "Worst score"}</button>)}
    </div>
  );

  if (phone) {
    return (
      <div className="ds-ph-col">
        <div className="ds-ph-pad" style={{ flex: 1, overflow: "auto", minHeight: 0 }}>
          {d && <div className="vd-muted" style={{ marginBottom: 8 }}>{d.total_games} games · {d.unique_openings} openings</div>}
          {fams}
          <div style={{ marginBottom: 10 }}>{sorter}</div>
          {status ?? rows}
        </div>
        <div className="vd-ph-dock"><button className="vd-btn grow left" onClick={() => setSheet(true)}>Filters · {activeCount(dist)}<span className="vd-grow" /><span className="vd-muted">{f.date}</span></button></div>
        {sheet && (
          <div className="ds-sheet-back" onClick={() => setSheet(false)}>
            <div className="ds-sheet" onClick={(e) => e.stopPropagation()}>
              <div className="ds-card-head"><b>Game Filters</b><button className="vd-btn" onClick={() => setSheet(false)}>Done</button></div>
              <FilterControls dist={dist} stack />
            </div>
          </div>
        )}
      </div>
    );
  }
  return (
    <div className="ds-pane ds-b">
      <div className="ds-b-main">
        <div className="ds-title">
          <div><div className="vd-eyebrow">By Chess.com opening label</div><h1 className="vd-h1">Opening Distribution</h1></div>
          {d && <div className="ds-b-sum"><b className="vd-num">{d.total_games}</b> games · <b className="vd-num">{d.unique_openings}</b> openings</div>}
        </div>
        {fams}
        <div className="ds-b-bar">{sorter}<span className="vd-grow" /><span className="vd-muted ds-b-cols">Games · Results (W / D / L) · Score · Trend</span></div>
        <div className={dist.loading ? "ds-stale" : ""}>{status ?? rows}</div>
      </div>
      <aside className="ds-b-filters"><div className="ds-card"><div className="ds-card-head"><b>Game Filters</b></div><FilterControls dist={dist} stack /></div></aside>
    </div>
  );
}

function familyOf(label: string) {
  const s = label.toLowerCase();
  const rules: [string, string[]][] = [
    // The sample's copy of the backend's rule (sampleAccount.ts FIRST_MOVE_FAMILIES); the build would get the family from the API
    ["e4 Openings", ["sicilian", "italian", "spanish", "ruy lopez", "french", "caro-kann", "scandinavian", "alekhine", "pirc", "modern", "king's pawn", "scotch", "petroff", "petrov", "vienna", "bishop's opening", "center game", "king's gambit", "philidor", "two knights"]],
    ["d4 Openings", ["queen's gambit", "king's indian", "slav", "gruenfeld", "grunfeld", "nimzo", "queen's indian", "dutch", "london", "trompowsky", "torre", "colle", "catalan", "bogo", "benoni", "semi-slav"]],
    ["c4 Openings", ["english"]],
    ["Nf3 Openings", ["reti", "réti"]],
  ];
  return rules.find(([, words]) => words.some((w) => s.includes(w)))?.[0] ?? "Other";
}

// ---------- C: one chart at a time ----------

type Q = "played" | "results" | "families" | "time";
const QS: { key: Q; label: string; caption: string }[] = [
  { key: "played", label: "Most played", caption: "Games per Chess.com opening label, most played first." },
  { key: "results", label: "Results", caption: "Each opening's games split into wins, draws and losses, so openings with different game counts compare side by side." },
  { key: "families", label: "Families", caption: "Your games by first move: which side of the board you end up on." },
  { key: "time", label: "Over time", caption: "Games per month for your 5 most played openings." },
];

export function DistC({ dist, phone }: DistProps) {
  const [q, setQ] = useState<Q>("played");
  const [edit, setEdit] = useState(false);
  const [all, setAll] = useState(false);
  const d = dist.data;
  const f = describeFilters(dist.filters);
  const best = d && bestRate(d);
  const top = d?.top_openings[0];
  const status = Status({ dist });
  const chartH = phone ? 300 : 380;
  const qq = QS.find((x) => x.key === q)!;

  return (
    <div className={phone ? "ds-ph-pad" : "ds-pane narrow"}>
      {!phone && <div className="vd-eyebrow">Opening Distribution</div>}
      {d && d.total_games > 0 && top ? (
        <h1 className={`ds-headline ${phone ? "ph" : ""}`}>
          <em>{d.total_games} games</em> across <em>{d.unique_openings} openings</em>. You play <em>{top.opening}</em> most
          {best ? <>, and score best in <em>{best.opening}</em> ({best.win_rate}%).</> : "."}
        </h1>
      ) : (
        <h1 className="vd-h1" style={{ margin: "4px 0 12px" }}>Opening Distribution</h1>
      )}
      <div className="ds-summary">
        <span className="ds-summary-text">{f.tc} · {f.date} · {f.color} · {f.rated}</span>
        <button className="vd-btn" onClick={() => setEdit(!edit)}>{edit ? "Done" : "Edit filters"}</button>
      </div>
      {edit && <div className="ds-card" style={{ marginBottom: 14 }}><FilterControls dist={dist} stack={phone} /></div>}
      {status ?? (d && (
        <div className={dist.loading ? "ds-stale" : ""}>
          <div className={`vd-tabs ${phone ? "ds-scrollx" : ""}`}>
            {QS.map((x) => <button key={x.key} className={q === x.key ? "on" : ""} onClick={() => setQ(x.key)}>{x.label}</button>)}
          </div>
          <section className="ds-card big">
            <p className="vd-muted" style={{ margin: "0 0 10px" }}>{qq.caption}</p>
            {q === "played" && <MostPlayed d={d} n={phone ? 8 : 12} height={chartH} />}
            {q === "results" && <Results d={d} n={phone ? 8 : 12} height={chartH} />}
            {q === "families" && <Families d={d} height={phone ? 200 : 300} />}
            {q === "time" && <OverTime d={d} height={chartH} />}
          </section>
          <div className="ds-card-head" style={{ margin: "22px 0 8px" }}><b style={{ fontSize: 17 }}>Every opening</b><ShowAll d={d} all={all} setAll={setAll} /></div>
          {phone ? (
            <div className="vd-list">
              {d.top_openings.slice(0, all ? 999 : 10).map((r) => (
                <div key={r.opening} className="vd-gap" style={{ padding: "12px 14px" }}>
                  <div className="ds-card-head" style={{ marginBottom: 6 }}><b>{r.opening}</b><RatePill rate={r.win_rate} /></div>
                  <WdlBar w={r.wins} d={r.draws} l={r.losses} />
                  <div className="vd-muted vd-num" style={{ marginTop: 4 }}>{r.games} games · {r.wins} W · {r.draws} D · {r.losses} L</div>
                </div>
              ))}
            </div>
          ) : (
            <section className="ds-card"><Table d={d} n={all ? 999 : 10} /></section>
          )}
        </div>
      ))}
    </div>
  );
}
