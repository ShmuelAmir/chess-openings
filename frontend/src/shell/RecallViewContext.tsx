import { createContext, useContext, useSyncExternalStore } from "react";
import type { RecallViewSnapshot, RecallViewStore } from "../recall/recallView";

/**
 * The shell's hold on the one recall view: the Studies list in the navigation
 * reads its Studies and sets its Study filter, and the Recall page shows it.
 * `store` is null until the shell has made it (`useDisposable`), which is a
 * different thing from no provider at all.
 */
export type RecallViewHold = { store: RecallViewStore | null };

export const RecallViewContext = createContext<RecallViewHold | null>(null);

/** The recall view; null until the shell has made it. Throws outside the shell. */
export function useRecallView(): RecallViewStore | null {
  const hold = useContext(RecallViewContext);
  if (!hold)
    throw new Error("useRecallView must be used within a RecallViewContext");
  return hold.store;
}

const NO_SNAPSHOT = () => null;
const NO_SUBSCRIPTION = () => () => {};

/** Its snapshot, re-rendering on each change; null until it is made. */
export function useRecallViewSnapshot(): RecallViewSnapshot | null {
  const store = useRecallView();
  return useSyncExternalStore(
    store?.subscribe ?? NO_SUBSCRIPTION,
    store?.getSnapshot ?? NO_SNAPSHOT,
  );
}
