import { useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { DateRange, GameFilters, TimeClass } from "../backend/backend";
import { Button } from "../ui/Button";
import { Chip } from "../ui/Chip";
import { Icon } from "../ui/Icon";
import { Popover } from "../ui/Popover";
import { Sheet } from "../ui/Sheet";
import { DATE_RANGES, TIME_CLASSES } from "./storedFilters";
import styles from "./GameFilters.module.css";

/**
 * The Recall view's Game Filters but the Study filter, which the Studies list
 * sets. No Color filter: the Study filter decides the color.
 */
type FiltersProps = {
  filters: GameFilters;
  /** During practice the Game Filters can't change. */
  disabled: boolean;
  onChange: (filters: GameFilters) => void;
};

const TIME_CLASS_LABELS: Record<TimeClass, string> = {
  bullet: "Bullet",
  blitz: "Blitz",
  rapid: "Rapid",
  daily: "Daily",
};

/** md: the header's chip row. lg: the phone sheet's big chips. */
type ChipSize = "md" | "lg";

function periodLabel(range: DateRange): string {
  return DATE_RANGES.find((r) => r.id === range)?.label ?? range;
}

function toggleTimeClass(filters: GameFilters, tc: TimeClass): GameFilters {
  return {
    ...filters,
    timeClasses: filters.timeClasses.includes(tc)
      ? filters.timeClasses.filter((t) => t !== tc)
      : [...filters.timeClasses, tc],
  };
}

/** One toggle chip per time control; none on means every time control. */
function TimeClassChips({
  filters,
  disabled,
  onChange,
  size,
}: FiltersProps & { size: ChipSize }) {
  return (
    <fieldset className={`${styles.fieldset} ${styles.chips}`}>
      <legend className={styles.legend}>Time control</legend>
      {TIME_CLASSES.map((tc) => (
        <Chip
          key={tc}
          className={size === "lg" ? styles.big : undefined}
          pressed={filters.timeClasses.includes(tc)}
          disabled={disabled}
          onClick={() => onChange(toggleTimeClass(filters, tc))}
        >
          {TIME_CLASS_LABELS[tc]}
        </Chip>
      ))}
    </fieldset>
  );
}

function RatedChip({
  filters,
  disabled,
  onChange,
  size,
}: FiltersProps & { size: ChipSize }) {
  return (
    <Chip
      className={size === "lg" ? styles.big : undefined}
      pressed={filters.ratedOnly}
      disabled={disabled}
      onClick={() => onChange({ ...filters, ratedOnly: !filters.ratedOnly })}
    >
      Rated only
    </Chip>
  );
}

/** The date presets as chip-shaped radio buttons. */
function PeriodChoices({
  filters,
  disabled,
  onChange,
  size,
  autofocus = false,
}: FiltersProps & { size: ChipSize; autofocus?: boolean }) {
  const name = useId();
  return (
    <div
      role="radiogroup"
      aria-label="Period"
      className={`${styles.chips} ${size === "md" ? styles.column : ""}`}
    >
      {DATE_RANGES.map((range) => {
        const checked = filters.dateRange === range.id;
        return (
          <label
            key={range.id}
            className={`${styles.choice} ${styles[size]} ${checked ? styles.on : ""}`}
          >
            <input
              type="radio"
              className={styles.radio}
              name={name}
              value={range.id}
              checked={checked}
              disabled={disabled}
              data-autofocus={autofocus && checked ? "" : undefined}
              onChange={() => onChange({ ...filters, dateRange: range.id })}
            />
            {range.label}
          </label>
        );
      })}
    </div>
  );
}

/** Desktop and mid-width: one row of chips in the header. */
export function GameFiltersBar(props: FiltersProps) {
  const [periodOpen, setPeriodOpen] = useState(false);
  const periodChip = useRef<HTMLButtonElement>(null);
  return (
    <div className={styles.bar}>
      <TimeClassChips {...props} size="md" />
      <span className={styles.period}>
        <button
          ref={periodChip}
          type="button"
          className={`${styles.trigger} ${props.filters.dateRange !== "all" ? styles.set : ""}`}
          aria-expanded={periodOpen}
          aria-label={`Period: ${periodLabel(props.filters.dateRange)}`}
          disabled={props.disabled}
          onClick={() => setPeriodOpen((open) => !open)}
        >
          {periodLabel(props.filters.dateRange)}
          <Icon icon={ChevronDown} size={16} />
        </button>
        <Popover
          open={periodOpen && !props.disabled}
          onClose={() => setPeriodOpen(false)}
          anchorRef={periodChip}
          className={styles.popover}
        >
          <PeriodChoices
            {...props}
            size="md"
            autofocus
            onChange={(filters) => {
              props.onChange(filters);
              setPeriodOpen(false);
              periodChip.current?.focus();
            }}
          />
        </Popover>
      </span>
      <RatedChip {...props} size="md" />
    </div>
  );
}

/** Phone: one sheet of big chips, opened from "Filters · N" in the dock. */
export function GameFiltersSheet({
  open,
  onClose,
  ...props
}: FiltersProps & { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Game Filters">
      <div className={styles.sheet}>
        <section className={styles.section}>
          <h3 className={styles.eyebrow}>Time control</h3>
          <TimeClassChips {...props} size="lg" />
        </section>
        <section className={styles.section}>
          <h3 className={styles.eyebrow}>Period</h3>
          <PeriodChoices {...props} size="lg" />
        </section>
        <section className={styles.section}>
          <h3 className={styles.eyebrow}>Rated</h3>
          <div className={styles.chips}>
            <RatedChip {...props} size="lg" />
          </div>
        </section>
        <Button variant="secondary" size="lg" fullWidth onClick={onClose}>
          Done
        </Button>
      </div>
    </Sheet>
  );
}
