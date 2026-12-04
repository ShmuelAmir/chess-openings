// PROTOTYPE: "Opening Distribution and Settings screens" (#144), map "Redesign the site" (#136). Never merged.
// The bricks every variant may use: the approved shell (#138 D, #140 C) in the approved look (#141 C),
// fed by the live sample account. Only the Opening Distribution and Settings panes differ per variant.
import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import type { ColorFilter, OpeningDistribution, OpeningDistributionFilters, TimeClass } from "../../backend/backend";
import { useLinked, useSync, useUser } from "../../user/UserContext";
import { useDisposable } from "../../useDisposable";
import { createNotRepertoire } from "../../settings/notRepertoire";
import { STUDIES } from "../visual/pieces";

export type Page = "openings" | "settings";

// ---------- the chart style from #141 C, plus the categorical colours the Opening Distribution needs ----------

export const CH = {
  accent: "#4f46e5",
  tint: "#c7cbf7",
  grid: "#eef0fb",
  axis: "#6b6f93",
  font: "'Plus Jakarta Sans', system-ui, sans-serif",
  win: "#0f9e74",
  draw: "#c9cce3",
  loss: "#ff6b4a",
};
/** For the trend lines and the families: indigo first, then hues that sit beside it in C. */
export const SERIES = ["#4f46e5", "#ff6b4a", "#0f9e74", "#f5a524", "#a855f7", "#0ea5e9", "#94a3b8", "#e879f9"];
export const tick = { fill: CH.axis, fontFamily: CH.font, fontSize: 11 };
export const tooltip = { contentStyle: { fontFamily: CH.font, fontSize: 12, borderRadius: 12, border: "1.5px solid #e4e6f3", boxShadow: "0 8px 24px rgba(27,29,58,.1)" } };

// ---------- Opening Distribution: Game Filters and the live load ----------

export type DatePreset = "week" | "month" | "3m" | "year" | "custom";
export const PRESETS: { key: DatePreset; label: string }[] = [
  { key: "week", label: "Last week" },
  { key: "month", label: "Last month" },
  { key: "3m", label: "Last 3 months" },
  { key: "year", label: "Last year" },
  { key: "custom", label: "Custom" },
];
export const TIME_CLASSES: { id: TimeClass; label: string }[] = [
  { id: "bullet", label: "Bullet" },
  { id: "blitz", label: "Blitz" },
  { id: "rapid", label: "Rapid" },
  { id: "daily", label: "Daily" },
];

export type DistFilters = {
  preset: DatePreset;
  from: string; // "YYYY-MM", for custom
  to: string;
  tc: TimeClass[];
  color: ColorFilter;
  rated: boolean;
};

const ym = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

function toApi(f: DistFilters): OpeningDistributionFilters {
  const now = new Date();
  const nowTs = Math.floor(now.getTime() / 1000);
  let from: Date;
  let to = now;
  let fromTs: number | null = null;
  let toTs: number | null = null;
  if (f.preset === "week") {
    fromTs = nowTs - 7 * 86400;
    toTs = nowTs;
    from = new Date(fromTs * 1000);
  } else if (f.preset === "custom") {
    const [fy, fm] = f.from.split("-").map(Number);
    const [ty, tm] = f.to.split("-").map(Number);
    from = new Date(fy!, fm! - 1);
    to = new Date(ty!, tm! - 1);
  } else {
    const n = f.preset === "month" ? 1 : f.preset === "3m" ? 3 : 12;
    from = new Date(now.getFullYear(), now.getMonth() - n + 1);
  }
  return {
    fromYear: from.getFullYear(),
    fromMonth: from.getMonth() + 1,
    toYear: to.getFullYear(),
    toMonth: to.getMonth() + 1,
    fromTimestamp: fromTs,
    toTimestamp: toTs,
    timeClasses: f.tc.length === 4 ? [] : f.tc,
    colorFilter: f.color,
    ratedOnly: f.rated,
  };
}

export function describeFilters(f: DistFilters) {
  const date = f.preset === "custom" ? `${f.from} → ${f.to}` : PRESETS.find((p) => p.key === f.preset)!.label;
  const tc = f.tc.length === 4 ? "All time controls" : f.tc.map((t) => t[0]!.toUpperCase() + t.slice(1)).join(" · ") || "No time control";
  const color = f.color === "both" ? "Both colors" : f.color === "white" ? "As White" : "As Black";
  return { date, tc, color, rated: f.rated ? "Rated only" : "Rated and casual" };
}

/** The Game Filters and what they load. Changes apply at once: no Apply button in any variant. */
export function useDistribution() {
  const { backend, cachedGames } = useSync();
  const now = new Date();
  // Sample data is a year of games, so the prototype opens on 3 months (the app opens on last week, rapid)
  const [filters, setFilters] = useState<DistFilters>({
    preset: "3m",
    from: ym(new Date(now.getFullYear(), now.getMonth() - 5)),
    to: ym(now),
    tc: ["blitz", "rapid"],
    color: "both",
    rated: true,
  });
  const [data, setData] = useState<OpeningDistribution | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const api = useMemo(() => toApi(filters), [filters]);

  useEffect(() => {
    if (!cachedGames || filters.tc.length === 0) return;
    let live = true;
    setLoading(true);
    setError(null);
    backend.loadOpeningDistribution(api).then(
      (d) => live && (setData(d), setLoading(false)),
      (e: unknown) => live && (setError(String(e)), setLoading(false)),
    );
    return () => {
      live = false;
    };
  }, [backend, api, cachedGames, filters.tc.length]);

  const set = (p: Partial<DistFilters>) => setFilters((f) => ({ ...f, ...p }));
  const toggleTc = (t: TimeClass) => set({ tc: filters.tc.includes(t) ? filters.tc.filter((x) => x !== t) : [...filters.tc, t] });
  return { filters, set, toggleTc, data, loading, error, cachedGames };
}

