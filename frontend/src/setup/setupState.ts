import type { OwnedStudy, SyncState } from "../backend/backend";

const inRepertoire = (owned: readonly OwnedStudy[]) =>
  owned.filter((study) => !study.excluded).length;

/** Step 1's tick: "4 Studies" found in the Repertoire, or "no Studies yet". */
export function studiesFound(owned: readonly OwnedStudy[]): string {
  const count = inRepertoire(owned);
  if (count === 0) return "no Studies yet";
  return `${count} ${count === 1 ? "Study" : "Studies"}`;
}

/**
 * Why the Repertoire is empty, which picks the empty card's action: the
 * user owns no Study, or marked every one "not repertoire". Unknown while the
 * Studies load, if they fail to, or if some do count (a Sync will bring them).
 */
export function emptyRepertoireCause(
  owned: readonly OwnedStudy[] | null,
): "none-owned" | "all-not-repertoire" | "unknown" {
  if (owned === null) return "unknown";
  if (owned.length === 0) return "none-owned";
  return inRepertoire(owned) === 0 ? "all-not-repertoire" : "unknown";
}

/**
 * Whether a Sync has ever finished for the account, so the app can leave the
 * setup page for the shell. A finished Sync counts even if it failed: from
 * then on the shell's Sync warning says so.
 */
export function firstSyncEnded(status: SyncState): boolean {
  // `runs` and the source statuses live only as long as the server process;
  // the last-success times are kept on disk
  const { chess_com, lichess } = status.sources;
  return (
    status.runs > 0 ||
    [chess_com, lichess].some(
      (source) => source.status !== "never" || source.last_success_at !== null,
    )
  );
}

/** How far the first Sync has got, for the setup page's progress bar. */
export type SyncProgressReading = {
  /** The games cached so far. */
  games: number;
} & (
  | {
      /** Fetching Chess.com games, one month at a time. */
      kind: "months";
      /** "YYYY-MM". */
      month: string;
      /** The month's place among the months this Sync fetches, from 1. */
      number: number;
      total: number;
    }
  /** Any other step, in the server's words. */
  | { kind: "step"; text: string }
);

// The server's "Fetching games… 2025-12 (14/36)"
const MONTH_PROGRESS = /(\d{4}-\d{2}) \((\d+)\/(\d+)\)/;

export function readSyncProgress(status: SyncState): SyncProgressReading {
  const games = status.cached_games;
  const text = status.progress ?? "Starting the Sync…";
  const match = MONTH_PROGRESS.exec(text);
  if (!match) return { kind: "step", text, games };
  const [, month = "", number, total] = match;
  return {
    kind: "months",
    month,
    number: Number(number),
    total: Number(total),
    games,
  };
}
