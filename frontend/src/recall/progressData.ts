// What the Progress panel's charts and headline show, worked out from the
// recall view's 12-month trend.
import type { TrendMonth } from "../backend/backend";

/** One month on the Miss Rate chart. */
export type MissRatePoint = {
  /** "YYYY-MM". */
  month: string;
  /** "Mar", on the axis. */
  label: string;
  /** "Mar 2026", in the tooltip. */
  name: string;
  /** Whole percent, or null when the month had too few games. */
  rate: number | null;
  games: number;
};

/** One move on the Miss Depth chart. */
export type MissDepthBar = {
  /** "2nd" … "10+", as the backend counts `TrendMonth.miss_depths`. */
  move: string;
  /** Over the 12 months. */
  misses: number;
  /** The 2nd and 3rd moves, drawn in the hot colour. */
  earliest: boolean;
};

const MOVES = ["2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10+"];
const EARLIEST_MOVES = 2;

function monthDate(month: string): Date {
  return new Date(`${month}-01T00:00:00Z`);
}

function monthName(month: string): string {
  return monthDate(month).toLocaleString("en", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function missRatePoints(trend: readonly TrendMonth[]): MissRatePoint[] {
  return trend.map((m) => ({
    month: m.month,
    label: monthDate(m.month).toLocaleString("en", {
      month: "short",
      timeZone: "UTC",
    }),
    name: monthName(m.month),
    rate: m.miss_rate === null ? null : Math.round(m.miss_rate * 100),
    games: m.games,
  }));
}

/** How many months have a Miss Rate: the chart draws a line from 2. */
export function ratedMonths(trend: readonly TrendMonth[]): number {
  return trend.filter((m) => m.miss_rate !== null).length;
}

/** The latest month's Miss Rate against the first month's, in points; null with fewer than 2 months. */
export function missRateChange(
  trend: readonly TrendMonth[],
): { points: number; since: string } | null {
  const rated = trend.filter((m) => m.miss_rate !== null);
  const first = rated[0];
  const last = rated.at(-1);
  if (rated.length < 2 || !first || !last) return null;
  const percent = (m: TrendMonth) => Math.round((m.miss_rate ?? 0) * 100);
  return {
    points: percent(last) - percent(first),
    since: monthName(first.month),
  };
}

export function missDepthBars(trend: readonly TrendMonth[]): MissDepthBar[] {
  return MOVES.map((move, i) => ({
    move,
    misses: trend.reduce((sum, m) => sum + (m.miss_depths[i] ?? 0), 0),
    earliest: i < EARLIEST_MOVES,
  }));
}
