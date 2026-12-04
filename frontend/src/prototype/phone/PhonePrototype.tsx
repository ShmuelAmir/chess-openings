// PROTOTYPE: "Phone layout for the gap list and practice" (#140), part of the "Redesign the site"
// map (#136). Three phone layouts of the approved Recall view and Practice session (#138 variant D,
// #139 variant D) on /prototype/phone, switchable via ?variant=A|B|C, ?due=some|none and
// ?device=se|std|max|tab. "Reach" overlays the easy thumb zone. Throwaway: lives on the
// prototype/phone-layout branch, never merged.
import { useEffect, useState } from "react";
import VariantA, { answers as aA } from "./VariantA";
import VariantB, { answers as aB } from "./VariantB";
import VariantC, { answers as aC } from "./VariantC";
import { DEVICES } from "./pieces";
import "../structure/prototype.css";
import "./phone.css";

const VARIANTS = { A: { C: VariantA, answers: aA }, B: { C: VariantB, answers: aB }, C: { C: VariantC, answers: aC } } as const;
type Key = keyof typeof VARIANTS;
const KEYS = Object.keys(VARIANTS) as Key[];

function readParams() {
  const sp = new URLSearchParams(window.location.search);
  const v = sp.get("variant");
  const d = DEVICES.find((x) => x.key === sp.get("device")) ?? DEVICES[1];
  return { variant: (KEYS.includes(v as Key) ? v : "A") as Key, noneDue: sp.get("due") === "none", device: d.key };
}

export default function PhonePrototype() {
  const [state, setState] = useState(readParams);
  const { variant, noneDue } = state;
  const device = DEVICES.find((x) => x.key === state.device)!;
  const [notes, setNotes] = useState(true);
  const [reach, setReach] = useState(false);

  const go = (next: Partial<typeof state>) => {
    const s = { ...state, ...next };
    const sp = new URLSearchParams(window.location.search);
    sp.set("variant", s.variant);
    sp.set("due", s.noneDue ? "none" : "some");
    sp.set("device", s.device);
    window.history.replaceState(null, "", `?${sp}`);
    setState(s);
  };
  const step = (d: number) => go({ variant: KEYS[(KEYS.indexOf(variant) + d + KEYS.length) % KEYS.length] });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, [contenteditable]")) return;
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const { C, answers } = VARIANTS[variant];
  return (
    <div className="wf">
      <div className="wf-stage" style={{ justifyContent: notes ? "flex-start" : "center", paddingLeft: notes ? 40 : 16 }}>
        <div className="ph-screen" style={{ width: device.w, height: device.h }} key={`${variant}-${noneDue}-${device.key}`}>
          <C noneDue={noneDue} device={device} />
          {reach && <div className="ph-reach" style={{ height: "40%" }} />}
        </div>
      </div>
      {notes && (
        <dl className="wf-answers" style={{ top: 16, bottom: "auto", width: 420, maxHeight: "calc(100vh - 100px)", overflow: "auto" }}>
          <div style={{ fontWeight: 800 }}>{variant}: {answers.name}</div>
          <dt>Board size and placement</dt><dd>{answers.board}</dd>
          <dt>Move line and feedback</dt><dd>{answers.feedback}</dd>
          <dt>Game Filters and Study filter</dt><dd>{answers.filters}</dd>
          <dt>Thumb reach</dt><dd>{answers.thumb}</dd>
          <dt>Breakpoints</dt><dd>{answers.breakpoint}</dd>
        </dl>
      )}
      {import.meta.env.MODE !== "production" && (
        <div className="wf-switcher" style={{ flexWrap: "wrap", justifyContent: "center", left: "auto", right: 16, transform: "none", maxWidth: 520 }}>
          <button onClick={() => step(-1)}>←</button>
          <span>{variant} ({answers.name})</span>
          <button onClick={() => step(1)}>→</button>
          <button className={!noneDue ? "on" : ""} onClick={() => go({ noneDue: false })}>Some Due</button>
          <button className={noneDue ? "on" : ""} onClick={() => go({ noneDue: true })}>Nothing Due</button>
          {DEVICES.map((d) => <button key={d.key} className={device.key === d.key ? "on" : ""} onClick={() => go({ device: d.key })}>{d.label}</button>)}
          <button className={reach ? "on" : ""} onClick={() => setReach(!reach)}>Reach</button>
          <button className={notes ? "on" : ""} onClick={() => setNotes(!notes)}>Notes</button>
        </div>
      )}
    </div>
  );
}
