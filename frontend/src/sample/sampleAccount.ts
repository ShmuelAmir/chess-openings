import { Chess } from "chess.js";
import { AccountNotAllowed } from "../backend/backend";
import type {
  Backend,
  Color,
  DateRange,
  GameFilters,
  GapGame,
  LichessBackend,
  LichessUser,
  OpeningDistribution,
  OpeningDistributionFilters,
  OwnedStudy,
  PositionKey,
  RecallGap,
  RecallGapFields,
  RecallGapStatus,
  RecallView,
  Study,
  SyncSourceStatus,
  SyncState,
  TimeClass,
  TrendMonth,
  UnixTime,
} from "../backend/backend";
import {
  createMemoryBackend,
  createMemoryLichessBackend,
  createMemorySignIn,
} from "../backend/memoryAdapter";
import { createMemoryStorage } from "../user/storage";
import type { UserDeps } from "../user/user";

/*
 * The sample account: made-up Studies, Recall Gaps and a year of games,
 * answered by the memory adapters of both seams so the real frontend runs
 * without a Lichess sign-in or a backend server (`npm run dev:sample`). It
 * follows the backend's rules where a page can see them (the Game Filters,
 * ranking, the monthly trend, the practice queue, the Opening Distribution,
 * the not-repertoire list) without being the backend: Open / Closed and when
 * a gap is Due are fixed here, not worked out, and marking a Study not
 * repertoire leaves the Recall page as it was.
 *
 * Only `main.tsx` imports it, and only in the sample mode, so it never
 * reaches the production bundle. Importing its types elsewhere is fine:
 * `import type` is dropped from the build.
 */

export type SampleAccount = {
  lichessUser: LichessUser;
  chessComUsername: string;
  lichessBackend: LichessBackend;
  backend: Backend;
  /** What the User is built from in the sample mode: signed in and linked from the start. */
  userDeps: UserDeps;
};

/**
 * The states a screen can be shown in, picked with `?sample=<name>` on any
 * sample-mode URL (read once, when the page loads). Without one, the account
 * is signed in, linked and synced, with Due gaps.
 */
export const SAMPLE_STATES = [
  /** The setup page's first step: no Lichess token. */
  "signed-out",
  /**
   * The setup page's first step, with the reason: the server lets only some
   * Lichess accounts in, and not this one. Signing in again is refused again.
   */
  "not-allowed",
  /** The setup page's second step: signed in, no Chess.com account linked. */
  "unlinked",
  /** The setup page's third step: linked, the first Sync running and never ending. */
  "first-sync",
  /** The user owns no Lichess Study. */
  "empty-repertoire",
  /** Every Study the user owns is marked not repertoire. */
  "all-not-repertoire",
  /** Studies, games and no Recall Gaps. */
  "no-gaps",
  /** Recall Gaps, none of them Due. */
  "nothing-due",
  /** Chess.com's last Sync failed for some months; Lichess's went through. */
  "partial-sync",
  /** The last Sync failed for both sources. */
  "sync-failed",
  /**
   * The next Sync (Sync now) brings 3 new games and a new gap: the "Since last
   * Sync" banner and the New row tag.
   */
  "since-sync",
  /**
   * Analysed games from last month only: the Progress panel's trend has one
   * month with a Miss Rate, so it shows a single point and no line.
   */
  "one-month",
] as const;

export type SampleState = (typeof SAMPLE_STATES)[number];

/** The state named by a URL search string's `sample` parameter, or null. */
export function sampleStateFrom(search: string): SampleState | null {
  const name = new URLSearchParams(search).get("sample");
  return SAMPLE_STATES.find((state) => state === name) ?? null;
}

/** Stands in for a Lichess token: the sample adapters never read it. */
const SAMPLE_TOKEN = "sample";

