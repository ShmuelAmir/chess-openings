// PROTOTYPE: "Page structure and navigation" (#138), part of the "Redesign the site" map (#136).
// Three wireframe-fidelity site structures on /prototype/structure, switchable via ?variant=A|B|C
// and ?view=desktop|phone. Throwaway: lives on the prototype/page-structure branch, never merged.
import { useEffect, useState } from "react";
import VariantA, { answers as aA } from "./VariantA";
import VariantB, { answers as aB } from "./VariantB";
import VariantC, { answers as aC } from "./VariantC";
import VariantD, { answers as aD } from "./VariantD";
import "./prototype.css";

const VARIANTS = {
  A: { C: VariantA, answers: aA },
  B: { C: VariantB, answers: aB },
  C: { C: VariantC, answers: aC },
  D: { C: VariantD, answers: aD },
} as const;
type Key = keyof typeof VARIANTS;
const KEYS = Object.keys(VARIANTS) as Key[];

function readParams() {
  const sp = new URLSearchParams(window.location.search);
  const v = sp.get("variant");
  return {
    variant: (KEYS.includes(v as Key) ? v : "A") as Key,
    phone: sp.get("view") === "phone",
  };
}

export default function PageStructurePrototype() {
  const [{ variant, phone }, setState] = useState(readParams);
  const [showAnswers, setShowAnswers] = useState(true);

  const go = (next: { variant?: Key; phone?: boolean }) => {
    const s = { variant, phone, ...next };
    const sp = new URLSearchParams(window.location.search);
    sp.set("variant", s.variant);
    sp.set("view", s.phone ? "phone" : "desktop");
    window.history.replaceState(null, "", `?${sp}`);
    setState(s);
  };

  const step = (d: number) => go({ variant: KEYS[(KEYS.indexOf(variant) + d + KEYS.length) % KEYS.length] });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, [contenteditable]")) return;
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const { C, answers } = VARIANTS[variant];

  return (
    <div className="wf">
      <div className={`wf-stage ${phone ? "phone" : "desktop"}`}>
        {/* key resets each variant's in-memory navigation on switch */}
        <div className="wf-screen" key={`${variant}-${phone}`}>
          <C phone={phone} />
        </div>
      </div>

      {showAnswers && (
        <dl className="wf-answers">
          <div style={{ fontWeight: 800 }}>{variant}: {answers.name}</div>
          <dt>Home</dt><dd>{answers.home}</dd>
          <dt>Practice</dt><dd>{answers.practice}</dd>
          <dt>Progress / Distribution / Settings</dt><dd>{answers.where}</dd>
          <dt>Filters and Sync</dt><dd>{answers.filters}</dd>
          <dt>Navigation</dt><dd>{answers.nav}</dd>
        </dl>
      )}

      {import.meta.env.MODE !== "production" && (
        <div className="wf-switcher">
          <button onClick={() => step(-1)}>←</button>
          <span>{variant} ({answers.name})</span>
          <button onClick={() => step(1)}>→</button>
          <button className={!phone ? "on" : ""} onClick={() => go({ phone: false })}>Desktop</button>
          <button className={phone ? "on" : ""} onClick={() => go({ phone: true })}>Phone</button>
          <button className={showAnswers ? "on" : ""} onClick={() => setShowAnswers(!showAnswers)}>Notes</button>
        </div>
      )}
    </div>
  );
}
