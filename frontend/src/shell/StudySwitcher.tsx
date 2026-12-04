import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Icon } from "../ui/Icon";
import { Sheet } from "../ui/Sheet";
import { useRecallViewSnapshot } from "./RecallViewContext";
import { StudiesNav } from "./StudiesNav";
import { studyLabel } from "./studyPicks";
import styles from "./StudySwitcher.module.css";

/**
 * The phone's Study switcher: "All Studies ▾" (or the Study picked), opening
 * the Studies list as a sheet. Picking closes the sheet, and focus returns
 * here. Sits in the phone top bar until the Recall view's dock takes it.
 */
export function StudySwitcher({ className }: { className?: string }) {
  const snapshot = useRecallViewSnapshot();
  const [open, setOpen] = useState(false);
  const picked = snapshot?.filters.studies ?? [];
  const studies = snapshot?.view?.studies ?? [];
  const only =
    picked.length === 1 ? studies.find((s) => s.id === picked[0]) : undefined;
  const label =
    picked.length === 0
      ? "All Studies"
      : only
        ? studyLabel(only)
        : `${picked.length} Studies`;

  return (
    <>
      <button
        type="button"
        className={[styles.switcher, className].filter(Boolean).join(" ")}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <span className={styles.label}>{label}</span>
        <Icon icon={ChevronDown} size={16} className={styles.caret} />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Studies">
        <StudiesNav touch onPicked={() => setOpen(false)} />
      </Sheet>
    </>
  );
}
