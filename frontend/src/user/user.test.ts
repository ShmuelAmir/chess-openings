import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AccountNotAllowed,
  TokenRefused,
  type SyncState,
} from "../backend/backend";
import {
  createMemoryBackend,
  createMemoryLichessBackend,
  createMemorySignIn,
  type MemoryBackend,
  type MemoryLichessBackend,
  type MemorySignIn,
} from "../backend/memoryAdapter";
import { createMemoryStorage, type MemoryStorage } from "./storage";
import { createUser, type User, type UserState } from "./user";

const NOW_SECONDS = Date.parse("2026-10-09T12:00:00Z") / 1000;
const ALICE = { id: "alice", username: "Alice" };
const BOB = { id: "bob", username: "Bob" };
const REFUSED = "Lichess no longer accepts your sign-in. Connect again.";

const SYNCED: SyncState = {
  running: false,
  progress: null,
  month_progress: null,
  sources: {
    chess_com: { status: "ok", error: null, last_success_at: NOW_SECONDS },
    lichess: { status: "ok", error: null, last_success_at: NOW_SECONDS },
  },
  last_synced_at: NOW_SECONDS,
  runs: 1,
  cached_games: 10,
  result: null,
};

/** Let the adapters' answers that are already due reach the User. */
const settle = () => vi.advanceTimersByTimeAsync(0);

