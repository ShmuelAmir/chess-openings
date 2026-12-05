/*
 * What the expanded gap shows, worked out from a RecallGap: the board's
 * arrows, which moves the isolate state dims, the "When" timeline, the
 * Close progress and the drill action's label (docs/design/recall.md,
 * "Expanded gap"). Not called gapDetail.ts: that clashes with GapDetail on
 * a case-insensitive disk.
 */
import { Chess } from "chess.js";
import type { GapGame, RecallGap, UnixTime } from "../backend/backend";
import type { BoardArrow } from "../ui/Board";

function squares(fen: string, san: string) {
  try {
    const move = new Chess(`${fen} 0 1`).move(san);
    return { from: move.from, to: move.to };
  } catch {
    return null;
  }
}

/** The gap's arrows: every wrong move, then every Book move. */
export function gapArrows(gap: RecallGap): BoardArrow[] {
  const arrows: BoardArrow[] = [];
  const add = (san: string, tone: BoardArrow["tone"]) => {
    const move = squares(gap.position_key, san);
    if (move) arrows.push({ ...move, tone, san });
  };
  for (const w of gap.wrong_moves) add(w.san, "wrong");
  for (const san of gap.book_moves) add(san, "book");
  return arrows;
}

/**
 * The "When" line: the date range, and where each occurrence's dot sits on
 * it, 0–100 from the oldest, in the games' own order.
 */
export function timeline(
  games: readonly GapGame[],
): { first: UnixTime; last: UnixTime; at: number[] } | null {
  if (games.length === 0) return null;
  const dates = games.map((g) => g.date);
  const first = Math.min(...dates);
  const last = Math.max(...dates);
  const span = last - first;
  return {
    first,
    last,
    at: dates.map((d) => (span === 0 ? 50 : ((d - first) / span) * 100)),
  };
}

/** "3 Dec", or "28 Nov 2025" outside the current year; local time. */
export function shortDate(ts: UnixTime, now: Date = new Date()): string {
  const date = new Date(ts * 1000);
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
}

/** The two pips and their words. */
export function closeProgress(gap: RecallGap): {
  done: number;
  of: number;
  text: string;
} {
  const of = gap.games_to_close;
  if (gap.status === "closed")
    return {
      done: of,
      of,
      text: `Closed · a Book move in ${of} real games since the last miss`,
    };
  return {
    done: gap.progress,
    of,
    text: `${gap.progress} of ${of} real games with a Book move since the last miss`,
  };
}

/**
 * "Drill this gap" for a Due gap, else "Drill off-schedule". While the Due
 * gaps are unknown an Open gap counts as Due.
 */
export function drillLabel(
  gap: RecallGap,
  due: readonly string[] | null,
): "Drill this gap" | "Drill off-schedule" {
  return isDue(gap, due) ? "Drill this gap" : "Drill off-schedule";
}

/** Open and Due; Due unknown counts as Due. */
export function isDue(gap: RecallGap, due: readonly string[] | null): boolean {
  return (
    gap.status === "open" && (due === null || due.includes(gap.position_key))
  );
}

/**
 * Whether a move (its pill, arrow, timeline dots and occurrence rows) stays
 * shown while `isolated` is. A wrong move keeps the Book moves beside it, to
 * compare; a Book move stands alone. Everything else dims.
 */
export function isolates(
  isolated: string | null,
  bookMoves: readonly string[],
  move: { san: string; tone: "wrong" | "book" },
): boolean {
  if (isolated === null || isolated === move.san) return true;
  return move.tone === "book" && !bookMoves.includes(isolated);
}

/**
 * Which When-timeline dot a key moves focus to, given each dot's place
 * (`timeline().at`): ArrowLeft and ArrowRight step to the dot drawn beside
 * the current one, Home and End jump to the first and last dates. Null for
 * any other key. Dots on the same date keep the API's order, most recent
 * rightmost.
 */
export function rovingIndex(
  key: string,
  current: number,
  at: readonly number[],
): number | null {
  const order = at
    .map((_, i) => i)
    .sort((a, b) => (at[a] ?? 0) - (at[b] ?? 0) || b - a);
  const place = order.indexOf(current);
  const to: Record<string, number> = {
    ArrowLeft: Math.max(place - 1, 0),
    ArrowRight: Math.min(place + 1, order.length - 1),
    Home: 0,
    End: order.length - 1,
  };
  const next = to[key];
  return next === undefined ? null : (order[next] ?? null);
}
