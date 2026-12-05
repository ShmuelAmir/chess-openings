import type { DrillAttempt, RecallGap } from "../backend/backend";
import { formatLine } from "../components/recall/format";
import { drillPassed, type DrillState } from "../recall/drill";
import type { SaveState } from "../recall/recallView";

/** What the status strip (on phone the prompt row and the tray) says. */
export type Strip = {
  tone: "prompt" | "pass" | "fail";
  title: string;
  /** The line under the title. */
  detail?: string;
  /** The mint "also Book" note, until the next move. */
  note?: string;
  /** The verdict in words, for the live region; only once the attempt ends. */
  announce?: string;
};

const NOT_DUE_YET = "not Due again before tomorrow";
const DUE_NOW = "Due again now";
const STAYS_CLOSED = "the gap stays Closed";

/**
 * The user's move number of a drill turn: 1 for their first move. A line
 * from the start position plays one user move per full move, so it is the
 * move number too.
 */
function moveNumber(drill: DrillState, ply: number): number {
  return (
    Object.keys(drill.turnsByPly).filter((p) => Number(p) < ply).length + 1
  );
}

function moveCount(drill: DrillState): number {
  return Object.keys(drill.turnsByPly).length;
}

function colorName(drill: DrillState): string {
  // The user's turns are every other ply from the first one
  const first = Math.min(...Object.keys(drill.turnsByPly).map(Number));
  return first % 2 === 0 ? "White" : "Black";
}

/**
 * The status strip at this moment of the Drill Attempt. "Pass recorded" or
 * "Fail recorded" (and when the gap is Due again) only once `saveState` is
 * "saved"; until then the strip shows "Saving…" or the save's failure below.
 */
export function strip(
  drill: DrillState,
  { gap, saveState = null }: { gap?: RecallGap; saveState?: SaveState } = {},
): Strip {
  const closed = gap?.status === "closed";
  const book = (moves: readonly string[]) => moves.join(" / ");

  if (drill.done) {
    const after = closed
      ? STAYS_CLOSED
      : drillPassed(drill)
        ? NOT_DUE_YET
        : DUE_NOW;
    const saved = saveState === "saved";
    const recorded = (verdict: string) => `${verdict} recorded · ${after}`;
    const withFail = (detail: string) =>
      saved ? `${detail} · ${recorded("Fail")}` : detail;
    const gapTurn = drill.turnsByPly[drill.gapPly];
    if (drill.wrongMove && gapTurn) {
      return {
        tone: "fail",
        title: "✗ Not a Book move",
        detail: withFail(
          `You played ${drill.wrongMove} · Book: ${book(gapTurn.book_moves)}`,
        ),
        announce: `Fail. You played ${drill.wrongMove}; Book ${gapTurn.book_moves.length === 1 ? "move is" : "moves are"} ${gapTurn.book_moves.join(" or ")}.`,
      };
    }
    if (!drillPassed(drill)) {
      const missPly = Number(
        Object.values(drill.turnsByPly).find(
          (turn) => turn.position_key === drill.firstMiss,
        )?.ply ?? 0,
      );
      const at = moveNumber(drill, missPly);
      return {
        tone: "fail",
        title: `✗ Attempt failed at move ${at}`,
        detail: withFail(`${drill.finalMove} is Book at the gap`),
        announce: `Fail at move ${at}. ${drill.finalMove} is Book at the gap.`,
      };
    }
    return {
      tone: "pass",
      title: `✓ Pass · ${drill.finalMove} is Book`,
      ...(saved && { detail: recorded("Pass") }),
      announce: "Pass",
    };
  }

  const turn = drill.turnsByPly[drill.ply];
  if (drill.wrongMove && turn) {
    return {
      tone: "fail",
      title: `✗ ${drill.wrongMove} is not Book · attempt failed`,
      detail: `Play one of ${book(turn.book_moves)}`,
    };
  }

  // On the opponent's turn the prompt is for the user's move after it
  const ply = turn ? drill.ply : drill.ply + 1;
  const n = moveNumber(drill, ply);
  const of = moveCount(drill);
  const title =
    ply === drill.gapPly
      ? `Move ${n} of ${of} · The gap: play a Book move`
      : `Move ${n} of ${of} · Play a Book move for ${colorName(drill)}`;
  return drill.alsoBook
    ? {
        tone: "prompt",
        title,
        note: `${drill.alsoBook} is also Book · following your game's line`,
      }
    : { tone: "prompt", title };
}

/** "1.e4 c5 2.Nf3", its earliest moves cut to "…" past `max` characters. */
export function lineTail(moves: readonly string[], max: number): string {
  const parts = formatLine(moves).split(" ");
  let text = parts.join(" ");
  while (text.length > max && parts.length > 1) {
    parts.shift();
    text = `… ${parts.join(" ")}`;
  }
  return text;
}

export type ResultRow = {
  outcome: "passed" | "failed" | "not-reached";
  text: string;
};

/** A gap's row on the results page; no attempt when the session didn't reach it. */
export function resultRow(
  gap: RecallGap,
  attempt: DrillAttempt | undefined,
): ResultRow {
  const closed = gap.status === "closed";
  const closedNote = "stays Closed: only real games close or reopen a gap";
  if (!attempt)
    return { outcome: "not-reached", text: "Not reached · still Due" };
  if (attempt.passed)
    return {
      outcome: "passed",
      text: `Passed · ${closed ? closedNote : NOT_DUE_YET}`,
    };
  const index = gap.drill_turns.findIndex(
    (turn) => turn.position_key === attempt.first_miss_position_key,
  );
  const at = index >= 0 ? ` at move ${index + 1}` : "";
  return {
    outcome: "failed",
    text: `Failed${at} · ${closed ? closedNote : DUE_NOW}`,
  };
}
