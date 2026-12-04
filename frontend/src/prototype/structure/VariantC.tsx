// PROTOTYPE (#138). Variant C, "Study-first": the Studies list is the navigation.
// Picking a Study (or All Studies) sets the Study filter; everything else is scoped to it.
import { useState } from "react";
import {
  AccountBody, Board, Box, DUE, DistributionBody, DrillControls, GAPS, GameFiltersBar, GameFiltersFull,
  GapDetailBody, GapRow, NotRepertoireBody, ProgressBody, ResultChips, STUDIES, StatusStrip,
  SummaryBody, SyncStatus, TotalsLine, usePractice,
} from "./shared";

type Page = "recall" | "openings" | "settings";

export default function VariantC({ phone }: { phone: boolean }) {
  const [page, setPage] = useState<Page>("recall");
  const [scope, setScope] = useState<string | null>(phone ? "home" : null); // null = All Studies; "home" = phone Studies list
  const [tab, setTab] = useState<"gaps" | "progress">("gaps");
  const [gapN, setGapN] = useState<number | null>(null);
  const [menu, setMenu] = useState(false);
  const [sheet, setSheet] = useState(false);
  const p = usePractice();

  const study = STUDIES.find((s) => s.id === scope);
  const title = study ? study.name : "All Studies";
  const due = study ? study.due : DUE.length;
  const gap = GAPS.find((g) => g.n === gapN);

  const studiesNav = (
    <div className="wf-col" style={{ gap: 6 }}>
      <button className={`wf-gap ${scope === null ? "sel" : ""}`} onClick={() => { setScope(null); setGapN(null); }}>
        <span className="wf-grow"><b>All Studies</b><div className="wf-muted">Miss Rate 24% · 6 gaps</div></span>
        <span className="wf-due">{DUE.length} Due</span>
      </button>
      {(["White", "Black"] as const).map((color) => (
        <div key={color} className="wf-col" style={{ gap: 4 }}>
          <div className="wf-label" style={{ marginTop: 6 }}>{color === "White" ? "○ White" : "● Black"}</div>
          {STUDIES.filter((s) => s.color === color).map((s) => (
            <button key={s.id} className={`wf-gap ${scope === s.id ? "sel" : ""}`} onClick={() => { setScope(s.id); setGapN(null); }}>
              <span className="wf-grow">{s.name}<div className="wf-muted">Miss Rate {s.miss} · {s.gaps} gaps</div></span>
              {s.due > 0 && <span className="wf-due">{s.due} Due</span>}
            </button>
          ))}
        </div>
      ))}
    </div>
  );

  const practice = p.done ? (
    <SummaryBody p={p} onBack={() => undefined} />
  ) : (
    <div className="wf-col">
      <div className="wf-row" style={{ alignItems: "center" }}>
        <div className="wf-h2 wf-grow">Practising: {title}</div>
        <ResultChips p={p} />
        {!phone && <button className="wf-btn" onClick={p.stop}>Stop</button>}
      </div>
      <div className={phone ? "wf-col" : "wf-row"} style={{ alignItems: "start" }}>
        <div style={phone ? undefined : { width: 440 }}><Board /></div>
        <div className="wf-col wf-grow"><StatusStrip p={p} />{!phone && <div className="wf-row"><DrillControls p={p} /></div>}</div>
      </div>
    </div>
  );

  const scopeView = (
    <div className="wf-col">
      <div className="wf-row" style={{ alignItems: "center", flexWrap: "wrap" }}>
        {phone && <button className="wf-btn link" onClick={() => setScope("home")}>‹ Studies</button>}
        <div className="wf-grow">
          <div className="wf-h1">{title}</div>
          <div className="wf-muted">{study ? `${study.color} · ` : ""}Miss Rate {study ? study.miss : "24%"} ↓</div>
        </div>
        <button className="wf-btn primary big" disabled={!due} onClick={p.start}>Practise {due} Due</button>
      </div>
      <GameFiltersBar onOpen={phone ? () => setSheet(true) : undefined} />
      <div className="wf-tabs">
        <button className={tab === "gaps" ? "on" : ""} onClick={() => setTab("gaps")}>Recall Gaps</button>
        <button className={tab === "progress" ? "on" : ""} onClick={() => setTab("progress")}>Progress</button>
      </div>
      {tab === "progress" ? <ProgressBody /> : gap ? (
        <>
          <button className="wf-btn link" onClick={() => setGapN(null)}>‹ All gaps in {title}</button>
          {phone ? <GapDetailBody gap={gap} onDrill={p.start} /> : (
            <div className="wf-row" style={{ alignItems: "start" }}><div style={{ width: 380 }}><Board label="Gap position" /></div><div className="wf-grow"><GapDetailBody gap={gap} board={false} onDrill={p.start} /></div></div>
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

  const topbar = (
    <div className="wf-topbar" style={{ position: "relative" }}>
      <span className="wf-logo">♟ {phone ? "" : "Opening Analyzer"}</span>
      {!p.active && (
        <>
          <button className={`wf-navlink ${page === "recall" ? "on" : ""}`} onClick={() => setPage("recall")}>Recall</button>
          <button className={`wf-navlink ${page === "openings" ? "on" : ""}`} onClick={() => setPage("openings")}>{phone ? "Distribution" : "Opening Distribution"}</button>
        </>
      )}
      <span className="wf-grow" />
      {!phone && <SyncStatus />}
      <button className="wf-chip" onClick={() => setMenu(!menu)}>S ▾</button>
      {menu && (
        <Box className="wf-menu">
          <div className="wf-col" style={{ gap: 6 }}>
            <div>Lichess: <b>sample</b></div>
            <div>Chess.com: <b>samplepawn</b></div>
            <SyncStatus />
            <button className="wf-btn" onClick={() => { setPage("settings"); setMenu(false); }}>Settings</button>
          </div>
        </Box>
      )}
    </div>
  );

  let main;
  if (page === "openings") main = <DistributionBody phone={phone} />;
  else if (page === "settings") main = <div className="wf-col" style={{ maxWidth: 640 }}><AccountBody /><NotRepertoireBody /></div>;
  else if (p.active || p.done) main = practice;
  else if (phone && scope === "home") main = studiesNav;
  else main = scopeView;

  if (phone) {
    return (
      <>
        {topbar}
        <div className="wf-col wf-pad wf-grow">{main}</div>
        {p.active && <div className="wf-actionbar"><button className="wf-btn" onClick={p.stop}>Stop</button><DrillControls p={p} /></div>}
        {sheet && (
          <>
            <div className="wf-scrim" onClick={() => setSheet(false)} />
            <div className="wf-sheet"><GameFiltersFull /><button className="wf-btn primary" style={{ marginTop: 12, width: "100%" }} onClick={() => setSheet(false)}>Done</button></div>
          </>
        )}
      </>
    );
  }

  return (
    <>
      {topbar}
      {page === "recall" ? (
        <div className="wf-row wf-pad wf-grow" style={{ alignItems: "start" }}>
          <div style={{ width: 270 }} className={p.active ? "wf-locked" : ""}>{studiesNav}</div>
          <Box className="wf-grow">{main}</Box>
        </div>
      ) : (
        <div className="wf-pad">{main}</div>
      )}
    </>
  );
}

export const answers = {
  name: "Study-first",
  home: "Recall view whose left column is the Studies list as navigation (All Studies at the top, each Study with its Due count and Miss Rate). The main pane is scoped to the pick: 'Practise N Due', then tabs.",
  practice: "Replaces the main pane, scoped to the selected Study; the Studies list locks. Phone: full screen with a bottom action bar.",
  where: "Progress panel is a tab beside Recall Gaps, scoped to the Study. Gap detail drills down inside the pane. Opening Distribution is a second top-level tab. Settings and the accounts live behind the avatar menu.",
  filters: "Picking a Study IS the Study filter; the other Game Filters are a compact bar in the pane. Distribution keeps its own filters. Sync sits in the top bar and the avatar menu.",
  nav: "Two top-level tabs (Recall, Opening Distribution) plus the avatar menu. On phone the Studies list is the home screen, with no bottom tabs.",
};
