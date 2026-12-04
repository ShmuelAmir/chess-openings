// PROTOTYPE (#138). Variant B, "Launcher + focus mode": the Recall view is one column
// that leads with the Due count; practice leaves the site chrome entirely.
import { useState } from "react";
import {
  AccountBody, Board, Box, DistributionBody, DrillControls, DueHero, GAPS, GameFiltersBar, GameFiltersFull,
  GapDetailBody, GapRow, MissRateHeadline, NotRepertoireBody, ProgressBody, ResultChips, STUDIES, StatusStrip,
  SummaryBody, SyncStatus, TotalsLine, usePractice,
} from "./shared";

type Page = "recall" | "openings" | "settings";
const LABEL: Record<Page, string> = { recall: "Recall", openings: "Opening Distribution", settings: "Settings" };

export default function VariantB({ phone }: { phone: boolean }) {
  const [page, setPage] = useState<Page>("recall");
  const [open, setOpen] = useState<number | null>(null);
  const [progress, setProgress] = useState(false);
  const [studies, setStudies] = useState<string[]>([]);
  const [sheet, setSheet] = useState(false);
  const p = usePractice();

  // ---------- focus mode: no site chrome at all ----------
  if (p.active || p.done) {
    return (
      <>
        <div className="wf-topbar">
          <span className="wf-h2 wf-grow">Practice session</span>
          {!p.done && <ResultChips p={p} />}
          {!phone && !p.done && <button className="wf-btn" onClick={p.stop}>Stop</button>}
        </div>
        {p.done ? (
          <div className="wf-pad" style={{ margin: phone ? 0 : "60px auto" }}>
            <SummaryBody p={p} onBack={() => setPage("recall")} />
          </div>
        ) : phone ? (
          <>
            <div className="wf-col wf-pad"><StatusStrip p={p} /><Board /><div className="wf-mono">1.e4 c5 2.Nf3 d6 3.d4 …</div></div>
            <div className="wf-actionbar"><button className="wf-btn" onClick={p.stop}>Stop</button><DrillControls p={p} /></div>
          </>
        ) : (
          <div className="wf-row wf-pad" style={{ alignItems: "start", justifyContent: "center" }}>
            <div style={{ width: 520 }}><Board /></div>
            <div className="wf-col" style={{ width: 320 }}>
              <StatusStrip p={p} />
              <Box label="Line"><div className="wf-mono">1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 …</div></Box>
              <div className="wf-row"><DrillControls p={p} /></div>
              <div className="wf-muted">Game Filters locked during practice</div>
            </div>
          </div>
        )}
      </>
    );
  }

  const studyChips = (
    <div className="wf-row" style={{ flexWrap: "wrap", gap: 6 }}>
      <span className="wf-label" style={{ margin: 0, alignSelf: "center" }}>Studies</span>
      {STUDIES.map((s) => {
        const on = studies.includes(s.id);
        return (
          <button key={s.id} className={`wf-chip ${on ? "on" : ""}`} onClick={() => setStudies(on ? studies.filter((x) => x !== s.id) : [...studies, s.id])}>
            {s.color === "White" ? "○" : "●"} {s.name} · {s.gaps}
          </button>
        );
      })}
    </div>
  );

  const recall = (
    <div className="wf-col" style={{ maxWidth: 760, width: "100%", margin: "0 auto" }}>
      {phone ? <GameFiltersBar onOpen={() => setSheet(true)} /> : <Box className="dashed"><div className="wf-col"><GameFiltersBar />{studyChips}</div></Box>}
      <DueHero compact={phone} onPractise={p.start} />
      <MissRateHeadline open={progress} onOpen={() => setProgress(!progress)} />
      {progress && <Box><ProgressBody /></Box>}
      <div className="wf-row" style={{ alignItems: "baseline", flexWrap: "wrap", gap: 4 }}><div className="wf-h2 wf-grow">Recall Gaps</div><TotalsLine /></div>
      {GAPS.map((g) => (
        <GapRow key={g.n} gap={g} selected={open === g.n} onClick={() => setOpen(open === g.n ? null : g.n)}>
          {open === g.n && (
            <Box className="fill">
              {phone ? <GapDetailBody gap={g} onDrill={p.start} /> : (
                <div className="wf-row"><div style={{ width: 220 }}><Board label="Gap position" /></div><div className="wf-grow"><GapDetailBody gap={g} board={false} onDrill={p.start} /></div></div>
              )}
            </Box>
          )}
        </GapRow>
      ))}
    </div>
  );

  const body = (
    <>
      {page === "recall" && recall}
      {page === "openings" && <DistributionBody phone={phone} />}
      {page === "settings" && <div className="wf-col" style={{ maxWidth: 640 }}><AccountBody /><NotRepertoireBody /></div>}
    </>
  );

  if (phone) {
    return (
      <>
        <div className="wf-topbar"><span className="wf-logo wf-grow">♟ {LABEL[page]}</span><SyncStatus compact /></div>
        <div className="wf-col wf-pad wf-grow">{body}</div>
        <div className="wf-tabbar">
          {(Object.keys(LABEL) as Page[]).map((k) => (
            <button key={k} className={page === k ? "on" : ""} onClick={() => setPage(k)}>{k === "openings" ? "Distribution" : LABEL[k]}</button>
          ))}
        </div>
        {sheet && (
          <>
            <div className="wf-scrim" onClick={() => setSheet(false)} />
            <div className="wf-sheet"><GameFiltersFull /><div style={{ marginTop: 12 }}>{studyChips}</div><button className="wf-btn primary" style={{ marginTop: 12, width: "100%" }} onClick={() => setSheet(false)}>Done</button></div>
          </>
        )}
      </>
    );
  }

  return (
    <div className="wf-row wf-grow" style={{ gap: 0 }}>
      <div className="wf-sidebar">
        <div className="wf-logo" style={{ marginBottom: 12 }}>♟ Opening Analyzer</div>
        {(Object.keys(LABEL) as Page[]).map((k) => (
          <button key={k} className={`wf-navlink ${page === k ? "on" : ""}`} onClick={() => setPage(k)}>
            {LABEL[k]} {k === "recall" && <span className="wf-due">5</span>}
          </button>
        ))}
        <div style={{ marginTop: "auto" }} className="wf-col">
          <Box><div className="wf-muted">samplepawn (Chess.com)</div><SyncStatus /></Box>
        </div>
      </div>
      <div className="wf-col wf-pad wf-grow">{body}</div>
    </div>
  );
}

export const answers = {
  name: "Launcher + focus mode",
  home: "Recall view as one column: Game Filters + Studies chips, a big 'N Due · Practise' block, Miss Rate headline, then the ranked list. Gap detail expands in the row.",
  practice: "Its own full-screen mode with no nav: board-left, tools-right on desktop; bottom action bar on phone. Ends on a summary, then back to the Recall view.",
  where: "Progress panel expands inline under the Miss Rate headline (still in the Recall view). Opening Distribution is its own page. Settings holds the linked accounts and not-repertoire.",
  filters: "Recall filters in a bar across the top of the column (a sheet on phone). Sync status and the linked account sit at the sidebar's foot.",
  nav: "Left sidebar on desktop, with a Due badge on Recall; bottom tabs on phone. Hidden during practice.",
};
