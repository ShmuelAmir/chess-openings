// The frontend backend seam: the `Backend` both adapters implement, and the
// API's JSON as it is today, field names included. Nothing checks a response
// at runtime, so a change to the API's shape updates these types and the API
// contract test in the same PR (coding standard 4).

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

export type SyncState = {
  running: boolean;
  progress: string | null;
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

/**
 * The backend calls for one account. Each rejects with an Error whose message
 * is fit to show the user.
 */
export type Backend = {
  readSyncState: () => Promise<SyncState>;
  startSync: () => Promise<SyncState>;
  loadRecallView: (filters: GameFilters) => Promise<RecallView>;
  /** A Practice session's queue. */
  loadPracticeQueue: (filters: GameFilters) => Promise<RecallGap[]>;
  recordDrillAttempt: (attempt: DrillAttempt) => Promise<DrillAttemptRecorded>;
};

export type BackendCall = keyof Backend;
