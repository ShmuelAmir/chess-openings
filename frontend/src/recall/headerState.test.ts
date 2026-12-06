import { describe, expect, it } from "vitest";
import type {
  GameFilters,
  RecallGap,
  SyncResult,
  TrendMonth,
} from "../backend/backend";
import {
  activeFilterCount,
  clearGameFilters,
  missRateTrend,
  practiseSlot,
  sinceSyncText,
  type SlotInput,
} from "./headerState";

const DEFAULTS: GameFilters = {
  timeClasses: ["blitz", "rapid"],
  dateRange: "3months",
  ratedOnly: true,
  studies: [],
};

function gap(positionKey: string, status: "open" | "closed" = "open") {
  const fields = {
    position_key: positionKey,
    color: "white" as const,
    path: [],
    wrong_moves: [],
    book_moves: [],
    studies: [],
    occurrences: 1,
    last_seen: 0,
    games: [],
    drill_turns: [],
    progress: 0,
    games_to_close: 2,
  };
  return (
    status === "open"
      ? { ...fields, status, closed_at: null }
      : { ...fields, status, closed_at: 0 }
  ) satisfies RecallGap;
}

function input(overrides: Partial<SlotInput> = {}): SlotInput {
  return {
    gaps: [gap("a"), gap("b")],
    loading: false,
    due: ["a"],
    filters: DEFAULTS,
    practising: false,
    ...overrides,
  };
}

describe("the Practise slot", () => {
  it("offers Practise N Due when gaps are Due", () => {
    expect(practiseSlot(input({ due: ["a", "b"] }))).toEqual({
      kind: "practise",
      due: 2,
    });
  });

  it("still offers to practise, without a count, when the Due gaps are unknown", () => {
    expect(practiseSlot(input({ due: null }))).toEqual({
      kind: "practise",
      due: null,
    });
  });

  it("says Nothing Due when Open gaps exist and none is Due", () => {
    expect(practiseSlot(input({ due: [] }))).toEqual({ kind: "nothing-due" });
  });

  it("says No Recall Gaps when none is Open under the usual filters", () => {
    expect(
      practiseSlot(input({ gaps: [gap("a", "closed")], due: [] })),
    ).toEqual({ kind: "no-gaps" });
    expect(
      practiseSlot(
        input({ gaps: [], due: [], filters: { ...DEFAULTS, studies: ["x"] } }),
      ),
    ).toEqual({ kind: "no-gaps" });
  });

  it("says No Recall Gaps for these filters when other Game Filters hide every gap", () => {
    expect(
      practiseSlot(
        input({
          gaps: [],
          due: [],
          filters: { ...DEFAULTS, timeClasses: ["bullet"] },
        }),
      ),
    ).toEqual({ kind: "no-gaps-filtered" });
  });

  it("is loading while the view loads, or before it has any", () => {
    expect(practiseSlot(input({ loading: true }))).toEqual({
      kind: "loading",
    });
    expect(practiseSlot(input({ gaps: null }))).toEqual({ kind: "loading" });
  });

  it("is empty during practice", () => {
    expect(practiseSlot(input({ practising: true }))).toEqual({
      kind: "none",
    });
  });
});

describe("the Filters count", () => {
  it("counts each Game Filter that narrows the games, but not the Study filter", () => {
    expect(activeFilterCount(DEFAULTS)).toBe(3);
    expect(
      activeFilterCount({
        timeClasses: [],
        dateRange: "all",
        ratedOnly: false,
        studies: ["x"],
      }),
    ).toBe(0);
    expect(
      activeFilterCount({ ...DEFAULTS, timeClasses: [], ratedOnly: false }),
    ).toBe(1);
  });
});

describe("Clear filters", () => {
  it("brings back the usual Game Filters and keeps the Study picked", () => {
    expect(
      clearGameFilters({
        timeClasses: ["bullet"],
        dateRange: "month",
        ratedOnly: false,
        studies: ["x"],
      }),
    ).toEqual({ ...DEFAULTS, studies: ["x"] });
  });
});

function result(overrides: Partial<SyncResult> = {}): SyncResult {
  return {
    games_changed: true,
    repertoire_changed: false,
    new_games: 0,
    new_gaps: 0,
    closed_gaps: 0,
    reopened_gaps: 0,
    ...overrides,
  };
}

describe("the Since last Sync line", () => {
  it("names every change, in words, without the zero counts", () => {
    expect(
      sinceSyncText(
        result({
          new_games: 12,
          new_gaps: 2,
          reopened_gaps: 1,
          closed_gaps: 1,
        }),
      ),
    ).toBe("12 new games · 2 new gaps · 1 reopened · 1 Closed");
    expect(sinceSyncText(result({ new_games: 1 }))).toBe("1 new game");
    expect(sinceSyncText(result({ new_gaps: 1 }))).toBe("1 new gap");
  });

  it("is absent when the Sync changed nothing", () => {
    expect(sinceSyncText(null)).toBeNull();
    expect(sinceSyncText(result())).toBeNull();
  });
});

function month(name: string, missRate: number | null): TrendMonth {
  return {
    month: name,
    games: 10,
    miss_rate: missRate,
    miss_depths: [],
    median_miss_depth: null,
  };
}

describe("the Miss Rate trend", () => {
  it("compares the latest month with a Miss Rate against the earliest", () => {
    expect(
      missRateTrend([
        month("2026-01", null),
        month("2026-02", 0.29),
        month("2026-03", 0.3),
        month("2026-04", 0.24),
        month("2026-05", null),
      ]),
    ).toEqual({ direction: "down", from: 0.29 });
    expect(
      missRateTrend([month("2026-01", 0.2), month("2026-02", 0.25)]),
    ).toEqual({ direction: "up", from: 0.2 });
    expect(
      missRateTrend([month("2026-01", 0.2), month("2026-02", 0.2)]),
    ).toEqual({ direction: "flat", from: 0.2 });
  });

  it("is absent with fewer than 2 months of data", () => {
    expect(missRateTrend([month("2026-01", 0.2), month("2026-02", null)])).toBe(
      null,
    );
  });
});