export type Dist = ReturnType<typeof useDistribution>;

export function bestRate(d: OpeningDistribution) {
  return [...d.top_openings].filter((o) => o.games >= 5).sort((a, b) => b.win_rate - a.win_rate)[0];
}

/** Each opening's monthly games, for sparklines; only the top openings have a trend. */
export function trendOf(d: OpeningDistribution, opening: string) {
  return d.top_opening_names.includes(opening) ? d.trends.map((m) => Number(m[opening] ?? 0)) : null;
}

export function Spark({ values, w = 72, h = 20, color = CH.accent }: { values: number[]; w?: number; h?: number; color?: string }) {
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => `${(i / Math.max(1, values.length - 1)) * w},${h - 2 - (v / max) * (h - 4)}`).join(" ");
  return (
    <svg width={w} height={h} style={{ verticalAlign: "middle", flex: "none" }}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth={2.25} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/** One opening's wins, draws and losses as one rounded bar. */
export function WdlBar({ w, d, l, height = 10 }: { w: number; d: number; l: number; height?: number }) {
  const t = Math.max(1, w + d + l);
  return (
    <div className="ds-wdl" style={{ height }}>
      <span style={{ width: `${(w / t) * 100}%`, background: CH.win }} />
      <span style={{ width: `${(d / t) * 100}%`, background: CH.draw }} />
      <span style={{ width: `${(l / t) * 100}%`, background: CH.loss }} />
    </div>
  );
}

export function RatePill({ rate }: { rate: number }) {
  return <span className={`ds-rate ${rate >= 50 ? "up" : "down"}`}>{rate}%</span>;
}

// ---------- Settings: the live account, Sync and the "not repertoire" list ----------

export function useSettings() {
  const linked = useLinked();
  const sync = useSync();
  const store = useDisposable(() => createNotRepertoire({ lichessBackend: linked.lichessBackend }), [linked.lichessBackend]);
  const snap = useSyncExternalStore(store?.subscribe ?? noSub, store?.getSnapshot ?? emptySnap);
  return { linked, sync, studies: snap.studies, studiesError: snap.error, toggle: (id: string) => store?.toggle(id) };
}
const noSub = () => () => {};
const EMPTY = { studies: null, error: null };
const emptySnap = () => EMPTY;

export type Settings = ReturnType<typeof useSettings>;

export function lastSynced(s: Settings["sync"]) {
  const at = s.syncStatus?.last_synced_at;
  if (!at) return "never";
  const mins = Math.round((Date.now() / 1000 - at) / 60);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  if (mins < 60 * 24) return `${Math.round(mins / 60)} h ago`;
  return new Date(at * 1000).toLocaleDateString();
}

/** Signing out and changing the linked account would leave the sample's linked state, so they're stubbed. */
export function useStub() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2200);
    return () => clearTimeout(t);
  }, [msg]);
  return { msg, stub: (what: string) => setMsg(`Prototype: would ${what}`) };
}
export function StubToast({ msg }: { msg: string | null }) {
  return msg ? <div className="ds-toast">{msg}</div> : null;
}

// ---------- the shell ----------

export function Side({ page, setPage }: { page: Page; setPage: (p: Page) => void }) {
  const { state } = useUser();
  const { syncing, startSync, syncStatus } = useSync();
  const name = state.status === "linked" ? state.lichessUser.username : "…";
  const ago = syncStatus?.last_synced_at ? lastSynced({ syncStatus } as Settings["sync"]) : "never";
  return (
    <aside className="vd-side ds-side">
      <div className="vd-logo"><span className="vd-logo-mark">♞</span> Opening Analyzer</div>
      <nav className="vd-nav">
        <a>Recall</a>
        <div className="vd-studies">
          <a><span>All Studies</span><span className="vd-count">6</span></a>
          {STUDIES.map((s) => <a key={s.name}><span>{s.name}</span>{s.due > 0 && <span className="vd-count">{s.due}</span>}</a>)}
        </div>
        <a className={page === "openings" ? "on ds-on" : ""} onClick={() => setPage("openings")}>Opening Distribution</a>
        <a className={page === "settings" ? "on ds-on" : ""} onClick={() => setPage("settings")}>Settings</a>
      </nav>
      <div className="vd-account">
        <div className="vd-avatar">{name.charAt(0).toUpperCase()}</div>
        <div className="vd-grow">
          <div className="vd-strong">{name}</div>
          <div className="vd-muted">{syncing ? "Syncing…" : `Synced ${ago}`}</div>
        </div>
        <button className="vd-btn" style={{ padding: "4px 10px" }} onClick={startSync} disabled={syncing}>⟳</button>
      </div>
    </aside>
  );
}

export function PhTop({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <div className="vd-ph-top" style={{ gap: 10 }}>
      <span className="vd-logo-mark">♞</span>
      <span className="ds-ph-title">{title}</span>
      <span className="vd-grow" />
      {right}
    </div>
  );
}

export function PhTabbar({ page, setPage }: { page: Page; setPage: (p: Page) => void }) {
  return (
    <div className="vd-ph-tabbar">
      <button>Recall</button>
      <button className={page === "openings" ? "on" : ""} onClick={() => setPage("openings")}>Distribution</button>
      <button className={page === "settings" ? "on" : ""} onClick={() => setPage("settings")}>Settings</button>
    </div>
  );
}

export function Loading({ what }: { what: string }) {
  return <div className="ds-loading">Loading {what}…</div>;
}
