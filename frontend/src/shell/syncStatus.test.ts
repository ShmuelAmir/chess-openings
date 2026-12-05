import { describe, expect, it } from "vitest";
import type { SyncSourceStatus, SyncState } from "../backend/backend";
import type { SyncSnapshot } from "../sync/syncClient";
import { missingMonths, syncWarning } from "./syncStatus";

const OK: SyncSourceStatus = { status: "ok", error: null, last_success_at: 1 };
const failed = (error: string): SyncSourceStatus => ({
  status: "failed",
  error,
  last_success_at: 1,
});

function snapshot(
  sources: Partial<SyncState["sources"]>,
  changes: Partial<SyncSnapshot> = {},
): SyncSnapshot {
  return {
    status: {
      running: false,
      progress: null,
      month_progress: null,
      sources: { chess_com: OK, lichess: OK, ...sources },
      last_synced_at: 1,
      runs: 1,
      cached_games: 10,
      result: null,
    },
    syncing: false,
    error: null,
    result: null,
    ...changes,
  };
}

describe("syncWarning", () => {
  it("is none when every source went through", () => {
    expect(syncWarning(snapshot({}))).toBeNull();
  });

  it("is a Partial Sync when one source failed, naming it", () => {
    expect(
      syncWarning(
        snapshot({ chess_com: failed("3 months couldn't be fetched") }),
      ),
    ).toEqual({
      kind: "partial",
      label: "Partial Sync",
      detail: "Chess.com: 3 months couldn't be fetched",
    });
  });

  it("is Sync failed when every source failed", () => {
    expect(
      syncWarning(
        snapshot({ chess_com: failed("timeout"), lichess: failed("401") }),
      ),
    ).toEqual({
      kind: "failed",
      label: "Sync failed",
      detail: "Chess.com: timeout · Lichess: 401",
    });
  });

  it("is Sync failed when the Sync request itself failed", () => {
    expect(syncWarning(snapshot({}, { error: "Network error" }))).toEqual({
      kind: "failed",
      label: "Sync failed",
      detail: "Network error",
    });
  });

  it("is none while a Sync runs, since it may clear the failure", () => {
    expect(
      syncWarning(
        snapshot({ chess_com: failed("timeout") }, { syncing: true }),
      ),
    ).toBeNull();
  });
});

describe("missingMonths", () => {
  it("counts the Chess.com months the server couldn't fetch", () => {
    expect(
      missingMonths(
        snapshot({
          chess_com: failed("Could not fetch 2025-03, 2025-07, 2025-08"),
        }),
      ),
    ).toBe(3);
  });

  it("is none when Chess.com went through, or failed without naming months", () => {
    expect(missingMonths(snapshot({}))).toBeNull();
    expect(
      missingMonths(snapshot({ chess_com: failed("Chess.com didn't answer") })),
    ).toBeNull();
  });

  it("is none while a Sync runs", () => {
    expect(
      missingMonths(
        snapshot(
          { chess_com: failed("Could not fetch 2025-03") },
          { syncing: true },
        ),
      ),
    ).toBeNull();
  });
});
