// PROTOTYPE (#138). Variant D, "Sidebar + scoped header": B's sidebar navigation with C's header.
// The Studies list nests in the sidebar under Recall, so picking one is both navigation and the
// Study filter. The pane's top is C's: title, Miss Rate inline, one Practise button, compact
// filters, then Recall Gaps / Progress tabs. Practice is B's full-screen focus mode.
import { useState } from "react";
import {
  AccountBody, Board, Box, DUE, DistributionBody, DrillControls, GAPS, GameFiltersBar, GameFiltersFull,
  GapDetailBody, GapRow, NotRepertoireBody, ProgressBody, ResultChips, STUDIES, StatusStrip,
  SummaryBody, SyncStatus, TotalsLine, usePractice,
} from "./shared";

type Page = "recall" | "openings" | "settings";

export default function VariantD({ phone }: { phone: boolean }) {
  const [page, setPage] = useState<Page>("recall");
  const [scope, setScope] = useState<string | null>(null); // null = All Studies
  const [tab, setTab] = useState<"gaps" | "progress">("gaps");
  const [gapN, setGapN] = useState<number | null>(null);
  const [sheet, setSheet] = useState<null | "filters" | "studies">(null);
  const p = usePractice();

  const study = STUDIES.find((s) => s.id === scope);
  const title = study ? study.name : "All Studies";
  const due = study ? study.due : DUE.length;
  const gap = GAPS.find((g) => g.n === gapN);
  const pick = (id: string | null) => { setPage("recall"); setScope(id); setGapN(null); setSheet(null); };

  // ---------- focus mode (from B) ----------
  if (p.active || p.done) {
    return (
      <>
        <div className="wf-topbar">
          <span className="wf-h2 wf-grow">Practising: {title}</span>
          {!p.done && <ResultChips p={p} />}
          {!phone && !p.done && <button className="wf-btn" onClick={p.stop}>Stop</button>}
        </div>
        {p.done ? (
          <div className="wf-pad" style={{ margin: phone ? 0 : "60px auto" }}><SummaryBody p={p} onBack={() => undefined} /></div>
        ) : phone ? (
          <>
            <div className="wf-col wf-pad"><StatusStrip p={p} /><Board /></div>
            <div className="wf-actionbar"><button className="wf-btn" onClick={p.stop}>Stop</button><DrillControls p={p} /></div>
          </>
        ) : (
          <div className="wf-row wf-pad" style={{ alignItems: "start", justifyContent: "center" }}>
            <div style={{ width: 520 }}><Board /></div>
            <div className="wf-col" style={{ width: 320 }}>
              <StatusStrip p={p} />
              <Box label="Line"><div className="wf-mono">1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 …</div></Box>
              <div className="wf-row"><DrillControls p={p} /></div>
            </div>
          </div>
        )}
      </>
    );
  }

  const studyItem = (id: string | null, name: string, d: number) => (
    <button key={id ?? "all"} className={`wf-navlink ${page === "recall" && scope === id ? "on" : ""}`} style={{ display: "flex", gap: 6, padding: "5px 10px", fontSize: 13 }} onClick={() => pick(id)}>
      <span className="wf-grow" style={{ textAlign: "left" }}>{name}</span>
      {d > 0 && <span className="wf-due">{d}</span>}
    </button>
  );

  const studiesTree = (
    <div className="wf-col" style={{ gap: 2 }}>
      {studyItem(null, "All Studies", DUE.length)}
      {(["White", "Black"] as const).map((color) => (
        <div key={color} className="wf-col" style={{ gap: 2 }}>
          <div className="wf-label" style={{ margin: "6px 10px 0" }}>{color === "White" ? "○ White" : "● Black"}</div>
          {STUDIES.filter((s) => s.color === color).map((s) => studyItem(s.id, s.name, s.due))}
        </div>
      ))}
    </div>
  );

  // ---------- C's header ----------
  const header = (
    <div className="wf-col">
      <div className="wf-row" style={{ alignItems: "center", flexWrap: "wrap" }}>
        <div className="wf-grow">
          {phone ? (
            <button className="wf-btn link" style={{ color: "var(--ink)", textDecoration: "none" }} onClick={() => setSheet("studies")}>
              <span className="wf-h1">{title} ▾</span>
            </button>
          ) : <div className="wf-h1">{title}</div>}
          <button className="wf-btn link" onClick={() => setTab("progress")}>Miss Rate {study ? study.miss : "24%"} ↓ from 29%</button>
        </div>
        <button className={`wf-btn primary ${phone ? "" : "big"}`} disabled={!due} onClick={p.start}>Practise {due} Due</button>
      </div>
      <GameFiltersBar onOpen={phone ? () => setSheet("filters") : undefined} />
      <div className="wf-tabs">
        <button className={tab === "gaps" ? "on" : ""} onClick={() => setTab("gaps")}>Recall Gaps</button>
        <button className={tab === "progress" ? "on" : ""} onClick={() => setTab("progress")}>Progress</button>
      </div>
    </div>
  );

  const recall = (
    <div className="wf-col" style={{ maxWidth: 900 }}>
      {header}
      {tab === "progress" ? <ProgressBody /> : gap ? (
        <>
          <button className="wf-btn link" onClick={() => setGapN(null)}>‹ All gaps in {title}</button>
          {phone ? <GapDetailBody gap={gap} onDrill={p.start} /> : (
            <div className="wf-row" style={{ alignItems: "start" }}><div style={{ width: 360 }}><Board label="Gap position" /></div><div className="wf-grow"><GapDetailBody gap={gap} board={false} onDrill={p.start} /></div></div>
          )}
        </>
      ) : (
        <>
          <TotalsLine />
          {GAPS.filter((g) => !study || g.name.replace(/[–-]\s?/g, "").startsWith(study.name.split(" ")[0] ?? "")).map((g) => <GapRow key={g.n} gap={g} onClick={() => setGapN(g.n)} />)}
        </>
      )}
    </div>
  );

  const body = page === "recall" ? recall : page === "openings" ? <DistributionBody phone={phone} /> : <div className="wf-col" style={{ maxWidth: 640 }}><AccountBody /><NotRepertoireBody /></div>;

  if (phone) {
    return (
      <>
        <div className="wf-topbar"><span className="wf-logo wf-grow">♟</span><SyncStatus compact /></div>
        <div className="wf-col wf-pad wf-grow">{body}</div>
        <div className="wf-tabbar">
          {(["recall", "openings", "settings"] as const).map((k) => (
            <button key={k} className={page === k ? "on" : ""} onClick={() => setPage(k)}>{{ recall: "Recall", openings: "Distribution", settings: "Settings" }[k]}</button>
          ))}
        </div>
        {sheet && (
          <>
            <div className="wf-scrim" onClick={() => setSheet(null)} />
            <div className="wf-sheet">
              {sheet === "filters" ? <GameFiltersFull /> : studiesTree}
              <button className="wf-btn primary" style={{ marginTop: 12, width: "100%" }} onClick={() => setSheet(null)}>Done</button>
            </div>
          </>
        )}
      </>
    );
  }

  return (
    <div className="wf-row wf-grow" style={{ gap: 0 }}>
      <div className="wf-sidebar" style={{ width: 240 }}>
        <div className="wf-logo" style={{ marginBottom: 12 }}>♟ Opening Analyzer</div>
        <button className={`wf-navlink ${page === "recall" ? "on" : ""}`} onClick={() => pick(scope)}>Recall</button>
        <div style={{ paddingLeft: 8 }}>{studiesTree}</div>
        <div style={{ height: 8 }} />
        <button className={`wf-navlink ${page === "openings" ? "on" : ""}`} onClick={() => setPage("openings")}>Opening Distribution</button>
        <button className={`wf-navlink ${page === "settings" ? "on" : ""}`} onClick={() => setPage("settings")}>Settings</button>
        <div style={{ marginTop: "auto" }}><Box><div className="wf-muted">samplepawn (Chess.com)</div><SyncStatus /></Box></div>
      </div>
      <div className="wf-col wf-pad wf-grow">{body}</div>
    </div>
  );
}

export const answers = {
  name: "Sidebar + scoped header",
  home: "Recall view for All Studies. The top is C's: title, Miss Rate inline (opens Progress), one 'Practise N Due' button, compact filter chips, then Recall Gaps / Progress tabs.",
  practice: "B's full-screen focus mode with no nav, scoped to the Study picked. Ends on a summary, then back.",
  where: "Progress panel is a tab in the Recall view. Opening Distribution and Settings (with the accounts) are sidebar items.",
  filters: "The Studies list nests in the sidebar under Recall, with Due badges: picking one is the Study filter. The other Game Filters are chips under the title. Sync sits at the sidebar's foot.",
  nav: "B's left sidebar on desktop. On phone, bottom tabs, and the title opens the Studies list as a sheet.",
};
