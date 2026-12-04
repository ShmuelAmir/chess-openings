// PROTOTYPE: "Phone layout for the gap list and practice" (#140), map #136. Never merged.
// Phone-only pieces shared by the variants: the device frame's chrome (top bar, bottom tabs),
// sheets, and the Studies / Game Filters sheet bodies. Layout stays per variant.
import type { ReactNode } from "react";
import { STUDIES } from "../structure/shared";

export type Device = { key: string; label: string; w: number; h: number };
export const DEVICES: Device[] = [
  { key: "se", label: "SE 375×667", w: 375, h: 667 },
  { key: "std", label: "390×844", w: 390, h: 844 },
  { key: "max", label: "430×932", w: 430, h: 932 },
  { key: "tab", label: "Tablet 768×1024", w: 768, h: 1024 },
];

export type VariantProps = { noneDue: boolean; device: Device };

export function TopBar({ children }: { children?: ReactNode }) {
  return (
    <div className="wf-topbar" style={{ padding: "8px 12px" }}>
      <span className="wf-logo wf-grow">♟</span>
      {children}
      <span className="wf-chip">⟳ 5 min ago</span>
    </div>
  );
}

export function TabBar() {
  return (
    <div className="ph-tabbar">
      <button className="on">Recall</button>
      <button>Distribution</button>
      <button>Settings</button>
    </div>
  );
}

export function Sheet({ onClose, children, title, tall }: { onClose: () => void; children: ReactNode; title?: string; tall?: boolean }) {
  return (
    <>
      <div className="wf-scrim" onClick={onClose} />
      <div className="wf-sheet" style={{ maxHeight: tall ? "92%" : "75%", overflow: "auto" }}>
        <div className="ph-handle" />
        {title && <div className="wf-h2" style={{ marginBottom: 10 }}>{title}</div>}
        {children}
      </div>
    </>
  );
}

export function StudiesSheetBody({ onPick }: { onPick: () => void }) {
  return (
    <div className="wf-col" style={{ gap: 2 }}>
      <button className="ph-item on" onClick={onPick}><span className="wf-grow">All Studies</span><span className="wf-due">5</span></button>
      {(["White", "Black"] as const).map((c) => (
        <div key={c} className="wf-col" style={{ gap: 2 }}>
          <div className="wf-label" style={{ marginTop: 8 }}>{c}</div>
          {STUDIES.filter((s) => s.color === c).map((s) => (
            <button key={s.id} className="ph-item" onClick={onPick}><span className="wf-grow">{s.name}</span><span className="wf-due">{s.due}</span></button>
          ))}
        </div>
      ))}
    </div>
  );
}

export function FiltersSheetBody() {
  return (
    <div className="wf-col">
      <div className="wf-label">Time control</div>
      <div className="wf-row" style={{ flexWrap: "wrap", gap: 6 }}>
        <span className="wf-chip ph-big">Bullet</span><span className="wf-chip ph-big on">Blitz</span><span className="wf-chip ph-big on">Rapid</span><span className="wf-chip ph-big">Daily</span>
      </div>
      <div className="wf-label">Period</div>
      <div className="wf-row" style={{ flexWrap: "wrap", gap: 6 }}>
        <span className="wf-chip ph-big">1 month</span><span className="wf-chip ph-big on">3 months</span><span className="wf-chip ph-big">1 year</span><span className="wf-chip ph-big">All</span>
      </div>
      <div className="wf-label">Games</div>
      <div className="wf-row"><span className="wf-chip ph-big on">Rated only</span></div>
    </div>
  );
}

export function Banner({ onDismiss }: { onDismiss: () => void }) {
  return (
    <div className="wf-box fill wf-row" style={{ alignItems: "start", padding: 8, fontSize: 13 }}>
      <span className="wf-grow"><b>Since last Sync:</b> 12 new games · 2 new gaps · 1 reopened · 1 Closed</span>
      <button className="wf-btn link" onClick={onDismiss}>✕</button>
    </div>
  );
}
