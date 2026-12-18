import {
  AccountNotAllowed,
  BACKEND_CALLS,
  LICHESS_BACKEND_CALLS,
  TokenRefused,
  type Backend,
  type LichessBackend,
  type LichessUser,
  type SignIn,
} from "../backend/backend";
import { errorMessage } from "../errorMessage";
import { createSyncClient, type SyncClient } from "../sync/syncClient";
import type { KeyValueStorage } from "./storage";

// The keys the app has always used, so people already signed in stay signed in
const TOKEN_KEY = "lichess_token";
const CHESS_COM_KEY = "chess_com_username";
const OAUTH_STATE_KEY = "lichess_oauth_state";

const REFUSED = "Lichess no longer accepts your sign-in. Connect again.";
const STATE_MISMATCH =
  "That Lichess sign-in wasn't started here. Connect with Lichess again.";

export type UserState =
  | {
      status: "signedOut";
      /** Why the User was signed out, or a sign-in failed; null after a plain sign-out. */
      reason: string | null;
      /** A sign-in is under way, or the browser is leaving for Lichess. */
      signingIn: boolean;
    }
  | {
      /** A token is stored, and Lichess hasn't confirmed it yet. */
      status: "checking";
      /** Why the last check failed; the token is kept. */
      error: string | null;
      retry: () => void;
    }
  | {
      /** No Chess.com username linked yet. */
      status: "signedIn";
      lichessUser: LichessUser;
      lichessBackend: LichessBackend;
      linking: boolean;
      linkError: string | null;
    }
  | {
      status: "linked";
      lichessUser: LichessUser;
      lichessBackend: LichessBackend;
      chessComUsername: string;
      backend: Backend;
      syncClient: SyncClient;
    };

export type User = {
  getSnapshot: () => UserState;
  /** Returns the unsubscribe. */
  subscribe: (listener: () => void) => () => void;
  /** Resolves once the browser is on its way to Lichess, or the sign-in failed. */
  startSignIn: () => Promise<void>;
  /**
   * Finishes a sign-in from the URL's search string, the Lichess callback's.
   * True if it held a callback, which the caller then drops from the URL.
   */
  completeSignIn: (search: string) => boolean;
  signOut: () => void;
  /** Resolves once the username is linked, or `linkError` says why not. */
  linkChessCom: (username: string) => Promise<void>;
  unlinkChessCom: () => void;
};

export type UserDeps = {
  /** Keeps the token and the Chess.com username between visits. */
  storage: KeyValueStorage;
  /** Keeps the OAuth state while the browser is at Lichess. */
  sessionStorage: KeyValueStorage;
  signIn: SignIn;
  lichessBackend: (lichessToken: string) => LichessBackend;
  backend: (account: {
    lichessToken: string;
    chessComUsername: string;
  }) => Backend;
};

/** A token the User holds, from when it was stored until it changes. */
type Session = {
  lichessToken: string;
  /** False once the token has changed, so its answers are ignored. */
  current: () => boolean;
  /** Signs the User out if this is still their token. */
  refused: () => void;
};

/**
 * `adapter`'s calls, each passing on its rejection after calling `onRefused`
 * if it was a TokenRefused.
 */
function watchRefusals<
  T extends Record<K, (...args: never[]) => Promise<unknown>>,
  K extends keyof T,
>(adapter: T, callNames: readonly K[], onRefused: () => void): T {
  const watched = { ...adapter };
  for (const name of callNames) {
    const call = adapter[name];
    // Takes and answers what `call` does; only the rejection is looked at
    watched[name] = ((...args: Parameters<T[K]>) =>
      call(...args).catch((err: unknown) => {
        if (err instanceof TokenRefused) onRefused();
        throw err;
      })) as T[K];
  }
  return watched;
}

/**
 * Who is signed in: the Lichess token, the Lichess account it names, and the
 * linked Chess.com account. Only a `TokenRefused` signs the User out, from
 * any call of an adapter it hands out, and an `AccountNotAllowed` when
 * checking the token; every other failure keeps the token.
 */
