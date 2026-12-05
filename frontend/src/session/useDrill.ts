import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { Chess, type Square } from "chess.js";
import type {
  PieceDataType,
  PieceDropHandlerArgs,
  SquareHandlerArgs,
} from "react-chessboard";
import type { DrillAttempt, RecallGap } from "../backend/backend";
import {
  drillAttempt,
  drillFen,
  drillLine,
  movesFrom,
  playOpponent,
  playUserMove,
  readTypedMove,
  startDrill,
  userTurn,
  type BoardMove,
  type DrillState,
} from "../recall/drill";
import { boardTheme } from "../tokens";
import type { BoardArrow, BoardPlay } from "../ui/Board";

const OPPONENT_DELAY_MS = 400;

/** The moves `sans` would play from `fen`, as arrows. */
function arrowsFor(
  fen: string,
  sans: readonly string[],
  tone: BoardArrow["tone"],
): BoardArrow[] {
  return sans.flatMap((san) => {
    try {
      const { from, to } = new Chess(fen).move(san);
      return [{ from, to, tone, san }];
    } catch {
      return [];
    }
  });
}

/** The last move of the line on the board, as squares. */
function lastMove(drill: DrillState): { from: Square; to: Square } | null {
  const chess = new Chess();
  drillLine(drill).forEach((san) => chess.move(san));
  const history = chess.history({ verbose: true });
  const last = history[history.length - 1];
  return last ? { from: last.from, to: last.to } : null;
}

export type TypedMoveError = "illegal" | "unreadable";

/**
 * One Drill Attempt on the board: the opponent's moves played after a pause,
 * a piece picked by click or drag, the "Type a move" field, and what the
 * board shows (last move, targets, the wrong move's squares, Book arrows).
 * `onFinished` hears the attempt once it ends; the store records it once.
 */
export function useDrill(
  gap: RecallGap,
  onFinished: (attempt: DrillAttempt) => void,
) {
  const [drill, setDrill] = useState(() => startDrill(gap));
  // The square of the piece picked up by a click, waiting for its target
  const [selected, setSelected] = useState<Square | null>(null);
  const turn = userTurn(drill);

  useEffect(() => {
    if (turn || drill.done) return;
    const timer = setTimeout(() => setDrill(playOpponent), OPPONENT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [drill, turn]);

  // The attempt is reported once, when the drill ends: a new `onFinished`
  // after that (a parent re-rendering) must not report it again
  const latestOnFinished = useRef(onFinished);
  useLayoutEffect(() => {
    latestOnFinished.current = onFinished;
  });
  const reported = useRef(false);
  useEffect(() => {
    if (!drill.done || reported.current) return;
    reported.current = true;
    latestOnFinished.current(drillAttempt(drill));
  }, [drill]);

  const tryMove = (move: BoardMove) => {
    setSelected(null);
    const next = playUserMove(drill, move);
    if (!next) return false;
    setDrill(next);
    return true;
  };

  /** Plays a typed move; the reason when it can't be played. */
  const typeMove = (text: string): TypedMoveError | null => {
    const move = readTypedMove(drill, text);
    if (typeof move === "string") return move;
    return tryMove(move) ? null : "illegal";
  };

  // A piece such as "wQ": its first letter is its color
  const isUsersPiece = (piece: PieceDataType | null) =>
    piece?.pieceType[0] === gap.color[0];

  // A move promotes to a queen, dragged or clicked: the board has no
  // promotion picker, and an underpromotion is never the Book move
  const onPieceDrop = ({
    sourceSquare,
    targetSquare,
  }: PieceDropHandlerArgs) => {
    // react-chessboard types squares as strings, but on its 8×8 board they
    // are always a1–h8, so a chess.js Square (here and in onSquareClick)
    const move = targetSquare
      ? movesFrom(drill, sourceSquare as Square).find(
          (m) => m.to === targetSquare,
        )
      : undefined;
    if (move) return tryMove(move);
    setSelected(null);
    return false;
  };

  const targets = selected ? movesFrom(drill, selected) : [];
  const onSquareClick = ({ piece, square }: SquareHandlerArgs) => {
    const move = targets.find((m) => m.to === square);
    if (move) tryMove(move);
    else if (
      square !== selected &&
      isUsersPiece(piece) &&
      movesFrom(drill, square as Square).length
    )
      setSelected(square as Square);
    else setSelected(null);
  };

  const play: BoardPlay | undefined = drill.done
    ? undefined
    : {
        onPieceDrop,
        onSquareClick,
        onPieceDrag: () => setSelected(null),
        canDragPiece: ({ piece }) => Boolean(turn) && isUsersPiece(piece),
      };

  const squareStyles: Record<string, CSSProperties> = {};
  const last = lastMove(drill);
  const wrongAtGap = drill.done && drill.wrongMove !== null;
  if (last) {
    const background = wrongAtGap
      ? boardTheme.wrongSquare
      : boardTheme.lastMove;
    squareStyles[last.from] = { background };
    squareStyles[last.to] = { background };
  }
  if (selected) {
    squareStyles[selected] = { background: boardTheme.selected };
    for (const { to } of targets)
      squareStyles[to] = {
        background: `radial-gradient(circle, ${boardTheme.target} 22%, transparent 24%)`,
      };
  }

  // The Book moves after a wrong move: from the position it was played in
  let arrows: BoardArrow[] = [];
  if (drill.wrongMove) {
    const at = drill.turnsByPly[drill.ply];
    const fen = wrongAtGap
      ? (() => {
          const chess = new Chess();
          drill.path.slice(0, drill.ply).forEach((san) => chess.move(san));
          return chess.fen();
        })()
      : drillFen(drill);
    arrows = arrowsFor(fen, at?.book_moves ?? [], "book");
  }

  return {
    drill,
    fen: drillFen(drill),
    squareStyles,
    arrows,
    play,
    typeMove,
    yourTurn: Boolean(turn),
  };
}
