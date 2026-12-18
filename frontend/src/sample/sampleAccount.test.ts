import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSyncClient, type SyncClient } from "../sync/syncClient";
import {
  createRecallView,
  type RecallViewSnapshot,
  type RecallViewStore,
} from "../recall/recallView";
import { createSampleAccount, sampleStateFrom } from "./sampleAccount";
import { createUser } from "../user/user";
import { Chess } from "chess.js";
import {
  drillAttempt,
  drillFen,
  playOpponent,
  playUserMove,
  startDrill,
  userTurn,
  type DrillState as Drill,
} from "../recall/drill";
import type {
  DrillAttempt,
  GameFilters,
  OpeningDistributionFilters,
  RecallGap,
  RecallView,
} from "../backend/backend";

const NOW = new Date("2026-10-09T12:00:00Z");
const ALL_GAMES: GameFilters = {
  timeClasses: [],
  dateRange: "all",
  ratedOnly: false,
  studies: [],
};

/** Let the sample backend's answers reach the recall view. */
const settle = () => vi.advanceTimersByTimeAsync(0);

describe("sample account", () => {
  let syncClient: SyncClient;
  let view: RecallViewStore;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    view?.dispose();
    syncClient?.dispose();
    vi.useRealTimers();
  });

  async function open() {
    const { backend } = createSampleAccount();
    syncClient = createSyncClient(backend);
    view = createRecallView({ backend, syncClient });
    view.setFilters(ALL_GAMES);
    await settle();
    return view.getSnapshot();
  }

  function session() {
    const { practice } = view.getSnapshot();
    if (practice?.kind !== "session") throw new Error("No practice session");
    return practice;
  }

  it("opens the recall view on Studies of both colors, ranked gaps and a year of trend", async () => {
    const snapshot = await open();
    const { shownGaps, closedCount, error } = snapshot;
    const recall = loaded(snapshot);

    expect(error).toBeNull();
    expect(new Set(recall.studies.map((study) => study.color))).toEqual(
      new Set(["white", "black"]),
    );
    expect(shownGaps.length).toBeGreaterThan(3);
    expect(closedCount).toBeGreaterThan(0);
    const occurrences = shownGaps.map((gap) => gap.occurrences);
    expect(occurrences).toEqual([...occurrences].sort((a, b) => b - a));
    expect(recall.totals.trend).toHaveLength(12);
    expect(
      recall.totals.trend.every((month) => month.miss_depths.length === 9),
    ).toBe(true);
  });

  it("narrows the gaps and the totals to the selected Study", async () => {
    const all = await open();
    view.setFilters({ ...ALL_GAMES, studies: ["sNajdorf"] });
    await settle();
    const { shownGaps } = view.getSnapshot();
    const najdorf = loaded(view.getSnapshot());

    expect(shownGaps.length).toBeGreaterThan(0);
    expect(shownGaps.length).toBeLessThan(all.shownGaps.length);
    expect(
      shownGaps.every((gap) =>
        gap.studies.some((study) => study.id === "sNajdorf"),
      ),
    ).toBe(true);
    expect(najdorf.totals.analysed).toBeLessThan(loaded(all).totals.analysed);
    // The Study filter never changes the list of Studies
    expect(najdorf.studies).toEqual(loaded(all).studies);
  });

  it("practises the due gaps, and a passed drill is not due again", async () => {
    await open();
    view.startSession();
    await settle();
    const first = session().gap;
    if (!first) throw new Error("Nothing is due");
    expect(first.status).toBe("open");

    view.finishDrill(playDrill(first));
    await settle();
    expect(session().saveState).toBe("saved");

    view.endPractice();
    view.startSession();
    await settle();
    const { queue } = session();
    if (!queue) throw new Error("The practice queue has not loaded");
    expect(queue.length).toBeGreaterThan(0);
    expect(queue.map((gap) => gap.position_key)).not.toContain(
      first.position_key,
    );
  });

  it("has a playable drill for every gap, wrong moves included", async () => {
    await open();
    view.toggleClosed();
    const { shownGaps } = view.getSnapshot();

    for (const gap of shownGaps) {
      expect(playDrill(gap)).toEqual({
        gap_position_key: gap.position_key,
        passed: true,
        first_miss_position_key: null,
      });
      // Each wrong move is legal at the gap, and not a Book move
      const wrong = drillAt(gap);
      for (const { san } of gap.wrong_moves) {
        const failed = playUserMove(wrong, moveOf(wrong, san));
        expect(failed).toMatchObject({ wrongMove: san });
      }
    }
  });
});

