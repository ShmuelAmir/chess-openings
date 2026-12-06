import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import type { GameFilters } from "../backend/backend";
import { PhoneDockPortal } from "../shell/PhoneDockSlot";
import { StudySwitcher } from "../shell/StudySwitcher";
import { Icon } from "../ui/Icon";
import { GameFiltersSheet } from "./GameFilters";
import { PractiseSlot } from "./PractiseSlot";
import { activeFilterCount, type PractiseSlot as Slot } from "./headerState";
import styles from "./PhoneDock.module.css";

/**
 * The phone's dock above the bottom tabs: the Study switcher beside
 * "Filters · N" (the Game Filters sheet), then the Practise slot full width.
 */
export function PhoneDock({
  slot,
  onPractise,
  filters,
  onFiltersChange,
  practising,
}: {
  slot: Slot;
  onPractise: () => void;
  filters: GameFilters;
  onFiltersChange: (filters: GameFilters) => void;
  practising: boolean;
}) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const count = activeFilterCount(filters);
  return (
    <PhoneDockPortal>
      <section className={styles.dock} aria-label="Recall controls">
        <div className={styles.row}>
          <StudySwitcher className={styles.switcher} disabled={practising} />
          <button
            type="button"
            className={styles.filters}
            aria-haspopup="dialog"
            disabled={practising}
            onClick={() => setFiltersOpen(true)}
          >
            <Icon icon={SlidersHorizontal} size={16} />
            Filters · {count}
          </button>
        </div>
        <PractiseSlot slot={slot} onPractise={onPractise} dock />
        <GameFiltersSheet
          open={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          filters={filters}
          disabled={practising}
          onChange={onFiltersChange}
        />
      </section>
    </PhoneDockPortal>
  );
}
