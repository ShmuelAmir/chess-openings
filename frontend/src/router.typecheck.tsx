// Type-only checks of the router and contexts, run by `tsc` (`make lint`),
// never by Vitest. Each `@ts-expect-error` line must stay a type error: if one
// starts compiling, the router or a context has stopped catching that mistake.
import { Link, useNavigate } from "@tanstack/react-router";
import type {
  Backend,
  LichessBackend,
  LichessUser,
  SyncState,
} from "./backend/backend";
import { useAuth, type AuthContextValue } from "./context/AuthContext";
import { useSampleAccount } from "./context/SampleAccountContext";
import { useSync } from "./context/SyncContext";
import type { SampleAccount } from "./sample/sampleAccount";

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

// No page sees the Lichess token: the auth context hands out its adapters
// @ts-expect-error not a field of the auth context
export type RemovedTokenField = AuthContextValue["lichessToken"];

// Each context hands back its value's type, no cast needed
export function useContexts() {
  const { lichessUser, lichessBackend, isConnected, handleChessComSave } =
    useAuth();
  const user: LichessUser | null = lichessUser;
  const maybeLichess: LichessBackend | null = lichessBackend;
  // @ts-expect-error the LichessBackend is missing until signed in
  const sureLichess: LichessBackend = lichessBackend;
  const connected: boolean = isConnected;
  const saved: Promise<boolean> = handleChessComSave("someone");
  // @ts-expect-error the username is a string
  void handleChessComSave(42);

  const { backend, syncStatus, cachedGames } = useSync();
  const maybeBackend: Backend | null = backend;
  const status: SyncState | null = syncStatus;
  const games: number | null = cachedGames;
  // @ts-expect-error the backend may be missing while no account is connected
  const sureBackend: Backend = backend;

  const sample: SampleAccount | null = useSampleAccount();
  // @ts-expect-error there's no sample account outside the sample mode
  const sureSample: SampleAccount = useSampleAccount();

  return [
    user,
    maybeLichess,
    sureLichess,
    connected,
    saved,
    maybeBackend,
    status,
    games,
    sureBackend,
    sample,
    sureSample,
  ];
}

// The sample account is signed in as a Lichess user like any other
export const sampleUser = (account: SampleAccount): LichessUser =>
  account.lichessUser;
