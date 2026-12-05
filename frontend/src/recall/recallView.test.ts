import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  GameFilters,
  RecallGap,
  RecallTotals,
  RecallView,
  Study,
  SyncResult,
  SyncSourceStatus,
  SyncState,
} from "../backend/backend";
import {
  createMemoryBackend,
  type MemoryBackend,
} from "../backend/memoryAdapter";
import { createSyncClient, type SyncClient } from "../sync/syncClient";
import { createRecallView, type RecallViewStore } from "./recallView";

const NOW = new Date("2026-10-09T12:00:00Z");

const SOURCE_OK: SyncSourceStatus = {
  status: "ok",
  error: null,
  last_success_at: NOW.getTime() / 1000,
};

/** A Sync state as the backend reports it: idle and synced just now. */
function syncState(overrides: Partial<SyncState> = {}): SyncState {
  return {
    running: false,
    runs: 0,
    progress: null,
    month_progress: null,
    last_synced_at: NOW.getTime() / 1000,
    cached_games: 120,
    sources: { chess_com: SOURCE_OK, lichess: SOURCE_OK },
    result: null,
    ...overrides,
  };
}

/** What a Sync changed, as the backend reports it; nothing unless told otherwise. */
function syncResult(overrides: Partial<SyncResult> = {}): SyncResult {
  return {
    games_changed: false,
    repertoire_changed: false,
    new_games: 0,
    new_gaps: 0,
    closed_gaps: 0,
    reopened_gaps: 0,
    ...overrides,
  };
}

/** A Recall Gap as the backend reports it; Open unless told otherwise. */
function gap(
  positionKey: string,
  status: "open" | "closed" = "open",
): RecallGap {
  const fields = {
    position_key: positionKey,
    color: "white" as const,
    path: ["e4", "e5"],
    wrong_moves: [],
    book_moves: ["Nf3"],
    studies: [],
    occurrences: 1,
    last_seen: NOW.getTime() / 1000,
    games: [],
    drill_turns: [],
    progress: 0,
    games_to_close: 2,
  };
  return status === "open"
    ? { ...fields, status, closed_at: null }
    : { ...fields, status, closed_at: NOW.getTime() / 1000 };
}

function study(id: string): Study {
  return { id, name: id, opening_name: id, color: "white", gaps: 1 };
}

// The recall view hands the totals on untouched, and the tests compare them
// to exactly this
const TOTALS: RecallTotals = {
  analysed: 40,
  opponent_left_book: 10,
  book_completed: 30,
  miss_rate: 0.25,
  trend: [],
  open_gaps: 2,
  closed_in_range: 1,
};

function recallView({
  gaps = [],
  studies = [study("italian")],
}: { gaps?: RecallGap[]; studies?: Study[] } = {}): RecallView {
  return { studies, gaps, totals: TOTALS };
}

const DEFAULTS: GameFilters = {
  timeClasses: ["blitz", "rapid"],
  dateRange: "3months",
  ratedOnly: true,
  studies: [],
};
const BULLET: GameFilters = {
  timeClasses: ["bullet"],
  dateRange: "year",
  ratedOnly: false,
  studies: [],
};
const UNCHANGED = syncResult();
const FILTERS_STORAGE_KEY = "recall-view.game-filters";

/** Let the backend's answers that are already due reach the recall view. */
const settle = () => vi.advanceTimersByTimeAsync(0);

