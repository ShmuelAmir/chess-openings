import type { Backend, BackendCall } from "./backend";

type Args<K extends BackendCall> = Parameters<Backend[K]>;
type Result<K extends BackendCall> = Awaited<ReturnType<Backend[K]>>;

type Script<K extends BackendCall> = {
  delayMs: number;
  settle: (args: Args<K>) => Promise<Result<K>>;
};

type CallState<K extends BackendCall> = {
  script: Script<K>;
  calls: Args<K>[];
};

/** How one call answers, from now until it is scripted again. */
export type CallScript<K extends BackendCall> = {
  answer(value: Result<K>): CallScript<K>;
  /** A throw fails the call. */
  reply(
    respond: (...args: Args<K>) => Result<K> | Promise<Result<K>>,
  ): CallScript<K>;
  fail(message: string): CallScript<K>;
  delay(ms: number): CallScript<K>;
};

export type MemoryBackend = {
  on<K extends BackendCall>(name: K): CallScript<K>;
  count(name: BackendCall): number;
  calls<K extends BackendCall>(name: K): Args<K>[];
} & Backend;

const unscripted = <K extends BackendCall>(name: K): Script<K> => ({
  delayMs: 0,
  settle: () => Promise.reject(new Error(`${name} is not scripted`)),
});

const callState = <K extends BackendCall>(name: K): CallState<K> => ({
  script: unscripted(name),
  calls: [],
});

/**
 * For tests and the sample mode. A call answers with the script in force when
 * it was made, and an unscripted call fails.
 */
export function createMemoryBackend(): MemoryBackend {
  const state: { [K in BackendCall]: CallState<K> } = {
    readSyncState: callState("readSyncState"),
    startSync: callState("startSync"),
    loadRecallView: callState("loadRecallView"),
    loadPracticeQueue: callState("loadPracticeQueue"),
    recordDrillAttempt: callState("recordDrillAttempt"),
  };

  // The call itself: a plain closure, since callers pass it around unbound
  const call =
    <K extends BackendCall>(name: K) =>
    (...args: Args<K>): Promise<Result<K>> => {
      state[name].calls.push(args);
      const { delayMs, settle } = state[name].script;
      if (!delayMs) return settle(args);
      return new Promise((resolve) => setTimeout(resolve, delayMs)).then(() =>
        settle(args),
      );
    };

  return {
    readSyncState: call("readSyncState"),
    startSync: call("startSync"),
    loadRecallView: call("loadRecallView"),
    loadPracticeQueue: call("loadPracticeQueue"),
    recordDrillAttempt: call("recordDrillAttempt"),

    on<K extends BackendCall>(name: K): CallScript<K> {
      const script: Script<K> = unscripted(name);
      state[name].script = script;
      const handle: CallScript<K> = {
        answer(value) {
          script.settle = () => Promise.resolve(value);
          return handle;
        },
        reply(respond) {
          script.settle = (args) =>
            Promise.resolve().then(() => respond(...args));
          return handle;
        },
        fail(message) {
          script.settle = () => Promise.reject(new Error(message));
          return handle;
        },
        delay(ms) {
          script.delayMs = ms;
          return handle;
        },
      };
      return handle;
    },
    count: (name) => state[name].calls.length,
    calls: (name) => state[name].calls,
  };
}
