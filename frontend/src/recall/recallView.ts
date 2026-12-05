import type {
  Backend,
  DrillAttempt,
  GameFilters,
  RecallGap,
  RecallView,
  SyncResult,
} from "../backend/backend";
import type { SyncClient } from "../sync/syncClient";
import { errorMessage } from "../errorMessage";
import { isDue } from "./detailState";
import { loadFilters, saveFilters } from "./storedFilters";

/** The Drill Attempt's save; null until the drill is finished. */
export type SaveState = null | "saving" | "saved" | "failed";

export type DrillProgress = {
  /** Tells the drill on the board from the one before. */
  drillNumber: number;
  saveState: SaveState;
};

/** The gap as it was when the drill started. */
export type SingleDrill = {
  kind: "drill";
  gap: RecallGap;
  /**
   * "Drill off-schedule": the gap wasn't Due, or is Closed. It ends on a
   * one-row results page; "Drill this gap" offers Drill again instead.
   */
  offSchedule: boolean;
  /** The finished drill's, until the next drill starts. */
  attempt: DrillAttempt | null;
  /** On the results page. */
  finished: boolean;
} & DrillProgress;

export type PracticeSessionState = {
  kind: "session";
  /** null while it loads. */
  queue: RecallGap[] | null;
  index: number;
  /** By position key: the finished Drill Attempts, for the results page. */
  attempts: Record<string, DrillAttempt>;
  /** On the results page: the queue ran out, or the user stopped. */
  finished: boolean;
  /** Why the queue failed to load, until it loads again. */
  error: string | null;
} & DrillProgress;

export type Practice = SingleDrill | PracticeSessionState;

/** No `gap` while the queue loads, when nothing is Due, or on the results page. */
export type ShownSession =
  | (PracticeSessionState & { queue: RecallGap[]; gap: RecallGap })
  | (PracticeSessionState & { gap: undefined });

export type ShownPractice = SingleDrill | ShownSession;

type DueGap = { positionKey: string; studies: string[] };

/** How the last Sync changed a gap, against the view it replaced. */
export type GapTag = "new" | "reopened" | "closed";

type RecallViewState = {
  filters: GameFilters;
  view: RecallView | null;
  loading: boolean;
  /** Why the last load failed, until the next one starts. */
  error: string | null;
  selectedKey: string | null;
  showClosed: boolean;
  /** In place of the selected gap; never during practice. */
  progressOpen: boolean;
  practice: Practice | null;
  /** For the "what changed" line: held during practice with the analysis it describes. */
  syncResult: SyncResult | null;
  /** The "what changed" line the user dismissed. */
  dismissedResult: SyncResult | null;
  /** By position key: the gaps the last Sync that changed something added, reopened or closed. */
  tags: Record<string, GapTag>;
  /**
   * The practice queue under every Game Filter but the Study filter, in queue
   * order, so each Study's Due count is known whichever Study is picked; null
   * while unknown.
   */
  dueQueue: DueGap[] | null;
  /** The filters `dueQueue` was loaded under, its Study filter cleared. */
  dueFilters: GameFilters | null;
  /** The filters the view on screen was loaded under. */
  viewFilters: GameFilters | null;
  /** What a Sync that finished during practice changed, for the results page. */
  syncedDuringPractice: SyncResult | null;
};

export type RecallViewSnapshot = {
  practice: ShownPractice | null;
  shownGaps: RecallGap[];
  closedCount: number;
  /** The selected gap if it is still shown, else the first. */
  selected: RecallGap | undefined;
  /** What the last Sync changed, until dismissed; null if nothing to show. */
  sinceSync: SyncResult | null;
  /** Only while `sinceSync` is shown. */
  tags: Record<string, GapTag>;
} & DueCounts &
  Omit<
    RecallViewState,
    | "selectedKey"
    | "practice"
    | "dismissedResult"
    | "viewFilters"
    | "tags"
    | "dueQueue"
    | "dueFilters"
  >;

/** What is Due; each null while unknown. */
export type DueCounts = {
  /** The Due gaps' position keys under the filters, in queue order. */
  due: string[] | null;
  /** By Study id, under every Game Filter but the Study filter; a Study with none is absent. */
  dueByStudy: Record<string, number> | null;
  /** Across every Study, a gap in two Studies counted once. */
  dueTotal: number | null;
};

