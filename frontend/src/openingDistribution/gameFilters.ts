// The Opening Distribution's Game Filters as the page holds them (a date
// preset, the picked time controls, a color, rated only), and how they become
// the API's `OpeningDistributionFilters`. Changes apply at once, so the page
// loads whatever `toOpeningDistributionFilters` gives, unless
// `filtersProblem` names something to fix first.
import type {
  ColorFilter,
  OpeningDistributionFilters,
  OpeningDistributionRow,
  TimeClass,
} from "../backend/backend";

export type DatePreset = "week" | "month" | "3months" | "year" | "custom";

export const DATE_PRESETS: readonly { id: DatePreset; label: string }[] = [
  { id: "week", label: "Last week" },
  { id: "month", label: "Last month" },
  { id: "3months", label: "Last 3 months" },
  { id: "year", label: "Last year" },
  { id: "custom", label: "Custom" },
];

export const TIME_CLASSES: readonly { id: TimeClass; label: string }[] = [
  { id: "bullet", label: "Bullet" },
  { id: "blitz", label: "Blitz" },
  { id: "rapid", label: "Rapid" },
  { id: "daily", label: "Daily" },
];

/** "YYYY-MM", as an `<input type="month">` holds it; "" when cleared. */
export type MonthValue = string;

export type DistributionFilters = {
  preset: DatePreset;
  /** The custom range's months, read only when `preset` is "custom". */
  from: MonthValue;
  to: MonthValue;
  timeClasses: TimeClass[];
  color: ColorFilter;
  ratedOnly: boolean;
};

/** Rated rapid games of the last week, both colors. */
export const DEFAULT_DISTRIBUTION_FILTERS: DistributionFilters = {
  preset: "week",
  from: "",
  to: "",
  timeClasses: ["rapid"],
  color: "both",
  ratedOnly: true,
};

const WEEK_SECONDS = 7 * 24 * 60 * 60;
const PRESET_MONTHS = { month: 1, "3months": 3, year: 12 } as const;

export function monthValue(date: Date): MonthValue {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function parseMonth(value: MonthValue): { year: number; month: number } | null {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]) };
}

/**
 * The API's filters. The last week is exact to the second; the other presets
 * are whole months, this one included; a custom range is its two months.
 */
export function toOpeningDistributionFilters(
  filters: DistributionFilters,
  now: Date = new Date(),
): OpeningDistributionFilters {
  let from = { year: now.getFullYear(), month: now.getMonth() + 1 };
  let to = { year: now.getFullYear(), month: now.getMonth() + 1 };
  let fromTimestamp: number | null = null;
  let toTimestamp: number | null = null;

  if (filters.preset === "week") {
    toTimestamp = Math.floor(now.getTime() / 1000);
    fromTimestamp = toTimestamp - WEEK_SECONDS;
    const start = new Date(fromTimestamp * 1000);
    from = { year: start.getFullYear(), month: start.getMonth() + 1 };
  } else if (filters.preset === "custom") {
    from = parseMonth(filters.from) ?? from;
    to = parseMonth(filters.to) ?? to;
  } else {
    const start = new Date(
      now.getFullYear(),
      now.getMonth() - PRESET_MONTHS[filters.preset] + 1,
    );
    from = { year: start.getFullYear(), month: start.getMonth() + 1 };
  }

  return {
    fromYear: from.year,
    fromMonth: from.month,
    toYear: to.year,
    toMonth: to.month,
    fromTimestamp,
    toTimestamp,
    // All four picked means every game, which the API reads as none
    timeClasses:
      filters.timeClasses.length === TIME_CLASSES.length
        ? []
        : filters.timeClasses,
    colorFilter: filters.color,
    ratedOnly: filters.ratedOnly,
  };
}

/** What to fix before anything loads, or null. */
export function filtersProblem(filters: DistributionFilters): string | null {
  if (filters.timeClasses.length === 0)
    return "Pick at least one time control.";
  if (filters.preset !== "custom") return null;
  if (!parseMonth(filters.from) || !parseMonth(filters.to))
    return "Pick a start and an end month.";
  // "YYYY-MM" strings sort as their months do
  if (filters.to < filters.from)
    return "The end month must not be before the start month.";
  return null;
}

/**
 * The N of the phone's "Filters · N": the date range always narrows the
 * games, the others only when not at their widest.
 */
export function activeFilterCount(filters: DistributionFilters): number {
  return (
    1 +
    (filters.timeClasses.length < TIME_CLASSES.length ? 1 : 0) +
    (filters.color === "both" ? 0 : 1) +
    (filters.ratedOnly ? 1 : 0)
  );
}

/** The minimum games for the "Best score" tile. */
export const BEST_SCORE_MIN_GAMES = 5;

/**
 * The best score among openings with enough games; on a tie, the more played
 * one (the rows come most played first).
 */
export function bestScore(
  rows: readonly OpeningDistributionRow[],
): OpeningDistributionRow | null {
  let best: OpeningDistributionRow | null = null;
  for (const row of rows) {
    if (row.games < BEST_SCORE_MIN_GAMES) continue;
    if (!best || row.win_rate > best.win_rate) best = row;
  }
  return best;
}
