import { describe, expect, it } from "vitest";
import type { GameFilters, Study } from "../backend/backend";
import { isPicked, pickStudy, studyGroups } from "./studyPicks";

function study(id: string, color: Study["color"], gaps = 1): Study {
  return { id, name: id, opening_name: id, color, gaps };
}

const FILTERS: GameFilters = {
  timeClasses: ["blitz"],
  dateRange: "3months",
  ratedOnly: true,
  studies: [],
};

describe("studyGroups", () => {
  it("puts White Studies before Black ones and leaves out an empty color", () => {
    const groups = studyGroups([
      study("caro", "black"),
      study("london", "white"),
      study("najdorf", "black"),
    ]);
    expect(groups).toEqual([
      { color: "white", label: "White", studies: [study("london", "white")] },
      {
        color: "black",
        label: "Black",
        studies: [study("caro", "black"), study("najdorf", "black")],
      },
    ]);
    expect(studyGroups([study("caro", "black")]).map((g) => g.label)).toEqual([
      "Black",
    ]);
  });
});

describe("picking a Study is the Study filter", () => {
  it("picking a Study filters on it alone, keeping the other Game Filters", () => {
    const picked = pickStudy({ ...FILTERS, studies: ["a", "b"] }, "london");
    expect(picked).toEqual({ ...FILTERS, studies: ["london"] });
  });

  it("picking All Studies clears the Study filter", () => {
    expect(pickStudy({ ...FILTERS, studies: ["london"] }, null)).toEqual(
      FILTERS,
    );
  });

  it("marks All Studies when no Study is picked, else the one picked", () => {
    expect(isPicked(FILTERS, null)).toBe(true);
    expect(isPicked(FILTERS, "london")).toBe(false);
    const london = { ...FILTERS, studies: ["london"] };
    expect(isPicked(london, "london")).toBe(true);
    expect(isPicked(london, null)).toBe(false);
  });

  it("marks nothing for a remembered filter of several Studies", () => {
    const several = { ...FILTERS, studies: ["london", "caro"] };
    expect(isPicked(several, null)).toBe(false);
    expect(isPicked(several, "london")).toBe(false);
  });
});