export type RecallViewStore = {
  getSnapshot: () => RecallViewSnapshot;
  /** Returns the unsubscribe. */
  subscribe: (listener: () => void) => () => void;
  /** Loads the view again, after a load failed. */
  retry: () => void;
  /** Hides what the last Sync changed, and its tags, until the next Sync changes something. */
  dismissSinceSync: () => void;
  /** Remembered in the browser. Ignored during practice. */
  setFilters: (filters: GameFilters) => void;
  /** Ends a drill of another gap. */
  selectGap: (positionKey: string) => void;
  /** Not during practice. */
  openProgress: () => void;
  closeProgress: () => void;
  toggleClosed: () => void;
  /** Off-schedule when the selected gap isn't Due or is Closed. */
  startDrill: () => void;
  startSession: () => void;
  /**
   * Only once the Drill Attempt is saved. After the last gap of a session's
   * queue, or an off-schedule drill, it shows the results page.
   */
  nextDrill: () => void;
  /**
   * Stop: a session with a finished Drill Attempt shows the results page;
   * otherwise practice ends.
   */
  stop: () => void;
  /** After the queue failed to load. */
  retryQueue: () => void;
  /**
   * Records the Drill Attempt once however often it is reported, and only
   * with a Recall Gap on the board.
   */
  finishDrill: (finished: DrillAttempt) => void;
  /** After the save failed. */
  retrySave: () => void;
  /** A new drill of the single drill's gap. */
  drillAgain: () => void;
  /** Applies what a Sync changed meanwhile. */
  endPractice: () => void;
  dispose: () => void;
};

/**
 * The recall view, for as long as the recall page is open. A Sync that
 * changed something reloads it, held until practice ends. A disposed recall
 * view does nothing more.
 */
