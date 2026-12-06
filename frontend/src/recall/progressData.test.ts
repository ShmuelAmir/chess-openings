import { describe, expect, it } from "vitest";
import type { TrendMonth } from "../backend/backend";
import {
  missDepthBars,
  missRateChange,
  missRatePoints,
  ratedMonths,
} from "./progressData";

function month(
  name: string,
  missRate: number | null,
  missDepths: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0],
  games = 20,
): TrendMonth {
  return {
    month: name,
    games,
    miss_rate: missRate,
    miss_depths: missDepths,
    median_miss_depth: null,
  };
}

describe("missRatePoints", () => {
  it("gives each month a short name and its Miss Rate in whole percent, null where there were too few games", () => {
    expect(
      missRatePoints([
        month("2026-01", 0.314),
        month("2026-02", null, undefined, 3),
        month("2026-03", 0.2),
      ]),
    ).toEqual([
      { month: "2026-01", label: "Jan", name: "Jan 2026", rate: 31, games: 20 },
      {
        month: "2026-02",
        label: "Feb",
        name: "Feb 2026",
        rate: null,
        games: 3,
      },
      { month: "2026-03", label: "Mar", name: "Mar 2026", rate: 20, games: 20 },
    ]);
  });
});

describe("ratedMonths", () => {
  it("counts the months that have a Miss Rate", () => {
    expect(ratedMonths([month("2026-01", null), month("2026-02", 0.3)])).toBe(
      1,
    );
    expect(ratedMonths([])).toBe(0);
  });
});

describe("missRateChange", () => {
  it("compares the latest month with a Miss Rate to the first one, in points", () => {
    expect(
      missRateChange([
        month("2025-12", null),
        month("2026-01", 0.4),
        month("2026-02", 0.33),
        month("2026-03", 0.284),
        month("2026-04", null),
      ]),
    ).toEqual({ points: -12, since: "Jan 2026" });
  });

  it("is null with fewer than 2 months that have a Miss Rate", () => {
    expect(
      missRateChange([month("2026-01", 0.4), month("2026-02", null)]),
    ).toBe(null);
  });
});

describe("missDepthBars", () => {
  it("adds up every month's misses per move, and marks the 2nd and 3rd moves as the earliest", () => {
    const bars = missDepthBars([
      month("2026-01", 0.3, [1, 2, 3, 0, 0, 0, 0, 0, 1]),
      month("2026-02", 0.3, [0, 1, 0, 4, 0, 0, 0, 0, 2]),
    ]);
    expect(bars.map((bar) => bar.move)).toEqual([
      "2nd",
      "3rd",
      "4th",
      "5th",
      "6th",
      "7th",
      "8th",
      "9th",
      "10+",
    ]);
    expect(bars.map((bar) => bar.misses)).toEqual([1, 3, 3, 4, 0, 0, 0, 0, 3]);
    expect(bars.map((bar) => bar.earliest)).toEqual([
      true,
      true,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
    ]);
  });

  it("has every move with no misses when there's no trend", () => {
    expect(missDepthBars([]).map((bar) => bar.misses)).toEqual([
      0, 0, 0, 0, 0, 0, 0, 0, 0,
    ]);
  });
});
