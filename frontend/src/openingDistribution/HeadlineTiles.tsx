import type { OpeningDistribution } from "../backend/backend";
import { Tile } from "../ui/Tile";
import { BEST_SCORE_MIN_GAMES, bestScore } from "./gameFilters";
import { ScorePill } from "./ScorePill";
import styles from "./HeadlineTiles.module.css";

/** Games, Openings, Most played and Best score, over the charts. */
export function HeadlineTiles({ data }: { data: OpeningDistribution }) {
  const best = bestScore(data.top_openings);
  return (
    <div className={styles.tiles}>
      <Tile label="Games" value={data.total_games} />
      <Tile label="Openings" value={data.unique_openings} />
      <Tile
        label="Most played"
        valueSize="text"
        value={data.top_openings[0]?.opening ?? "None"}
      />
      <Tile
        label={`Best score (${BEST_SCORE_MIN_GAMES}+ games)`}
        valueSize="text"
        value={best?.opening ?? "None yet"}
        pill={best && <ScorePill score={best.win_rate} />}
      />
    </div>
  );
}
