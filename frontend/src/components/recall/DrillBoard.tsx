import { useState, useEffect, type CSSProperties } from "react";
import { Chessboard } from "react-chessboard";
import type {
  PieceDataType,
  PieceDropHandlerArgs,
  SquareHandlerArgs,
} from "react-chessboard";
import type { Square } from "chess.js";
import type { DrillAttempt, DrillTurn, RecallGap } from "../../backend/backend";
import type { SaveState } from "../../recall/recallView";
import {
  startDrill,
  userTurn,
  drillFen,
  playOpponent,
  playUserMove,
  drillAttempt,
  drillPassed,
  drillLine,
  movesFrom,
  type BoardMove,
} from "../../recall/drill";
import { formatLine } from "./format";

const OPPONENT_DELAY_MS = 400;
const SELECTED_STYLE = { background: "rgba(255, 255, 0, 0.4)" };
const TARGET_STYLE = {
  background:
    "radial-gradient(circle, rgba(0, 0, 0, 0.25) 22%, transparent 24%)",
};

/** The book moves to play instead of the wrong move just played. */
function bookMovesAfterWrongMove(turn: DrillTurn | null): string {
  // A wrong move waits at the user's turn, so there is always one here
  if (!turn) throw new Error("A wrong move was shown off the user's turn");
  return turn.book_moves.join(", ");
}

type DrillBoardProps = {
  gap: RecallGap;
  boardWidth: number;
  saveState: SaveState;
  onFinished: (attempt: DrillAttempt) => void;
  onRetrySave: () => void;
  onClose: () => void;
  /** In a practice session: move on once the attempt is saved. */
  onNext?: () => void;
  /** In a single drill: drill the gap again. */
  onAgain?: () => void;
};

/**
 * A Drill Attempt of one Recall Gap on an in-app board, oriented to the
 * user's color. Reports the Drill Attempt with `onFinished` when the drill is
 * done; `saveState` is how its save is going ("saving", "saved" or "failed").
 * In a practice session, `onNext` moves on once the attempt is saved; a
 * single drill can be drilled again with `onAgain`.
 */
export default function DrillBoard({
  gap,
  boardWidth,
  saveState,
  onFinished,
  onRetrySave,
  onClose,
  onNext,
  onAgain,
}: DrillBoardProps) {
  const [drill, setDrill] = useState(() => startDrill(gap));
  // The square of the piece picked up by a click, waiting for its target
  const [selected, setSelected] = useState<Square | null>(null);

  const turn = userTurn(drill);

  // The app plays the opponent's moves
  useEffect(() => {
    if (turn || drill.done) return;
    const timer = setTimeout(() => setDrill(playOpponent), OPPONENT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [drill, turn]);

  // Reported again if `onFinished` changes; the store records an attempt once
  useEffect(() => {
    if (drill.done) onFinished(drillAttempt(drill));
  }, [drill, onFinished]);

  const tryMove = (move: BoardMove) => {
    setSelected(null);
    const next = playUserMove(drill, move);
    if (!next) return false;
    setDrill(next);
    return true;
  };

  // A piece such as "wQ": its first letter is its color
  const isUsersPiece = (piece: PieceDataType | null) =>
    piece?.pieceType[0] === gap.color[0];

  // A move promotes to a queen, dragged or clicked: the board has no
  // promotion picker, and an underpromotion is never the book move
  const onPieceDrop = ({
    sourceSquare,
    targetSquare,
  }: PieceDropHandlerArgs) => {
    const move = targetSquare
      ? movesFrom(drill, sourceSquare as Square).find(
          (m) => m.to === targetSquare,
        )
      : undefined;
    if (move) return tryMove(move);
    setSelected(null);
    return false;
  };

  // Click a piece, then its target square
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
  const squareStyles: Record<string, CSSProperties> = {};
  if (selected) {
    squareStyles[selected] = SELECTED_STYLE;
    for (const { to } of targets) squareStyles[to] = TARGET_STYLE;
  }

  const passed = drillPassed(drill);

  return (
    <div className="rv-drill">
      {/* The board fills its container's width */}
      <div style={{ width: boardWidth }}>
        <Chessboard
          options={{
            id: "gap-drill",
            position: drillFen(drill),
            boardOrientation: gap.color,
            onPieceDrop,
            onPieceDrag: () => setSelected(null),
            onSquareClick,
            squareStyles,
            canDragPiece: ({ piece }) => Boolean(turn) && isUsersPiece(piece),
          }}
        />
      </div>
      <div className="rv-line big">{formatLine(drillLine(drill))}</div>

      {drill.done ? (
        <div className={`rv-drill-msg ${passed ? "good" : "bad"}`}>
          {passed
            ? "Passed — every move was book."
            : "Failed — this attempt missed a book move."}
          {saveState === "saving" && <span className="rv-muted"> Saving…</span>}
          {saveState === "failed" && (
            <span>
              {" "}
              Could not save the attempt.{" "}
              <button className="rv-link" onClick={onRetrySave}>
                Retry
              </button>
            </span>
          )}
        </div>
      ) : drill.wrongMove ? (
        <div className="rv-drill-msg bad">
          {drill.wrongMove} is not book, so this attempt failed. Play one of:{" "}
          <b>{bookMovesAfterWrongMove(turn)}</b>
        </div>
      ) : drill.alsoBook ? (
        <div className="rv-drill-msg good">
          {drill.alsoBook} is also book. Continuing with your game's line.
        </div>
      ) : (
        <div className="rv-drill-msg rv-muted">
          {turn
            ? drill.ply === drill.gapPly
              ? "This is the gap: find a book move."
              : "Your move: play a book move."
            : "Opponent to move…"}
        </div>
      )}

      <div className="rv-drill-actions">
        {drill.done && onNext && (
          <button onClick={onNext} disabled={saveState !== "saved"}>
            Next
          </button>
        )}
        {drill.done && !onNext && (
          <button onClick={onAgain}>Drill again</button>
        )}
        <button className="secondary" onClick={onClose}>
          {drill.done && !onNext ? "Close" : "Stop"}
        </button>
      </div>
    </div>
  );
}