const DAY = 24 * 60 * 60;
// The backend's date range presets, in days back from now
const DATE_RANGE_DAYS: Record<DateRange, number | null> = {
  month: 30,
  "3months": 90,
  year: 365,
  all: null,
};
// The backend's rules for the totals and the trend
const GAMES_TO_CLOSE = 2;
const MIN_TREND_GAMES = 5;
const MIN_MEDIAN_MISSES = 3;
const FIRST_MISS_DEPTH = 2;
const LAST_MISS_DEPTH = 10;
const TREND_MONTHS = 12;

/** The item at `index`, which the made-up data is built to have. */
function itemAt<T>(items: readonly T[], index: number): T {
  const item = items[index];
  if (item === undefined) throw new Error(`No item at ${index}`);
  return item;
}
const TIME_CLASSES: TimeClass[] = [
  "blitz",
  "rapid",
  "blitz",
  "bullet",
  "rapid",
  "daily",
];
// How far back the sample games go: the trend's 12 months and a little more
const HISTORY_DAYS = 395;
// The latest move a sample miss comes on; the trend counts all from the 10th as one
const LATEST_MISS_DEPTH = 14;

const STUDIES: Omit<Study, "gaps">[] = [
  {
    id: "sItalian",
    name: "Italian Game - Giuoco Piano",
    opening_name: "Italian Game Giuoco Piano",
    color: "white",
  },
  {
    id: "sLondon",
    name: "London System",
    opening_name: "London System",
    color: "white",
  },
  {
    id: "sCaroKann",
    name: "Caro-Kann Defense",
    opening_name: "Caro Kann Defense",
    color: "black",
  },
  {
    id: "sNajdorf",
    name: "Sicilian Defense - Najdorf",
    opening_name: "Sicilian Defense Najdorf",
    color: "black",
  },
];

/** The Lichess studies the sample user owns: the four Studies, and two scratch ones. */
const OWNED_STUDIES: Omit<OwnedStudy, "excluded">[] = [
  ...STUDIES.map(({ id, name, opening_name }) => ({ id, name, opening_name })),
  { id: "sTraps", name: "Blitz traps to try", opening_name: "Blitz traps" },
  { id: "sEndgames", name: "Rook endgames", opening_name: "Rook endgames" },
];

/** The openings Chess.com names for the games of each Study's line. */
const STUDY_OPENINGS: Record<string, string[]> = {
  sItalian: [
    "Italian Game Giuoco Piano",
    "Italian Game Two Knights Defense",
    "Italian Game",
  ],
  sLondon: ["London System", "Queen's Pawn Opening London System"],
  sCaroKann: [
    "Caro-Kann Defense Advance Variation",
    "Caro-Kann Defense Classical Variation",
  ],
  sNajdorf: ["Sicilian Defense Najdorf Variation", "Sicilian Defense Open"],
};

/*
 * The Recall Gaps. `line` reaches the gap's position, `bookMoves` are its
 * Book moves, `wrong` the moves played instead, one per occurrence, and
 * `seen` how many days ago each occurrence was. A closed gap
 * closed `closedDaysAgo`; `due` says whether a practice session drills it.
 */
type GapSpec = {
  studies: string[];
  line: string;
  bookMoves: string[];
  wrong: string[];
  seen: number[];
  due: boolean;
} & (
  | { status?: undefined; progress?: number }
  | { status: "closed"; closedDaysAgo: number }
);

