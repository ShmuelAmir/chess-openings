import type {
  Backend,
  SyncResult,
  SyncState,
  UnixTime,
} from "../backend/backend";
import { errorMessage } from "../errorMessage";

const SYNC_STALE_SECONDS = 10 * 60;
const SYNC_POLL_MS = 1000;

function isStale(lastSyncedAt: UnixTime | null): boolean {
  return !lastSyncedAt || Date.now() / 1000 - lastSyncedAt > SYNC_STALE_SECONDS;
}

export type SyncSnapshot = {
  /** null until it first arrives. */
  status: SyncState | null;
  syncing: boolean;
  /** Why the last request failed, until the next Sync state arrives. */
  error: string | null;
  /** Of the last Sync that finished since the app opened. */
  result: SyncResult | null;
};

export type SyncClient = {
  getSnapshot: () => SyncSnapshot;
  /** Returns the unsubscribe. */
  subscribe: (listener: () => void) => () => void;
  /** Each finished Sync that changed the games or the Repertoire. */
  onChanged: (listener: () => void) => () => void;
  startSync: () => Promise<void>;
  dispose: () => void;
};

/**
 * For as long as the app is open: Syncs on open when the last Sync is older
 * than SYNC_STALE_SECONDS, and polls a running one. Disposed when the account
 * changes; a disposed client does nothing more.
 */
export function createSyncClient(backend: Backend): SyncClient {
  let snapshot: SyncSnapshot = {
    status: null,
    syncing: false,
    error: null,
    result: null,
  };
  const listeners = new Set<() => void>();
  const changeListeners = new Set<() => void>();
  let pollTimer: ReturnType<typeof setInterval> | null = null;
  // How many Syncs had finished when we last looked, to notice a new result
  let seenRuns: number | null = null;
  let disposed = false;

  function setSnapshot(changes: Partial<SyncSnapshot>) {
    snapshot = { ...snapshot, ...changes };
    listeners.forEach((listener) => listener());
  }

  function applyStatus(status: SyncState) {
    const changes: Partial<SyncSnapshot> = {
      status,
      syncing: Boolean(status.running),
      error: null,
    };
    let finished = false;
    if (seenRuns === null) {
      seenRuns = status.runs;
    } else if (!status.running && status.runs > seenRuns) {
      seenRuns = status.runs;
      changes.result = status.result;
      finished = true;
    }
    setSnapshot(changes);
    schedulePoll(status.running);
    const result = status.result;
    if (
      finished &&
      result &&
      (result.games_changed || result.repertoire_changed)
    ) {
      changeListeners.forEach((listener) => listener());
    }
  }

  function schedulePoll(running: boolean) {
    if (running && pollTimer === null) {
      pollTimer = setInterval(poll, SYNC_POLL_MS);
    } else if (!running && pollTimer !== null) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  // Resolves with null if it failed or the client was disposed
  async function request(
    call: () => Promise<SyncState>,
  ): Promise<SyncState | null> {
    try {
      const status = await call();
      if (disposed) return null;
      applyStatus(status);
      return status;
    } catch (err) {
      if (!disposed) setSnapshot({ error: errorMessage(err) });
      return null;
    }
  }

  const poll = () => request(backend.readSyncState);

  // Not awaited: request() surfaces its own failures
  void (async () => {
    const status = await request(backend.readSyncState);
    if (status && !status.running && isStale(status.last_synced_at)) {
      await request(backend.startSync);
    }
  })();

  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    onChanged(listener) {
      changeListeners.add(listener);
      return () => {
        changeListeners.delete(listener);
      };
    },
    async startSync() {
      if (disposed) return;
      setSnapshot({ error: null });
      await request(backend.startSync);
    },
    dispose() {
      disposed = true;
      schedulePoll(false);
      listeners.clear();
      changeListeners.clear();
    },
  };
}
