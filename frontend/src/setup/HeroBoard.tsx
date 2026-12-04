import { Chessboard } from "react-chessboard";
import { boardTheme } from "../tokens";
import styles from "./HeroBoard.module.css";

// The Najdorf after 5.Nc3, Black to move: the Book move is a6
const POSITION =
  "rnbqkb1r/pp2pppp/3p1n2/8/3NP3/2N5/PPP2PPP/R1B1KB1R b KQkq - 1 5";

const notation = (color: string) => ({
  color,
  fontFamily: boardTheme.coordFont,
  fontSize: boardTheme.coordSize,
  fontWeight: boardTheme.coordWeight,
});

/**
 * The setup page's picture of a Recall Gap: a still board with the move
 * played in red and the Book move in mint, and the caption saying both.
 */
export function HeroBoard() {
  return (
    <figure className={styles.figure}>
      {/* A picture, the caption says what it shows. Inert, as the board's
          squares are focusable otherwise */}
      <div className={styles.board} inert>
        <Chessboard
          options={{
            id: "setup-hero",
            position: POSITION,
            boardOrientation: "black",
            allowDragging: false,
            allowDrawingArrows: false,
            showAnimations: false,
            arrows: [
              {
                startSquare: "e7",
                endSquare: "e6",
                color: boardTheme.arrowWrong,
              },
              {
                startSquare: "a7",
                endSquare: "a6",
                color: boardTheme.arrowBook,
              },
            ],
            boardStyle: {
              borderRadius: boardTheme.radius,
              boxShadow: boardTheme.shadow,
              overflow: "hidden",
            },
            lightSquareStyle: { backgroundColor: boardTheme.light },
            darkSquareStyle: { backgroundColor: boardTheme.dark },
            lightSquareNotationStyle: notation(boardTheme.coordOnLight),
            darkSquareNotationStyle: notation(boardTheme.coordOnDark),
          }}
        />
      </div>
      <figcaption className={styles.caption}>
        A Recall Gap: you played e6 here; your Book move is a6.
      </figcaption>
    </figure>
  );
}