const GAPS: GapSpec[] = [
  {
    studies: ["sItalian"],
    line: "e4 e5 Nf3 Nc6 Bc4 Bc5",
    bookMoves: ["c3", "d3"],
    wrong: ["O-O", "O-O", "Nc3", "O-O", "O-O", "Nc3"],
    seen: [2, 9, 15, 40, 120, 210],
    due: true,
  },
  {
    studies: ["sNajdorf"],
    line: "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3",
    bookMoves: ["a6"],
    wrong: ["e6", "Nc6", "e6", "g6", "e6"],
    seen: [1, 6, 22, 70, 150],
    due: true,
  },
  {
    studies: ["sCaroKann"],
    line: "e4 c6 d4 d5 e5",
    bookMoves: ["Bf5"],
    wrong: ["c5", "c5", "e6", "c5"],
    seen: [4, 12, 33, 95],
    due: false,
  },
  {
    studies: ["sLondon"],
    line: "d4 d5 Bf4 Nf6 e3 c5",
    bookMoves: ["c3"],
    wrong: ["Nf3", "dxc5", "Nf3", "Nf3"],
    seen: [3, 18, 50, 180],
    due: true,
  },
  {
    studies: ["sNajdorf"],
    line: "e4 c5 Nf3 d6 d4",
    bookMoves: ["cxd4"],
    wrong: ["Nf6", "Nf6", "e5"],
    seen: [8, 27, 200],
    due: true,
  },
  {
    studies: ["sItalian"],
    line: "e4 e5 Nf3 Nc6 Bc4 Nf6",
    bookMoves: ["d3"],
    wrong: ["Ng5", "Nc3", "Ng5"],
    seen: [55, 130, 240],
    status: "closed",
    closedDaysAgo: 20,
    due: false,
  },
  {
    studies: ["sCaroKann"],
    line: "e4 c6 d4 d5 Nc3 dxe4 Nxe4",
    bookMoves: ["Bf5"],
    wrong: ["Nf6", "Nd7"],
    seen: [10, 60],
    progress: 1,
    due: false,
  },
  {
    studies: ["sLondon"],
    line: "d4 d5 Bf4 Nf6 e3 e6",
    bookMoves: ["Nf3"],
    wrong: ["Bd3", "c4"],
    seen: [75, 160],
    status: "closed",
    closedDaysAgo: 45,
    due: false,
  },
  {
    studies: ["sNajdorf"],
    line: "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5",
    bookMoves: ["e6"],
    wrong: ["Nbd7", "e5"],
    seen: [100, 190],
    status: "closed",
    closedDaysAgo: 80,
    due: false,
  },
  {
    studies: ["sCaroKann"],
    line: "e4 c6 d4 d5 exd5",
    bookMoves: ["cxd5"],
    wrong: ["Qxd5"],
    seen: [14],
    due: true,
  },
];

/** An occurrence of a gap: a game as the recall view lists it, and whether it was rated. */
type Occurrence = GapGame & { rated: boolean };

/**
 * A Recall Gap as the backend would hold it: every occurrence, and whether it
 * is Due, but nothing worked out under the Game Filters yet.
 */
type SampleGap = RecallGapStatus &
  Omit<
    RecallGapFields,
    "wrong_moves" | "occurrences" | "last_seen" | "games"
  > & {
    allGames: Occurrence[];
    due: boolean;
  };

/** How an analysed game left the book, and on which move if it was a miss. */
type Outcome =
  | { outcome: "miss"; depth: number }
  | {
      outcome: "in_book" | "opponent_left_book" | "book_completed";
      depth: null;
    };

/** An analysed game, with the Study its Deviation is in. */
type AnalysedGame = {
  date: number;
  time_class: TimeClass;
  rated: boolean;
  study: string;
} & Outcome;

type Miss = AnalysedGame & { outcome: "miss" };

/** A seeded random number generator, so the sample data is the same every time. */
function seededRandom(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const positionKey = (chess: Chess): PositionKey =>
  chess.fen().split(" ").slice(0, 4).join(" ");

/** "YYYY-MM", in UTC. */
const isoMonth = (date: Date) => date.toISOString().slice(0, 7);

const monthOf = (timestamp: UnixTime) => isoMonth(new Date(timestamp * 1000));

function monthBefore(now: UnixTime, back: number) {
  const date = new Date(now * 1000);
  return isoMonth(
    new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - back, 1)),
  );
}

const RESULTS: GapGame["result"][] = ["loss", "win", "loss", "draw"];

const studyUrl = (id: string) => `https://lichess.org/study/${id}`;

