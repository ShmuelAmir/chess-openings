// PROTOTYPE: "Opening Distribution and Settings screens" (#144), map "Redesign the site" (#136).
// Three variants of each page, on the real routes with the live sample account:
//   /openings?variant=A|B|C   /settings?variant=A|B|C   (&device=phone for the 390px frame)
// Without ?variant the routes show today's pages. The shell is the approved one (#138 D, #140 C) in
// the approved look (#141 C). Throwaway: lives on the prototype/distribution-settings branch, never merged.
import { useEffect, useState } from "react";
import "../structure/prototype.css";
import "../visual/visual.css";
import "./distset.css";
import { PhTabbar, PhTop, Side, useDistribution, useSettings, type Page } from "./shared";
import { DIST_ANSWERS, DistA, DistB, DistC } from "./Distribution";
import { SET_ANSWERS, SetA, SetB, SetC, SetD } from "./Settings";

const KEYS = ["A", "B", "C", "D"] as const;
type Key = (typeof KEYS)[number];
// D is the picked Settings mix; on the Opening Distribution it shows A, the pick there
const DIST = { A: DistA, B: DistB, C: DistC, D: DistA };
const SET = { A: SetA, B: SetB, C: SetC, D: SetD };

function read(page: Page) {
  const sp = new URLSearchParams(window.location.search);
  const v = sp.get("variant") as Key;
  return { page, v: KEYS.includes(v) ? v : "A", phone: sp.get("device") === "phone" };
}

export default function DistSetPrototype({ page }: { page: Page }) {
  const [st, setSt] = useState(() => read(page));
  const [notes, setNotes] = useState(new URLSearchParams(window.location.search).get("notes") !== "off");
  const dist = useDistribution();
  const settings = useSettings();

  const go = (next: Partial<typeof st>) => {
    const s = { ...st, ...next };
    const sp = new URLSearchParams({ variant: s.v, device: s.phone ? "phone" : "desktop" });
    window.history.replaceState(null, "", `/${s.page}?${sp}`);
    setSt(s);
  };
  const step = (d: number) => go({ v: KEYS[(KEYS.indexOf(st.v) + d + KEYS.length) % KEYS.length]! });
  const setPage = (p: Page) => go({ page: p });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const answers = (st.page === "openings" ? DIST_ANSWERS[st.v === "D" ? "A" : st.v] : SET_ANSWERS[st.v])!;
  const pane =
    st.page === "openings"
      ? (() => { const C = DIST[st.v]; return <C dist={dist} phone={st.phone} />; })()
      : (() => { const C = SET[st.v]; return <C s={settings} phone={st.phone} />; })();

  return (
    <div className="wf vd-stage-wrap">
      <div className={`vd vd-C ${st.phone ? "vd-phone-stage" : ""}`}>
        {st.phone ? (
          <div className="vd-phone-frame">
            <div className="vd-ph">
              <PhTop title={st.page === "openings" ? "Opening Distribution" : "Settings"} />
              <div className="ds-ph-body">{pane}</div>
              <PhTabbar page={st.page} setPage={setPage} />
            </div>
          </div>
        ) : (
          <div className="vd-app">
            <Side page={st.page} setPage={setPage} />
            <main className="ds-main">{pane}</main>
          </div>
        )}
      </div>
      {notes && (
        <dl className="wf-answers" style={{ top: 16, bottom: "auto", width: 340, maxHeight: "calc(100vh - 110px)", overflow: "auto" }}>
          <div style={{ fontWeight: 800 }}>{st.page === "openings" ? "Opening Distribution" : "Settings"} · {st.v}: {answers.name}</div>
          {answers.notes.map((n) => <dd key={n} style={{ margin: "6px 0" }}>• {n}</dd>)}
          <dd className="ds-note-foot">Live sample data. Sign out and Change are stubbed; Sync and the Studies list are live (in memory).</dd>
        </dl>
      )}
      {import.meta.env.MODE !== "production" && (
        <div className="wf-switcher" style={{ flexWrap: "wrap", justifyContent: "center", maxWidth: 900 }}>
          <button onClick={() => step(-1)}>←</button>
          <span>{st.v} ({answers.name})</span>
          <button onClick={() => step(1)}>→</button>
          <span style={{ opacity: 0.6 }}>|</span>
          <button className={st.page === "openings" ? "on" : ""} onClick={() => setPage("openings")}>Opening Distribution</button>
          <button className={st.page === "settings" ? "on" : ""} onClick={() => setPage("settings")}>Settings</button>
          <span style={{ opacity: 0.6 }}>|</span>
          <button className={!st.phone ? "on" : ""} onClick={() => go({ phone: false })}>Desktop</button>
          <button className={st.phone ? "on" : ""} onClick={() => go({ phone: true })}>Phone</button>
          <button className={notes ? "on" : ""} onClick={() => setNotes(!notes)}>Notes</button>
        </div>
      )}
    </div>
  );
}
