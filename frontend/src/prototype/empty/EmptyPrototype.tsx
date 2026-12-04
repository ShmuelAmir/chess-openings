// PROTOTYPE: "First-run and empty states" (#142), map "Redesign the site" (#136).
// Three strategies for every state where the Recall view has nothing normal to show, on /prototype/empty:
// ?variant=A|B|C, ?state=<StateKey>, ?sub=0|1, ?device=desktop|phone. All in the approved look (#141 C).
// Throwaway: lives on the prototype/empty-states branch, never merged.
import { useEffect, useState } from "react";
import "../structure/prototype.css";
import "../visual/visual.css";
import "./empty.css";
import { STATES, SUBS, type StateKey, type Sub } from "./shared";
import * as A from "./VariantA";
import * as B from "./VariantB";
import * as C from "./VariantC";

const VARIANTS = [
  { key: "A", ...A },
  { key: "B", ...B },
  { key: "C", ...C },
];

function readParams() {
  const sp = new URLSearchParams(window.location.search);
  const v = VARIANTS.findIndex((x) => x.key === sp.get("variant"));
  const s = sp.get("state") as StateKey;
  return {
    v: v < 0 ? 0 : v,
    state: STATES.some((x) => x.key === s) ? s : ("signedOut" as StateKey),
    sub: (sp.get("sub") === "1" ? 1 : 0) as Sub,
    phone: sp.get("device") === "phone",
  };
}

export default function EmptyPrototype() {
  const [st, setSt] = useState(readParams);
  const [notes, setNotes] = useState(new URLSearchParams(window.location.search).get("notes") !== "off");
  const variant = VARIANTS[st.v]!;

  const go = (next: Partial<typeof st>) => {
    const s = { ...st, ...next };
    const sp = new URLSearchParams({ variant: VARIANTS[s.v]!.key, state: s.state, sub: String(s.sub), device: s.phone ? "phone" : "desktop" });
    window.history.replaceState(null, "", `?${sp}`);
    setSt(s);
  };
  const step = (d: number) => go({ v: (st.v + d + VARIANTS.length) % VARIANTS.length });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, [contenteditable]")) return;
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const props = { state: st.state, sub: st.sub, setSub: (sub: Sub) => go({ sub }), go: (state: StateKey) => go({ state, sub: 0 }) };
  const subs = SUBS[st.state];
  return (
    <div className="wf vd-stage-wrap">
      <div className={`vd vd-C ${st.phone ? "vd-phone-stage" : ""}`}>
        {st.phone ? <div className="vd-phone-frame"><variant.Phone {...props} /></div> : <variant.Desktop {...props} />}
      </div>
      {notes && (
        <dl className="wf-answers" style={{ top: 16, bottom: "auto", width: 360, maxHeight: "calc(100vh - 140px)", overflow: "auto" }}>
          <div style={{ fontWeight: 800 }}>{variant.key}: {variant.NAME}</div>
          {STATES.map((s) => (
            <div key={s.key} style={{ opacity: s.key === st.state ? 1 : 0.45 }}>
              <dt>{s.label}</dt>
              <dd>{variant.ANSWERS[s.key]}</dd>
            </div>
          ))}
        </dl>
      )}
      {import.meta.env.MODE !== "production" && (
        <div className="wf-switcher" style={{ flexWrap: "wrap", justifyContent: "center", maxWidth: 1100 }}>
          <button onClick={() => step(-1)}>←</button>
          <span>{variant.key} ({variant.NAME})</span>
          <button onClick={() => step(1)}>→</button>
          <span style={{ opacity: 0.6 }}>|</span>
          {STATES.map((s) => <button key={s.key} className={st.state === s.key ? "on" : ""} onClick={() => go({ state: s.key, sub: 0 })}>{s.label}</button>)}
          {subs && (
            <>
              <span style={{ opacity: 0.6 }}>|</span>
              {subs.map((label, i) => <button key={label} className={st.sub === i ? "on" : ""} onClick={() => go({ sub: i as Sub })}>{label}</button>)}
            </>
          )}
          <span style={{ opacity: 0.6 }}>|</span>
          <button className={!st.phone ? "on" : ""} onClick={() => go({ phone: false })}>Desktop</button>
          <button className={st.phone ? "on" : ""} onClick={() => go({ phone: true })}>Phone</button>
          <button className={notes ? "on" : ""} onClick={() => setNotes(!notes)}>Notes</button>
        </div>
      )}
    </div>
  );
}