describe("the User", () => {
  let storage: MemoryStorage;
  let sessionStorage: MemoryStorage;
  let signIn: MemorySignIn;
  let lichess: MemoryLichessBackend;
  let backend: MemoryBackend;
  /** The token each LichessBackend was made for, and each Backend's account. */
  let lichessTokens: string[];
  let accounts: { lichessToken: string; chessComUsername: string }[];
  let user: User;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW_SECONDS * 1000);
    storage = createMemoryStorage();
    sessionStorage = createMemoryStorage();
    signIn = createMemorySignIn();
    lichess = createMemoryLichessBackend();
    backend = createMemoryBackend();
    backend.on("readSyncState").answer(SYNCED);
    lichessTokens = [];
    accounts = [];
  });

  afterEach(() => {
    user?.signOut();
    vi.useRealTimers();
  });

  function open() {
    user = createUser({
      storage,
      sessionStorage,
      signIn,
      lichessBackend: (lichessToken) => {
        lichessTokens.push(lichessToken);
        return lichess;
      },
      backend: (account) => {
        accounts.push(account);
        return backend;
      },
    });
    return user;
  }

  const state = () => user.getSnapshot();

  function expectState<S extends UserState["status"]>(status: S) {
    const current = state();
    expect(current.status).toBe(status);
    if (current.status !== status) throw new Error(`Not ${status}`);
    return current as Extract<UserState, { status: S }>;
  }

  describe("at startup", () => {
    it("is signed out with nothing stored, and gives no reason", () => {
      open();

      expect(state()).toEqual({
        status: "signedOut",
        reason: null,
        signingIn: false,
      });
      expect(lichess.count("me")).toBe(0);
    });

    it("restores a stored token and Chess.com username: checking, then linked", async () => {
      storage = createMemoryStorage({
        lichess_token: "tok",
        chess_com_username: "alice64",
      });
      lichess.on("me").answer(ALICE);

      open();
      expect(state()).toMatchObject({ status: "checking", error: null });

      await settle();
      const linked = expectState("linked");
      expect(linked.lichessUser).toEqual(ALICE);
      expect(linked.chessComUsername).toBe("alice64");
      expect(lichessTokens).toEqual(["tok"]);
      expect(accounts).toEqual([
        { lichessToken: "tok", chessComUsername: "alice64" },
      ]);
      expect(linked.syncClient.getSnapshot().status).toEqual(SYNCED);
    });

    it("restores a stored token alone: checking, then signed in", async () => {
      storage = createMemoryStorage({ lichess_token: "tok" });
      lichess.on("me").answer(ALICE);

      open();
      await settle();

      expect(expectState("signedIn")).toMatchObject({
        lichessUser: ALICE,
        linking: false,
        linkError: null,
      });
      expect(accounts).toEqual([]);
    });
  });

  describe("when Lichess can't confirm the token", () => {
    beforeEach(() => {
      storage = createMemoryStorage({
        lichess_token: "tok",
        chess_com_username: "alice64",
      });
    });

    it.each([
      ["rate-limited (429)", "Lichess rate limit reached"],
      ["unreachable (502)", "Could not read your Lichess account"],
    ])(
      "keeps the token when Lichess is %s, and confirms it on retry",
      async (_why, message) => {
        lichess.on("me").fail(message);
        open();
        await settle();

        const checking = expectState("checking");
        expect(checking.error).toBe(message);
        expect(storage.entries()).toMatchObject({ lichess_token: "tok" });

        lichess.on("me").answer(ALICE);
        checking.retry();
        expect(state()).toMatchObject({ status: "checking", error: null });
        await settle();

        expect(expectState("linked").lichessUser).toEqual(ALICE);
        expect(lichess.count("me")).toBe(2);
      },
    );

    it("signs out with a reason when Lichess refuses the token (401)", async () => {
      lichess.on("me").fail(new TokenRefused("Invalid Lichess token"));
      open();
      await settle();

      expect(state()).toEqual({
        status: "signedOut",
        reason: REFUSED,
        signingIn: false,
      });
      expect(storage.entries()).toEqual({ chess_com_username: "alice64" });
    });

    it("signs out with the server's reason when it won't let the account in (403)", async () => {
      lichess.on("me").fail(new AccountNotAllowed("This app is private."));
      open();
      await settle();

      expect(state()).toEqual({
        status: "signedOut",
        reason: "This app is private.",
        signingIn: false,
      });
      expect(storage.entries()).toEqual({ chess_com_username: "alice64" });
    });
  });

  describe("while linked", () => {
    beforeEach(() => {
      storage = createMemoryStorage({
        lichess_token: "tok",
        chess_com_username: "alice64",
      });
      lichess.on("me").answer(ALICE);
    });

    it("signs out with a reason, and stops the Sync client, when a Backend call is refused", async () => {
      open();
      await settle();
      const { backend: linkedBackend, syncClient } = expectState("linked");

      backend
        .on("loadRecallView")
        .fail(new TokenRefused("Invalid Lichess token"));
      const refused = linkedBackend.loadRecallView({
        timeClasses: [],
        dateRange: "all",
        ratedOnly: false,
        studies: [],
      });

      await expect(refused).rejects.toBeInstanceOf(TokenRefused);
      expect(state()).toEqual({
        status: "signedOut",
        reason: REFUSED,
        signingIn: false,
      });
      expect(storage.entries()).toEqual({ chess_com_username: "alice64" });
      // A disposed Sync client starts no Sync
      await syncClient.startSync();
      expect(backend.count("startSync")).toBe(0);
    });

    it("keeps the token when a Backend call fails for another reason", async () => {
      open();
      await settle();
      const { backend: linkedBackend } = expectState("linked");

      backend.on("startSync").fail("Sync failed");

      await expect(linkedBackend.startSync()).rejects.toThrow("Sync failed");
      expect(state().status).toBe("linked");
      expect(storage.entries()).toMatchObject({ lichess_token: "tok" });
    });

    it("signs out with a reason when a Lichess call is refused", async () => {
      open();
      await settle();
      const { lichessBackend } = expectState("linked");

      lichess
        .on("notRepertoire")
        .fail(new TokenRefused("Invalid Lichess token"));

      await expect(lichessBackend.notRepertoire()).rejects.toBeInstanceOf(
        TokenRefused,
      );
      expect(state()).toMatchObject({ status: "signedOut", reason: REFUSED });
    });

    it("signs out without a reason, and stops the Sync client, on a plain sign-out", async () => {
      open();
      await settle();
      const { syncClient } = expectState("linked");

      user.signOut();

      expect(state()).toEqual({
        status: "signedOut",
        reason: null,
        signingIn: false,
      });
      expect(storage.entries()).toEqual({ chess_com_username: "alice64" });
      await syncClient.startSync();
      expect(backend.count("startSync")).toBe(0);
    });
  });

  describe("signing in", () => {
    it("starts at Lichess's page, keeping the state to check the callback against", async () => {
      signIn.on("start").answer({
        kind: "redirect",
        authUrl: "https://lichess.org/oauth?x=1",
        state: "st",
      });
      signIn.on("redirect").answer(undefined);
      open();

      await user.startSignIn();

      expect(signIn.calls("redirect")).toEqual([
        ["https://lichess.org/oauth?x=1"],
      ]);
      expect(sessionStorage.entries()).toEqual({ lichess_oauth_state: "st" });
      // The browser is leaving for Lichess
      expect(state()).toMatchObject({ status: "signedOut", signingIn: true });
    });

    it("says why a sign-in could not start", async () => {
      signIn.on("start").fail("Could not start the Lichess sign-in");
      open();

      await user.startSignIn();

      expect(state()).toEqual({
        status: "signedOut",
        reason: "Could not start the Lichess sign-in",
        signingIn: false,
      });
      expect(signIn.count("redirect")).toBe(0);
    });

    it("completes on the callback: exchanges the code, stores the token, then checks it", async () => {
      sessionStorage = createMemoryStorage({ lichess_oauth_state: "st" });
      signIn.on("exchange").answer("tok");
      lichess.on("me").answer(ALICE);
      open();

      expect(user.completeSignIn("?code=c%2Bd&state=st")).toBe(true);
      expect(state()).toMatchObject({ status: "signedOut", signingIn: true });
      await settle();

      expect(signIn.calls("exchange")).toEqual([["c+d", "st"]]);
      expect(storage.entries()).toEqual({ lichess_token: "tok" });
      expect(sessionStorage.entries()).toEqual({});
      expect(lichessTokens).toEqual(["tok"]);
      expect(expectState("signedIn").lichessUser).toEqual(ALICE);
    });

    it("refuses a callback whose state this browser didn't start", async () => {
      sessionStorage = createMemoryStorage({ lichess_oauth_state: "st" });
      open();

      expect(user.completeSignIn("?code=c&state=forged")).toBe(true);
      await settle();

      expect(signIn.count("exchange")).toBe(0);
      expect(state()).toEqual({
        status: "signedOut",
        reason:
          "That Lichess sign-in wasn't started here. Connect with Lichess again.",
        signingIn: false,
      });
      expect(storage.entries()).toEqual({});
    });

    it("says why the exchange failed", async () => {
      sessionStorage = createMemoryStorage({ lichess_oauth_state: "st" });
      signIn.on("exchange").fail("Invalid state parameter");
      open();

      user.completeSignIn("?code=c&state=st");
      await settle();

      expect(state()).toEqual({
        status: "signedOut",
        reason: "Invalid state parameter",
        signingIn: false,
      });
      expect(storage.entries()).toEqual({});
    });

    it("takes over from a stored token, whose answer then is ignored", async () => {
      storage = createMemoryStorage({ lichess_token: "old" });
      sessionStorage = createMemoryStorage({ lichess_oauth_state: "st" });
      lichess.on("me").delay(500).answer(ALICE);
      open();

      user.completeSignIn("?code=c&state=forged");
      await vi.advanceTimersByTimeAsync(500);

      expect(state()).toMatchObject({
        status: "signedOut",
        reason:
          "That Lichess sign-in wasn't started here. Connect with Lichess again.",
      });
      expect(storage.entries()).toEqual({});
    });

    it("stays signed out when the User signs out during the exchange", async () => {
      sessionStorage = createMemoryStorage({ lichess_oauth_state: "st" });
      signIn.on("exchange").delay(500).answer("tok");
      open();

      user.completeSignIn("?code=c&state=st");
      user.signOut();
      await vi.advanceTimersByTimeAsync(500);

      expect(state()).toEqual({
        status: "signedOut",
        reason: null,
        signingIn: false,
      });
      expect(storage.entries()).toEqual({});
      expect(lichess.count("me")).toBe(0);
    });

    it("has nothing to complete without a callback in the URL", async () => {
      storage = createMemoryStorage({ lichess_token: "tok" });
      lichess.on("me").answer(ALICE);
      open();

      expect(user.completeSignIn("")).toBe(false);
      expect(user.completeSignIn("?tab=openings")).toBe(false);
      await settle();

      expect(expectState("signedIn").lichessUser).toEqual(ALICE);
    });

    it("signs in at once with an adapter that needs no redirect", async () => {
      signIn.on("start").answer({ kind: "signedIn", lichessToken: "tok" });
      lichess.on("me").answer(ALICE);
      open();

      await user.startSignIn();
      expect(state().status).toBe("checking");
      await settle();

      expect(storage.entries()).toEqual({ lichess_token: "tok" });
      expect(expectState("signedIn").lichessUser).toEqual(ALICE);
    });
  });

  describe("linking Chess.com", () => {
    beforeEach(() => {
      storage = createMemoryStorage({ lichess_token: "tok" });
      lichess.on("me").answer(ALICE);
    });

    it("links a username Chess.com has, and starts the Sync client", async () => {
      open();
      await settle();
      lichess
        .on("validateChessCom")
        .delay(100)
        .answer({ username: "alice64", valid: true });

      const linking = user.linkChessCom("alice64");
      expect(expectState("signedIn").linking).toBe(true);
      await vi.advanceTimersByTimeAsync(100);
      await linking;

      const linked = expectState("linked");
      expect(linked.chessComUsername).toBe("alice64");
      expect(storage.entries()).toEqual({
        lichess_token: "tok",
        chess_com_username: "alice64",
      });
      expect(accounts).toEqual([
        { lichessToken: "tok", chessComUsername: "alice64" },
      ]);
      expect(backend.count("readSyncState")).toBe(1);
    });

    it("says why a username failed the check, and keeps nothing", async () => {
      open();
      await settle();
      lichess
        .on("validateChessCom")
        .fail("Could not verify 'nobody' on Chess.com");

      await user.linkChessCom("nobody");

      expect(expectState("signedIn")).toMatchObject({
        linking: false,
        linkError: "Could not verify 'nobody' on Chess.com",
      });
      expect(storage.entries()).toEqual({ lichess_token: "tok" });
    });

    it("clears the last failure when linking again", async () => {
      open();
      await settle();
      lichess.on("validateChessCom").fail("Not found");
      await user.linkChessCom("nobody");

      lichess.on("validateChessCom").delay(100).answer({
        username: "alice64",
        valid: true,
      });
      void user.linkChessCom("alice64");

      expect(expectState("signedIn")).toMatchObject({
        linking: true,
        linkError: null,
      });
    });

    it("unlinks: forgets the username and stops the Sync client", async () => {
      storage.setItem("chess_com_username", "alice64");
      open();
      await settle();
      const { syncClient } = expectState("linked");

      user.unlinkChessCom();

      expect(expectState("signedIn")).toMatchObject({
        lichessUser: ALICE,
        linking: false,
        linkError: null,
      });
      expect(storage.entries()).toEqual({ lichess_token: "tok" });
      await syncClient.startSync();
      expect(backend.count("startSync")).toBe(0);
    });
  });

  describe("an answer for an old token", () => {
    it("is ignored once the User signed out and in again", async () => {
      storage = createMemoryStorage({ lichess_token: "old" });
      lichess.on("me").delay(500).answer(ALICE);
      open();

      user.signOut();
      signIn.on("start").answer({ kind: "signedIn", lichessToken: "new" });
      lichess.on("me").answer(BOB);
      await user.startSignIn();
      await settle();
      expect(expectState("signedIn").lichessUser).toEqual(BOB);

      await vi.advanceTimersByTimeAsync(500);
      expect(expectState("signedIn").lichessUser).toEqual(BOB);
    });

    it("does not sign out the new token when the old one is refused", async () => {
      storage = createMemoryStorage({ lichess_token: "old" });
      lichess
        .on("me")
        .delay(500)
        .fail(new TokenRefused("Invalid Lichess token"));
      open();

      user.signOut();
      signIn.on("start").answer({ kind: "signedIn", lichessToken: "new" });
      lichess.on("me").answer(BOB);
      await user.startSignIn();
      await settle();
      await vi.advanceTimersByTimeAsync(500);

      expect(expectState("signedIn").lichessUser).toEqual(BOB);
      expect(storage.entries()).toEqual({ lichess_token: "new" });
    });
  });
});