/** Every Recall Gap with all its occurrences, as the backend would hold it. */
function buildGaps(now: number): SampleGap[] {
  return GAPS.map((spec, gapIndex) => {
    const path = spec.line.split(" ");
    const color = path.length % 2 === 0 ? "white" : "black";
    const chess = new Chess();
    const drillTurns: SampleGap["drill_turns"] = [];
    path.forEach((san, ply) => {
      if (ply % 2 === path.length % 2) {
        drillTurns.push({
          ply,
          position_key: positionKey(chess),
          book_moves: [san],
        });
      }
      chess.move(san);
    });
    const gapKey = positionKey(chess);
    drillTurns.push({
      ply: path.length,
      position_key: gapKey,
      book_moves: spec.bookMoves,
    });

    const games = spec.seen.map((daysAgo, i): Occurrence => ({
      url: `https://www.chess.com/game/live/${1000 + gapIndex * 20 + i}`,
      date: now - daysAgo * DAY - (gapIndex + 1) * 3600,
      time_class: itemAt(TIME_CLASSES, (gapIndex + i) % TIME_CLASSES.length),
      rated: i % 5 !== 4,
      move_played: itemAt(spec.wrong, i),
      result: itemAt(RESULTS, (gapIndex + i) % RESULTS.length),
    }));

    const status: RecallGapStatus =
      spec.status === "closed"
        ? {
            status: "closed",
            progress: GAMES_TO_CLOSE,
            games_to_close: GAMES_TO_CLOSE,
            closed_at: now - spec.closedDaysAgo * DAY,
          }
        : {
            status: "open",
            progress: spec.progress ?? 0,
            games_to_close: GAMES_TO_CLOSE,
            closed_at: null,
          };
    return {
      position_key: gapKey,
      color,
      path,
      book_moves: spec.bookMoves,
      studies: spec.studies.map((id) => {
        const study = STUDIES.find((s) => s.id === id);
        if (!study) throw new Error(`No sample Study ${id}`);
        return { id, name: study.name, url: studyUrl(id) };
      }),
      ...status,
      drill_turns: drillTurns,
      allGames: games,
      due: spec.due,
    };
  });
}

/*
 * The analysed games: about 30 a month for 13 months, each with the Study its
 * Deviation is in. The Miss Rate falls and the misses come later in the line
 * over the year, so the Progress panel shows progress.
 */
function buildGames(now: number): AnalysedGame[] {
  const random = seededRandom(79);
  const games: AnalysedGame[] = [];
  for (let day = HISTORY_DAYS; day >= 0; day--) {
    const progress = 1 - day / HISTORY_DAYS; // 0 at the start, 1 today
    const perDay = random() < 0.5 ? 1 : 2;
    for (let i = 0; i < perDay; i++) {
      const roll = random();
      const missRate = 0.5 - 0.3 * progress;
      let outcome: Outcome = { outcome: "in_book", depth: null };
      if (roll < missRate) {
        const spread = 2 + Math.floor(random() * 5);
        const depth = Math.round(2 + 4 * progress + spread * (random() - 0.3));
        outcome = {
          outcome: "miss",
          depth: Math.min(Math.max(depth, FIRST_MISS_DEPTH), LATEST_MISS_DEPTH),
        };
      } else if (roll < missRate + 0.25) {
        outcome = { outcome: "opponent_left_book", depth: null };
      } else if (roll < missRate + 0.35) {
        outcome = { outcome: "book_completed", depth: null };
      }
      games.push({
        date: now - day * DAY - Math.floor(random() * DAY * 0.9),
        time_class: itemAt(
          TIME_CLASSES,
          Math.floor(random() * TIME_CLASSES.length),
        ),
        rated: random() < 0.85,
        study: itemAt(STUDIES, Math.floor(random() * STUDIES.length)).id,
        ...outcome,
      });
    }
  }
  return games;
}

