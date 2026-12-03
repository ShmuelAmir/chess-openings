// Type-only checks of the frontend's backend seams, run by `tsc`
// (`make lint`), never by Vitest. Each `@ts-expect-error` line must stay a
// type error: if one starts compiling, the seam has stopped catching that
// mistake.
import type {
  Backend,
  BackendCall,
  LichessBackend,
  LichessBackendCall,
  OwnedStudy,
  SignIn,
  SignInCall,
  RecallView,
  SyncState,
} from "./backend";
import {
  TokenRefused,
  type BACKEND_CALLS,
  type LICHESS_BACKEND_CALLS,
  type SIGN_IN_CALLS,
} from "./backend";
import {
  createHttpBackend,
  createHttpLichessBackend,
  createHttpSignIn,
} from "./httpBackend";
import {
  createMemoryBackend,
  createMemoryLichessBackend,
  createMemorySignIn,
} from "./memoryAdapter";

declare const syncState: SyncState;
declare const recallView: RecallView;
declare const studies: OwnedStudy[];

// Both adapters of each seam implement the whole contract
const http: Backend = createHttpBackend({
  lichessToken: "token",
  chessComUsername: "user",
});
const memory: Backend = createMemoryBackend();
const httpLichess: LichessBackend = createHttpLichessBackend({
  lichessToken: "token",
});
const memoryLichess: LichessBackend = createMemoryLichessBackend();
const httpSignIn: SignIn = createHttpSignIn();
const memorySignIn: SignIn = createMemorySignIn();

// Each memory adapter is given every call of its seam
declare const someBackendCall: BackendCall;
declare const someLichessCall: LichessBackendCall;
const listed: (typeof BACKEND_CALLS)[number] = someBackendCall;
const listedLichess: (typeof LICHESS_BACKEND_CALLS)[number] = someLichessCall;
declare const someSignInCall: SignInCall;
const listedSignIn: (typeof SIGN_IN_CALLS)[number] = someSignInCall;

const backend = createMemoryBackend();
const lichess = createMemoryLichessBackend();

// Only real call names can be scripted, counted or inspected
// @ts-expect-error not a call of the Backend
backend.on("misspelled");
// @ts-expect-error not a call of the Backend
backend.count("readSyncStat");
// @ts-expect-error not a call of the Backend
backend.calls("loadRecalView");
// @ts-expect-error not a call of the LichessBackend
lichess.on("notRepertoir");
// @ts-expect-error a Backend call, not a LichessBackend one
lichess.count("readSyncState");
// @ts-expect-error a LichessBackend call, not a Backend one
backend.on("notRepertoire");

// An answer must have the call's result shape
backend.on("readSyncState").answer(syncState);
// @ts-expect-error a Recall view is not a Sync state
backend.on("readSyncState").answer(recallView);
// @ts-expect-error the practice queue is a list of Recall Gaps
backend.on("loadPracticeQueue").answer(recallView);
lichess.on("notRepertoire").answer(studies);
// @ts-expect-error the not-repertoire list is a list of owned Studies
lichess.on("notRepertoire").answer(recallView);

// A reply gets the call's arguments and must return its result shape
backend.on("loadRecallView").reply((filters) => {
  const ratedOnly: boolean = filters.ratedOnly;
  return { ...recallView, studies: ratedOnly ? recallView.studies : [] };
});
// @ts-expect-error a reply must return the call's result
backend.on("startSync").reply(() => recallView);
backend.on("startSync").delay(10).fail("Sync failed").answer(syncState);
lichess.on("setNotRepertoire").reply((excluded) =>
  studies.map((study) => ({
    ...study,
    excluded: excluded.includes(study.id),
  })),
);

// A failure is a message or an Error, such as a refused token
lichess.on("me").fail(new TokenRefused("Invalid Lichess token"));
// @ts-expect-error a failure is a message or an Error
lichess.on("me").fail(401);

// Recorded arguments are typed per call
const passed = backend
  .calls("recordDrillAttempt")
  .map(([attempt]): boolean => attempt.passed);
// @ts-expect-error readSyncState takes no arguments
const none = backend.calls("readSyncState").map(([arg]) => arg);
const usernames = lichess
  .calls("validateChessCom")
  .map(([username]): string => username);

export {
  http,
  memory,
  httpLichess,
  memoryLichess,
  httpSignIn,
  memorySignIn,
  listed,
  listedLichess,
  listedSignIn,
  passed,
  none,
  usernames,
};
