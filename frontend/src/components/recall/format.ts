import type {
  RecallGapStatus,
  SyncResult,
  UnixTime,
} from "../../backend/backend";

/** ["e4", "c5", "Nf3"] -> "1.e4 c5 2.Nf3". */
export function formatLine(moves: readonly string[]): string {
  return moves
    .map((san, i) => (i % 2 === 0 ? `${i / 2 + 1}.${san}` : san))
    .join(" ");
}

/** Local YYYY-MM-DD. */
export function formatDate(ts: UnixTime): string {
  return new Date(ts * 1000).toLocaleDateString("en-CA");
}

/** "just now", "12 min ago", "3 h ago", then a date. */
export function formatAgo(ts: UnixTime): string {
  const minutes = Math.floor((Date.now() / 1000 - ts) / 60);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} h ago`;
  return `on ${formatDate(ts)}`;
}

/** "+4 games · 1 new gap · 1 closed · 1 reopened" without zero counts; null if nothing changed. */
export function formatSyncChanges(result: SyncResult | null): string | null {
  if (!result) return null;
  const plural = (n: number, word: string) =>
    `${n} ${word}${n === 1 ? "" : "s"}`;
  const parts = [
    result.new_games > 0 && `+${plural(result.new_games, "game")}`,
    result.new_gaps > 0 && plural(result.new_gaps, "new gap"),
    result.closed_gaps > 0 && `${result.closed_gaps} closed`,
    result.reopened_gaps > 0 && `${result.reopened_gaps} reopened`,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : null;
}

/** "31%", or "–" for null. */
export function formatMissRate(rate: number | null): string {
  return rate === null ? "–" : `${Math.round(rate * 100)}%`;
}

/** Runs of consecutive points with a `y`, each drawn as its own line. */
export function missRateRuns<P extends { y: number | null }>(
  points: readonly P[],
): [P, ...P[]][] {
  const runs: [P, ...P[]][] = [];
  let run: [P, ...P[]] | null = null;
  for (const p of points) {
    if (p.y === null) {
      run = null;
    } else if (run) {
      run.push(p);
    } else {
      run = [p];
      runs.push(run);
    }
  }
  return runs;
}

export function formatStatus(gap: RecallGapStatus): string {
  return gap.status === "closed"
    ? `Closed ${formatDate(gap.closed_at)}`
    : `${gap.progress}/${gap.games_to_close} since last miss`;
}