/** Whether a game, or a gap's occurrence, is inside every Game Filter but the Study filter. */
function inFilters(
  game: { time_class: TimeClass; rated: boolean; date: number },
  filters: GameFilters,
  since: number | null,
) {
  if (
    filters.timeClasses.length > 0 &&
    !filters.timeClasses.includes(game.time_class)
  )
    return false;
  if (filters.ratedOnly && !game.rated) return false;
  return since === null || game.date >= since;
}

const inStudies = (filters: GameFilters, ids: string[]) =>
  filters.studies.length === 0 ||
  ids.some((id) => filters.studies.includes(id));

/** The month's median Miss Depth: the earlier middle one of an even count. */
function median(depths: number[]) {
  const sorted = [...depths].sort((a, b) => a - b);
  return itemAt(sorted, Math.floor((sorted.length - 1) / 2));
}

function trendMonth(month: string, games: AnalysedGame[]): TrendMonth {
  const depths = games
    .filter((game): game is Miss => game.outcome === "miss")
    .map((game) => game.depth);
  const missDepths = Array.from(
    { length: LAST_MISS_DEPTH - FIRST_MISS_DEPTH + 1 },
    (_, i) =>
      depths.filter(
        (depth) => Math.min(depth, LAST_MISS_DEPTH) === FIRST_MISS_DEPTH + i,
      ).length,
  );
  return {
    month,
    games: games.length,
    miss_rate:
      games.length >= MIN_TREND_GAMES ? depths.length / games.length : null,
    miss_depths: missDepths,
    median_miss_depth:
      depths.length >= MIN_MEDIAN_MISSES ? median(depths) : null,
  };
}

/** A gap as the recall view shows it under the Game Filters, or null if no occurrence is inside them. */
function shownGap(
  { allGames, due, ...gap }: SampleGap,
  filters: GameFilters,
  since: number | null,
): RecallGap | null {
  const games = allGames
    .filter((game) => inFilters(game, filters, since))
    .sort((a, b) => b.date - a.date);
  const [latest] = games;
  if (!latest) return null;
  const counts = new Map<string, number>();
  games.forEach((game) =>
    counts.set(game.move_played, (counts.get(game.move_played) ?? 0) + 1),
  );
  return {
    ...gap,
    wrong_moves: [...counts]
      .map(([san, count]) => ({ san, count }))
      .sort((a, b) => b.count - a.count),
    occurrences: games.length,
    last_seen: latest.date,
    games: games.map(({ rated, ...game }) => game),
  };
}

const byRanking = (a: RecallGap, b: RecallGap) =>
  b.occurrences - a.occurrences || b.last_seen - a.last_seen;

// The backend's first-move families of an opening name, checked in this order
const FIRST_MOVE_FAMILIES: [string, string[]][] = [
  [
    "e4 Openings",
    [
      "sicilian",
      "italian",
      "spanish",
      "ruy lopez",
      "french",
      "caro-kann",
      "scandinavian",
      "alekhine",
      "pirc",
      "modern",
      "king's pawn",
      "scotch",
      "petroff",
      "petrov",
      "vienna",
      "bishop's opening",
      "center game",
      "king's gambit",
      "philidor",
      "two knights",
    ],
  ],
  [
    "d4 Openings",
    [
      "queen's gambit",
      "king's indian",
      "slav",
      "gruenfeld",
      "grunfeld",
      "nimzo",
      "queen's indian",
      "dutch",
      "london",
      "trompowsky",
      "torre",
      "colle",
      "catalan",
      "bogo",
      "benoni",
      "semi-slav",
    ],
  ],
  ["c4 Openings", ["english"]],
  ["Nf3 Openings", ["reti", "réti"]],
];
const TREND_OPENINGS = 5;

function openingCategory(opening: string) {
  const name = opening.toLowerCase();
  const family = FIRST_MOVE_FAMILIES.find(([, keywords]) =>
    keywords.some((keyword) => name.includes(keyword)),
  );
  return family ? family[0] : "Other";
}

