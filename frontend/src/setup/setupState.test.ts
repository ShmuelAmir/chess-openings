import { describe, expect, it } from "vitest";
import type { SyncSourceStatus, SyncState } from "../backend/backend";
import type { OwnedStudy } from "../backend/backend";
import {
  emptyRepertoireCause,
  firstSyncEnded,
  readSyncProgress,
  studiesFound,
  type OwnedStudies,
} from "./setupState";

const study = (id: string, excluded = false): OwnedStudy => ({
  id,
  name: id,
  opening_name: id,
  excluded,
});

const NEVER: SyncSourceStatus = {
  status: "never",
  error: null,
  last_success_at: null,
};

function syncState(changes: Partial<SyncState> = {}): SyncState {
  return {
    running: false,
    progress: null,
    month_progress: null,
    sources: { chess_com: NEVER, lichess: NEVER },
    last_synced_at: null,
    runs: 0,
    cached_games: 0,
    result: null,
    ...changes,
  };
}

describe("firstSyncEnded", () => {
  it("is false for an account no Sync has finished for, running or not", () => {
    expect(firstSyncEnded(syncState())).toBe(false);
    expect(
      firstSyncEnded(
        syncState({
          running: true,
          progress: "Fetching games… 2025-12 (14/36)",
          month_progress: { month: "2025-12", number: 14, total: 36 },
          cached_games: 412,
        }),
      ),
    ).toBe(false);
  });

  it("is true once a Sync has finished in this server process, even one that failed", () => {
    expect(
      firstSyncEnded(
        syncState({
          runs: 1,
          sources: {
            chess_com: {
              status: "failed",
              error: "timeout",
              last_success_at: null,
            },
            lichess: { status: "failed", error: "401", last_success_at: null },
          },
        }),
      ),
    ).toBe(true);
  });

  it("is true when either source has ever gone through, as after a server restart", () => {
    expect(
      firstSyncEnded(
        syncState({
          sources: {
            chess_com: NEVER,
            lichess: { ...NEVER, last_success_at: 1_700_000_000 },
          },
        }),
      ),
    ).toBe(true);
  });

  it("stays true while a later Sync runs", () => {
    expect(
      firstSyncEnded(
        syncState({ running: true, runs: 2, last_synced_at: 1_700_000_000 }),
      ),
    ).toBe(true);
  });
});

describe("readSyncProgress", () => {
  it("reads the Chess.com month being fetched, its place and the games so far", () => {
    expect(
      readSyncProgress(
        syncState({
          running: true,
          progress: "Fetching games… 2025-12 (14/36)",
          month_progress: { month: "2025-12", number: 14, total: 36 },
          cached_games: 412,
        }),
      ),
    ).toEqual({
      kind: "months",
      month: "2025-12",
      number: 14,
      total: 36,
      games: 412,
    });
  });

  it("reads the month from the server's fields, never from its words", () => {
    expect(
      readSyncProgress(
        syncState({
          running: true,
          progress: "Fetching games… 2025-12 (14/36)",
          month_progress: null,
        }),
      ).kind,
    ).toBe("step");
  });

  it("passes on any other step in words, with the games so far", () => {
    expect(
      readSyncProgress(
        syncState({
          running: true,
          progress: "Syncing studies…",
          cached_games: 900,
        }),
      ),
    ).toEqual({ kind: "step", text: "Syncing studies…", games: 900 });
  });

  it("says Starting the Sync before the server names a step", () => {
    expect(readSyncProgress(syncState({ running: true }))).toEqual({
      kind: "step",
      text: "Starting the Sync…",
      games: 0,
    });
  });
});

describe("studiesFound", () => {
  it("counts the Studies in the Repertoire, leaving out the not-repertoire ones", () => {
    expect(
      studiesFound([study("a"), study("b"), study("c", true), study("d")]),
    ).toBe("3 Studies");
    expect(studiesFound([study("a"), study("b", true)])).toBe("1 Study");
  });

  it("says no Studies yet when none count", () => {
    expect(studiesFound([])).toBe("no Studies yet");
    expect(studiesFound([study("a", true)])).toBe("no Studies yet");
  });
});

describe("emptyRepertoireCause", () => {
  const loaded = (studies: OwnedStudy[]): OwnedStudies => ({
    status: "loaded",
    studies,
  });

  it("is none-owned when the user owns no Study", () => {
    expect(emptyRepertoireCause(loaded([]))).toBe("none-owned");
  });

  it("is all-not-repertoire when every Study owned is marked not repertoire", () => {
    expect(
      emptyRepertoireCause(loaded([study("a", true), study("b", true)])),
    ).toBe("all-not-repertoire");
  });

  it("is unknown while the Studies are loading", () => {
    expect(emptyRepertoireCause({ status: "loading" })).toBe("unknown");
  });

  it("is unknown when the Studies failed to load", () => {
    expect(emptyRepertoireCause({ status: "failed" })).toBe("unknown");
  });
});
