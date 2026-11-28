// The Opening Distribution: its Game Filters, the JSON `/api/opening-stats`
// returns, and the fetch that reads it. The page calls the backend server
// directly, not through `Backend` (docs/adr/0002-frontend-typescript.md).
import { failedResponseMessage } from "../apiError";
import type { Color, TimeClass } from "../backend/backend";

/** Which color's games the Opening Distribution shows. */
export type ColorFilter = Color | "both";

/**
 * The Opening Distribution's Game Filters. The months bound the range;
 * the timestamps (Unix seconds), when set, narrow it to exact moments.
 * `timeClasses` empty means every time control.
 */
export interface OpeningDistributionFilters {
  fromYear: number;
  fromMonth: number;
  toYear: number;
  toMonth: number;
  fromTimestamp: number | null;
  toTimestamp: number | null;
  timeClasses: TimeClass[];
  colorFilter: ColorFilter;
  ratedOnly: boolean;
}

/** One opening in the Opening Distribution, most played first. */
export interface OpeningDistributionRow {
  opening: string;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  /** Wins as a percentage of won, drawn and lost games, to 0.1; 0 with none */
  win_rate: number;
}

/** How many games fall in one opening category. */
export interface OpeningCategory {
  category: string;
  count: number;
}

/**
 * One month (UTC, "YYYY-MM") of the most played openings: each name in
 * `top_opening_names` is a key holding that month's game count.
 */
export interface OpeningTrendMonth {
  month: string;
  [opening: string]: string | number;
}

/** The Opening Distribution, as `/api/opening-stats` returns it. */
export interface OpeningDistribution {
  total_games: number;
  unique_openings: number;
  top_openings: OpeningDistributionRow[];
  categories: OpeningCategory[];
  trends: OpeningTrendMonth[];
  top_opening_names: string[];
}

const WEEK_SECONDS = 7 * 24 * 60 * 60;

/** The last seven days, to now, as Unix seconds. */
export function lastWeekRange(): { fromTs: number; toTs: number } {
  const now = Math.floor(Date.now() / 1000);
  return { fromTs: now - WEEK_SECONDS, toTs: now };
}

/** The Game Filters the page starts with: rated rapid games of the last week. */
export function defaultOpeningDistributionFilters(): OpeningDistributionFilters {
  const { fromTs, toTs } = lastWeekRange();
  const from = new Date(fromTs * 1000);
  const to = new Date(toTs * 1000);
  return {
    fromYear: from.getFullYear(),
    fromMonth: from.getMonth() + 1,
    toYear: to.getFullYear(),
    toMonth: to.getMonth() + 1,
    fromTimestamp: fromTs,
    toTimestamp: toTs,
    timeClasses: ["rapid"],
    colorFilter: "both",
    ratedOnly: true,
  };
}

// The Game Filters as `/api/opening-stats` query parameters
function filterParams(
  chessComUsername: string,
  filters: OpeningDistributionFilters,
) {
  const params = new URLSearchParams({
    chess_com_username: chessComUsername,
    from_year: String(filters.fromYear),
    from_month: String(filters.fromMonth),
    to_year: String(filters.toYear),
    to_month: String(filters.toMonth),
  });
  if (filters.fromTimestamp) {
    params.append("from_ts", String(filters.fromTimestamp));
  }
  if (filters.toTimestamp) {
    params.append("to_ts", String(filters.toTimestamp));
  }
  filters.timeClasses.forEach((tc) => params.append("time_classes", tc));
  if (filters.ratedOnly) params.append("rated", "true");
  if (filters.colorFilter !== "both") {
    params.append("color", filters.colorFilter);
  }
  return params;
}

/**
 * The account's Opening Distribution under the Game Filters. Rejects with an
 * Error whose message is fit to show the user.
 */
export async function loadOpeningDistribution(
  chessComUsername: string,
  filters: OpeningDistributionFilters,
): Promise<OpeningDistribution> {
  const response = await fetch(
    `/api/opening-stats?${filterParams(chessComUsername, filters)}`,
    { method: "POST" },
  );
  if (!response.ok) {
    throw new Error(
      await failedResponseMessage(response, {
        failure: "Failed to fetch opening statistics",
      }),
    );
  }
  return response.json();
}