/** A game as the Opening Distribution counts it. */
type DistributionGame = Pick<AnalysedGame, "date" | "time_class" | "rated"> & {
  color: Color;
  opening: string;
  result: "win" | "draw" | "loss";
};

/**
 * The analysed games with the opening Chess.com named, the user's color and
 * the result, from their own seed so the Recall page's data stays as it is.
 */
function distributionGames(games: AnalysedGame[]): DistributionGame[] {
  const random = seededRandom(131);
  return games.map((game) => {
    const study = STUDIES.find((s) => s.id === game.study);
    if (!study) throw new Error(`No sample Study ${game.study}`);
    const openings = STUDY_OPENINGS[game.study] ?? [study.opening_name];
    const roll = random();
    return {
      date: game.date,
      time_class: game.time_class,
      rated: game.rated,
      color: study.color,
      opening: itemAt(openings, Math.floor(random() * openings.length)),
      result: roll < 0.48 ? "win" : roll < 0.58 ? "draw" : "loss",
    };
  });
}

/** Whether a game is inside the Opening Distribution's Game Filters, as the API applies them. */
function inDistributionFilters(
  game: DistributionGame,
  filters: OpeningDistributionFilters,
) {
  const date = new Date(game.date * 1000);
  const month = date.getUTCFullYear() * 12 + date.getUTCMonth() + 1;
  if (month < filters.fromYear * 12 + filters.fromMonth) return false;
  if (month > filters.toYear * 12 + filters.toMonth) return false;
  if (filters.fromTimestamp && game.date < filters.fromTimestamp) return false;
  if (filters.toTimestamp && game.date > filters.toTimestamp) return false;
  if (
    filters.timeClasses.length > 0 &&
    !filters.timeClasses.includes(game.time_class)
  )
    return false;
  if (filters.ratedOnly && !game.rated) return false;
  return filters.colorFilter === "both" || game.color === filters.colorFilter;
}

/** Most first; a tie keeps the order of first appearance, as the backend's. */
function mostCommon(names: string[]): [string, number][] {
  const counts = new Map<string, number>();
  names.forEach((name) => counts.set(name, (counts.get(name) ?? 0) + 1));
  return [...counts].sort((a, b) => b[1] - a[1]);
}

function openingDistribution(
  allGames: DistributionGame[],
  filters: OpeningDistributionFilters,
): OpeningDistribution {
  const games = allGames.filter((game) => inDistributionFilters(game, filters));
  const openings = mostCommon(games.map((game) => game.opening));
  const topNames = openings
    .slice(0, TREND_OPENINGS)
    .map(([opening]) => opening);
  const months = [...new Set(games.map((game) => monthOf(game.date)))].sort();

  return {
    total_games: games.length,
    unique_openings: openings.length,
    top_openings: openings.map(([opening, count]) => {
      const played = games.filter((game) => game.opening === opening);
      const results = (result: DistributionGame["result"]) =>
        played.filter((game) => game.result === result).length;
      const [wins, draws, losses] = [
        results("win"),
        results("draw"),
        results("loss"),
      ];
      const decided = wins + draws + losses;
      return {
        opening,
        games: count,
        wins,
        draws,
        losses,
        win_rate: decided ? Math.round((wins / decided) * 1000) / 10 : 0,
      };
    }),
    categories: mostCommon(
      games.map((game) => openingCategory(game.opening)),
    ).map(([category, count]) => ({ category, count })),
    trends: months.map((month) => ({
      month,
      ...Object.fromEntries(
        topNames.map((name) => [
          name,
          games.filter(
            (game) => game.opening === name && monthOf(game.date) === month,
          ).length,
        ]),
      ),
    })),
    top_opening_names: topNames,
  };
}