export function createRecallView({
  backend,
  syncClient,
}: {
  backend: Backend;
  syncClient: SyncClient;
}): RecallViewStore {
  let state: RecallViewState = {
    filters: loadFilters(),
    view: null,
    loading: false,
    error: null,
    selectedKey: null,
    showClosed: false,
    progressOpen: false,
    practice: null,
    syncResult: syncClient.getSnapshot().result,
    dismissedResult: null,
    tags: {},
    dueQueue: null,
    dueFilters: null,
    viewFilters: null,
    syncedDuringPractice: null,
  };
  let snapshot = derive(state);
  const listeners = new Set<() => void>();
  // Only the latest load may update the view
  let latestLoad = 0;
  // A load dropped or kept back during practice, to run when practice ends
  let loadOwed = false;
  // A Sync changed something since the last load: tag what it changed
  let tagOwed = false;
  // Only the latest Due gaps' load may update them
  let latestDueLoad = 0;
  let drillsStarted = 0;
  // The drill on the board's, once it is finished
  let attempt: DrillAttempt | null = null;
  // Only the latest queue load may update the practice session
  let latestQueueLoad = 0;
  let disposed = false;

  function setState(changes: Partial<RecallViewState>) {
    state = { ...state, ...changes };
    snapshot = derive(state);
    listeners.forEach((listener) => listener());
  }

  async function loadDue() {
    const request = ++latestDueLoad;
    const filters = allStudies(state.filters);
    setState({ dueQueue: null, dueFilters: filters });
    try {
      const queue = await backend.loadPracticeQueue(filters);
      if (request === latestDueLoad && !disposed)
        setState({
          dueQueue: queue.map((gap) => ({
            positionKey: gap.position_key,
            studies: gap.studies.map((study) => study.id),
          })),
        });
    } catch {
      // Unknown: the Practise slot and the badges do without the counts. The
      // next filter change, a Study pick included, tries again
      if (request === latestDueLoad && !disposed)
        setState({ dueFilters: null });
    }
  }

  async function load() {
    const request = ++latestLoad;
    const filters = state.filters;
    const tag = tagOwed;
    tagOwed = false;
    setState({ loading: true, error: null });
    void loadDue();
    await loadView(request, filters, tag);
  }

  // Picking another Study keeps the Due gaps: they are across every Study
  async function loadStudyPick() {
    const request = ++latestLoad;
    setState({ loading: true, error: null });
    await loadView(request, state.filters, false);
  }

  async function loadView(request: number, filters: GameFilters, tag: boolean) {
    try {
      const view = await backend.loadRecallView(filters);
      if (request !== latestLoad) return;
      // Forget selected studies that are no longer in the Repertoire (an
      // empty list says nothing about them, so keep the selection then)
      const known = new Set(view.studies.map((study) => study.id));
      if (known.size > 0 && filters.studies.some((id) => !known.has(id))) {
        changeFilters({
          ...filters,
          studies: filters.studies.filter((id) => known.has(id)),
        });
        return;
      }
      const changes: Partial<RecallViewState> = {
        view,
        loading: false,
        viewFilters: filters,
      };
      if (tag && state.view && sameFilters(state.viewFilters, filters))
        changes.tags = gapTags(state.view.gaps, view.gaps);
      setState(changes);
    } catch (err) {
      if (request === latestLoad)
        setState({ error: errorMessage(err), loading: false });
    }
  }

  function changeFilters(filters: GameFilters) {
    if (disposed) return;
    saveFilters(filters);
    const studyPick =
      !tagOwed && sameFilters(state.dueFilters, allStudies(filters));
    // The load publishes the new filters with its own snapshot
    state = { ...state, filters };
    void (studyPick ? loadStudyPick() : load());
  }

  // Only called during practice: the drill on the board moves on
  function setPractice(changes: Partial<DrillProgress>) {
    if (state.practice)
      setState({ practice: { ...state.practice, ...changes } });
  }

  // Only called during a practice session
  function setSession(changes: Partial<PracticeSessionState>) {
    if (state.practice?.kind === "session")
      setState({ practice: { ...state.practice, ...changes } });
  }

  function newDrill(): DrillProgress {
    attempt = null;
    return { drillNumber: ++drillsStarted, saveState: null };
  }

  // The results page: no queue answer may change the session any more
  function finish() {
    latestQueueLoad++;
    if (state.practice)
      setState({ practice: { ...state.practice, finished: true } });
  }

  async function saveAttempt() {
    // Only called once the drill on the board is finished
    if (!state.practice || !attempt) return;
    const { drillNumber } = state.practice;
    // The answer is for this drill only: not the next one, nor after practice
    const current = () =>
      !disposed && state.practice?.drillNumber === drillNumber;
    setPractice({ saveState: "saving" });
    try {
      await backend.recordDrillAttempt(attempt);
      if (current()) setPractice({ saveState: "saved" });
    } catch {
      if (current()) setPractice({ saveState: "failed" });
    }
  }

  // The session has no queue meanwhile, so no gap to drill until it arrives
  async function loadQueue() {
    const request = ++latestQueueLoad;
    setSession({ queue: null, index: 0, error: null });
    try {
      const queue = await backend.loadPracticeQueue(state.filters);
      if (request === latestQueueLoad) setSession({ queue, ...newDrill() });
    } catch (err) {
      if (request === latestQueueLoad) setSession({ error: errorMessage(err) });
    }
  }

  // The view stays as it is until practice ends, so a load under way is dropped
  function startPractice(
    practice:
      | Omit<SingleDrill, keyof DrillProgress>
      | Omit<PracticeSessionState, keyof DrillProgress>,
  ) {
    latestQueueLoad++;
    const changes: Partial<RecallViewState> = {
      practice: { ...practice, ...newDrill() },
      progressOpen: false,
      syncedDuringPractice: null,
    };
    if (state.loading) {
      latestLoad++;
      loadOwed = true;
      changes.loading = false;
    }
    // Keep the selected gap across the held analysis, if it still exists
    if (snapshot.selected) changes.selectedKey = snapshot.selected.position_key;
    setState(changes);
  }

  function endPractice() {
    if (disposed || !state.practice) return;
    latestQueueLoad++;
    setState({
      practice: null,
      syncResult: syncClient.getSnapshot().result,
      syncedDuringPractice: null,
    });
    if (loadOwed) {
      loadOwed = false;
      void load();
    } else {
      void loadDue();
    }
  }

  const stopListening = [
    syncClient.onChanged(() => {
      tagOwed = true;
      if (state.practice) {
        loadOwed = true;
        setState({ syncedDuringPractice: syncClient.getSnapshot().result });
      } else void load();
    }),
    syncClient.subscribe(() => {
      const { result } = syncClient.getSnapshot();
      if (!state.practice && result !== state.syncResult)
        setState({ syncResult: result });
    }),
  ];

  void load();

  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    retry() {
      if (disposed) return;
      void load();
    },
    dismissSinceSync() {
      if (disposed) return;
      setState({ dismissedResult: state.syncResult });
    },
    setFilters(filters) {
      if (disposed || state.practice) return;
      changeFilters(filters);
    },
    selectGap(positionKey) {
      if (disposed) return;
      const { practice } = state;
      if (
        practice?.kind === "drill" &&
        positionKey !== practice.gap.position_key
      )
        endPractice();
      setState({ selectedKey: positionKey, progressOpen: false });
    },
    openProgress() {
      if (disposed || state.practice) return;
      setState({ progressOpen: true });
    },
    closeProgress() {
      if (disposed) return;
      setState({ progressOpen: false });
    },
    toggleClosed() {
      if (disposed) return;
      setState({ showClosed: !state.showClosed });
    },
    startDrill() {
      const { selected } = snapshot;
      if (disposed || !selected) return;
      startPractice({
        kind: "drill",
        gap: selected,
        offSchedule: !isDue(selected, snapshot.due),
        attempt: null,
        finished: false,
      });
    },
    startSession() {
      if (disposed) return;
      startPractice({
        kind: "session",
        queue: null,
        index: 0,
        attempts: {},
        finished: false,
        error: null,
      });
      void loadQueue();
    },
    nextDrill() {
      const { practice } = state;
      if (disposed || !practice || practice.finished) return;
      if (practice.saveState !== "saved") return;
      if (practice.kind === "drill") {
        if (practice.offSchedule) finish();
        return;
      }
      if (!practice.queue) return;
      if (practice.index + 1 < practice.queue.length)
        setSession({ index: practice.index + 1, ...newDrill() });
      else finish();
    },
    stop() {
      const { practice } = state;
      if (disposed || !practice) return;
      if (
        practice.kind === "session" &&
        !practice.finished &&
        Object.keys(practice.attempts).length > 0
      )
        finish();
      else endPractice();
    },
    retryQueue() {
      if (
        disposed ||
        state.practice?.kind !== "session" ||
        !state.practice.error
      )
        return;
      void loadQueue();
    },
    finishDrill(finished) {
      const shown = snapshot.practice;
      if (disposed || !shown?.gap || shown.finished || attempt) return;
      attempt = finished;
      if (state.practice?.kind === "session")
        setSession({
          attempts: {
            ...state.practice.attempts,
            [shown.gap.position_key]: finished,
          },
        });
      else if (state.practice)
        setState({ practice: { ...state.practice, attempt: finished } });
      void saveAttempt();
    },
    retrySave() {
      if (disposed || state.practice?.saveState !== "failed") return;
      void saveAttempt();
    },
    drillAgain() {
      if (disposed || state.practice?.kind !== "drill") return;
      setState({
        practice: {
          ...state.practice,
          ...newDrill(),
          attempt: null,
          finished: false,
        },
      });
    },
    endPractice,
    dispose() {
      disposed = true;
      latestLoad++;
      latestQueueLoad++;
      latestDueLoad++;
      stopListening.forEach((stop) => stop());
      listeners.clear();
    },
  };
}

