import { describe, expect, it } from "vitest";
import type { OwnedStudy } from "../backend/backend";
import { sourceState, studiesSummary } from "./settingsSummary";

const study = (id: string, excluded: boolean): OwnedStudy => ({
  id,
  name: id,
  opening_name: id,
  excluded,
});

describe("studiesSummary", () => {
  it("splits the owned Studies into the Repertoire and not repertoire, in order", () => {
    const summary = studiesSummary([
      study("a", false),
      study("b", true),
      study("c", false),
    ]);
    expect(summary.inRepertoire.map((s) => s.id)).toEqual(["a", "c"]);
    expect(summary.notRepertoire.map((s) => s.id)).toEqual(["b"]);
    expect(summary.text).toBe("2 in Repertoire · 1 not repertoire");
  });

  it("counts none either way when the user owns no Study", () => {
    expect(studiesSummary([]).text).toBe("0 in Repertoire · 0 not repertoire");
  });
});

describe("sourceState", () => {
  it("is up to date after a good Sync", () => {
    expect(
      sourceState({ status: "ok", error: null, last_success_at: 1 }),
    ).toEqual({ tone: "ok", text: "Up to date" });
  });

  it("says a failed source is retried on the next Sync", () => {
    expect(
      sourceState({ status: "failed", error: "boom", last_success_at: 1 }),
    ).toEqual({ tone: "failed", text: "Failed · retried on the next Sync" });
  });

  it("is not synced yet before its first Sync, or with no status", () => {
    const never = { tone: "never", text: "Not synced yet" };
    expect(
      sourceState({ status: "never", error: null, last_success_at: null }),
    ).toEqual(never);
    expect(sourceState(undefined)).toEqual(never);
  });
});
