import { useLayoutEffect, useState, type ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";
import type { ColorFilter, TimeClass } from "../backend/backend";
import { Button } from "../ui/Button";
import { Chip } from "../ui/Chip";
import { SegmentedControl } from "../ui/SegmentedControl";
import { Sheet } from "../ui/Sheet";
import {
  activeFilterCount,
  DATE_PRESETS,
  TIME_CLASSES,
  toOpeningDistributionFilters,
  type DatePreset,
  type DistributionFilters as Filters,
} from "./gameFilters";
import styles from "./DistributionFilters.module.css";

export type DistributionFiltersProps = {
  filters: Filters;
  onChange: (filters: Filters) => void;
  /** Phone: one "Filters · N" button opening the controls in a Sheet. */
  phone: boolean;
};

const COLORS: readonly { value: ColorFilter; label: string }[] = [
  { value: "both", label: "Both" },
  { value: "white", label: "White" },
  { value: "black", label: "Black" },
];

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The Game Filters: date presets, time controls, color and rated only. Each
 * change applies at once; there is no Apply button.
 */
export function DistributionFilters({
  filters,
  onChange,
  phone,
}: DistributionFiltersProps) {
  const [open, setOpen] = useState(false);
  const [row, setRow] = useState<HTMLDivElement | null>(null);
  useHiddenWrappedRules(row);

  if (!phone) {
    return (
      <div ref={setRow} className={styles.row}>
        <FilterControls filters={filters} onChange={onChange} stacked={false} />
      </div>
    );
  }
  return (
    <>
      <Button
        variant="secondary"
        fullWidth
        icon={SlidersHorizontal}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        Filters · {activeFilterCount(filters)}
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Game Filters">
        <div className={styles.stack}>
          <FilterControls filters={filters} onChange={onChange} stacked />
        </div>
      </Sheet>
    </>
  );
}

function FilterControls({
  filters,
  onChange,
  stacked,
}: {
  filters: Filters;
  onChange: (filters: Filters) => void;
  stacked: boolean;
}) {
  const set = (change: Partial<Filters>) => onChange({ ...filters, ...change });

  const pickPreset = (preset: DatePreset) => {
    if (preset !== "custom" || (filters.from && filters.to)) {
      set({ preset });
      return;
    }
    // Custom opens on the range shown now, to be moved from there
    const shown = toOpeningDistributionFilters(filters);
    set({
      preset,
      from: `${shown.fromYear}-${pad(shown.fromMonth)}`,
      to: `${shown.toYear}-${pad(shown.toMonth)}`,
    });
  };

  const toggleTimeClass = (id: TimeClass) =>
    set({
      timeClasses: filters.timeClasses.includes(id)
        ? filters.timeClasses.filter((tc) => tc !== id)
        : TIME_CLASSES.map((tc) => tc.id).filter(
            (tc) => tc === id || filters.timeClasses.includes(tc),
          ),
    });

  return (
    <>
      <Group label="Date range" stacked={stacked}>
        {DATE_PRESETS.map((preset) => (
          <Chip
            key={preset.id}
            pressed={filters.preset === preset.id}
            onClick={() => pickPreset(preset.id)}
          >
            {preset.label}
          </Chip>
        ))}
        {filters.preset === "custom" && (
          <span className={styles.months}>
            <input
              type="month"
              aria-label="From month"
              className={styles.month}
              value={filters.from}
              onChange={(e) => set({ from: e.target.value })}
            />
            <span aria-hidden="true">→</span>
            <input
              type="month"
              aria-label="To month"
              className={styles.month}
              value={filters.to}
              onChange={(e) => set({ to: e.target.value })}
            />
          </span>
        )}
      </Group>
      <Group label="Time control" stacked={stacked}>
        {TIME_CLASSES.map((tc) => (
          <Chip
            key={tc.id}
            pressed={filters.timeClasses.includes(tc.id)}
            onClick={() => toggleTimeClass(tc.id)}
          >
            {tc.label}
          </Chip>
        ))}
      </Group>
      <Group label="Color" stacked={stacked} labelled={false}>
        <SegmentedControl
          label="Color"
          options={COLORS}
          value={filters.color}
          onChange={(color) => set({ color })}
        />
      </Group>
      <Group label="Rated" stacked={stacked} labelled={false} last>
        <Chip
          pressed={filters.ratedOnly}
          onClick={() => set({ ratedOnly: !filters.ratedOnly })}
        >
          Rated only
        </Chip>
      </Group>
    </>
  );
}

/**
 * One kind of filter. In the row, a run of pills with a thin rule after it;
 * stacked in the sheet, the same pills under an eyebrow.
 */
function Group({
  label,
  stacked,
  labelled = true,
  last = false,
  children,
}: {
  label: string;
  stacked: boolean;
  /** Whether the pills need the group's name (a SegmentedControl has its own). */
  labelled?: boolean;
  last?: boolean;
  children: ReactNode;
}) {
  const pills = (
    <div
      className={styles.pills}
      role={labelled ? "group" : undefined}
      aria-label={labelled ? label : undefined}
    >
      {children}
    </div>
  );
  if (stacked) {
    return (
      <div className={styles.group}>
        <span className={styles.eyebrow} aria-hidden="true">
          {label}
        </span>
        {pills}
      </div>
    );
  }
  return (
    <>
      {pills}
      {!last && <span className={styles.rule} data-rule aria-hidden="true" />}
    </>
  );
}

/**
 * Hides each rule between groups that a narrow row (mid-width) leaves at a
 * line's end or start: a rule only shows between two groups on one line.
 * Hidden, not removed, so hiding one never moves where the row wraps.
 */
function useHiddenWrappedRules(row: HTMLElement | null) {
  useLayoutEffect(() => {
    if (!row) return;
    const check = () => {
      for (const rule of row.querySelectorAll<HTMLElement>("[data-rule]")) {
        const before = rule.previousElementSibling;
        const after = rule.nextElementSibling;
        // On one line the next group sits right of the last; a wrapped one
        // starts back at the left edge
        const oneLine =
          before !== null &&
          after !== null &&
          after.getBoundingClientRect().left >=
            before.getBoundingClientRect().right;
        rule.style.visibility = oneLine ? "" : "hidden";
      }
    };
    check();
    // The groups too: the custom months widen one without resizing the row
    const observer = new ResizeObserver(check);
    observer.observe(row);
    for (const child of row.children) observer.observe(child);
    return () => observer.disconnect();
  }, [row]);
}
