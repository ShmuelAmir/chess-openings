// PROTOTYPE: "Visual direction" (#141), map "Redesign the site" (#136). Three visual directions on the
// approved structure and flow, on /prototype/visual: ?variant=A|B|C, ?screen=recall|progress|session|results,
// ?device=desktop|phone, ?due=some|none. Same markup in every direction; only the look changes.
// Throwaway: lives on the prototype/visual-direction branch, never merged.
import { useEffect, useState } from "react";
import { THEMES } from "./themes";
import { Desktop, Phone, useSession, type Screen } from "./screens";
import "../structure/prototype.css";
import "./visual.css";

const SCREENS: Screen[] = ["recall", "progress", "session", "results"];

function readParams() {
  const sp = new URLSearchParams(window.location.search);
  const v = THEMES.findIndex((t) => t.key === sp.get("variant"));
  const s = sp.get("screen") as Screen;
  return { v: v < 0 ? 0 : v, screen: SCREENS.includes(s) ? s : "recall", phone: sp.get("device") === "phone", noneDue: sp.get("due") === "none" };
}

export default function VisualPrototype() {
  const [st, setSt] = useState(readParams);
  const [notes, setNotes] = useState(new URLSearchParams(window.location.search).get("notes") !== "off");
  const theme = THEMES[st.v]!;

  const go = (next: Partial<typeof st>) => {
    const s = { ...st, ...next };
    const sp = new URLSearchParams();
    sp.set("variant", THEMES[s.v]!.key);
    sp.set("screen", s.screen);
    sp.set("device", s.phone ? "phone" : "desktop");
    sp.set("due", s.noneDue ? "none" : "some");
    window.history.replaceState(null, "", `?${sp}`);
    setSt(s);
  };
  const step = (d: number) => go({ v: (st.v + d + THEMES.length) % THEMES.length });
  const ses = useSession(st.noneDue);
  const nav = { screen: st.screen, go: (screen: Screen) => go({ screen }), noneDue: st.noneDue };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, [contenteditable]")) return;
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const a = theme.answers;
  return (
    <div className="wf vd-stage-wrap">
      <div className={`vd vd-${theme.key} ${st.phone ? "vd-phone-stage" : ""}`}>
        {st.phone ? (
          <div className="vd-phone-frame"><Phone theme={theme} nav={nav} ses={ses} /></div>
        ) : (
          <Desktop theme={theme} nav={nav} ses={ses} />
        )}
      </div>
      {notes && (
        <dl className="wf-answers" style={{ top: 16, bottom: "auto", width: 380, maxHeight: "calc(100vh - 110px)", overflow: "auto" }}>
          <div style={{ fontWeight: 800 }}>{theme.key}: {theme.name}</div>
          <dt>Palette</dt><dd>{a.palette}</dd>
          <dt>Type</dt><dd>{a.type}</dd>
          <dt>Density and shape</dt><dd>{a.density}</dd>
          <dt>Board</dt><dd>{a.board}</dd>
          <dt>Charts</dt><dd>{a.chart}</dd>
          <dt>Feel and risk</dt><dd>{a.why}</dd>
        </dl>
      )}
      {import.meta.env.MODE !== "production" && (
        <div className="wf-switcher" style={{ flexWrap: "wrap", justifyContent: "center", maxWidth: 900 }}>
          <button onClick={() => step(-1)}>←</button>
          <span>{theme.key} ({theme.name})</span>
          <button onClick={() => step(1)}>→</button>
          <span style={{ opacity: 0.6 }}>|</span>
          {SCREENS.map((s) => <button key={s} className={st.screen === s ? "on" : ""} onClick={() => go({ screen: s })}>{s}</button>)}
          <span style={{ opacity: 0.6 }}>|</span>
          <button className={!st.phone ? "on" : ""} onClick={() => go({ phone: false })}>Desktop</button>
          <button className={st.phone ? "on" : ""} onClick={() => go({ phone: true })}>Phone</button>
          <button className={st.noneDue ? "on" : ""} onClick={() => go({ noneDue: !st.noneDue })}>Nothing Due</button>
          <button className={notes ? "on" : ""} onClick={() => setNotes(!notes)}>Notes</button>
        </div>
      )}
    </div>
  );
}
