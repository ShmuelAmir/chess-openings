import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { OwnedStudy } from "../backend/backend";
import {
  createMemoryLichessBackend,
  type MemoryLichessBackend,
} from "../backend/memoryAdapter";
import { createNotRepertoire, type NotRepertoireStore } from "./notRepertoire";

const SAVE_MS = 100;

function owned(id: string, excluded = false): OwnedStudy {
  return { id, name: id, opening_name: id, excluded };
}

/** Let the backend's answers that are already due reach the store. */
const settle = () => vi.advanceTimersByTimeAsync(0);

describe("not-repertoire settings", () => {
  let lichessBackend: MemoryLichessBackend;
  let store: NotRepertoireStore;

  beforeEach(() => {
    vi.useFakeTimers();
    lichessBackend = createMemoryLichessBackend();
    lichessBackend
      .on("notRepertoire")
      .answer([owned("italian"), owned("scratch"), owned("old")]);
    // Like the server: the answer marks exactly the Studies it was given
    lichessBackend
      .on("setNotRepertoire")
      .delay(SAVE_MS)
      .reply((excluded) =>
        ["italian", "scratch", "old"].map((id) =>
          owned(id, excluded.includes(id)),
        ),
      );
  });

  afterEach(() => {
    store?.dispose();
    vi.useRealTimers();
  });

  async function open() {
    store = createNotRepertoire({ lichessBackend });
    await settle();
    return store;
  }

  /** The studies shown; throws before they load. */
  function shown() {
    const { studies } = store.getSnapshot();
    if (!studies) throw new Error("The studies have not loaded");
    return studies;
  }

  /** The ids shown as "not repertoire"; throws before the studies load. */
  const shownExcluded = () =>
    shown()
      .filter((study) => study.excluded)
      .map((study) => study.id);

  it("loads every owned Study", async () => {
    store = createNotRepertoire({ lichessBackend });
    expect(store.getSnapshot().studies).toBeNull();
    await settle();

    expect(shown().map((study) => study.id)).toEqual([
      "italian",
      "scratch",
      "old",
    ]);
  });

  it("shows why the studies failed to load", async () => {
    lichessBackend.on("notRepertoire").fail("Lichess is down");
    await open();

    expect(store.getSnapshot()).toEqual({
      studies: null,
      error: "Lichess is down",
    });
  });

  it("ignores a toggle before the studies load", () => {
    store = createNotRepertoire({ lichessBackend });
    store.toggle("scratch");

    expect(lichessBackend.count("setNotRepertoire")).toBe(0);
  });

  it("shows a toggle at once and saves the whole list", async () => {
    await open();
    store.toggle("scratch");
    expect(shownExcluded()).toEqual(["scratch"]);

    await vi.advanceTimersByTimeAsync(SAVE_MS);
    expect(lichessBackend.calls("setNotRepertoire")).toEqual([[["scratch"]]]);
    expect(shownExcluded()).toEqual(["scratch"]);
  });

  it("saves toggles made during a save together, once it answers", async () => {
    await open();
    store.toggle("scratch");
    store.toggle("old");
    store.toggle("italian");
    expect(shownExcluded()).toEqual(["italian", "scratch", "old"]);
    expect(lichessBackend.count("setNotRepertoire")).toBe(1);

    // The first save's answer doesn't undo the toggles made after it
    await vi.advanceTimersByTimeAsync(SAVE_MS);
    expect(shownExcluded()).toEqual(["italian", "scratch", "old"]);

    await vi.advanceTimersByTimeAsync(SAVE_MS);
    expect(lichessBackend.calls("setNotRepertoire")).toEqual([
      [["scratch"]],
      [["italian", "scratch", "old"]],
    ]);
    expect(shownExcluded()).toEqual(["italian", "scratch", "old"]);
  });

  it("keeps the latest toggle when a Study is toggled back during the save", async () => {
    await open();
    store.toggle("scratch");
    store.toggle("scratch");
    await vi.advanceTimersByTimeAsync(2 * SAVE_MS);

    expect(lichessBackend.calls("setNotRepertoire")).toEqual([
      [["scratch"]],
      [[]],
    ]);
    expect(shownExcluded()).toEqual([]);
  });

  it("shows the list as last saved, and why, when a save fails", async () => {
    await open();
    store.toggle("scratch");
    await vi.advanceTimersByTimeAsync(SAVE_MS);

    lichessBackend
      .on("setNotRepertoire")
      .delay(SAVE_MS)
      .fail("Lichess is down");
    store.toggle("old");
    store.toggle("italian");
    await vi.advanceTimersByTimeAsync(SAVE_MS);

    expect(shownExcluded()).toEqual(["scratch"]);
    expect(store.getSnapshot().error).toBe("Lichess is down");
    // The toggles queued behind the failed save go with it
    await vi.advanceTimersByTimeAsync(SAVE_MS);
    expect(lichessBackend.count("setNotRepertoire")).toBe(2);
  });

  it("clears the error on the next toggle", async () => {
    await open();
    lichessBackend.on("setNotRepertoire").fail("Lichess is down");
    store.toggle("scratch");
    await settle();
    expect(store.getSnapshot().error).toBe("Lichess is down");

    store.toggle("scratch");
    expect(store.getSnapshot().error).toBeNull();
  });

  it("does nothing more once disposed", async () => {
    await open();
    const listener = vi.fn();
    store.subscribe(listener);
    store.toggle("scratch");
    store.toggle("old");
    listener.mockClear();
    store.dispose();
    await vi.advanceTimersByTimeAsync(2 * SAVE_MS);

    expect(listener).not.toHaveBeenCalled();
    expect(lichessBackend.count("setNotRepertoire")).toBe(1);
  });
});
