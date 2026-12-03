import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
} from "react";
import type { Backend } from "../backend/backend";
import type { SyncClient, SyncSnapshot } from "../sync/syncClient";
import type { User, UserState } from "./user";

export const UserContext = createContext<User | null>(null);

export type LinkedUser = Extract<UserState, { status: "linked" }>;

export type LinkedSync = {
  backend: Backend;
  syncClient: SyncClient;
  syncStatus: SyncSnapshot["status"];
  syncing: SyncSnapshot["syncing"];
  syncError: SyncSnapshot["error"];
  syncResult: SyncSnapshot["result"];
  startSync: () => void;
  cachedGames: number | null;
};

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