describe("sample account's Lichess calls", () => {
  it("is signed in as the sample user, and finds any Chess.com username", async () => {
    const { lichessBackend, lichessUser } = createSampleAccount();

    expect(await lichessBackend.me()).toEqual(lichessUser);
    expect(await lichessBackend.validateChessCom("anyone")).toEqual({
      username: "anyone",
      valid: true,
    });
  });

  it("marks owned Studies not repertoire, and keeps the mark", async () => {
    const { lichessBackend } = createSampleAccount();
    const owned = await lichessBackend.notRepertoire();
    expect(owned.length).toBeGreaterThan(1);
    expect(owned.every((study) => !study.excluded)).toBe(true);
    const [first, second] = owned.map((study) => study.id);

    const saved = await lichessBackend.setNotRepertoire([
      String(first),
      "not-owned",
    ]);
    const excludedIds = (studies: typeof owned) =>
      studies.filter((study) => study.excluded).map((study) => study.id);

    expect(excludedIds(saved)).toEqual([first]);
    expect(await lichessBackend.notRepertoire()).toEqual(saved);

    await lichessBackend.setNotRepertoire([String(second)]);
    expect(excludedIds(await lichessBackend.notRepertoire())).toEqual([second]);
  });
});

describe("sample account's User", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("opens linked, and signs in again at once after a sign-out", async () => {
    const { userDeps, lichessUser, chessComUsername } = createSampleAccount();
    const user = createUser(userDeps);
    await settle();
    expect(user.getSnapshot()).toMatchObject({
      status: "linked",
      lichessUser,
      chessComUsername,
    });

    user.signOut();
    expect(user.getSnapshot()).toMatchObject({ status: "signedOut" });
    await user.startSignIn();
    await settle();

    expect(user.getSnapshot()).toMatchObject({ status: "linked" });
    user.signOut();
  });

  it("unlinks Chess.com, and links any username", async () => {
    const user = createUser(createSampleAccount().userDeps);
    await settle();

    user.unlinkChessCom();
    expect(user.getSnapshot()).toMatchObject({ status: "signedIn" });
    await user.linkChessCom("someone");

    expect(user.getSnapshot()).toMatchObject({
      status: "linked",
      chessComUsername: "someone",
    });
    user.signOut();
  });
});

