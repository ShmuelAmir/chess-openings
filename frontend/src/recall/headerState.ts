import type {
  GameFilters,
  RecallGap,
  SyncResult,
  TrendMonth,
} from "../backend/backend";
import { DEFAULT_FILTERS } from "./storedFilters";

/** What the Recall view header's Practise slot holds: the next action, or why there is none. */
export type PractiseSlot =
  | { kind: "loading" }
  /** `due` is null when the Due gaps are unknown (their load failed). */
  | { kind: "practise"; due: number | null }
  | { kind: "nothing-due" }
  | { kind: "no-gaps" }
  | { kind: "no-gaps-filtered" }
  /** During practice. */
  | { kind: "none" };

export type SlotInput = {
  /** Every gap of the loaded view, Closed ones too; null before it has loaded. */
  gaps: readonly RecallGap[] | null;
  loading: boolean;
  due: readonly string[] | null;
  filters: GameFilters;
  practising: boolean;
};

export function practiseSlot({
  gaps,
  loading,
  due,
  filters,
  practising,
}: SlotInput): PractiseSlot {
  if (practising) return { kind: "none" };
  if (loading || !gaps) return { kind: "loading" };
  if (!gaps.some((gap) => gap.status === "open"))
    return hiddenByFilters(filters)
      ? { kind: "no-gaps-filtered" }
      : { kind: "no-gaps" };
  if (due === null) return { kind: "practise", due: null };
  return due.length > 0
    ? { kind: "practise", due: due.length }
    : { kind: "nothing-due" };
}

/**
 * Whether the Game Filters other than the Study filter differ from the usual
 * ones, so that clearing them may bring gaps back.
 */
export function hiddenByFilters(filters: GameFilters): boolean {
  return JSON.stringify(clearGameFilters(filters)) !== JSON.stringify(filters);
}

/** The usual Game Filters, keeping the Study picked (the Studies list is not a Game Filter chip). */
export function clearGameFilters(filters: GameFilters): GameFilters {
  return { ...DEFAULT_FILTERS, studies: filters.studies };
}

/** "Filters · N": the Game Filters that narrow the games, the Study filter aside. */
export function activeFilterCount(filters: GameFilters): number {
  return [
    filters.timeClasses.length > 0,
    filters.dateRange !== "all",
    filters.ratedOnly,
  ].filter(Boolean).length;
}

/** "12 new games · 2 new gaps · 1 reopened · 1 Closed"; null when nothing changed. */
export function sinceSyncText(result: SyncResult | null): string | null {
  if (!result) return null;
  const plural = (n: number, word: string) =>
    `${n} ${word}${n === 1 ? "" : "s"}`;
  const parts = [
    result.new_games > 0 && plural(result.new_games, "new game"),
    result.new_gaps > 0 && plural(result.new_gaps, "new gap"),
    result.reopened_gaps > 0 && `${result.reopened_gaps} reopened`,
    result.closed_gaps > 0 && `${result.closed_gaps} Closed`,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : null;
}

export type MissRateTrend = {
  direction: "up" | "down" | "flat";
  /** The earliest month's Miss Rate. */
  from: number;
};

/** The latest month with a Miss Rate against the earliest; null with fewer than 2. */
export function missRateTrend(
  trend: readonly TrendMonth[],
): MissRateTrend | null {
  const rates = trend.flatMap((m) =>
    m.miss_rate === null ? [] : [m.miss_rate],
  );
  const from = rates[0];
  const to = rates.at(-1);
  if (rates.length < 2 || from === undefined || to === undefined) return null;
  const points = Math.round(to * 100) - Math.round(from * 100);
  return {
    direction: points < 0 ? "down" : points > 0 ? "up" : "flat",
    from,
  };
}
