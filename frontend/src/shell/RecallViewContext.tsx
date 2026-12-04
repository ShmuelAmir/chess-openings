import { createContext, useContext, useSyncExternalStore } from "react";
import type { RecallViewSnapshot, RecallViewStore } from "../recall/recallView";

/**
 * The one recall view, made by the shell: the Studies list in the navigation
 * reads its Studies and sets its Study filter, and the Recall page shows it.
 * Null until it is made.
 */
export const RecallViewContext = createContext<RecallViewStore | null>(null);

export function useRecallView(): RecallViewStore | null {
  return useContext(RecallViewContext);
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
