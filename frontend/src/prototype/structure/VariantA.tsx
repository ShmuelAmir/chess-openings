// PROTOTYPE (#138). Variant A, "Workspace": today's three pages, tidied.
// The Recall view is a three-pane workspace; practice happens in place in the right pane.
import { useState } from "react";
import {
  AccountBody, Board, Box, DistributionBody, DrillControls, DueHero, GAPS, GameFiltersBar, GameFiltersFull,
  GapDetailBody, GapRow, MissRateHeadline, NotRepertoireBody, ProgressBody, ResultChips, StatusStrip,
  StudiesList, SummaryBody, SyncStatus, TotalsLine, usePractice,
} from "./shared";

type Page = "recall" | "openings" | "settings";

export default function VariantA({ phone }: { phone: boolean }) {
  const [page, setPage] = useState<Page>("recall");
  const [sel, setSel] = useState<number | null>(phone ? null : 1);
  const [pane, setPane] = useState<"gap" | "progress">("gap");
  const [study, setStudy] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const p = usePractice();
  const gap = GAPS.find((g) => g.n === sel) ?? null;
  const drillGap = () => p.start();

  const nav = (
    <>
      {(["recall", "openings", "settings"] as const).map((k) => (
        <button key={k} className={`wf-navlink ${page === k ? "on" : ""}`} onClick={() => setPage(k)}>
          {{ recall: "Recall Gaps", openings: "Opening Distribution", settings: "Settings" }[k]}
        </button>
      ))}
    </>
  );

  const practicePane = (
    <div className="wf-col">
      {p.done ? (
        <SummaryBody p={p} onBack={() => setPane("gap")} />
      ) : (
        <>
          <div className="wf-row" style={{ alignItems: "center" }}>
            <div className="wf-h2 wf-grow">Practice session</div>
            <button className="wf-btn" onClick={p.stop}>Stop</button>
          </div>
          <StatusStrip p={p} />
          <Board />
          <ResultChips p={p} />
          <div className="wf-row"><DrillControls p={p} /></div>
        </>
      )}
    </div>
  );

  // ---------- phone ----------
  if (phone) {
    const inPractice = p.active || p.done;
    return (
      <>
        <div className="wf-topbar"><span className="wf-logo wf-grow">♟ Opening Analyzer</span><SyncStatus compact /></div>
        <div className="wf-col wf-pad wf-grow">
          {page === "recall" && inPractice && practicePane}
          {page === "recall" && !inPractice && gap && (
            <>
              <button className="wf-btn link" onClick={() => setSel(null)}>‹ Recall Gaps</button>
              <GapDetailBody gap={gap} onDrill={drillGap} />
            </>
          )}
          {page === "recall" && !inPractice && !gap && pane === "progress" && (
            <ProgressBody onClose={() => setPane("gap")} />
          )}
          {page === "recall" && !inPractice && !gap && pane !== "progress" && (
            <>
              <GameFiltersBar onOpen={() => setSheet(true)} />
              <DueHero compact onPractise={p.start} />
              <MissRateHeadline onOpen={() => setPane("progress")} />
              {GAPS.map((g) => <GapRow key={g.n} gap={g} onClick={() => setSel(g.n)} />)}
            </>
          )}
          {page === "openings" && <DistributionBody phone />}
          {page === "settings" && <><AccountBody /><NotRepertoireBody /></>}
        </div>
        {!inPractice && (
          <div className="wf-tabbar">
            {(["recall", "openings", "settings"] as const).map((k) => (
              <button key={k} className={page === k ? "on" : ""} onClick={() => setPage(k)}>
                {{ recall: "Recall", openings: "Distribution", settings: "Settings" }[k]}
              </button>
            ))}
          </div>
        )}
        {sheet && (
          <>
            <div className="wf-scrim" onClick={() => setSheet(false)} />
            <div className="wf-sheet">
              <GameFiltersFull />
              <div className="wf-label" style={{ marginTop: 12 }}>Studies</div>
              <StudiesList selected={study} onSelect={setStudy} />
              <button className="wf-btn primary" style={{ marginTop: 12, width: "100%" }} onClick={() => setSheet(false)}>Done</button>
            </div>
          </>
        )}
      </>
    );
  }

  // ---------- desktop ----------
  return (
    <>
      <div className="wf-topbar">
        <span className="wf-logo">♟ Opening Analyzer</span>
        {nav}
        <span className="wf-grow" />
        <SyncStatus />
        <span className="wf-chip">S ▾</span>
      </div>
      {page === "recall" && (
        <div className="wf-row wf-pad wf-grow" style={{ alignItems: "start" }}>
          <Box style={{ width: 230 }} className={p.active ? "wf-locked" : ""}>
            <GameFiltersFull />
            <div className="wf-label" style={{ marginTop: 16 }}>Studies</div>
            <StudiesList selected={study} onSelect={setStudy} />
          </Box>
          <div className={`wf-col wf-grow ${p.active ? "wf-locked" : ""}`}>
            <DueHero compact onPractise={p.start} />
            <MissRateHeadline open={pane === "progress"} onOpen={() => setPane(pane === "progress" ? "gap" : "progress")} />
            <TotalsLine />
            {GAPS.map((g) => <GapRow key={g.n} gap={g} selected={g.n === sel} onClick={() => { setSel(g.n); setPane("gap"); }} />)}
          </div>
          <Box style={{ width: 360 }}>
            {p.active || p.done ? practicePane : pane === "progress" ? <ProgressBody onClose={() => setPane("gap")} /> : gap && <GapDetailBody gap={gap} onDrill={drillGap} />}
          </Box>
        </div>
      )}
      {page === "openings" && <div className="wf-pad"><DistributionBody /></div>}
      {page === "settings" && <div className="wf-col wf-pad" style={{ maxWidth: 640 }}><AccountBody /><NotRepertoireBody /></div>}
    </>
  );
}

export const answers = {
  name: "Workspace",
  home: "Recall view, as a three-pane workspace: filters + Studies | Due count, Practise, Miss Rate, ranked list | detail pane.",
  practice: "In place: the right pane becomes the drill; the list and filters lock. Full screen on phone.",
  where: "Progress panel swaps into the right pane. Opening Distribution is its own page. Settings is a page holding not-repertoire and the linked accounts.",
  filters: "Recall filters in the left rail; Opening Distribution keeps its own. Sync status sits in the top bar.",
  nav: "Top bar on desktop; bottom tabs (Recall, Distribution, Settings) on phone.",
};
