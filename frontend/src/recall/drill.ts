import { Chess, type PieceSymbol, type Square } from "chess.js";
import type {
  DrillAttempt,
  DrillTurn,
  PositionKey,
  RecallGap,
} from "../backend/backend";

export type DrillState = {
  gapPositionKey: PositionKey;
  /** SAN moves to the gap's position. */
  path: string[];
  turnsByPly: Record<number, DrillTurn>;
  gapPly: number;
  /** Half-moves of the path played so far. */
  ply: number;
  firstMiss: PositionKey | null;
  /** The wrong move just played, while its book moves are shown. */
  wrongMove: string | null;
  /** A book move played that the line doesn't follow. */
  alsoBook: string | null;
  /** The book move played at the gap, which ends the drill. */
  finalMove: string | null;
  done: boolean;
};

export type BoardMove = {
  from: Square;
  to: Square;
  promotion?: PieceSymbol;
};

/**
 * A Drill Attempt as pure state. After a wrong move the user must still play
 * a Book move to go on.
 */
export function startDrill(gap: RecallGap): DrillState {
  return {
    gapPositionKey: gap.position_key,
    path: gap.path,
    turnsByPly: Object.fromEntries(
      gap.drill_turns.map((turn) => [turn.ply, turn]),
    ),
    gapPly: gap.path.length,
    ply: 0,
    firstMiss: null,
    wrongMove: null,
    alsoBook: null,
    finalMove: null,
    done: false,
  };
}

/** null while it's the opponent's turn. */
export function userTurn(drill: DrillState): DrillTurn | null {
  return drill.done ? null : (drill.turnsByPly[drill.ply] ?? null);
}

/** Ends with the move played at the gap once done. */
export function drillLine(drill: DrillState): string[] {
  const line = drill.path.slice(0, drill.ply);
  return drill.finalMove ? [...line, drill.finalMove] : line;
}

export function drillFen(drill: DrillState): string {
  const chess = new Chess();
  drillLine(drill).forEach((san) => chess.move(san));
  return chess.fen();
}

export function playOpponent(drill: DrillState): DrillState {
  if (userTurn(drill) || drill.done) return drill;
  return { ...drill, ply: drill.ply + 1 };
}

/** null if the move is illegal, so the piece snaps back. */
export function playUserMove(
  drill: DrillState,
  move: BoardMove,
): DrillState | null {
  const turn = userTurn(drill);
  if (!turn) return null;

  const chess = new Chess(drillFen(drill));
  let san: string;
  try {
    san = chess.move(move).san;
  } catch {
    return null;
  }

  const atGap = drill.ply === drill.gapPly;
  if (!turn.book_moves.includes(san)) {
    // Before the gap the user plays a Book move to go on; at the gap the
    // attempt ends on the wrong move, with no second try
    return {
      ...drill,
      firstMiss: drill.firstMiss ?? turn.position_key,
      wrongMove: san,
      alsoBook: null,
      finalMove: atGap ? san : null,
      done: atGap,
    };
  }

  return {
    ...drill,
    // At the gap the drill ends on the move played; before it, the line goes on
    ply: atGap ? drill.ply : drill.ply + 1,
    wrongMove: null,
    alsoBook: !atGap && san !== drill.path[drill.ply] ? san : null,
    finalMove: atGap ? san : null,
    done: atGap,
  };
}

export function drillPassed(drill: DrillState): boolean {
  return drill.firstMiss === null;
}

export function drillAttempt(drill: DrillState): DrillAttempt {
  return {
    gap_position_key: drill.gapPositionKey,
    passed: drillPassed(drill),
    first_miss_position_key: drill.firstMiss,
  };
}

/**
 * One per target square, a promotion becoming a queen. Empty when it isn't
 * the user's turn or the square holds no piece of theirs.
 */
export function movesFrom(drill: DrillState, square: Square): BoardMove[] {
  if (!userTurn(drill)) return [];
  const chess = new Chess(drillFen(drill));
  const byTarget = new Map<Square, BoardMove>();
  for (const move of chess.moves({ square, verbose: true })) {
    if (!byTarget.has(move.to) || move.promotion === "q") {
      byTarget.set(move.to, {
        from: move.from,
        to: move.to,
        promotion: move.promotion,
      });
    }
  }
  return [...byTarget.values()];
}

const SAN =
  /^(?:[NBRQK]?[a-h]?[1-8]?x?[a-h][1-8](?:=?[NBRQ])?|O-O(?:-O)?)[+#]?[!?]*$/;
const SQUARES = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/;

/**
 * A move typed in the "Type a move" field: SAN (`Nf3`) or from-to squares
 * (`g1f3`). "illegal" when it can't be played now, the opponent's turn
 * included; "unreadable" when it is neither.
 */
export function readTypedMove(
  drill: DrillState,
  text: string,
): BoardMove | "illegal" | "unreadable" {
  const typed = text.trim();
  const squares = SQUARES.exec(typed.toLowerCase());
  if (!squares && !SAN.test(typed.replace(/0/g, "O"))) return "unreadable";
  if (!userTurn(drill)) return "illegal";

  if (squares) {
    const [, from, to, promotion] = squares;
    // SQUARES only matches a1–h8 and q/r/b/n, so these are a Square and a
    // PieceSymbol
    const move = movesFrom(drill, from as Square).find((m) => m.to === to);
    if (!move) return "illegal";
    return promotion ? { ...move, promotion: promotion as PieceSymbol } : move;
  }
  const chess = new Chess(drillFen(drill));
  try {
    const { from, to, promotion } = chess.move(typed.replace(/0/g, "O"));
    return promotion ? { from, to, promotion } : { from, to };
  } catch {
    return "illegal";
  }
}
