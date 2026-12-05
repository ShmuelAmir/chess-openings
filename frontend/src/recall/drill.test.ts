import { describe, expect, it } from "vitest";
import type { RecallGap } from "../backend/backend";
import {
  drillAttempt,
  drillLine,
  playOpponent,
  playUserMove,
  readTypedMove,
  startDrill,
  userTurn,
  type DrillState,
} from "./drill";

/**
 * White's gap after 1.e4 e5 2.Nf3 Nc6: the user plays moves 1, 2 and 3, and
 * move 3 is the gap.
 */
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

function play(drill: DrillState, text: string): DrillState {
  const move = readTypedMove(drill, text);
  if (typeof move === "string") throw new Error(`${text}: ${move}`);
  const next = playUserMove(drill, move);
  if (!next) throw new Error(`${text} is illegal here`);
  return next;
}

/** Plays the opponent's move, which the board animates in. */
const opponent = playOpponent;

describe("a Drill Attempt", () => {
  it("passes when every move up to and at the gap is Book", () => {
    let drill = play(startDrill(GAP), "e4");
    drill = play(opponent(drill), "Nf3");
    drill = play(opponent(drill), "Bc4");

    expect(drill.done).toBe(true);
    expect(drillAttempt(drill)).toEqual({
      gap_position_key: "gap",
      passed: true,
      first_miss_position_key: null,
    });
  });

  it("fails at a wrong move before the gap, then goes on to the gap once a Book move is played", () => {
    let drill = play(startDrill(GAP), "e4");
    drill = opponent(drill);

    drill = play(drill, "Nc3");
    expect(drill).toMatchObject({ wrongMove: "Nc3", done: false });
    // The wrong move is taken back: the user plays again from the same position
    expect(drillLine(drill)).toEqual(["e4", "e5"]);
    const turn = userTurn(drill);
    if (!turn) throw new Error("Not the user's turn");
    expect(turn.book_moves).toEqual(["Nf3"]);

    drill = play(drill, "Nf3");
    expect(drill.wrongMove).toBeNull();
    drill = play(opponent(drill), "Bb5");

    expect(drill.done).toBe(true);
    expect(drillAttempt(drill)).toEqual({
      gap_position_key: "gap",
      passed: false,
      first_miss_position_key: "after-e5",
    });
  });

  it("records the first wrong move, not a later one", () => {
    let drill = play(startDrill(GAP), "e3");
    drill = play(drill, "e4");
    drill = play(opponent(drill), "d4");

    expect(drillAttempt(drill).first_miss_position_key).toBe("start");
  });

  it("ends at a wrong move at the gap, with no second try, the wrong move on the board", () => {
    let drill = play(startDrill(GAP), "e4");
    drill = play(opponent(drill), "Nf3");
    drill = play(opponent(drill), "Nc3");

    expect(drill).toMatchObject({ done: true, wrongMove: "Nc3" });
    expect(drillLine(drill)).toEqual(["e4", "e5", "Nf3", "Nc6", "Nc3"]);
    expect(userTurn(drill)).toBeNull();
    expect(drillAttempt(drill)).toEqual({
      gap_position_key: "gap",
      passed: false,
      first_miss_position_key: "gap",
    });
  });

  it("notes another Book move than the game's, and follows the game's line", () => {
    const drill = play(startDrill(GAP), "d4");

    expect(drill.alsoBook).toBe("d4");
    expect(drillLine(drill)).toEqual(["e4"]);
  });
});

describe("a typed move", () => {
  const drill = startDrill(GAP);

  it("is read as SAN", () => {
    expect(readTypedMove(drill, "Nf3")).toEqual({ from: "g1", to: "f3" });
  });

  it("is read as from-to squares", () => {
    expect(readTypedMove(drill, "e2e4")).toEqual({ from: "e2", to: "e4" });
  });

  it("ignores case in from-to squares and spaces around it", () => {
    expect(readTypedMove(drill, " E2E4 ")).toEqual({ from: "e2", to: "e4" });
  });

  it("is illegal when it can't be played here", () => {
    expect(readTypedMove(drill, "Nf6")).toBe("illegal");
    expect(readTypedMove(drill, "e2e5")).toBe("illegal");
  });

  it("is unreadable when it is neither SAN nor squares", () => {
    expect(readTypedMove(drill, "knight to f3")).toBe("unreadable");
    expect(readTypedMove(drill, "")).toBe("unreadable");
  });

  it("is illegal on the opponent's turn", () => {
    const theirs = play(drill, "e4");
    expect(readTypedMove(theirs, "e7e5")).toBe("illegal");
  });
});
