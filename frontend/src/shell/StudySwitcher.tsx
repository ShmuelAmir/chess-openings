import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Icon } from "../ui/Icon";
import { Sheet } from "../ui/Sheet";
import { useRecallViewSnapshot } from "./RecallViewContext";
import { StudiesNav } from "./StudiesNav";
import { pickedLabel } from "./studyPicks";
import styles from "./StudySwitcher.module.css";

/**
 * The phone's Study switcher: "All Studies ▾" (or the Study picked), opening
 * the Studies list as a sheet. Picking closes the sheet, and focus returns
 * here. It sits in the Recall view's phone dock.
 */
export function StudySwitcher({
  className,
  disabled = false,
}: {
  className?: string;
  /** During practice the Study filter can't change. */
  disabled?: boolean;
}) {
  const snapshot = useRecallViewSnapshot();
  const [open, setOpen] = useState(false);
  const label = snapshot
    ? pickedLabel(snapshot.filters, snapshot.view?.studies ?? [])
    : "All Studies";

  return (
    <>
      <button
        type="button"
        className={[styles.switcher, className].filter(Boolean).join(" ")}
        aria-haspopup="dialog"
        disabled={disabled}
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
