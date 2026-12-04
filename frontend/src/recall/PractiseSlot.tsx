import { Check } from "lucide-react";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { Skeleton } from "../ui/Skeleton";
import { VisuallyHidden } from "../ui/VisuallyHidden";
import type { PractiseSlot as Slot } from "./headerState";
import styles from "./PractiseSlot.module.css";

/**
 * The one next action, or the reason there isn't one: Practise N Due, ✓
 * Nothing Due, No Recall Gaps, No Recall Gaps for these filters, or a
 * loading pill. `dock` is the phone's full-width version.
 */
export function PractiseSlot({
  slot,
  onPractise,
  dock = false,
}: {
  slot: Slot;
  onPractise: () => void;
  dock?: boolean;
}) {
  const place = dock ? styles.dock : styles.header;
  switch (slot.kind) {
    case "none":
      return null;
    case "loading":
      return (
        <div className={`${styles.slot} ${place}`}>
          <Skeleton shape="pill" className={dock ? styles.wide : undefined} />
          <VisuallyHidden>Loading the Due gaps</VisuallyHidden>
        </div>
      );
    case "practise":
      return (
        <div className={`${styles.slot} ${place}`}>
          <Button
            variant="primary"
            size="lg"
            fullWidth={dock}
            onClick={onPractise}
          >
            {slot.due === null
              ? "Practise Due gaps"
              : `Practise ${slot.due} Due`}
          </Button>
        </div>
      );
    case "nothing-due":
      return (
        <div className={`${styles.slot} ${place} ${styles.message}`}>
          <span className={styles.nothing}>
            <Icon icon={Check} size={20} />
            Nothing Due
          </span>
        </div>
      );
    case "no-gaps":
      return (
        <div className={`${styles.slot} ${place} ${styles.message}`}>
          <span className={styles.quiet}>No Recall Gaps</span>
        </div>
      );
    case "no-gaps-filtered":
      return (
        <div className={`${styles.slot} ${place} ${styles.message}`}>
          <span className={styles.quiet}>No Recall Gaps for these filters</span>
        </div>
      );
  }
}