function shownSession(session: PracticeSessionState): ShownSession {
  const gap = session.finished ? undefined : session.queue?.[session.index];
  return session.queue && gap
    ? { ...session, queue: session.queue, gap }
    : { ...session, gap: undefined };
}

function allStudies(filters: GameFilters): GameFilters {
  return { ...filters, studies: [] };
}

// Recomputed only when the queue or the Study filter changes, so `due` keeps
// its identity across other changes
let lastDue: {
  queue: DueGap[] | null;
  studies: string[];
  counts: DueCounts;
} | null = null;

function dueCounts(queue: DueGap[] | null, studies: string[]): DueCounts {
  if (lastDue?.queue === queue && lastDue.studies === studies)
    return lastDue.counts;
  let counts: DueCounts = { due: null, dueByStudy: null, dueTotal: null };
  if (queue) {
    const dueByStudy: Record<string, number> = {};
    for (const gap of queue)
      for (const id of gap.studies) dueByStudy[id] = (dueByStudy[id] ?? 0) + 1;
    const picked = new Set(studies);
    counts = {
      due: queue
        .filter(
          (gap) =>
            picked.size === 0 || gap.studies.some((id) => picked.has(id)),
        )
        .map((gap) => gap.positionKey),
      dueByStudy,
      dueTotal: queue.length,
    };
  }
  lastDue = { queue, studies, counts };
  return counts;
}

function sameFilters(a: GameFilters | null, b: GameFilters): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** The gaps `after` added, reopened or closed since `before`. */
function gapTags(
  before: readonly RecallGap[],
  after: readonly RecallGap[],
): Record<string, GapTag> {
  const was = new Map(before.map((gap) => [gap.position_key, gap.status]));
  const tags: Record<string, GapTag> = {};
  for (const gap of after) {
    const status = was.get(gap.position_key);
    if (status === undefined) {
      if (gap.status === "open") tags[gap.position_key] = "new";
    } else if (status !== gap.status) {
      tags[gap.position_key] = gap.status === "open" ? "reopened" : "closed";
    }
  }
  return tags;
}

function derive({
  selectedKey,
  practice,
  dismissedResult,
  viewFilters: _viewFilters,
  tags,
  dueQueue,
  dueFilters: _dueFilters,
  ...state
}: RecallViewState): RecallViewSnapshot {
  const sinceSync =
    state.syncResult && state.syncResult !== dismissedResult
      ? state.syncResult
      : null;
  const gaps = state.view?.gaps ?? [];
  const shownGaps = gaps.filter(
    (gap) => state.showClosed || gap.status === "open",
  );
  return {
    ...state,
    ...dueCounts(dueQueue, state.filters.studies),
    practice: practice?.kind === "session" ? shownSession(practice) : practice,
    shownGaps,
    closedCount: gaps.filter((gap) => gap.status === "closed").length,
    sinceSync,
    tags: sinceSync ? tags : {},
    selected:
      shownGaps.find((gap) => gap.position_key === selectedKey) ?? shownGaps[0],
  };
}
