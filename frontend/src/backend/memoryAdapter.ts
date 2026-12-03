import type {
  Backend,
  BackendCall,
  LichessBackend,
  LichessBackendCall,
  SignIn,
  SignInCall,
} from "./backend";

/** A seam: calls that each take arguments and answer with a promise. */
type Calls = Record<string, (...args: never[]) => Promise<unknown>>;

type Args<T extends Calls, K extends keyof T> = Parameters<T[K]>;
type Result<T extends Calls, K extends keyof T> = Awaited<ReturnType<T[K]>>;

type Script<T extends Calls, K extends keyof T> = {
  delayMs: number;
  settle: (args: Args<T, K>) => Promise<Result<T, K>>;
};

type CallState<T extends Calls, K extends keyof T> = {
  script: Script<T, K>;
  calls: Args<T, K>[];
};

/** How one call answers, from now until it is scripted again. */
export type CallScript<T extends Calls, K extends keyof T> = {
  answer(value: Result<T, K>): CallScript<T, K>;
  /** A throw fails the call. */
  reply(
    respond: (...args: Args<T, K>) => Result<T, K> | Promise<Result<T, K>>,
  ): CallScript<T, K>;
  /** A message fails the call with a plain Error; an Error, such as `TokenRefused`, as itself. */
  fail(error: string | Error): CallScript<T, K>;
  delay(ms: number): CallScript<T, K>;
};

export type MemoryAdapter<T extends Calls> = {
  on<K extends keyof T>(name: K): CallScript<T, K>;
  count(name: keyof T): number;
  calls<K extends keyof T>(name: K): Args<T, K>[];
} & T;

export type MemoryBackend = MemoryAdapter<Backend>;
export type MemoryLichessBackend = MemoryAdapter<LichessBackend>;
export type MemorySignIn = MemoryAdapter<SignIn>;

/** Every call of each seam: `backend.typecheck.ts` fails if one is missing. */
export const BACKEND_CALLS = [
  "readSyncState",
  "startSync",
  "loadRecallView",
  "loadPracticeQueue",
  "recordDrillAttempt",
  "loadOpeningDistribution",
] as const satisfies readonly BackendCall[];

export const LICHESS_BACKEND_CALLS = [
  "me",
  "notRepertoire",
  "setNotRepertoire",
  "validateChessCom",
] as const satisfies readonly LichessBackendCall[];

export const SIGN_IN_CALLS = [
  "start",
  "exchange",
  "redirect",
] as const satisfies readonly SignInCall[];

/**
 * A memory adapter of the seam `T`, for tests and the sample mode: one call
 * per name in `callNames`, which must be all of `T`'s. A call answers with
 * the script in force when it was made, and an unscripted call fails.
 */
export function createMemoryAdapter<T extends Calls>(
  callNames: readonly (keyof T & string)[],
): MemoryAdapter<T> {
  const unscripted = <K extends keyof T>(name: K): Script<T, K> => ({
    delayMs: 0,
    settle: () => Promise.reject(new Error(`${String(name)} is not scripted`)),
  });

  const state = new Map<keyof T, CallState<T, keyof T>>(
    callNames.map((name) => [name, { script: unscripted(name), calls: [] }]),
  );
  // Each name's state is typed by that name, which the Map can't say
  const stateOf = <K extends keyof T>(name: K) => {
    const callState = state.get(name);
    if (!callState) throw new Error(`${String(name)} is not a call`);
    return callState as unknown as CallState<T, K>;
  };

  // The call itself: a plain closure, since callers pass it around unbound
  const call =
    <K extends keyof T>(name: K) =>
    (...args: Args<T, K>): Promise<Result<T, K>> => {
      const callState = stateOf(name);
      callState.calls.push(args);
      const { delayMs, settle } = callState.script;
      if (!delayMs) return settle(args);
      return new Promise((resolve) => setTimeout(resolve, delayMs)).then(() =>
        settle(args),
      );
    };

  const scripting = {
    on<K extends keyof T>(name: K): CallScript<T, K> {
      const script = unscripted(name);
      stateOf(name).script = script;
      const handle: CallScript<T, K> = {
        answer(value) {
          script.settle = () => Promise.resolve(value);
          return handle;
        },
        reply(respond) {
          script.settle = (args) =>
            Promise.resolve().then(() => respond(...args));
          return handle;
        },
        fail(error) {
          script.settle = () =>
            Promise.reject(
              typeof error === "string" ? new Error(error) : error,
            );
          return handle;
        },
        delay(ms) {
          script.delayMs = ms;
          return handle;
        },
      };
      return handle;
    },
    count: (name: keyof T) => stateOf(name).calls.length,
    calls: <K extends keyof T>(name: K) => stateOf(name).calls,
  };

  // An object of one call per name is `T` when the names are all of T's,
  // which BACKEND_CALLS and LICHESS_BACKEND_CALLS are checked to be
  const seam = Object.fromEntries(
    callNames.map((name) => [name, call(name)]),
  ) as unknown as T;
  return { ...seam, ...scripting };
}

export const createMemoryBackend = (): MemoryBackend =>
  createMemoryAdapter<Backend>(BACKEND_CALLS);

export const createMemoryLichessBackend = (): MemoryLichessBackend =>
  createMemoryAdapter<LichessBackend>(LICHESS_BACKEND_CALLS);

export const createMemorySignIn = (): MemorySignIn =>
  createMemoryAdapter<SignIn>(SIGN_IN_CALLS);
