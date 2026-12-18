// The frontend's two seams to the backend server, `LichessBackend` and
// `Backend`, which an HTTP and a memory adapter each implement, and every API
// type the frontend reads: the API's JSON as it is today, field names
// included. Nothing checks a response at runtime, so a change to the API's
// shape updates these types and the API contract test in the same PR
// (coding standard 4).

/** Chess.com has only these. */
export type TimeClass = "bullet" | "blitz" | "rapid" | "daily";

export type Color = "white" | "black";

/** Seconds since the epoch. */
export type UnixTime = number;

/**
 * The FEN without the halfmove and fullmove counters, so the same position
 * reached at any move is one key.
 */
export type PositionKey = string;

export type DateRange = "month" | "3months" | "year" | "all";

/** The Recall view's Game Filters. */
export type GameFilters = {
  timeClasses: TimeClass[];
  dateRange: DateRange;
  ratedOnly: boolean;
  studies: string[];
};

export type SyncSourceStatus = {
  status: "never" | "ok" | "failed";
  error: string | null;
  last_success_at: UnixTime | null;
};

export type SyncResult = {
  games_changed: boolean;
  repertoire_changed: boolean;
  new_games: number;
  new_gaps: number;
  closed_gaps: number;
  reopened_gaps: number;
};

export type SyncMonthProgress = {
  /** "YYYY-MM". */
  month: string;
  /** The month's place among the months this Sync fetches, from 1. */
  number: number;
  /** How many months this Sync fetches. */
  total: number;
};

export type SyncState = {
  running: boolean;
  /** "Fetching games… 2023-04 (14/36)", "Syncing studies…", or "Waiting for another Sync…"; null when not running. For display only: read the month from `month_progress`. */
  progress: string | null;
  /** The Chess.com month being fetched; null at any other step and when not running. */
  month_progress: SyncMonthProgress | null;
  sources: { chess_com: SyncSourceStatus; lichess: SyncSourceStatus };
  /** The older source's last success; null if either never synced. */
  last_synced_at: UnixTime | null;
  runs: number;
  cached_games: number;
  /** null until a Sync has run for the account in this server process. */
  result: SyncResult | null;
};

export type WrongMove = {
  san: string;
  count: number;
};

export type GapGame = {
  url: string;
  date: UnixTime;
  time_class: TimeClass;
  move_played: string;
  /** The user's; "" when unknown. */
  result: "win" | "loss" | "draw" | "";
};

export type GapStudy = {
  id: string;
  name: string;
  /** Opens the Study at the gap's position. */
  url: string;
};

export type DrillTurn = {
  /** Half-moves played before it. */
  ply: number;
  position_key: PositionKey;
  book_moves: string[];
};

export type RecallGapStatus = { progress: number; games_to_close: number } & (
  | { status: "open"; closed_at: null }
  | { status: "closed"; closed_at: UnixTime }
);

export type RecallGapFields = {
  position_key: PositionKey;
  color: Color;
  /** SAN moves to the position in the most recent occurrence. */
  path: string[];
  wrong_moves: WrongMove[];
  book_moves: string[];
  studies: GapStudy[];
  occurrences: number;
  last_seen: UnixTime;
  /** Most recent first. */
  games: GapGame[];
  drill_turns: DrillTurn[];
};

export type RecallGap = RecallGapStatus & RecallGapFields;

export type TrendMonth = {
  /** "YYYY-MM", in UTC. */
  month: string;
  games: number;
  miss_rate: number | null;
  /** The 2nd move first, the last counting every later move too. */
  miss_depths: number[];
  median_miss_depth: number | null;
};

export type RecallTotals = {
  analysed: number;
  opponent_left_book: number;
  book_completed: number;
  miss_rate: number | null;
  /** The last 12 months, oldest first, under every Game Filter but the date range. */
  trend: TrendMonth[];
  open_gaps: number;
  closed_in_range: number;
};

export type Study = {
  id: string;
  name: string;
  opening_name: string;
  color: Color;
  /** Under every Game Filter but the Study filter. */
  gaps: number;
};

export type RecallView = {
  studies: Study[];
  gaps: RecallGap[];
  totals: RecallTotals;
};

export type DrillAttempt = {
  gap_position_key: PositionKey;
  passed: boolean;
  first_miss_position_key: PositionKey | null;
};

export type DrillAttemptRecorded = {
  recorded: true;
};

export type ColorFilter = Color | "both";

/**
 * The Opening Distribution's Game Filters. The months bound the range; the
 * timestamps, when set, narrow it to exact moments.
 */
