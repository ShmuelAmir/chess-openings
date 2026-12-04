import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { Chessboard, type ChessboardOptions } from "react-chessboard";
import type { Color } from "../backend/backend";
import { boardTheme } from "../tokens";
import { VisuallyHidden } from "./VisuallyHidden";
import styles from "./Board.module.css";

export type BoardArrow = {
  from: string;
  to: string;
  tone: "wrong" | "book";
  /** The move it draws; also its key. */
  san: string;
};

export type BoardProps = {
  /** A FEN, or a position key (a FEN without the move counters). */
  position: string;
  orientation: Color;
  arrows?: readonly BoardArrow[];
  /** The isolate state: only this move's arrow (and its kin) shows. */
  shown?: (arrow: BoardArrow) => boolean;
  /** What the board shows, in words. */
  label: string;
  className?: string;
  /** By square: the last move, a selected piece, its targets, a wrong move. */
  squareStyles?: Record<string, CSSProperties>;
  /**
   * Makes the board playable by pointer (drag, or click a piece then its
   * square). Keyboard play goes through the "Type a move" field instead.
   */
  play?: BoardPlay;
  /** Pieces slide into place; leave it off under reduced motion. */
  animate?: boolean;
};

export type BoardPlay = Pick<
  ChessboardOptions,
  "onPieceDrop" | "onSquareClick" | "onPieceDrag" | "canDragPiece"
>;

const FILES = "abcdefgh";

/** A square's centre in a 0–8 box, white at the bottom unless flipped. */
function centre(square: string, orientation: Color) {
  const file = FILES.indexOf(square.charAt(0));
  const rank = Number(square.charAt(1)) - 1;
  return orientation === "white"
    ? { x: file + 0.5, y: 7 - rank + 0.5 }
    : { x: 7 - file + 0.5, y: rank + 0.5 };
}

// In squares
const SHAFT = 0.2;
const HEAD_WIDTH = 0.56;
const HEAD_LENGTH = 0.44;
const END_GAP = 0.12;

/** An arrow's outline as polygon points: a shaft and a head. */
function arrowPoints(arrow: BoardArrow, orientation: Color): string {
  const a = centre(arrow.from, orientation);
  const b = centre(arrow.to, orientation);
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const ux = (b.x - a.x) / length;
  const uy = (b.y - a.y) / length;
  // Perpendicular
  const px = -uy;
  const py = ux;
  const tip = length - END_GAP;
  const neck = tip - HEAD_LENGTH;
  const at = (along: number, across: number) =>
    `${(a.x + ux * along + px * across).toFixed(3)},${(a.y + uy * along + py * across).toFixed(3)}`;
  return [
    at(0, SHAFT / 2),
    at(neck, SHAFT / 2),
    at(neck, HEAD_WIDTH / 2),
    at(tip, 0),
    at(neck, -HEAD_WIDTH / 2),
    at(neck, -SHAFT / 2),
    at(0, -SHAFT / 2),
  ].join(" ");
}

/**
 * A static board from react-chessboard in the board theme, with outlined
 * arrows drawn over it: red for wrong moves, mint for Book moves. Pieces
 * stay on the default set.
 */
export function Board({
  position,
  orientation,
  arrows = [],
  shown = () => true,
  label,
  className,
  squareStyles,
  play,
  animate = false,
}: BoardProps) {
  const squares = useRef<HTMLDivElement>(null);
  const playable = Boolean(play);
  // A playable board can't be inert, which blocks the pointer too. It is
  // hidden from assistive tech instead, and its pieces leave the Tab order
  useLayoutEffect(() => {
    const root = squares.current;
    if (!playable || !root) return;
    const untab = () =>
      root
        .querySelectorAll<HTMLElement>("[tabindex]:not([tabindex='-1'])")
        .forEach((el) => el.setAttribute("tabindex", "-1"));
    untab();
    const observer = new MutationObserver(untab);
    observer.observe(root, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["tabindex"],
    });
    return () => observer.disconnect();
  }, [playable]);
  // A position key has no move counters; react-chessboard wants a full FEN
  const fen = position.split(" ").length === 4 ? `${position} 0 1` : position;
  return (
    <div
      className={[styles.board, className].filter(Boolean).join(" ")}
      // A board drawn from many parts has no native element; role="img" names
      // it whole. A playable board holds the pieces' buttons, which an img
      // can't, so it gives its label as text instead
      role={playable ? undefined : "img"}
      aria-label={playable ? undefined : label}
    >
      {playable && <VisuallyHidden>{label}</VisuallyHidden>}
      {/* react-chessboard makes every piece a draggable button even with
          dragging off; inert keeps a picture out of the Tab order */}
      <div
        ref={squares}
        inert={!playable}
        aria-hidden={playable || undefined}
        className={styles.squares}
      >
        <Chessboard
          options={{
            ...play,
            position: fen,
            boardOrientation: orientation,
            allowDragging: playable,
            allowDrawingArrows: false,
            showAnimations: animate,
            animationDurationInMs: 200,
            squareStyles,
            boardStyle: { borderRadius: 0 },
            darkSquareStyle: { backgroundColor: boardTheme.dark },
            lightSquareStyle: { backgroundColor: boardTheme.light },
            darkSquareNotationStyle: {
              color: boardTheme.coordOnDark,
              fontFamily: boardTheme.coordFont,
              fontSize: boardTheme.coordSize,
              fontWeight: boardTheme.coordWeight,
            },
            lightSquareNotationStyle: {
              color: boardTheme.coordOnLight,
              fontFamily: boardTheme.coordFont,
              fontSize: boardTheme.coordSize,
              fontWeight: boardTheme.coordWeight,
            },
          }}
        />
      </div>
      <svg className={styles.arrows} viewBox="0 0 8 8" aria-hidden="true">
        {arrows.map((arrow) => (
          <polygon
            key={`${arrow.tone}-${arrow.san}`}
            className={`${styles.arrow} ${arrow.tone === "book" ? styles.book : styles.wrong} ${shown(arrow) ? "" : styles.hidden}`}
            points={arrowPoints(arrow, orientation)}
          />
        ))}
      </svg>
    </div>
  );
}
