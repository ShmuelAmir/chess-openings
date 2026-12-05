import { describe, expect, it } from "vitest";
import type { RecallGap } from "../backend/backend";
import {
  playOpponent,
  playUserMove,
  readTypedMove,
  startDrill,
  type DrillState,
} from "../recall/drill";
import { lineTail, resultRow, strip } from "./sessionText";

describe("a long line in the strip", () => {
  it("is kept whole when it fits", () => {
    expect(lineTail(["e4", "c5", "Nf3"], 40)).toBe("1.e4 c5 2.Nf3");
  });

  it("loses its earliest moves to …, cut between moves, when it doesn't fit", () => {
    expect(lineTail(["e4", "c5", "Nf3", "d6", "d4", "cxd4"], 20)).toBe(
      "… 2.Nf3 d6 3.d4 cxd4",
    );
  });
});

/** White's gap at move 3, after 1.e4 e5 2.Nf3 Nc6. */
const GAP: RecallGap = {
  position_key: "gap",
  color: "white",
  path: ["e4", "e5", "Nf3", "Nc6"],
  wrong_moves: [{ san: "Nc3", count: 2 }],
  book_moves: ["Bb5", "Bc4"],
  studies: [],
  occurrences: 2,
  last_seen: 0,
  games: [],
  drill_turns: [
    { ply: 0, position_key: "start", book_moves: ["e4", "d4"] },
    { ply: 2, position_key: "after-e5", book_moves: ["Nf3"] },
    { ply: 4, position_key: "gap", book_moves: ["Bb5", "Bc4"] },
  ],
  status: "open",
  closed_at: null,
  progress: 0,
  games_to_close: 2,
};
const CLOSED: RecallGap = { ...GAP, status: "closed", closed_at: 1 };

function play(drill: DrillState, text: string): DrillState {
  const move = readTypedMove(drill, text);
  if (typeof move === "string") throw new Error(`${text}: ${move}`);
  const next = playUserMove(drill, move);
  if (!next) throw new Error(`${text} is illegal here`);
  return next;
}

describe("the status strip", () => {
  it("prompts for a Book move before the gap, counting the user's moves", () => {
    expect(strip(startDrill(GAP))).toEqual({
      tone: "prompt",
      title: "Move 1 of 3 · Play a Book move for White",
    });
  });

  it("names the gap when the gap is reached", () => {
    let drill = play(startDrill(GAP), "e4");
    drill = play(playOpponent(drill), "Nf3");
    expect(strip(playOpponent(drill))).toEqual({
      tone: "prompt",
      title: "Move 3 of 3 · The gap: play a Book move",
    });
  });

  it("prompts for the next move while the opponent's move animates in", () => {
    expect(strip(play(startDrill(GAP), "e4"))).toMatchObject({
      tone: "prompt",
      title: "Move 2 of 3 · Play a Book move for White",
    });
  });

  it("notes another Book move than the game's until the next move", () => {
    const drill = play(startDrill(GAP), "d4");
    expect(strip(drill)).toEqual({
      tone: "prompt",
      title: "Move 2 of 3 · Play a Book move for White",
      note: "d4 is also Book · following your game's line",
    });
    expect(strip(play(playOpponent(drill), "Nf3")).note).toBeUndefined();
  });

  it("fails the attempt at a wrong move before the gap, naming the Book moves to play", () => {
    const drill = play(startDrill(GAP), "e3");
    expect(strip(drill)).toEqual({
      tone: "fail",
      title: "✗ e3 is not Book · attempt failed",
      detail: "Play one of e4 / d4",
    });
  });

  it("returns to the prompt once a Book move is played after the wrong one", () => {
    const drill = play(play(startDrill(GAP), "e3"), "e4");
    expect(strip(drill).tone).toBe("prompt");
  });

  it("gives the pass verdict when every move was Book", () => {
    let drill = play(startDrill(GAP), "e4");
    drill = play(playOpponent(drill), "Nf3");
    drill = play(playOpponent(drill), "Bc4");
    expect(strip(drill, { saveState: "saved" })).toEqual({
      tone: "pass",
      title: "✓ Pass · Bc4 is Book",
      detail: "Pass recorded · not Due again before tomorrow",
      announce: "Pass",
    });
  });

  it("gives the fail verdict at a wrong move at the gap, with the Book moves", () => {
    let drill = play(startDrill(GAP), "e4");
    drill = play(playOpponent(drill), "Nf3");
    drill = play(playOpponent(drill), "Nc3");
    expect(strip(drill, { saveState: "saved" })).toEqual({
      tone: "fail",
      title: "✗ Not a Book move",
      detail:
        "You played Nc3 · Book: Bb5 / Bc4 · Fail recorded · Due again now",
      announce: "Fail. You played Nc3; Book moves are Bb5 or Bc4.",
    });
  });

  it("fails an attempt whose gap move was Book after an earlier wrong move", () => {
    let drill = play(play(startDrill(GAP), "e3"), "e4");
    drill = play(playOpponent(drill), "Nf3");
    drill = play(playOpponent(drill), "Bb5");
    expect(strip(drill, { saveState: "saved" })).toEqual({
      tone: "fail",
      title: "✗ Attempt failed at move 1",
      detail: "Bb5 is Book at the gap · Fail recorded · Due again now",
      announce: "Fail at move 1. Bb5 is Book at the gap.",
    });
  });

  it("tells a Closed gap's fail that it stays Closed instead of when it is Due", () => {
    let drill = startDrill(CLOSED);
    drill = play(drill, "e4");
    drill = play(playOpponent(drill), "Nf3");
    drill = play(playOpponent(drill), "Nc3");
    expect(strip(drill, { gap: CLOSED, saveState: "saved" }).detail).toBe(
      "You played Nc3 · Book: Bb5 / Bc4 · Fail recorded · the gap stays Closed",
    );
  });

  it("says nothing is recorded until the attempt is saved", () => {
    let drill = play(startDrill(GAP), "e4");
    drill = play(playOpponent(drill), "Nf3");
    const failed = play(playOpponent(drill), "Nc3");
    const passed = play(playOpponent(drill), "Bc4");
    for (const saveState of ["saving", "failed"] as const) {
      expect(strip(failed, { saveState }).detail).toBe(
        "You played Nc3 · Book: Bb5 / Bc4",
      );
      expect(strip(passed, { saveState }).detail).toBeUndefined();
    }
  });
});

describe("a results row", () => {
  it("is passed, and not Due again before tomorrow", () => {
    expect(
      resultRow(GAP, {
        gap_position_key: "gap",
        passed: true,
        first_miss_position_key: null,
      }),
    ).toEqual({
      outcome: "passed",
      text: "Passed · not Due again before tomorrow",
    });
  });

  it("is failed at the move of the first wrong move, and Due again now", () => {
    expect(
      resultRow(GAP, {
        gap_position_key: "gap",
        passed: false,
        first_miss_position_key: "after-e5",
      }),
    ).toEqual({ outcome: "failed", text: "Failed at move 2 · Due again now" });
  });

  it("is not reached, and still Due, without an attempt", () => {
    expect(resultRow(GAP, undefined)).toEqual({
      outcome: "not-reached",
      text: "Not reached · still Due",
    });
  });

  it("tells a Closed gap it stays Closed, because only real games close or reopen a gap", () => {
    expect(
      resultRow(CLOSED, {
        gap_position_key: "gap",
        passed: true,
        first_miss_position_key: null,
      }),
    ).toEqual({
      outcome: "passed",
      text: "Passed · stays Closed: only real games close or reopen a gap",
    });
  });
});
