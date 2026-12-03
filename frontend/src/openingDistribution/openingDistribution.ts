// The Opening Distribution: its Game Filters, the JSON `/api/opening-stats`
// returns, and the fetch that reads it. The page calls the backend server
// directly, not through `Backend` (docs/adr/0002-frontend-typescript.md).
import { failedResponseMessage } from "../apiError";
import type { Color, TimeClass, UnixTime } from "../backend/backend";
import { backendJson } from "../json";

export type ColorFilter = Color | "both";

/**
 * The months bound the range; the timestamps, when set, narrow it to exact
 * moments.
 */
export type OpeningDistributionFilters = {
  fromYear: number;
  fromMonth: number;
  toYear: number;
  toMonth: number;
  fromTimestamp: UnixTime | null;
  toTimestamp: UnixTime | null;
  timeClasses: TimeClass[];
  colorFilter: ColorFilter;
  ratedOnly: boolean;
};

export type OpeningDistributionRow = {
  opening: string;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  /** Wins as a percentage of won, drawn and lost games, to 0.1; 0 with none */
  win_rate: number;
};

export type OpeningCategory = {
  category: string;
  count: number;
};

/** Each name in `top_opening_names` is a key holding that month's game count. */
export type OpeningTrendMonth = {
  /** "YYYY-MM", in UTC. */
  month: string;
  [opening: string]: string | number;
};

export type OpeningDistribution = {
  total_games: number;
  unique_openings: number;
  /** Most played first. */
  top_openings: OpeningDistributionRow[];
  categories: OpeningCategory[];
  trends: OpeningTrendMonth[];
  top_opening_names: string[];
};

const WEEK_SECONDS = 7 * 24 * 60 * 60;

export function lastWeekRange(): { fromTs: UnixTime; toTs: UnixTime } {
  const now = Math.floor(Date.now() / 1000);
  return { fromTs: now - WEEK_SECONDS, toTs: now };
}

/** Rated rapid games of the last week. */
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

/** Rejects with an Error whose message is fit to show the user. */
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
  return backendJson<OpeningDistribution>(response);
}