export function createSampleAccount({
  state = null,
}: { state?: SampleState | null } = {}): SampleAccount {
  const now = Math.floor(Date.now() / 1000);
  const allGames = buildGames(now);
  // The Opening Distribution counts every game, Repertoire or not
  const distribution = distributionGames(allGames);
  // With no Studies in the Repertoire, no game is analysed and no gap found
  const noRepertoire =
    state === "empty-repertoire" || state === "all-not-repertoire";
  const studies = noRepertoire ? [] : STUDIES;
  const ownedStudies = state === "empty-repertoire" ? [] : OWNED_STUDIES;
  const gaps = noRepertoire || state === "no-gaps" ? [] : buildGaps(now);
  // No Recall Gaps means no game left the book by the user's own move
  const games: AnalysedGame[] = noRepertoire
    ? []
    : state === "no-gaps"
      ? allGames.map((game) =>
          game.outcome === "miss"
            ? { ...game, outcome: "in_book", depth: null }
            : game,
        )
      : state === "one-month"
        ? allGames.filter((game) => monthOf(game.date) === monthBefore(now, 1))
        : allGames;
  const excluded = new Set<string>(
    state === "all-not-repertoire" ? ownedStudies.map((study) => study.id) : [],
  );
  const due = new Set(
    gaps
      .filter((gap) => gap.due && state !== "nothing-due")
      .map((gap) => gap.position_key),
  );
  let runs = 0;

  const sinceOf = (filters: GameFilters) => {
    const days = DATE_RANGE_DAYS[filters.dateRange];
    return days === undefined || days === null ? null : now - days * DAY;
  };

  function recallView(filters: GameFilters): RecallView {
    const since = sinceOf(filters);
    // Before its Sync, "since-sync" hasn't found the top gap yet
    const found = state === "since-sync" && runs === 0 ? gaps.slice(1) : gaps;
    // The gaps under every Game Filter but the Study filter, ranked
    const unfiltered = found
      .map((gap) => shownGap(gap, filters, since))
      .filter((gap) => gap !== null)
      .sort(byRanking);
    const shown = unfiltered.filter((gap) =>
      inStudies(
        filters,
        gap.studies.map((s) => s.id),
      ),
    );
    const studyGames = games.filter((game) => inStudies(filters, [game.study]));
    const counted = studyGames.filter((game) =>
      inFilters(game, filters, since),
    );
    const count = (outcome: AnalysedGame["outcome"]) =>
      counted.filter((game) => game.outcome === outcome).length;
    // The trend ignores the date range
    const trendGames = studyGames.filter((game) =>
      inFilters(game, filters, null),
    );
    const trend = Array.from({ length: TREND_MONTHS }, (_, i) => {
      const month = monthBefore(now, TREND_MONTHS - 1 - i);
      return trendMonth(
        month,
        trendGames.filter((game) => monthOf(game.date) === month),
      );
    });

    return {
      studies: [...studies]
        .sort((a, b) => a.opening_name.localeCompare(b.opening_name))
        .map((study) => ({
          ...study,
          gaps: unfiltered.filter((gap) =>
            gap.studies.some((s) => s.id === study.id),
          ).length,
        })),
      gaps: shown,
      totals: {
        analysed: counted.length,
        opponent_left_book: count("opponent_left_book"),
        book_completed: count("book_completed"),
        miss_rate: counted.length ? count("miss") / counted.length : null,
        trend,
        open_gaps: shown.filter((gap) => gap.status === "open").length,
        closed_in_range: shown.filter(
          (gap) =>
            gap.status === "closed" &&
            (since === null || gap.closed_at >= since),
        ).length,
      },
    };
  }

  const syncState = (): SyncState => {
    if (state === "first-sync") {
      const never: SyncSourceStatus = {
        status: "never",
        error: null,
        last_success_at: null,
      };
      return {
        running: true,
        progress: "Fetching games… 2025-12 (14/36)",
        month_progress: { month: "2025-12", number: 14, total: 36 },
        sources: { chess_com: never, lichess: never },
        last_synced_at: null,
        runs: 0,
        cached_games: 412,
        result: null,
      };
    }
    const lastSync: SyncSourceStatus = {
      status: "ok",
      error: null,
      last_success_at: now - 5 * 60,
    };
    // A failed source's last success is as recent as the other's, so the app
    // doesn't Sync on open (it does when the last Sync is old) and clear the
    // warning before it's seen; a Retry clears it
    const failed = (error: string): SyncSourceStatus => ({
      ...lastSync,
      status: "failed",
      error,
    });
    const retried = runs > 0;
    const chessCom =
      !retried && (state === "partial-sync" || state === "sync-failed")
        ? failed(
            state === "partial-sync"
              ? "3 months couldn't be fetched (2025-03, 2025-07, 2025-08)"
              : "Chess.com didn't answer",
          )
        : lastSync;
    const lichess =
      !retried && state === "sync-failed"
        ? failed("Lichess didn't answer")
        : lastSync;
    return {
      running: false,
      progress: null,
      month_progress: null,
      sources: { chess_com: chessCom, lichess },
      last_synced_at: lastSync.last_success_at,
      runs,
      cached_games: allGames.length,
      result:
        runs === 0
          ? null
          : state === "since-sync"
            ? {
                games_changed: true,
                repertoire_changed: false,
                new_games: 3,
                new_gaps: 1,
                closed_gaps: 0,
                reopened_gaps: 0,
              }
            : {
                games_changed: false,
                repertoire_changed: false,
                new_games: 0,
                new_gaps: 0,
                closed_gaps: 0,
                reopened_gaps: 0,
              },
    };
  };

  const backend = createMemoryBackend();
  backend.on("readSyncState").reply(syncState);
  backend.on("startSync").reply(() => {
    runs++;
    return syncState();
  });
  backend.on("loadRecallView").reply(recallView);
  backend
    .on("loadPracticeQueue")
    .reply((filters) =>
      recallView(filters).gaps.filter(
        (gap) => gap.status === "open" && due.has(gap.position_key),
      ),
    );
  // A passed drill is not Due again in the sample; a failed one stays Due
  backend.on("recordDrillAttempt").reply((attempt) => {
    if (attempt.passed) due.delete(attempt.gap_position_key);
    return { recorded: true };
  });

  backend
    .on("loadOpeningDistribution")
    .reply((filters) => openingDistribution(distribution, filters));

  const lichessUser: LichessUser = { id: "sample", username: "SampleUser" };
  const notRepertoire = (): OwnedStudy[] =>
    ownedStudies.map((study) => ({
      ...study,
      excluded: excluded.has(study.id),
    }));
  const lichessBackend = createMemoryLichessBackend();
  if (state === "not-allowed") {
    lichessBackend.on("me").fail(new AccountNotAllowed("This app is private."));
  } else {
    lichessBackend.on("me").answer(lichessUser);
  }
  lichessBackend.on("notRepertoire").reply(notRepertoire);
  // As the backend: only the user's own Studies can be marked
  lichessBackend.on("setNotRepertoire").reply((ids) => {
    excluded.clear();
    ids
      .filter((id) => ownedStudies.some((study) => study.id === id))
      .forEach((id) => excluded.add(id));
    return notRepertoire();
  });
  lichessBackend
    .on("validateChessCom")
    .reply((username) => ({ username, valid: true }));

  const chessComUsername = "sample-user";
  // Signs in as the sample user at once, with no trip to Lichess
  const signIn = createMemorySignIn();
  signIn.on("start").answer({ kind: "signedIn", lichessToken: SAMPLE_TOKEN });

  return {
    lichessUser,
    chessComUsername,
    lichessBackend,
    backend,
    userDeps: {
      storage: createMemoryStorage(
        state === "signed-out"
          ? {}
          : state === "unlinked"
            ? { lichess_token: SAMPLE_TOKEN }
            : {
                lichess_token: SAMPLE_TOKEN,
                chess_com_username: chessComUsername,
              },
      ),
      sessionStorage: createMemoryStorage(),
      signIn,
      lichessBackend: () => lichessBackend,
      backend: () => backend,
    },
  };
}
