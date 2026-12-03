// The Opening Distribution's default Game Filters. Its API types live with
// the rest in `backend/backend.ts`, and `Backend.loadOpeningDistribution`
// reads it.
import type { OpeningDistributionFilters, UnixTime } from "../backend/backend";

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
