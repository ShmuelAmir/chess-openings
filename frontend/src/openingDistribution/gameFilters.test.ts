import { describe, expect, it } from "vitest";
import type { OpeningDistributionRow } from "../backend/backend";
import {
  activeFilterCount,
  bestScore,
  DEFAULT_DISTRIBUTION_FILTERS,
  filtersProblem,
  toOpeningDistributionFilters,
  type DistributionFilters,
} from "./gameFilters";

// Wednesday 15 April 2026, 12:00 local time
const NOW = new Date(2026, 3, 15, 12);
const NOW_TS = Math.floor(NOW.getTime() / 1000);
const WEEK = 7 * 24 * 60 * 60;

const filters = (over: Partial<DistributionFilters>): DistributionFilters => ({
  ...DEFAULT_DISTRIBUTION_FILTERS,
  ...over,
});

describe("toOpeningDistributionFilters", () => {
  it("opens on rated rapid games of the last week, both colors, as the old form did", () => {
    expect(
      toOpeningDistributionFilters(DEFAULT_DISTRIBUTION_FILTERS, NOW),
    ).toEqual({
      fromYear: 2026,
      fromMonth: 4,
      toYear: 2026,
      toMonth: 4,
      fromTimestamp: NOW_TS - WEEK,
      toTimestamp: NOW_TS,
      timeClasses: ["rapid"],
      colorFilter: "both",
      ratedOnly: true,
    });
  });

  it("bounds the last week by the month it started in when it crosses a month", () => {
    const early = new Date(2026, 3, 3, 12);
    const api = toOpeningDistributionFilters(
      DEFAULT_DISTRIBUTION_FILTERS,
      early,
    );
    expect([api.fromYear, api.fromMonth, api.toYear, api.toMonth]).toEqual([
      2026, 3, 2026, 4,
    ]);
  });

  it.each([
    ["month", 2026, 4],
    ["3months", 2026, 2],
    ["year", 2025, 5],
  ] as const)(
    "takes 'last %s' as whole months up to this one, with no timestamps",
    (preset, fromYear, fromMonth) => {
      const api = toOpeningDistributionFilters(filters({ preset }), NOW);
      expect(api).toMatchObject({
        fromYear,
        fromMonth,
        toYear: 2026,
        toMonth: 4,
        fromTimestamp: null,
        toTimestamp: null,
      });
    },
  );

  it("takes a custom range as its two months", () => {
    const api = toOpeningDistributionFilters(
      filters({ preset: "custom", from: "2025-11", to: "2026-02" }),
      NOW,
    );
    expect(api).toMatchObject({
      fromYear: 2025,
      fromMonth: 11,
      toYear: 2026,
      toMonth: 2,
      fromTimestamp: null,
      toTimestamp: null,
    });
  });

  it("sends no time controls when all four are picked, meaning every game", () => {
    const api = toOpeningDistributionFilters(
      filters({ timeClasses: ["bullet", "blitz", "rapid", "daily"] }),
      NOW,
    );
    expect(api.timeClasses).toEqual([]);
  });

  it("passes the color and rated choices through", () => {
    const api = toOpeningDistributionFilters(
      filters({ color: "black", ratedOnly: false, timeClasses: ["blitz"] }),
      NOW,
    );
    expect(api).toMatchObject({
      colorFilter: "black",
      ratedOnly: false,
      timeClasses: ["blitz"],
    });
  });
});

describe("filtersProblem", () => {
  it("asks for a time control when none is picked", () => {
    expect(filtersProblem(filters({ timeClasses: [] }))).toBe(
      "Pick at least one time control.",
    );
  });

  it("refuses a custom range that ends before it starts", () => {
    expect(
      filtersProblem(
        filters({ preset: "custom", from: "2026-03", to: "2026-01" }),
      ),
    ).toBe("The end month must not be before the start month.");
  });

  it("asks for both months of a custom range", () => {
    expect(
      filtersProblem(filters({ preset: "custom", from: "", to: "2026-01" })),
    ).toBe("Pick a start and an end month.");
  });

  it("finds nothing wrong with the defaults or a one-month custom range", () => {
    expect(filtersProblem(DEFAULT_DISTRIBUTION_FILTERS)).toBeNull();
    expect(
      filtersProblem(
        filters({ preset: "custom", from: "2026-01", to: "2026-01" }),
      ),
    ).toBeNull();
  });
});

describe("activeFilterCount", () => {
  it("counts the date range, a narrowed time control and rated only by default", () => {
    expect(activeFilterCount(DEFAULT_DISTRIBUTION_FILTERS)).toBe(3);
  });

  it("counts only the date range when nothing else narrows the games", () => {
    expect(
      activeFilterCount(
        filters({
          timeClasses: ["bullet", "blitz", "rapid", "daily"],
          ratedOnly: false,
        }),
      ),
    ).toBe(1);
  });

  it("counts a color", () => {
    expect(activeFilterCount(filters({ color: "white" }))).toBe(4);
  });
});

const row = (
  opening: string,
  games: number,
  win_rate: number,
): OpeningDistributionRow => ({
  opening,
  games,
  wins: 0,
  draws: 0,
  losses: 0,
  win_rate,
});

describe("bestScore", () => {
  it("picks the best score among openings with 5 or more games", () => {
    expect(
      bestScore([
        row("Sicilian", 20, 48),
        row("French", 4, 100),
        row("Italian", 5, 60),
      ]),
    ).toEqual(row("Italian", 5, 60));
  });

  it("keeps the more played opening on a tie", () => {
    expect(bestScore([row("Sicilian", 20, 60), row("Italian", 8, 60)])).toEqual(
      row("Sicilian", 20, 60),
    );
  });

  it("has none when no opening has 5 games", () => {
    expect(bestScore([row("French", 4, 100)])).toBeNull();
  });
});
