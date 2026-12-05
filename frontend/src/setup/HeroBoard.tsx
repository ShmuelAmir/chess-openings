import { Board, type BoardArrow } from "../ui/Board";
import styles from "./HeroBoard.module.css";

// The Najdorf after 5.Nc3, Black to move: the Book move is a6
const POSITION =
  "rnbqkb1r/pp2pppp/3p1n2/8/3NP3/2N5/PPP2PPP/R1B1KB1R b KQkq - 1 5";

const ARROWS: BoardArrow[] = [
  { from: "e7", to: "e6", tone: "wrong", san: "e6" },
  { from: "a7", to: "a6", tone: "book", san: "a6" },
];

const CAPTION = "A Recall Gap: you played e6 here; your Book move is a6.";

/**
 * The setup page's picture of a Recall Gap: a still board with the move
 * played in red and the Book move in mint, and the caption saying both.
 */
export function HeroBoard() {
  return (
    <figure className={styles.figure}>
      <Board
        className={styles.board}
        position={POSITION}
        orientation="black"
        arrows={ARROWS}
        label="The Najdorf after 5.Nc3, with arrows for e6 and a6"
      />
      <figcaption className={styles.caption}>{CAPTION}</figcaption>
    </figure>
  );
}
