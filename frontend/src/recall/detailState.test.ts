import { describe, expect, it } from "vitest";
import type { RecallGap } from "../backend/backend";
import {
  closeProgress,
  drillLabel,
  gapArrows,
  isolates,
  rovingIndex,
  shortDate,
  timeline,
} from "./detailState";

// After 1.e4, Black to move
const AFTER_E4 = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq -";

function gap(overrides: Partial<RecallGap> = {}): RecallGap {
  return {
    position_key: AFTER_E4,
    color: "black",
    path: ["e4"],
    wrong_moves: [
      { san: "e6", count: 3 },
      { san: "Nc6", count: 1 },
    ],
    book_moves: ["c5"],
    studies: [],
    occurrences: 4,
    last_seen: 0,
    games: [],
    drill_turns: [],
    progress: 0,
    games_to_close: 2,
    status: "open",
    closed_at: null,
    ...overrides,
  } as RecallGap;
}

describe("the expanded gap's arrows", () => {
  it("draws every wrong move and every Book move from the gap's position", () => {
    expect(gapArrows(gap())).toEqual([
      { from: "e7", to: "e6", tone: "wrong", san: "e6" },
      { from: "b8", to: "c6", tone: "wrong", san: "Nc6" },
      { from: "c7", to: "c5", tone: "book", san: "c5" },
    ]);
  });

  it("skips a move it can't play from the position", () => {
    const arrows = gapArrows(gap({ book_moves: ["c5", "Qh5"] }));
    expect(arrows.map((a) => a.san)).toEqual(["e6", "Nc6", "c5"]);
  });
});

describe("the When timeline", () => {
  const DAY = 86400;
  const game = (date: number) => ({
    url: `https://lichess.org/${date}`,
    date,
    time_class: "blitz" as const,
    move_played: "e6",
    result: "loss" as const,
  });

  it("places each occurrence by date between the first and the last", () => {
    // Most recent first, as the API sends them
    const games = [game(10 * DAY), game(8 * DAY), game(0)];
    expect(timeline(games)).toEqual({
      first: 0,
      last: 10 * DAY,
      at: [100, 80, 0],
    });
  });

  it("puts a lone occurrence in the middle", () => {
    expect(timeline([game(5 * DAY)])).toEqual({
      first: 5 * DAY,
      last: 5 * DAY,
      at: [50],
    });
  });

  it("has nothing to place without occurrences", () => {
    expect(timeline([])).toBeNull();
  });
});

describe("moving along the When timeline by keyboard", () => {
  // Most recent first, as the API sends them: the first dot is drawn rightmost
  const at = [100, 80, 0];

  it("steps to the dot drawn next to it", () => {
    expect(rovingIndex("ArrowRight", 1, at)).toBe(0);
    expect(rovingIndex("ArrowLeft", 1, at)).toBe(2);
  });

  it("stops at either end", () => {
    expect(rovingIndex("ArrowRight", 0, at)).toBe(0);
    expect(rovingIndex("ArrowLeft", 2, at)).toBe(2);
  });

  it("jumps to the first and last dates with Home and End", () => {
    expect(rovingIndex("Home", 0, at)).toBe(2);
    expect(rovingIndex("End", 2, at)).toBe(0);
  });

  it("keeps two dots on the same date in their list order", () => {
    expect(rovingIndex("ArrowRight", 1, [50, 50])).toBe(0);
    expect(rovingIndex("ArrowLeft", 0, [50, 50])).toBe(1);
  });

  it("leaves other keys alone", () => {
    expect(rovingIndex("Enter", 1, at)).toBeNull();
    expect(rovingIndex("ArrowDown", 1, at)).toBeNull();
  });
});

describe("occurrence dates", () => {
  const now = new Date(2026, 11, 4, 12);
  const ts = (d: Date) => d.getTime() / 1000;

  it("leaves the year out for this year", () => {
    expect(shortDate(ts(new Date(2026, 11, 3, 12)), now)).toBe("3 Dec");
  });

  it("gives the year for an earlier one", () => {
    expect(shortDate(ts(new Date(2025, 10, 28, 12)), now)).toBe("28 Nov 2025");
  });
});

describe("Close progress", () => {
  it("counts the real games with a Book move since the last miss", () => {
    expect(closeProgress(gap({ progress: 1 }))).toEqual({
      done: 1,
      of: 2,
      text: "1 of 2 real games with a Book move since the last miss",
    });
  });

  it("says a Closed gap is Closed", () => {
    const closed = gap({ status: "closed", closed_at: 0, progress: 2 });
    expect(closeProgress(closed)).toEqual({
      done: 2,
      of: 2,
      text: "Closed · a Book move in 2 real games since the last miss",
    });
  });
});

describe("the drill action", () => {
  it("drills a Due gap", () => {
    expect(drillLabel(gap(), [AFTER_E4])).toBe("Drill this gap");
  });

  it("drills off-schedule when the gap isn't Due or is Closed", () => {
    expect(drillLabel(gap(), [])).toBe("Drill off-schedule");
    const closed = gap({ status: "closed", closed_at: 0 });
    expect(drillLabel(closed, [AFTER_E4])).toBe("Drill off-schedule");
  });

  it("assumes an Open gap is Due while the Due gaps are unknown", () => {
    expect(drillLabel(gap(), null)).toBe("Drill this gap");
  });
});

describe("isolating a move", () => {
  const book = ["c5"];

  it("keeps everything when nothing is isolated", () => {
    expect(isolates(null, book, { san: "e6", tone: "wrong" })).toBe(true);
    expect(isolates(null, book, { san: "c5", tone: "book" })).toBe(true);
  });

  it("keeps a wrong move and the Book moves, and dims the other wrong moves", () => {
    expect(isolates("e6", book, { san: "e6", tone: "wrong" })).toBe(true);
    expect(isolates("e6", book, { san: "Nc6", tone: "wrong" })).toBe(false);
    expect(isolates("e6", book, { san: "c5", tone: "book" })).toBe(true);
  });

  it("keeps only a Book move itself when a Book move is isolated", () => {
    const two = ["c5", "c6"];
    expect(isolates("c5", two, { san: "c5", tone: "book" })).toBe(true);
    expect(isolates("c5", two, { san: "c6", tone: "book" })).toBe(false);
    expect(isolates("c5", two, { san: "e6", tone: "wrong" })).toBe(false);
  });
});
