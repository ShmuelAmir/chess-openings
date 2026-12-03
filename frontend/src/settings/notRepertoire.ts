import type { LichessBackend, OwnedStudy } from "../backend/backend";
import { errorMessage } from "../errorMessage";

export type NotRepertoireSnapshot = {
  /** Each marked as last toggled; null until loaded. */
  studies: OwnedStudy[] | null;
  /** Why the load or the last save failed, until the next toggle. */
  error: string | null;
};

export type NotRepertoireStore = {
  getSnapshot: () => NotRepertoireSnapshot;
  /** Returns the unsubscribe. */
  subscribe: (listener: () => void) => () => void;
  /**
   * Marks the Study "not repertoire", or no longer, at once, and saves the
   * list. Ignored until the studies are loaded.
   */
  toggle: (id: string) => void;
  dispose: () => void;
};

/**
 * The Settings page's "not repertoire" list. Saves go one at a time: toggles
 * made while one is in flight are saved together once it answers, so the last
 * list saved is always the one shown. A failed save shows the list as Lichess
 * last answered it. A disposed store does nothing more.
 */
export function createNotRepertoire({
  lichessBackend,
}: {
  lichessBackend: LichessBackend;
}): NotRepertoireStore {
  let snapshot: NotRepertoireSnapshot = { studies: null, error: null };
  const listeners = new Set<() => void>();
  // The list as the backend last answered it
  let confirmed: OwnedStudy[] = [];
  let saving = false;
  // Toggled while a save was in flight, so the shown list is still to save
  let saveOwed = false;
  let disposed = false;

  function setSnapshot(changes: Partial<NotRepertoireSnapshot>) {
    if (disposed) return;
    snapshot = { ...snapshot, ...changes };
    listeners.forEach((listener) => listener());
  }

  async function save(studies: OwnedStudy[]) {
    saving = true;
    saveOwed = false;
    const excluded = studies
      .filter((study) => study.excluded)
      .map((study) => study.id);
    try {
      confirmed = await lichessBackend.setNotRepertoire(excluded);
    } catch (err) {
      saving = false;
      saveOwed = false;
      setSnapshot({ studies: confirmed, error: errorMessage(err) });
      return;
    }
    saving = false;
    if (disposed) return;
    if (saveOwed && snapshot.studies) void save(snapshot.studies);
    else setSnapshot({ studies: confirmed });
  }

  lichessBackend.notRepertoire().then(
    (loaded) => {
      confirmed = loaded;
      setSnapshot({ studies: loaded });
    },
    (err: unknown) => setSnapshot({ error: errorMessage(err) }),
  );

  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    toggle(id) {
      if (disposed || !snapshot.studies) return;
      const studies = snapshot.studies.map((study) =>
        study.id === id ? { ...study, excluded: !study.excluded } : study,
      );
      setSnapshot({ studies, error: null });
      if (saving) saveOwed = true;
      else void save(studies);
    },
    dispose() {
      disposed = true;
      listeners.clear();
    },
  };
}
