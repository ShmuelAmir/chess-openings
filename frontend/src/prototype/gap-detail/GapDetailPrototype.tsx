// PROTOTYPE: "Expanded gap detail and piece set" (#148), map "Redesign the site" (#136). Never merged.
// On /prototype/gap-detail: ?variant=A|B|C (the expanded gap), ?pieces=default|ink|lifted (react-chessboard's
// only bundled set, three treatments), ?device=desktop|phone, ?screen=recall|session|results.
// Gap 1 (open by default on desktop) has 14 occurrences; the others have 1–3.
import { useEffect, useState } from "react";
import { THEMES } from "../visual/themes";
import { Desktop, Phone, useSession, type Screen } from "../visual/screens";
import { VARIANTS } from "./variants";
import "../structure/prototype.css";
import "../visual/visual.css";
import "./gap-detail.css";

const PIECES = ["default", "ink", "lifted"] as const;
type Pieces = (typeof PIECES)[number];
const PIECE_NOTES: Record<Pieces, string> = {
  default: "As decided in Visual direction: the default set, white pieces filled #fff, Black's pure black.",
  ink: "Black's pieces filled navy ink #1b1d3a, so they match the text colour instead of pure black. Outlines stay black (the set hard-codes them).",
  lifted: "Navy ink plus a soft drop shadow under every piece, so pieces stand off the periwinkle squares like the cards do off the page.",
};
const SCREENS: Screen[] = ["recall", "session", "results"];

function read() {
  const sp = new URLSearchParams(window.location.search);
  const v = VARIANTS.findIndex((x) => x.key === sp.get("variant"));
  const p = sp.get("pieces") as Pieces;
  const s = sp.get("screen") as Screen;
  return { v: v < 0 ? 0 : v, pieces: PIECES.includes(p) ? p : "default", phone: sp.get("device") === "phone", screen: SCREENS.includes(s) ? s : "recall" };
}

export default function GapDetailPrototype() {
  const [st, setSt] = useState(read);
  const [notes, setNotes] = useState(true);
  const base = THEMES.find((t) => t.key === "C")!;
  const theme = { ...base, board: { ...base.board, pieceSet: st.pieces } };
  const variant = VARIANTS[st.v]!;
  const ses = useSession(false);

  const go = (next: Partial<typeof st>) => {
    const s = { ...st, ...next };
    const sp = new URLSearchParams({ variant: VARIANTS[s.v]!.key, pieces: s.pieces, device: s.phone ? "phone" : "desktop", screen: s.screen });
    window.history.replaceState(null, "", `?${sp}`);
    setSt(s);
  };
  const step = (d: number) => go({ v: (st.v + d + VARIANTS.length) % VARIANTS.length });
  const nav = { screen: st.screen, go: (screen: Screen) => go({ screen: screen === "progress" ? "recall" : screen }), noneDue: false };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, [contenteditable]")) return;
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="wf vd-stage-wrap">
      <div className={`vd vd-C ${st.phone ? "vd-phone-stage" : ""}`}>
        {st.phone ? (
          <div className="vd-phone-frame"><Phone theme={theme} nav={nav} ses={ses} detail={variant.render} /></div>
        ) : (
          <Desktop theme={theme} nav={nav} ses={ses} detail={variant.render} />
        )}
      </div>
      {notes && (
        <div className="gd-notes">
          <b>Gap detail {variant.key}: {variant.name}</b>
          <p>{variant.note}</p>
          <p><b>Pieces: {st.pieces}.</b> {PIECE_NOTES[st.pieces]}</p>
          <p style={{ opacity: 0.7 }}>react-chessboard 5.12 bundles only this one set. A different set would mean adding piece art to the repo.</p>
        </div>
      )}
      {import.meta.env.MODE !== "production" && (
        <div className="wf-switcher" style={{ flexWrap: "wrap", justifyContent: "center", maxWidth: 900 }}>
          <button onClick={() => step(-1)}>←</button>
          <span>{variant.key} ({variant.name})</span>
          <button onClick={() => step(1)}>→</button>
          <span style={{ opacity: 0.6 }}>|</span>
          {PIECES.map((p) => <button key={p} className={st.pieces === p ? "on" : ""} onClick={() => go({ pieces: p })}>{p}</button>)}
          <span style={{ opacity: 0.6 }}>|</span>
          {SCREENS.map((s) => <button key={s} className={st.screen === s ? "on" : ""} onClick={() => go({ screen: s })}>{s}</button>)}
          <span style={{ opacity: 0.6 }}>|</span>
          <button className={!st.phone ? "on" : ""} onClick={() => go({ phone: false })}>Desktop</button>
          <button className={st.phone ? "on" : ""} onClick={() => go({ phone: true })}>Phone</button>
          <button className={notes ? "on" : ""} onClick={() => setNotes(!notes)}>Notes</button>
        </div>
      )}
    </div>
  );
}