describe("sample account's Opening Distribution", () => {
  const YEAR: OpeningDistributionFilters = {
    fromYear: 2025,
    fromMonth: 10,
    toYear: 2026,
    toMonth: 10,
    fromTimestamp: null,
    toTimestamp: null,
    timeClasses: [],
    colorFilter: "both",
    ratedOnly: false,
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const load = (filters: Partial<OpeningDistributionFilters>) =>
    createSampleAccount().backend.loadOpeningDistribution({
      ...YEAR,
      ...filters,
    });

  it("counts a year of games by opening, most played first", async () => {
    const year = await load({});

    expect(year.total_games).toBeGreaterThan(300);
    expect(year.unique_openings).toBe(year.top_openings.length);
    const counts = year.top_openings.map((row) => row.games);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
    expect(counts.reduce((sum, n) => sum + n, 0)).toBe(year.total_games);
    expect(
      year.categories.reduce((sum, category) => sum + category.count, 0),
    ).toBe(year.total_games);
    for (const row of year.top_openings) {
      expect(row.wins + row.draws + row.losses).toBe(row.games);
    }
  });

  it("charts the five most played openings month by month", async () => {
    const year = await load({});

    expect(year.top_opening_names).toEqual(
      year.top_openings.slice(0, 5).map((row) => row.opening),
    );
    expect(year.trends.map((month) => month.month)).toEqual([
      "2025-10",
      "2025-11",
      "2025-12",
      "2026-01",
      "2026-02",
      "2026-03",
      "2026-04",
      "2026-05",
      "2026-06",
      "2026-07",
      "2026-08",
      "2026-09",
      "2026-10",
    ]);
  });

  it("narrows to the user's color, rated games, time classes and moments", async () => {
    const year = await load({});
    const white = await load({ colorFilter: "white" });
    const black = await load({ colorFilter: "black" });
    const rated = await load({ ratedOnly: true });
    const blitz = await load({ timeClasses: ["blitz"] });
    const week = await load({
      fromYear: 2026,
      fromMonth: 10,
      fromTimestamp: Date.parse("2026-10-02T12:00:00Z") / 1000,
      toTimestamp: NOW.getTime() / 1000,
    });

    expect(white.total_games + black.total_games).toBe(year.total_games);
    expect(white.total_games).toBeGreaterThan(0);
    expect(rated.total_games).toBeGreaterThan(0);
    expect(rated.total_games).toBeLessThan(year.total_games);
    expect(blitz.total_games).toBeGreaterThan(0);
    expect(blitz.total_games).toBeLessThan(year.total_games);
    expect(week.total_games).toBeGreaterThan(0);
    expect(week.total_games).toBeLessThan(20);
  });
});

describe("sample account's states", () => {
  it("reads the state from the URL's ?sample=, and ignores a name it doesn't know", () => {
    expect(sampleStateFrom("?sample=no-gaps")).toBe("no-gaps");
    expect(sampleStateFrom("?page=2&sample=sync-failed")).toBe("sync-failed");
    expect(sampleStateFrom("")).toBeNull();
    expect(sampleStateFrom("?sample=bogus")).toBeNull();
  });

  describe("on the setup page", () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(NOW);
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("opens signed out, and signs in to a User with no Chess.com account", async () => {
      const user = createUser(
        createSampleAccount({ state: "signed-out" }).userDeps,
      );
      await settle();
      expect(user.getSnapshot()).toMatchObject({ status: "signedOut" });

      await user.startSignIn();
      await settle();
      expect(user.getSnapshot()).toMatchObject({ status: "signedIn" });
      user.signOut();
    });

    it("opens signed out with the server's reason when it won't let the account in", async () => {
      const user = createUser(
        createSampleAccount({ state: "not-allowed" }).userDeps,
      );
      await settle();
      expect(user.getSnapshot()).toEqual({
        status: "signedOut",
        reason: "This app is private.",
        signingIn: false,
      });
    });

    it("opens signed in with no Chess.com account linked", async () => {
      const user = createUser(
        createSampleAccount({ state: "unlinked" }).userDeps,
      );
      await settle();
      expect(user.getSnapshot()).toMatchObject({ status: "signedIn" });
      user.signOut();
    });

    it("opens linked, with the first Sync running and never synced before", async () => {
      const { backend, userDeps } = createSampleAccount({
        state: "first-sync",
      });
      const user = createUser(userDeps);
      await settle();
      expect(user.getSnapshot()).toMatchObject({ status: "linked" });

      const sync = await backend.readSyncState();
      expect(sync).toMatchObject({
        running: true,
        last_synced_at: null,
        runs: 0,
        sources: {
          chess_com: { status: "never", last_success_at: null },
          lichess: { status: "never", last_success_at: null },
        },
      });
      expect(sync.progress).toBeTruthy();
      user.signOut();
    });
  });

  it("has no Studies and no Recall Gaps when the user owns no Study", async () => {
    const { backend, lichessBackend } = createSampleAccount({
      state: "empty-repertoire",
    });

    const view = await backend.loadRecallView(ALL_GAMES);
    expect(view.studies).toEqual([]);
    expect(view.gaps).toEqual([]);
    expect(view.totals).toMatchObject({ analysed: 0, open_gaps: 0 });
    expect(await lichessBackend.notRepertoire()).toEqual([]);
  });

  it("has no Studies when every owned Study is marked not repertoire", async () => {
    const { backend, lichessBackend } = createSampleAccount({
      state: "all-not-repertoire",
    });

    const view = await backend.loadRecallView(ALL_GAMES);
    expect(view.studies).toEqual([]);
    expect(view.gaps).toEqual([]);
    const owned = await lichessBackend.notRepertoire();
    expect(owned.length).toBeGreaterThan(0);
    expect(owned.every((study) => study.excluded)).toBe(true);
  });

  it("has Studies and analysed games but no Recall Gaps or misses", async () => {
    const { backend } = createSampleAccount({ state: "no-gaps" });

    const view = await backend.loadRecallView(ALL_GAMES);
    expect(view.studies.length).toBeGreaterThan(0);
    expect(view.studies.every((study) => study.gaps === 0)).toBe(true);
    expect(view.gaps).toEqual([]);
    expect(view.totals.analysed).toBeGreaterThan(0);
    expect(view.totals.miss_rate).toBe(0);
  });

  it("has games from last month only, so the trend has one month with a Miss Rate", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const { backend } = createSampleAccount({ state: "one-month" });

    const view = await backend.loadRecallView(ALL_GAMES);
    vi.useRealTimers();
    const rated = view.totals.trend.filter((m) => m.miss_rate !== null);
    expect(rated.map((m) => m.month)).toEqual(["2026-09"]);
    expect(view.totals.analysed).toBeGreaterThan(0);
  });

  it("has open Recall Gaps but an empty practice queue when nothing is Due", async () => {
    const { backend } = createSampleAccount({ state: "nothing-due" });

    const view = await backend.loadRecallView(ALL_GAMES);
    expect(view.gaps.some((gap) => gap.status === "open")).toBe(true);
    expect(await backend.loadPracticeQueue(ALL_GAMES)).toEqual([]);
  });

  it("reports a Partial Sync, Chess.com failed and Lichess fine, until a Retry", async () => {
    const { backend } = createSampleAccount({ state: "partial-sync" });

    const { running, sources } = await backend.readSyncState();
    expect(running).toBe(false);
    expect(sources.chess_com.status).toBe("failed");
    expect(sources.chess_com.error).toBeTruthy();
    expect(sources.lichess.status).toBe("ok");
    expect(await backend.startSync()).toMatchObject({
      sources: { chess_com: { status: "ok" }, lichess: { status: "ok" } },
    });
  });

  it.each(["partial-sync", "sync-failed"] as const)(
    "keeps the %s warning when the app opens, which Syncs only when the last Sync is old",
    async (state) => {
      vi.useFakeTimers();
      vi.setSystemTime(NOW);
      const client = createSyncClient(createSampleAccount({ state }).backend);
      await settle();

      const { status } = client.getSnapshot();
      if (!status) throw new Error("No Sync state arrived");
      expect(status.runs).toBe(0);
      expect(status.sources.chess_com.status).toBe("failed");
      client.dispose();
      vi.useRealTimers();
    },
  );

  it("finds a new gap and new games with the next Sync, in since-sync", async () => {
    const { backend } = createSampleAccount({ state: "since-sync" });
    const before = await backend.loadRecallView(ALL_GAMES);

    const { result } = await backend.startSync();
    const after = await backend.loadRecallView(ALL_GAMES);

    expect(result).toMatchObject({
      games_changed: true,
      new_games: 3,
      new_gaps: 1,
    });
    expect(after.gaps.length).toBe(before.gaps.length + 1);
  });

  it("reports a failed Sync for both sources, until a Retry", async () => {
    const { backend } = createSampleAccount({ state: "sync-failed" });

    const { running, sources } = await backend.readSyncState();
    expect(running).toBe(false);
    for (const source of [sources.chess_com, sources.lichess]) {
      expect(source.status).toBe("failed");
      expect(source.error).toBeTruthy();
    }
    expect(await backend.startSync()).toMatchObject({
      sources: { chess_com: { status: "ok" }, lichess: { status: "ok" } },
    });
  });
});

/** The Recall view the backend reported, which these tests wait for. */
function loaded(snapshot: RecallViewSnapshot): RecallView {
  if (!snapshot.view) throw new Error("The recall view has not loaded");
  return snapshot.view;
}

function moveOf(drill: Drill, san: string) {
  const { from, to, promotion } = new Chess(drillFen(drill)).move(san);
  return { from, to, promotion };
}

/** The user plays a SAN move, which must be given and legal here. */
function playUser(drill: Drill, san: string | undefined): Drill {
  if (san === undefined) throw new Error("No move to play");
  const next = playUserMove(drill, moveOf(drill, san));
  if (!next) throw new Error(`${san} is illegal here`);
  return next;
}

/** The drill of `gap`, played along its path up to the gap itself. */
function drillAt(gap: RecallGap): Drill {
  let drill = startDrill(gap);
  while (drill.ply < drill.gapPly) {
    drill = userTurn(drill)
      ? playUser(drill, drill.path[drill.ply])
      : playOpponent(drill);
  }
  return drill;
}

/** The Drill Attempt of `gap` played without a wrong move. */
function playDrill(gap: RecallGap): DrillAttempt {
  const drill = drillAt(gap);
  return drillAttempt(playUser(drill, gap.book_moves[0]));
}