describe("recall view", () => {
  let backend: MemoryBackend;
  let syncClient: SyncClient;
  let view: RecallViewStore;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    backend = createMemoryBackend();
    backend.on("readSyncState").answer(syncState());
    syncClient = createSyncClient(backend);
  });

  afterEach(() => {
    view?.dispose();
    syncClient.dispose();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  const shownKeys = () =>
    view.getSnapshot().shownGaps.map((gap) => gap.position_key);

  /** The loaded recall view; throws before it has loaded. */
  function loaded() {
    const { view: loadedView } = view.getSnapshot();
    if (!loadedView) throw new Error("The recall view has not loaded");
    return loadedView;
  }

  /** The practice in progress, a single drill or a session; throws when there is none. */
  function practice() {
    const { practice } = view.getSnapshot();
    if (!practice) throw new Error("No practice");
    return practice;
  }

  /** The selected Recall Gap; throws when none is. */
  function selected() {
    const { selected } = view.getSnapshot();
    if (!selected) throw new Error("No Recall Gap is selected");
    return selected;
  }

  async function open() {
    view = createRecallView({ backend, syncClient });
    await settle();
    return view;
  }

  /** Browser storage that remembers what it is given. */
  function stubStorage(initial: Record<string, string> = {}) {
    const items = new Map(Object.entries(initial));
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => items.set(key, value),
    });
    return items;
  }

  describe("on open", () => {
    it("loads the ranked Recall Gaps and totals under the default Game Filters", async () => {
      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a"), gap("b")] }));

      view = createRecallView({ backend, syncClient });
      expect(view.getSnapshot().loading).toBe(true);
      expect(view.getSnapshot().view).toBeNull();
      await settle();

      expect(backend.calls("loadRecallView")).toEqual([[DEFAULTS]]);
      expect(view.getSnapshot().loading).toBe(false);
      expect(loaded().totals).toEqual(TOTALS);
      expect(shownKeys()).toEqual(["a", "b"]);
    });
  });

  describe("changing a Game Filter", () => {
    it("reloads the view under the new filters", async () => {
      backend.on("loadRecallView").answer(recallView({ gaps: [gap("a")] }));
      await open();

      backend.on("loadRecallView").answer(recallView({ gaps: [gap("b")] }));
      view.setFilters(BULLET);
      expect(view.getSnapshot().filters).toEqual(BULLET);
      expect(view.getSnapshot().loading).toBe(true);
      await settle();

      expect(backend.calls("loadRecallView")[1]).toEqual([BULLET]);
      expect(shownKeys()).toEqual(["b"]);
    });

    it("remembers the filters in the browser for the next visit", async () => {
      stubStorage();
      backend.on("loadRecallView").answer(recallView());
      await open();
      view.setFilters(BULLET);
      view.dispose();

      await open();

      expect(view.getSnapshot().filters).toEqual(BULLET);
      expect(backend.calls("loadRecallView").at(-1)).toEqual([BULLET]);
    });
  });

  describe("changing a Game Filter during practice", () => {
    beforeEach(() => {
      backend.on("loadRecallView").answer(recallView({ gaps: [gap("a")] }));
      backend.on("loadPracticeQueue").answer([gap("a")]);
    });

    it("is ignored during a single drill: no reload, the filters stay, and nothing is remembered", async () => {
      const stored = stubStorage();
      await open();
      view.startDrill();

      view.setFilters(BULLET);
      await settle();

      expect(backend.count("loadRecallView")).toBe(1);
      expect(view.getSnapshot()).toMatchObject({
        filters: DEFAULTS,
        loading: false,
      });
      expect(stored.size).toBe(0);
    });

    it("is ignored during a practice session", async () => {
      const stored = stubStorage();
      await open();
      view.startSession();
      await settle();

      view.setFilters(BULLET);
      await settle();

      expect(backend.count("loadRecallView")).toBe(1);
      expect(view.getSnapshot().filters).toEqual(DEFAULTS);
      expect(stored.size).toBe(0);
    });

    it("reloads the view once practice has ended", async () => {
      await open();
      view.startDrill();
      // Ignored, and not kept for later
      view.setFilters(BULLET);
      view.endPractice();
      await settle();
      expect(backend.count("loadRecallView")).toBe(1);

      view.setFilters(BULLET);
      await settle();

      expect(view.getSnapshot().filters).toEqual(BULLET);
      expect(backend.calls("loadRecallView")).toEqual([[DEFAULTS], [BULLET]]);
    });
  });

  describe("when loads overlap", () => {
    it("lets only the latest load update the view", async () => {
      backend.on("loadRecallView").answer(recallView());
      await open();

      backend
        .on("loadRecallView")
        .delay(500)
        .answer(recallView({ gaps: [gap("slow")] }));
      view.setFilters({ ...view.getSnapshot().filters, dateRange: "year" });
      backend
        .on("loadRecallView")
        .delay(100)
        .answer(recallView({ gaps: [gap("latest")] }));
      view.setFilters({ ...view.getSnapshot().filters, dateRange: "all" });

      await vi.advanceTimersByTimeAsync(100);
      expect(shownKeys()).toEqual(["latest"]);
      expect(view.getSnapshot().loading).toBe(false);

      await vi.advanceTimersByTimeAsync(400);
      expect(shownKeys()).toEqual(["latest"]);
    });

    it("keeps loading until the latest load answers", async () => {
      backend.on("loadRecallView").answer(recallView());
      await open();

      backend
        .on("loadRecallView")
        .delay(100)
        .answer(recallView({ gaps: [gap("early")] }));
      view.setFilters({ ...view.getSnapshot().filters, dateRange: "year" });
      backend
        .on("loadRecallView")
        .delay(500)
        .answer(recallView({ gaps: [gap("latest")] }));
      view.setFilters({ ...view.getSnapshot().filters, dateRange: "all" });

      await vi.advanceTimersByTimeAsync(100);
      expect(view.getSnapshot().loading).toBe(true);
      expect(view.getSnapshot().shownGaps).toEqual([]);

      await vi.advanceTimersByTimeAsync(400);
      expect(view.getSnapshot().loading).toBe(false);
      expect(shownKeys()).toEqual(["latest"]);
    });
  });

  describe("remembered Game Filters", () => {
    beforeEach(() => backend.on("loadRecallView").answer(recallView()));

    it("fall back to the defaults when nothing is remembered", async () => {
      stubStorage();

      await open();

      expect(view.getSnapshot().filters).toEqual(DEFAULTS);
    });

    it("fall back to the defaults when what is remembered is not readable", async () => {
      stubStorage({ [FILTERS_STORAGE_KEY]: "{not json" });

      await open();

      expect(view.getSnapshot().filters).toEqual(DEFAULTS);
    });

    it("fall back to the default for each invalid filter, keeping the valid ones", async () => {
      stubStorage({
        [FILTERS_STORAGE_KEY]: JSON.stringify({
          timeClasses: ["bullet", "hyperbullet"],
          dateRange: "decade",
          ratedOnly: false,
          studies: ["italian"],
        }),
      });

      await open();

      expect(view.getSnapshot().filters).toEqual({
        timeClasses: ["blitz", "rapid"],
        dateRange: "3months",
        ratedOnly: false,
        studies: ["italian"],
      });
    });

    it("are done without when browser storage is unavailable", async () => {
      const unavailable = () => {
        throw new Error("storage is blocked");
      };
      vi.stubGlobal("localStorage", {
        getItem: unavailable,
        setItem: unavailable,
      });

      await open();
      expect(view.getSnapshot().filters).toEqual(DEFAULTS);

      const year: GameFilters = { ...DEFAULTS, dateRange: "year" };
      view.setFilters(year);
      await settle();

      expect(view.getSnapshot().filters).toEqual(year);
      expect(backend.calls("loadRecallView").at(-1)).toEqual([year]);
    });
  });

  describe("selected studies that left the Repertoire", () => {
    const withStudies = (studies: string[]) => ({ ...DEFAULTS, studies });

    it("are forgotten, and the view reloads without them", async () => {
      const remembered = stubStorage();
      backend
        .on("loadRecallView")
        .answer(recallView({ studies: [study("italian"), study("caro")] }));
      await open();

      view.setFilters(withStudies(["italian", "deleted"]));
      await settle();

      expect(view.getSnapshot().filters.studies).toEqual(["italian"]);
      expect(backend.calls("loadRecallView").at(-1)).toEqual([
        withStudies(["italian"]),
      ]);
      expect(backend.count("loadRecallView")).toBe(3);
      expect(view.getSnapshot().loading).toBe(false);
      const stored = remembered.get(FILTERS_STORAGE_KEY);
      if (stored === undefined) throw new Error("No Game Filters remembered");
      expect(JSON.parse(stored)).toMatchObject({ studies: ["italian"] });
    });

    it("are kept when the returned study list is empty", async () => {
      backend
        .on("loadRecallView")
        .answer(recallView({ studies: [], gaps: [] }));
      await open();

      view.setFilters(withStudies(["italian"]));
      await settle();

      expect(view.getSnapshot().filters.studies).toEqual(["italian"]);
      expect(backend.count("loadRecallView")).toBe(2);
      expect(loaded().studies).toEqual([]);
    });
  });

  describe("a load that fails", () => {
    it("shows the wait-and-retry message when Lichess rate-limits it", async () => {
      backend
        .on("loadRecallView")
        .fail(
          "Lichess rate limit reached. Please wait a minute and try again.",
        );

      await open();

      expect(view.getSnapshot().error).toBe(
        "Lichess rate limit reached. Please wait a minute and try again.",
      );
      expect(view.getSnapshot().loading).toBe(false);
    });

    it("shows the backend's reason, and keeps the view it had", async () => {
      backend.on("loadRecallView").answer(recallView({ gaps: [gap("a")] }));
      await open();
      expect(view.getSnapshot().error).toBeNull();

      backend.on("loadRecallView").fail("Lichess token expired");
      view.setFilters({ ...view.getSnapshot().filters, dateRange: "year" });
      await settle();

      expect(view.getSnapshot().error).toBe("Lichess token expired");
      expect(view.getSnapshot().loading).toBe(false);
      expect(shownKeys()).toEqual(["a"]);
    });

    it("stops showing its reason once the next load starts", async () => {
      backend.on("loadRecallView").fail("Lichess token expired");
      await open();

      backend.on("loadRecallView").delay(500).answer(recallView());
      view.setFilters({ ...view.getSnapshot().filters, dateRange: "year" });

      expect(view.getSnapshot().error).toBeNull();
    });

    it("is run again on retry", async () => {
      backend.on("loadRecallView").fail("Server unavailable");
      await open();
      expect(view.getSnapshot().error).toBe("Server unavailable");

      backend.on("loadRecallView").answer(recallView({ gaps: [gap("a")] }));
      view.retry();
      await settle();

      expect(view.getSnapshot().error).toBeNull();
      expect(shownKeys()).toEqual(["a"]);
    });
    it("is ignored when a later load is under way", async () => {
      backend.on("loadRecallView").answer(recallView());
      await open();

      backend.on("loadRecallView").delay(100).fail("Lichess token expired");
      view.setFilters({ ...view.getSnapshot().filters, dateRange: "year" });
      backend.on("loadRecallView").delay(500).answer(recallView());
      view.setFilters({ ...view.getSnapshot().filters, dateRange: "all" });
      await vi.advanceTimersByTimeAsync(100);

      expect(view.getSnapshot().error).toBeNull();
      expect(view.getSnapshot().loading).toBe(true);
    });
  });

  async function finishSync(result: SyncResult) {
    // The Sync state has arrived: every test answers readSyncState
    const { status } = syncClient.getSnapshot();
    if (!status) throw new Error("No Sync state yet");
    const { runs } = status;
    backend.on("startSync").answer(syncState({ running: true, runs }));
    await syncClient.startSync();
    backend.on("readSyncState").answer(syncState({ runs: runs + 1, result }));
    await vi.advanceTimersByTimeAsync(1000);
  }

  const CHANGED = syncResult({ games_changed: true, new_games: 4 });

  describe("a Sync", () => {
    it("reloads the view when it changed something", async () => {
      backend.on("loadRecallView").answer(recallView({ gaps: [gap("a")] }));
      await open();

      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a"), gap("new")] }));
      await finishSync(CHANGED);

      expect(backend.count("loadRecallView")).toBe(2);
      expect(shownKeys()).toEqual(["a", "new"]);
    });

    it("does not reload the view when it changed nothing", async () => {
      backend.on("loadRecallView").answer(recallView());
      await open();

      await finishSync(UNCHANGED);

      expect(backend.count("loadRecallView")).toBe(1);
    });
  });

  describe("a Sync during practice", () => {
    const FIRST = syncResult({ games_changed: true, new_games: 2 });

    it('does not reload the view, and the "what changed" line stays the one of the analysis on screen', async () => {
      backend.on("loadRecallView").answer(recallView({ gaps: [gap("a")] }));
      await open();
      await finishSync(FIRST);
      expect(view.getSnapshot().syncResult).toEqual(FIRST);

      view.startDrill();
      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a"), gap("new")] }));
      await finishSync(CHANGED);

      expect(backend.count("loadRecallView")).toBe(2);
      expect(shownKeys()).toEqual(["a"]);
      expect(view.getSnapshot().syncResult).toEqual(FIRST);
    });

    it("is shown as having finished during practice, until practice ends", async () => {
      backend.on("loadRecallView").answer(recallView({ gaps: [gap("a")] }));
      await open();
      view.startSession();
      expect(view.getSnapshot().syncedDuringPractice).toBeNull();

      await finishSync(CHANGED);
      expect(view.getSnapshot().syncedDuringPractice).toEqual(CHANGED);

      view.endPractice();
      expect(view.getSnapshot().syncedDuringPractice).toBeNull();
    });

    it("is not shown as having finished during practice when it changed nothing", async () => {
      backend.on("loadRecallView").answer(recallView({ gaps: [gap("a")] }));
      await open();
      view.startSession();

      await finishSync(UNCHANGED);

      expect(view.getSnapshot().syncedDuringPractice).toBeNull();
    });

    it('is applied, with its "what changed" line, when practice ends', async () => {
      backend.on("loadRecallView").answer(recallView({ gaps: [gap("a")] }));
      await open();

      view.startSession();
      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a"), gap("new")] }));
      await finishSync(CHANGED);
      expect(view.getSnapshot().syncResult).toBeNull();

      view.endPractice();
      expect(view.getSnapshot().practice).toBeNull();
      expect(view.getSnapshot().syncResult).toEqual(CHANGED);
      await settle();
      expect(shownKeys()).toEqual(["a", "new"]);
    });

    it('shows its "what changed" line when practice ends, without a reload, if it changed nothing', async () => {
      backend.on("loadRecallView").answer(recallView({ gaps: [gap("a")] }));
      await open();

      view.startDrill();
      await finishSync(UNCHANGED);
      expect(view.getSnapshot().syncResult).toBeNull();

      view.endPractice();
      await settle();
      expect(view.getSnapshot().syncResult).toEqual(UNCHANGED);
      expect(backend.count("loadRecallView")).toBe(1);
    });

    it("keeps the selected Recall Gap across the held analysis when it still exists", async () => {
      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a"), gap("b")] }));
      await open();
      view.toggleClosed();
      view.selectGap("b");

      view.startSession();
      backend
        .on("loadRecallView")
        .answer(
          recallView({ gaps: [gap("new"), gap("a"), gap("b", "closed")] }),
        );
      await finishSync(CHANGED);
      view.endPractice();
      await settle();

      expect(selected().position_key).toBe("b");
    });

    it("keeps the first shown gap selected across the held analysis when none was picked", async () => {
      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a"), gap("b")] }));
      await open();

      view.startSession();
      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("new"), gap("a"), gap("b")] }));
      await finishSync(CHANGED);
      view.endPractice();
      await settle();

      expect(selected().position_key).toBe("a");
    });
  });

  describe("a load in flight when practice starts", () => {
    it("never updates the view, and is run again when practice ends", async () => {
      backend.on("loadRecallView").answer(recallView({ gaps: [gap("a")] }));
      await open();
      backend
        .on("loadRecallView")
        .delay(500)
        .answer(recallView({ gaps: [gap("b")] }));
      view.setFilters({ ...view.getSnapshot().filters, dateRange: "year" });

      view.startDrill();
      expect(view.getSnapshot().loading).toBe(false);
      await vi.advanceTimersByTimeAsync(500);
      expect(shownKeys()).toEqual(["a"]);

      view.endPractice();
      expect(view.getSnapshot().loading).toBe(true);
      await vi.advanceTimersByTimeAsync(500);
      expect(backend.count("loadRecallView")).toBe(3);
      expect(shownKeys()).toEqual(["b"]);
    });

    it("is not run again when practice ends if none was in flight", async () => {
      backend.on("loadRecallView").answer(recallView({ gaps: [gap("a")] }));
      await open();

      view.startDrill();
      view.endPractice();
      await settle();

      expect(backend.count("loadRecallView")).toBe(1);
    });
  });

  describe("a single drill", () => {
    it("is of the selected Recall Gap", async () => {
      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a"), gap("b")] }));
      await open();
      view.selectGap("b");

      view.startDrill();

      expect(practice().gap).toMatchObject({ position_key: "b" });
    });

    it("keeps its Recall Gap when the gap is no longer the selected one", async () => {
      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a"), gap("b", "closed")] }));
      await open();
      view.toggleClosed();
      view.selectGap("b");
      view.startDrill();

      view.toggleClosed();

      expect(selected().position_key).toBe("a");
      expect(practice().gap).toMatchObject({ position_key: "b" });
    });

    it("is Due-scheduled when its gap is Due, and has no results page", async () => {
      backend.on("loadRecallView").answer(recallView({ gaps: [gap("a")] }));
      backend.on("loadPracticeQueue").answer([gap("a")]);
      backend.on("recordDrillAttempt").answer({ recorded: true });
      await open();

      view.startDrill();
      view.finishDrill(PASS);
      await settle();
      view.nextDrill();

      expect(view.getSnapshot().practice).toMatchObject({
        kind: "drill",
        offSchedule: false,
        finished: false,
        saveState: "saved",
      });
    });

    it("is off-schedule when its gap isn't Due, and ends on a one-row results page once saved", async () => {
      backend.on("loadRecallView").answer(recallView({ gaps: [gap("a")] }));
      backend.on("loadPracticeQueue").answer([]);
      backend.on("recordDrillAttempt").delay(200).answer({ recorded: true });
      await open();

      view.startDrill();
      view.finishDrill(FAIL);
      view.nextDrill();
      expect(practice()).toMatchObject({ offSchedule: true, finished: false });
      await vi.advanceTimersByTimeAsync(200);
      view.nextDrill();

      expect(view.getSnapshot().practice).toMatchObject({
        kind: "drill",
        offSchedule: true,
        finished: true,
        attempt: FAIL,
      });
    });

    it("is off-schedule when its gap is Closed", async () => {
      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a", "closed")] }));
      backend.on("loadPracticeQueue").answer([]);
      await open();
      view.toggleClosed();

      view.startDrill();

      expect(practice()).toMatchObject({ offSchedule: true });
    });

    it("ends without a results page when stopped", async () => {
      backend.on("loadRecallView").answer(recallView({ gaps: [gap("a")] }));
      backend.on("loadPracticeQueue").answer([]);
      backend.on("recordDrillAttempt").answer({ recorded: true });
      await open();
      view.startDrill();
      view.finishDrill(PASS);
      await settle();

      view.stop();

      expect(view.getSnapshot().practice).toBeNull();
    });

    it("does not start when no Recall Gap is shown", async () => {
      backend.on("loadRecallView").answer(recallView({ gaps: [] }));
      await open();

      view.startDrill();

      expect(view.getSnapshot().practice).toBeNull();
    });

    it("ends when another Recall Gap is selected", async () => {
      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a"), gap("b")] }));
      await open();
      view.startDrill();

      view.selectGap("b");

      expect(view.getSnapshot().practice).toBeNull();
      expect(selected().position_key).toBe("b");
    });

    it("goes on when its own Recall Gap is selected again", async () => {
      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a"), gap("b")] }));
      await open();
      view.startDrill();

      view.selectGap("a");

      expect(practice().kind).toBe("drill");
    });
  });

  const PASS = {
    gap_position_key: "a",
    passed: true,
    first_miss_position_key: null,
  };
  const FAIL = {
    gap_position_key: "a",
    passed: false,
    first_miss_position_key: "miss",
  };

  describe("a finished drill", () => {
    beforeEach(async () => {
      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a"), gap("b")] }));
      await open();
      view.startDrill();
    });

    it("records its Drill Attempt, showing saving and then saved", async () => {
      backend.on("recordDrillAttempt").delay(200).answer({ recorded: true });
      expect(practice().saveState).toBeNull();

      view.finishDrill(FAIL);
      expect(practice().saveState).toBe("saving");
      await vi.advanceTimersByTimeAsync(200);

      expect(practice().saveState).toBe("saved");
      expect(backend.calls("recordDrillAttempt")).toEqual([[FAIL]]);
    });

    it("records exactly one Drill Attempt, even if reported more than once", async () => {
      backend.on("recordDrillAttempt").delay(200).answer({ recorded: true });

      view.finishDrill(PASS);
      view.finishDrill(PASS);
      await vi.advanceTimersByTimeAsync(200);
      view.finishDrill(PASS);
      await settle();

      expect(backend.count("recordDrillAttempt")).toBe(1);
      expect(practice().saveState).toBe("saved");
    });

    it("shows a failed save as failed, and saves the same Drill Attempt on retry", async () => {
      backend.on("recordDrillAttempt").fail("Server error");
      view.finishDrill(FAIL);
      await settle();
      expect(practice().saveState).toBe("failed");

      backend.on("recordDrillAttempt").delay(200).answer({ recorded: true });
      view.retrySave();
      expect(practice().saveState).toBe("saving");
      await vi.advanceTimersByTimeAsync(200);

      expect(practice().saveState).toBe("saved");
      expect(backend.calls("recordDrillAttempt")).toEqual([[FAIL], [FAIL]]);
    });

    it("is not saved again by a retry once it is saved", async () => {
      backend.on("recordDrillAttempt").answer({ recorded: true });
      view.finishDrill(PASS);
      await settle();

      view.retrySave();
      await settle();

      expect(backend.count("recordDrillAttempt")).toBe(1);
    });

    it("can be drilled again: a new drill of the same gap that records its own Drill Attempt", async () => {
      backend.on("recordDrillAttempt").answer({ recorded: true });
      view.finishDrill(FAIL);
      await settle();
      const first = practice();

      view.drillAgain();
      const again = practice();
      expect(again).toMatchObject({
        kind: "drill",
        gap: first.gap,
        saveState: null,
      });
      expect(again.drillNumber).not.toBe(first.drillNumber);

      view.finishDrill(PASS);
      await settle();
      expect(backend.calls("recordDrillAttempt")).toEqual([[FAIL], [PASS]]);
      expect(practice().saveState).toBe("saved");
    });

    it('leaves the next drill alone when its save answers after "Drill again"', async () => {
      backend.on("recordDrillAttempt").delay(200).fail("Server error");
      view.finishDrill(FAIL);

      view.drillAgain();
      await vi.advanceTimersByTimeAsync(200);

      expect(practice().saveState).toBeNull();
    });

    it("leaves the view alone when its save answers after practice ended", async () => {
      backend.on("recordDrillAttempt").delay(200).answer({ recorded: true });
      view.finishDrill(PASS);

      view.endPractice();
      await vi.advanceTimersByTimeAsync(200);

      expect(view.getSnapshot().practice).toBeNull();
    });
  });

  describe("a practice session", () => {
    const YEAR: GameFilters = { ...DEFAULTS, dateRange: "year" };
    // The view fetches the queue too, for its Due gaps
    let queueCallsBefore = 0;
    const sessionQueueCalls = () =>
      backend.count("loadPracticeQueue") - queueCallsBefore;

    function session() {
      const { practice } = view.getSnapshot();
      if (practice?.kind !== "session") throw new Error("No practice session");
      return practice;
    }

    /** Finish the drill on the board and let its Drill Attempt be saved. */
    async function finishAndSave() {
      const { gap } = session();
      if (!gap) throw new Error("No Recall Gap to drill");
      view.finishDrill({ ...PASS, gap_position_key: gap.position_key });
      await settle();
    }

    beforeEach(async () => {
      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a"), gap("b"), gap("c")] }));
      backend.on("recordDrillAttempt").answer({ recorded: true });
      await open();
      queueCallsBefore = backend.count("loadPracticeQueue");
    });

    it("drills the first Recall Gap of its queue once the queue is loaded", async () => {
      backend
        .on("loadPracticeQueue")
        .delay(300)
        .answer([gap("b"), gap("c")]);

      view.startSession();
      expect(view.getSnapshot().practice).toMatchObject({
        kind: "session",
        queue: null,
        error: null,
        finished: false,
      });
      expect(practice().gap).toBeUndefined();
      await vi.advanceTimersByTimeAsync(300);

      expect(view.getSnapshot().practice).toMatchObject({
        queue: [gap("b"), gap("c")],
        index: 0,
        gap: gap("b"),
        saveState: null,
      });
    });

    it("fetches its queue under the Game Filters", async () => {
      backend.on("loadPracticeQueue").answer([gap("a")]);
      view.setFilters(YEAR);
      await settle();
      queueCallsBefore = backend.count("loadPracticeQueue");
      view.startSession();
      await settle();

      expect(
        backend.calls("loadPracticeQueue").slice(queueCallsBefore),
      ).toEqual([[YEAR]]);
    });

    it("advances to the next Recall Gap only after the Drill Attempt is saved", async () => {
      backend.on("loadPracticeQueue").answer([gap("a"), gap("b")]);
      backend.on("recordDrillAttempt").delay(200).answer({ recorded: true });
      view.startSession();
      await settle();
      const first = practice().drillNumber;

      view.nextDrill();
      expect(session().index).toBe(0);
      view.finishDrill(PASS);
      view.nextDrill();
      expect(session().index).toBe(0);

      await vi.advanceTimersByTimeAsync(200);
      view.nextDrill();
      expect(view.getSnapshot().practice).toMatchObject({
        index: 1,
        gap: gap("b"),
        finished: false,
        saveState: null,
      });
      expect(practice().drillNumber).not.toBe(first);
      expect(sessionQueueCalls()).toBe(1);
    });

    it("does not advance while the Drill Attempt's save has failed", async () => {
      backend.on("loadPracticeQueue").answer([gap("a"), gap("b")]);
      backend.on("recordDrillAttempt").fail("Server error");
      view.startSession();
      await settle();

      view.finishDrill(PASS);
      await settle();
      view.nextDrill();

      expect(view.getSnapshot().practice).toMatchObject({
        index: 0,
        saveState: "failed",
      });
    });

    it("records one Drill Attempt for each drill of the queue", async () => {
      backend.on("loadPracticeQueue").answer([gap("a"), gap("b")]);
      view.startSession();
      await settle();

      await finishAndSave();
      view.nextDrill();
      await finishAndSave();

      expect(
        backend
          .calls("recordDrillAttempt")
          .map(([attempt]) => attempt.gap_position_key),
      ).toEqual(["a", "b"]);
    });

    it("ends on the results page after the last gap of its queue, with each gap's Drill Attempt", async () => {
      backend.on("loadPracticeQueue").answer([gap("a"), gap("b")]);
      view.startSession();
      await settle();
      await finishAndSave();
      view.nextDrill();
      view.finishDrill({ ...FAIL, gap_position_key: "b" });
      await settle();

      view.nextDrill();
      await settle();

      expect(view.getSnapshot().practice).toMatchObject({
        kind: "session",
        finished: true,
        queue: [gap("a"), gap("b")],
        attempts: {
          a: { ...PASS, gap_position_key: "a" },
          b: { ...FAIL, gap_position_key: "b" },
        },
      });
      expect(practice().gap).toBeUndefined();
      expect(sessionQueueCalls()).toBe(1);
    });

    it("records no Drill Attempt on the results page", async () => {
      backend.on("loadPracticeQueue").answer([gap("a")]);
      view.startSession();
      await settle();
      await finishAndSave();
      view.nextDrill();

      view.finishDrill(PASS);
      await settle();

      expect(backend.count("recordDrillAttempt")).toBe(1);
    });

    it("shows the results page when stopped after an attempt finished, the gaps not reached without one", async () => {
      backend.on("loadPracticeQueue").answer([gap("a"), gap("b"), gap("c")]);
      view.startSession();
      await settle();
      await finishAndSave();
      view.nextDrill();

      view.stop();

      expect(view.getSnapshot().practice).toMatchObject({
        finished: true,
        attempts: { a: { ...PASS, gap_position_key: "a" } },
      });
    });

    it("counts a finished attempt whose save is still under way when stopped", async () => {
      backend.on("loadPracticeQueue").answer([gap("a"), gap("b")]);
      backend.on("recordDrillAttempt").delay(300).answer({ recorded: true });
      view.startSession();
      await settle();
      view.finishDrill(PASS);

      view.stop();

      expect(view.getSnapshot().practice).toMatchObject({
        finished: true,
        attempts: { a: PASS },
      });
    });

    it("goes straight back to the Recall view when stopped before any attempt finished", async () => {
      backend.on("loadPracticeQueue").answer([gap("a"), gap("b")]);
      view.startSession();
      await settle();

      view.stop();

      expect(view.getSnapshot().practice).toBeNull();
    });

    it("reports nothing due at once when nothing is due at its start", async () => {
      backend.on("loadPracticeQueue").answer([]);

      view.startSession();
      await settle();

      expect(view.getSnapshot().practice).toMatchObject({
        queue: [],
        finished: false,
      });
      expect(practice().gap).toBeUndefined();
    });

    it("shows why its queue failed to load, and loads it on retry", async () => {
      backend
        .on("loadPracticeQueue")
        .fail("Could not load the practice session");
      view.startSession();
      await settle();
      expect(view.getSnapshot().practice).toMatchObject({
        error: "Could not load the practice session",
        queue: null,
      });

      backend
        .on("loadPracticeQueue")
        .delay(300)
        .answer([gap("a")]);
      view.retryQueue();
      expect(session().error).toBeNull();
      await vi.advanceTimersByTimeAsync(300);

      expect(view.getSnapshot().practice).toMatchObject({
        error: null,
        gap: gap("a"),
      });
      expect(sessionQueueCalls()).toBe(2);
    });

    it("records no Drill Attempt while it has no Recall Gap to drill", async () => {
      backend.on("loadPracticeQueue").delay(300).answer([]);
      view.startSession();
      view.finishDrill(PASS);
      await vi.advanceTimersByTimeAsync(300);
      view.finishDrill(PASS);
      await settle();

      expect(backend.count("recordDrillAttempt")).toBe(0);
    });

    it("can be stopped when its queue failed to load", async () => {
      backend
        .on("loadPracticeQueue")
        .fail("Could not load the practice session");
      view.startSession();
      await settle();

      view.endPractice();

      expect(view.getSnapshot().practice).toBeNull();
    });

    it("leaves the view alone when its queue answers after it was stopped", async () => {
      backend
        .on("loadPracticeQueue")
        .delay(300)
        .answer([gap("a")]);
      view.startSession();

      view.endPractice();
      await vi.advanceTimersByTimeAsync(300);

      expect(view.getSnapshot().practice).toBeNull();
    });

    it("goes on when a Recall Gap is selected in the list", async () => {
      backend.on("loadPracticeQueue").answer([gap("a"), gap("b")]);
      view.startSession();
      await settle();

      view.selectGap("c");

      expect(view.getSnapshot().practice).toMatchObject({
        kind: "session",
        gap: gap("a"),
      });
    });

    it("takes over from a single drill", async () => {
      backend.on("loadPracticeQueue").answer([gap("b")]);
      view.startDrill();

      view.startSession();
      await settle();

      expect(view.getSnapshot().practice).toMatchObject({
        kind: "session",
        gap: gap("b"),
      });
    });
  });

  describe("the Due gaps", () => {
    it("are the practice queue's, fetched under the same Game Filters as the view", async () => {
      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a"), gap("b"), gap("c")] }));
      backend.on("loadPracticeQueue").answer([gap("c"), gap("a")]);
      await open();

      expect(backend.calls("loadPracticeQueue")).toEqual([[DEFAULTS]]);
      expect(view.getSnapshot().due).toEqual(["c", "a"]);
    });

    it("are unknown while the view loads, and when the queue fails to load", async () => {
      backend.on("loadRecallView").answer(recallView({ gaps: [gap("a")] }));
      backend.on("loadPracticeQueue").fail("Could not load the queue");
      view = createRecallView({ backend, syncClient });
      expect(view.getSnapshot().due).toBeNull();
      await settle();

      expect(loaded().gaps).toEqual([gap("a")]);
      expect(view.getSnapshot().due).toBeNull();
    });

    it("are fetched again with each reload", async () => {
      backend.on("loadRecallView").answer(recallView({ gaps: [gap("a")] }));
      backend.on("loadPracticeQueue").answer([gap("a")]);
      await open();

      backend.on("loadPracticeQueue").answer([]);
      view.setFilters(BULLET);
      await settle();

      expect(backend.calls("loadPracticeQueue").at(-1)).toEqual([BULLET]);
      expect(view.getSnapshot().due).toEqual([]);
    });

    const inStudies = (key: string, ...ids: string[]): RecallGap => ({
      ...gap(key),
      studies: ids.map((id) => ({ id, name: id, url: id })),
    });
    const TWO_STUDIES = [study("s1"), study("s2")];

    it("are counted per Study, a gap in two Studies counting in each and once in the total", async () => {
      backend.on("loadRecallView").answer(recallView({ studies: TWO_STUDIES }));
      backend
        .on("loadPracticeQueue")
        .answer([inStudies("a", "s1", "s2"), inStudies("b", "s1")]);
      await open();

      expect(view.getSnapshot().dueByStudy).toEqual({ s1: 2, s2: 1 });
      expect(view.getSnapshot().dueTotal).toBe(2);
    });

    it("under a Study filter are fetched across every Study, and narrowed to it", async () => {
      backend.on("loadRecallView").answer(recallView({ studies: TWO_STUDIES }));
      backend
        .on("loadPracticeQueue")
        .answer([inStudies("a", "s1", "s2"), inStudies("b", "s1")]);
      await open();
      const callsBefore = backend.count("loadPracticeQueue");

      view.setFilters({ ...DEFAULTS, studies: ["s2"] });
      await settle();

      // Only the Study filter changed: the queue across every Study still holds
      expect(backend.count("loadPracticeQueue")).toBe(callsBefore);
      expect(view.getSnapshot().due).toEqual(["a"]);
      expect(view.getSnapshot().dueByStudy).toEqual({ s1: 2, s2: 1 });

      view.setFilters({ ...BULLET, studies: ["s2"] });
      await settle();
      expect(backend.calls("loadPracticeQueue").at(-1)).toEqual([BULLET]);
    });

    it("are fetched again when practice ends, since Drill Attempts change them", async () => {
      backend.on("loadRecallView").answer(recallView({ gaps: [gap("a")] }));
      backend.on("loadPracticeQueue").answer([gap("a")]);
      await open();
      view.startDrill();

      backend.on("loadPracticeQueue").answer([]);
      view.endPractice();
      await settle();

      expect(view.getSnapshot().due).toEqual([]);
    });
  });

  describe("what a Sync changed", () => {
    const NEWS = syncResult({
      games_changed: true,
      new_games: 3,
      new_gaps: 1,
      reopened_gaps: 1,
      closed_gaps: 1,
    });

    it("tags each gap it added, reopened or closed, against the view it replaced", async () => {
      backend.on("loadRecallView").answer(
        recallView({
          gaps: [gap("same"), gap("closing"), gap("reopening", "closed")],
        }),
      );
      await open();

      backend.on("loadRecallView").answer(
        recallView({
          gaps: [
            gap("same"),
            gap("closing", "closed"),
            gap("reopening"),
            gap("new"),
          ],
        }),
      );
      await finishSync(NEWS);

      expect(view.getSnapshot().sinceSync).toEqual(NEWS);
      expect(view.getSnapshot().tags).toEqual({
        closing: "closed",
        reopening: "reopened",
        new: "new",
      });
    });

    it("tags nothing when the Game Filters changed in between", async () => {
      backend.on("loadRecallView").answer(recallView({ gaps: [gap("a")] }));
      await open();

      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a"), gap("b")] }));
      view.setFilters(BULLET);
      await settle();

      expect(view.getSnapshot().tags).toEqual({});
    });

    it("is tagged when practice ends, against the view held during it", async () => {
      backend.on("loadRecallView").answer(recallView({ gaps: [gap("a")] }));
      await open();
      view.startSession();

      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a"), gap("new")] }));
      await finishSync(NEWS);
      view.endPractice();
      await settle();

      expect(view.getSnapshot().tags).toEqual({ new: "new" });
    });

    it("can be dismissed, which hides its tags too, until the next Sync changes something", async () => {
      backend.on("loadRecallView").answer(recallView({ gaps: [gap("a")] }));
      await open();
      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a"), gap("b")] }));
      await finishSync(NEWS);

      view.dismissSinceSync();
      expect(view.getSnapshot().sinceSync).toBeNull();
      expect(view.getSnapshot().tags).toEqual({});

      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a"), gap("b"), gap("c")] }));
      await finishSync(CHANGED);
      expect(view.getSnapshot().sinceSync).toEqual(CHANGED);
      expect(view.getSnapshot().tags).toEqual({ c: "new" });
    });
  });

  describe("Closed Recall Gaps", () => {
    beforeEach(() =>
      backend.on("loadRecallView").answer(
        recallView({
          gaps: [gap("a"), gap("b", "closed"), gap("c"), gap("d", "closed")],
        }),
      ),
    );

    it("are hidden, and counted, until toggled on", async () => {
      await open();

      expect(view.getSnapshot().showClosed).toBe(false);
      expect(shownKeys()).toEqual(["a", "c"]);
      expect(view.getSnapshot().closedCount).toBe(2);
    });

    it("are shown in ranking order once toggled on, and hidden again when toggled off", async () => {
      await open();

      view.toggleClosed();
      expect(view.getSnapshot().showClosed).toBe(true);
      expect(shownKeys()).toEqual(["a", "b", "c", "d"]);

      view.toggleClosed();
      expect(shownKeys()).toEqual(["a", "c"]);
    });
  });

  describe("the selected Recall Gap", () => {
    it("is the first shown gap until one is selected", async () => {
      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a", "closed"), gap("b"), gap("c")] }));
      await open();

      expect(selected().position_key).toBe("b");
    });

    it("is none when no gap is shown", async () => {
      backend.on("loadRecallView").answer(recallView({ gaps: [] }));
      await open();

      expect(view.getSnapshot().selected).toBeUndefined();
    });

    it("stays selected across a reload while it is still listed", async () => {
      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a"), gap("b")] }));
      await open();
      view.selectGap("b");
      expect(selected().position_key).toBe("b");

      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("new"), gap("a"), gap("b")] }));
      await finishSync(CHANGED);

      expect(selected().position_key).toBe("b");
    });

    it("falls back to the first shown gap when a reload no longer lists it", async () => {
      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a"), gap("b")] }));
      await open();
      view.selectGap("b");

      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a"), gap("c")] }));
      await finishSync(CHANGED);

      expect(selected().position_key).toBe("a");
    });

    it("falls back to the first shown gap when it is Closed and Closed gaps are hidden again", async () => {
      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a"), gap("b", "closed")] }));
      await open();
      view.toggleClosed();
      view.selectGap("b");
      expect(selected().position_key).toBe("b");

      view.toggleClosed();

      expect(selected().position_key).toBe("a");
    });
  });

  describe("the Progress panel", () => {
    it("is closed until opened, then closes again", async () => {
      backend.on("loadRecallView").answer(recallView({ gaps: [gap("a")] }));
      await open();
      expect(view.getSnapshot().progressOpen).toBe(false);

      view.openProgress();
      expect(view.getSnapshot().progressOpen).toBe(true);

      view.closeProgress();
      expect(view.getSnapshot().progressOpen).toBe(false);
    });

    it("gives way to a Recall Gap when one is selected", async () => {
      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a"), gap("b")] }));
      await open();
      view.openProgress();

      view.selectGap("b");

      expect(view.getSnapshot().progressOpen).toBe(false);
      expect(selected().position_key).toBe("b");
    });

    it("closes when practice starts", async () => {
      backend.on("loadRecallView").answer(recallView({ gaps: [gap("a")] }));
      await open();
      view.openProgress();

      view.startDrill();

      expect(view.getSnapshot().progressOpen).toBe(false);
    });

    it("cannot be opened during practice", async () => {
      backend.on("loadRecallView").answer(recallView({ gaps: [gap("a")] }));
      await open();
      view.startDrill();

      view.openProgress();

      expect(view.getSnapshot().progressOpen).toBe(false);
    });
  });

  describe("subscribers", () => {
    it("hear of each new snapshot until they unsubscribe", async () => {
      backend
        .on("loadRecallView")
        .answer(recallView({ gaps: [gap("a"), gap("b")] }));
      await open();
      const heard = vi.fn();
      const unsubscribe = view.subscribe(heard);

      view.selectGap("b");
      expect(heard).toHaveBeenCalledTimes(1);

      unsubscribe();
      view.toggleClosed();
      expect(heard).toHaveBeenCalledTimes(1);
    });
  });

  describe("once disposed", () => {
    it("ignores a load that was still on its way", async () => {
      backend
        .on("loadRecallView")
        .delay(500)
        .answer(recallView({ gaps: [gap("a")] }));
      view = createRecallView({ backend, syncClient });
      const heard = vi.fn();
      view.subscribe(heard);
      heard.mockClear();

      view.dispose();
      await vi.advanceTimersByTimeAsync(500);

      expect(view.getSnapshot().view).toBeNull();
      expect(heard).not.toHaveBeenCalled();
    });

    it("no longer reloads after a Sync", async () => {
      backend.on("loadRecallView").answer(recallView());
      await open();

      view.dispose();
      await finishSync(CHANGED);

      expect(backend.count("loadRecallView")).toBe(1);
    });

    it("does not load when the Game Filters are changed", async () => {
      backend.on("loadRecallView").answer(recallView());
      await open();

      view.dispose();
      view.setFilters({ ...view.getSnapshot().filters, dateRange: "year" });

      expect(backend.count("loadRecallView")).toBe(1);
    });
  });
});
