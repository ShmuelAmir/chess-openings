// Type-only checks of the router and the User's hooks, run by `tsc` (`make lint`),
// never by Vitest. Each `@ts-expect-error` line must stay a type error: if one
// starts compiling, the router or a hook has stopped catching that mistake.
import { Link, useNavigate } from "@tanstack/react-router";
import type {
  Backend,
  LichessBackend,
  LichessUser,
  SyncState,
} from "./backend/backend";
import type { SampleAccount } from "./sample/sampleAccount";
import { createUser, type User, type UserState } from "./user/user";
import {
  useLinked,
  useSync,
  useUser,
  type LinkedUser,
} from "./user/UserContext";

// Links reach only the routes the router registers
export const links = (
  <>
    <Link to="/">Recall</Link>
    <Link to="/openings">Openings</Link>
    <Link to="/settings">Settings</Link>
    {/* @ts-expect-error not a route of the app */}
    <Link to="/nowhere">Nowhere</Link>
    {/* @ts-expect-error a misspelled route */}
    <Link to="/setting">Settings</Link>
  </>
);

export function useNavigation() {
  const navigate = useNavigate();
  void navigate({ to: "/openings" });
  // @ts-expect-error not a route of the app
  void navigate({ to: "/nowhere" });
}

// No page sees the Lichess token: the User hands out its adapters
// @ts-expect-error not a field of the linked User
export type RemovedTokenField = LinkedUser["lichessToken"];
// @ts-expect-error not a field of any of the User's states
export type NoTokenAnywhere = UserState["lichessToken"];

// The Backend exists only once linked
// @ts-expect-error not a field of every state
export type UnsureBackend = UserState["backend"];

// Each hook hands back its value's type, no cast needed
export function useHooks() {
  const { user, state } = useUser();
  const linkedBackend: Backend | null =
    state.status === "linked" ? state.backend : null;
  const linking: Promise<void> = user.linkChessCom("someone");
  // @ts-expect-error the username is a string
  void user.linkChessCom(42);

  const { lichessUser, lichessBackend } = useLinked();
  const sureUser: LichessUser = lichessUser;
  const sureLichess: LichessBackend = lichessBackend;

  const { backend, syncStatus, cachedGames } = useSync();
  const sureBackend: Backend = backend;
  const status: SyncState | null = syncStatus;
  const games: number | null = cachedGames;

  return [
    linkedBackend,
    linking,
    sureUser,
    sureLichess,
    sureBackend,
    status,
    games,
  ];
}

// The sample account builds its User like any other
export const sampleUser = (account: SampleAccount): User =>
  createUser(account.userDeps);