export type OpeningDistributionFilters = {
  fromYear: number;
  fromMonth: number;
  toYear: number;
  toMonth: number;
  fromTimestamp: UnixTime | null;
  toTimestamp: UnixTime | null;
  timeClasses: TimeClass[];
  colorFilter: ColorFilter;
  ratedOnly: boolean;
};

export type OpeningDistributionRow = {
  opening: string;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  /** Wins as a percentage of won, drawn and lost games, to 0.1; 0 with none */
  win_rate: number;
};

export type OpeningCategory = {
  category: string;
  count: number;
};

/** Each name in `top_opening_names` is a key holding that month's game count. */
export type OpeningTrendMonth = {
  /** "YYYY-MM", in UTC. */
  month: string;
  [opening: string]: string | number;
};

export type OpeningDistribution = {
  total_games: number;
  unique_openings: number;
  /** Most played first. */
  top_openings: OpeningDistributionRow[];
  categories: OpeningCategory[];
  trends: OpeningTrendMonth[];
  top_opening_names: string[];
};

/**
 * The backend calls for one account: a Lichess token and a Chess.com
 * username. Each rejects with an Error whose message is fit to show the user,
 * a `TokenRefused` when Lichess refused the token.
 */
export type Backend = {
  readSyncState: () => Promise<SyncState>;
  startSync: () => Promise<SyncState>;
  loadRecallView: (filters: GameFilters) => Promise<RecallView>;
  /** A Practice session's queue. */
  loadPracticeQueue: (filters: GameFilters) => Promise<RecallGap[]>;
  recordDrillAttempt: (attempt: DrillAttempt) => Promise<DrillAttemptRecorded>;
  loadOpeningDistribution: (
    filters: OpeningDistributionFilters,
  ) => Promise<OpeningDistribution>;
};

export type BackendCall = keyof Backend;

/** Only the fields the app reads; Lichess sends more. */
export type LichessUser = {
  id: string;
  username: string;
};

/** A Lichess Study the user owns, as the Settings page lists it. */
export type OwnedStudy = {
  id: string;
  name: string;
  /** As the Recall view shows it. */
  opening_name: string;
  /** Marked "not repertoire". */
  excluded: boolean;
};

/** The not-repertoire list, to a GET and a PUT alike. */
export type NotRepertoireView = {
  studies: OwnedStudy[];
};

/** A Chess.com username the server found on Chess.com. */
export type ChessComAccount = {
  username: string;
  valid: true;
};

/** Where the Lichess sign-in starts, and the state its callback must echo. */
export type LichessAuthStart = {
  auth_url: string;
  state: string;
};

/** Only the field the app reads; Lichess sends more. */
export type LichessToken = {
  access_token: string;
};

/**
 * The calls that need only the Lichess token. Each rejects with an Error whose
 * message is fit to show the user, a `TokenRefused` when Lichess refused the
 * token, an `AccountNotAllowed` when the server won't let its account in.
 */
export type LichessBackend = {
  me: () => Promise<LichessUser>;
  /** Every Study the user owns, each marked whether it is "not repertoire". */
  notRepertoire: () => Promise<OwnedStudy[]>;
  /** Marks exactly these Studies "not repertoire"; answers the new list. */
  setNotRepertoire: (excluded: string[]) => Promise<OwnedStudy[]>;
  /** Resolves only if Chess.com has the account. */
  validateChessCom: (username: string) => Promise<ChessComAccount>;
};

export type LichessBackendCall = keyof LichessBackend;

/**
 * How a sign-in goes on: in the browser at Lichess's page, which comes back
 * with a code and the `state`, or signed in at once (the sample account).
 */
export type SignInStart =
  | { kind: "redirect"; authUrl: string; state: string }
  | { kind: "signedIn"; lichessToken: string };

/**
 * The Lichess sign-in (OAuth). Each call rejects with an Error whose message
 * is fit to show the user.
 */
export type SignIn = {
  start: () => Promise<SignInStart>;
  /** The callback's `code` and `state` for a Lichess token. */
  exchange: (code: string, state: string) => Promise<string>;
  /** Sends the browser to `url`, leaving the app. */
  redirect: (url: string) => Promise<void>;
};

export type SignInCall = keyof SignIn;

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

/** Lichess refused the token: it has expired or been revoked. */
export class TokenRefused extends Error {
  override name = "TokenRefused";
}

/**
 * The token is good, but the server lets only some Lichess accounts in
 * (`ALLOWED_LICHESS_USERS`), and not this one. The message says so.
 */
export class AccountNotAllowed extends Error {
  override name = "AccountNotAllowed";
}
