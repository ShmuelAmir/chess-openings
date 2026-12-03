import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
} from "react";
import type { Backend, SyncResult, SyncState } from "../backend/backend";
import type { SyncClient } from "../sync/syncClient";
import type { User, UserState } from "./user";

/** The one User of the app, which `main.tsx` builds. */
export const UserContext = createContext<User | null>(null);

export type LinkedUser = Extract<UserState, { status: "linked" }>;

export type LinkedSync = {
  backend: Backend;
  syncClient: SyncClient;
  syncStatus: SyncState | null;
  syncing: boolean;
  syncError: string | null;
  syncResult: SyncResult | null;
  startSync: () => void;
  cachedGames: number | null;
};

/** The User, and their state as it is now. */
export function useUser(): { user: User; state: UserState } {
  const user = useContext(UserContext);
  if (!user) throw new Error("useUser must be used within a UserContext");
  const state = useSyncExternalStore(user.subscribe, user.getSnapshot);
  return { user, state };
}

/** For the pages, which the layout shows only to a linked User. */
export function useLinked(): LinkedUser {
  const { state } = useUser();
  if (state.status !== "linked") {
    throw new Error("useLinked must be used only while the User is linked");
  }
  return state;
}

/** The linked User's Sync, as it is now. */
export function useSync(): LinkedSync {
  const { backend, syncClient } = useLinked();
  const snapshot = useSyncExternalStore(
    syncClient.subscribe,
    syncClient.getSnapshot,
  );
  const startSync = useCallback(
    () => void syncClient.startSync(),
    [syncClient],
  );

  return {
    backend,
    syncClient,
    syncStatus: snapshot.status,
    syncing: snapshot.syncing,
    syncError: snapshot.error,
    syncResult: snapshot.result,
    startSync,
    cachedGames: snapshot.status?.cached_games ?? null,
  };
}
