import { chartTheme } from "../tokens";
import { Meter } from "../ui/Meter";
import styles from "./WDLBar.module.css";

const percent = (part: number, total: number) =>
  total ? Math.round((part / total) * 100) : 0;

/**
 * One opening's wins, draws and losses as a bar, with the percentages in
 * text under it so the colours never carry them alone.
 */
export function WDLBar({
  wins,
  draws,
  losses,
}: {
  wins: number;
  draws: number;
  losses: number;
}) {
  const total = wins + draws + losses;
  return (
    <div className={styles.wdl}>
      <Meter
        segments={[
          { value: wins, color: chartTheme.win },
          { value: draws, color: chartTheme.draw },
          { value: losses, color: chartTheme.loss },
        ]}
      />
      <span className={styles.text}>
        {percent(wins, total)}% W · {percent(draws, total)}% D ·{" "}
        {percent(losses, total)}% L
      </span>
    </div>
  );
}
