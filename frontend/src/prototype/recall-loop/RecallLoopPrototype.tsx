// PROTOTYPE: "Recall loop flow on screen" (#139), part of the "Redesign the site" map (#136).
// Three wireframe-fidelity loop flows on /prototype/recall-loop, switchable via ?variant=A|B|C and
// ?due=some|none, all inside the approved #138 structure (variant D). Desktop only: the phone layout
// is its own ticket. Throwaway: lives on the prototype/recall-loop branch, never merged.
import { useEffect, useState } from "react";
import VariantA, { answers as aA } from "./VariantA";
import VariantB, { answers as aB } from "./VariantB";
import VariantC, { answers as aC } from "./VariantC";
import VariantD, { answers as aD } from "./VariantD";
import "../structure/prototype.css";

const VARIANTS = { A: { C: VariantA, answers: aA }, B: { C: VariantB, answers: aB }, C: { C: VariantC, answers: aC }, D: { C: VariantD, answers: aD } } as const;
type Key = keyof typeof VARIANTS;
const KEYS = Object.keys(VARIANTS) as Key[];

function readParams() {
  const sp = new URLSearchParams(window.location.search);
  const v = sp.get("variant");
  return { variant: (KEYS.includes(v as Key) ? v : "A") as Key, noneDue: sp.get("due") === "none" };
}

export default function RecallLoopPrototype() {
  const [{ variant, noneDue }, setState] = useState(readParams);
  const [notes, setNotes] = useState(true);

  const go = (next: { variant?: Key; noneDue?: boolean }) => {
    const s = { variant, noneDue, ...next };
    const sp = new URLSearchParams(window.location.search);
    sp.set("variant", s.variant);
    sp.set("due", s.noneDue ? "none" : "some");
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
      <div className="wf-stage desktop">
        <div className="wf-screen" key={`${variant}-${noneDue}`}><C noneDue={noneDue} /></div>
      </div>
      {notes && (
        <dl className="wf-answers">
          <div style={{ fontWeight: 800 }}>{variant}: {answers.name}</div>
          <dt>Primary action / nothing Due</dt><dd>{answers.primary}</dd>
          <dt>Practice session</dt><dd>{answers.session}</dd>
          <dt>Drill on demand</dt><dd>{answers.onDemand}</dd>
          <dt>Gap details</dt><dd>{answers.detail}</dd>
          <dt>What changed since last Sync</dt><dd>{answers.sync}</dd>
        </dl>
      )}
      {import.meta.env.MODE !== "production" && (
        <div className="wf-switcher">
          <button onClick={() => step(-1)}>←</button>
          <span>{variant} ({answers.name})</span>
          <button onClick={() => step(1)}>→</button>
          <button className={!noneDue ? "on" : ""} onClick={() => go({ noneDue: false })}>Some Due</button>
          <button className={noneDue ? "on" : ""} onClick={() => go({ noneDue: true })}>Nothing Due</button>
          <button className={notes ? "on" : ""} onClick={() => setNotes(!notes)}>Notes</button>
        </div>
      )}
    </div>
  );
}