export function createUser(deps: UserDeps): User {
  const { storage, sessionStorage, signIn } = deps;
  let state: UserState = {
    status: "signedOut",
    reason: null,
    signingIn: false,
  };
  const listeners = new Set<() => void>();
  let session: Session | null = null;
  // Each token change starts a new one, so nothing but the newest is current
  let sessionCount = 0;

  function setState(next: UserState) {
    state = next;
    listeners.forEach((listener) => listener());
  }

  function endSession() {
    sessionCount += 1;
    session = null;
    if (state.status === "linked") state.syncClient.dispose();
  }

  function signOutWith(reason: string | null, signingIn = false) {
    endSession();
    storage.removeItem(TOKEN_KEY);
    setState({ status: "signedOut", reason, signingIn });
  }

  /**
   * Signs out of any token held, to sign in afresh. The check is false once
   * anything has changed the token since, such as a sign-out.
   */
  function beginSignIn(): () => boolean {
    signOutWith(null, true);
    const id = sessionCount;
    return () => id === sessionCount;
  }

  function signedInState(
    lichessUser: LichessUser,
    lichessBackend: LichessBackend,
  ): UserState {
    return {
      status: "signedIn",
      lichessUser,
      lichessBackend,
      linking: false,
      linkError: null,
    };
  }

  function linkedState(
    own: Session,
    lichessUser: LichessUser,
    lichessBackend: LichessBackend,
    chessComUsername: string,
  ): UserState {
    const backend = watchRefusals(
      deps.backend({ lichessToken: own.lichessToken, chessComUsername }),
      BACKEND_CALLS,
      own.refused,
    );
    return {
      status: "linked",
      lichessUser,
      lichessBackend,
      chessComUsername,
      backend,
      syncClient: createSyncClient(backend),
    };
  }

  /** Holds `lichessToken` from now on, and asks Lichess whose it is. */
  function holdToken(lichessToken: string) {
    endSession();
    const id = sessionCount;
    const own: Session = {
      lichessToken,
      current: () => id === sessionCount,
      refused: () => {
        if (own.current()) signOutWith(REFUSED);
      },
    };
    session = own;
    const lichessBackend = watchRefusals(
      deps.lichessBackend(lichessToken),
      LICHESS_BACKEND_CALLS,
      own.refused,
    );

    const retry = () => {
      setState({ status: "checking", error: null, retry });
      lichessBackend.me().then(
        (lichessUser) => {
          if (!own.current()) return;
          const chessComUsername = storage.getItem(CHESS_COM_KEY);
          setState(
            chessComUsername
              ? linkedState(own, lichessUser, lichessBackend, chessComUsername)
              : signedInState(lichessUser, lichessBackend),
          );
        },
        (err: unknown) => {
          // A refusal has already signed the User out
          if (!own.current() || err instanceof TokenRefused) return;
          // No retry lets this account in, so the token is no use here
          if (err instanceof AccountNotAllowed) {
            signOutWith(err.message);
            return;
          }
          setState({ status: "checking", error: errorMessage(err), retry });
        },
      );
    };
    retry();
  }

  function storeToken(lichessToken: string) {
    storage.setItem(TOKEN_KEY, lichessToken);
    holdToken(lichessToken);
  }

  async function exchange(
    code: string,
    returnedState: string,
    stillSigningIn: () => boolean,
  ) {
    try {
      const lichessToken = await signIn.exchange(code, returnedState);
      if (stillSigningIn()) storeToken(lichessToken);
    } catch (err) {
      if (stillSigningIn()) signOutWith(errorMessage(err));
    }
  }

  const storedToken = storage.getItem(TOKEN_KEY);
  if (storedToken) holdToken(storedToken);

  return {
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    async startSignIn() {
      const stillSigningIn = beginSignIn();
      try {
        const started = await signIn.start();
        if (!stillSigningIn()) return;
        if (started.kind === "signedIn") {
          storeToken(started.lichessToken);
          return;
        }
        // Checked against the callback's, so a forged callback is refused
        sessionStorage.setItem(OAUTH_STATE_KEY, started.state);
        await signIn.redirect(started.authUrl);
      } catch (err) {
        if (stillSigningIn()) signOutWith(errorMessage(err));
      }
    },

    completeSignIn(search) {
      const params = new URLSearchParams(search);
      const code = params.get("code");
      const returnedState = params.get("state");
      if (code === null || returnedState === null) return false;

      // A callback replaces any token held, whether or not it succeeds
      const stillSigningIn = beginSignIn();
      const expectedState = sessionStorage.getItem(OAUTH_STATE_KEY);
      sessionStorage.removeItem(OAUTH_STATE_KEY);
      if (returnedState !== expectedState) {
        signOutWith(STATE_MISMATCH);
        return true;
      }
      void exchange(code, returnedState, stillSigningIn);
      return true;
    },

    signOut: () => signOutWith(null),

    async linkChessCom(username) {
      const own = session;
      if (state.status !== "signedIn" || !own) return;
      const { lichessUser, lichessBackend } = state;
      setState({ ...state, linking: true, linkError: null });
      try {
        // Checked first, so a typo or an email address never becomes an
        // account that can't Sync
        await lichessBackend.validateChessCom(username);
      } catch (err) {
        if (own.current() && state.status === "signedIn") {
          setState({ ...state, linking: false, linkError: errorMessage(err) });
        }
        return;
      }
      if (!own.current() || state.status !== "signedIn") return;
      storage.setItem(CHESS_COM_KEY, username);
      setState(linkedState(own, lichessUser, lichessBackend, username));
    },

    unlinkChessCom() {
      if (state.status !== "linked") return;
      state.syncClient.dispose();
      storage.removeItem(CHESS_COM_KEY);
      setState(signedInState(state.lichessUser, state.lichessBackend));
    },
  };
}
