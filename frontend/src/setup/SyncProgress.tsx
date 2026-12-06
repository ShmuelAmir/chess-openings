import type { SyncState } from "../backend/backend";
import { Meter } from "../ui/Meter";
import { readSyncProgress } from "./setupState";
import styles from "./SyncProgress.module.css";

const games = (n: number) => `${n} ${n === 1 ? "game" : "games"} so far`;

/**
 * The first Sync's progress by Chess.com month: a bar, then "Fetching
 * Chess.com games · 2025-12 · month 14 of 36 · 412 games so far". Between
 * the months (the Studies, waiting for another Sync) the bar is empty and the
 * line says the step.
 */
export function SyncProgress({ status }: { status: SyncState }) {
  const reading = readSyncProgress(status);
  return (
    <div className={styles.progress}>
      {/* The numbers are in the line under it */}
      <Meter
        segments={
          reading.kind === "months"
            ? [
                { value: reading.number, color: "var(--color-accent)" },
                {
                  value: reading.total - reading.number,
                  color: "var(--color-track)",
                },
              ]
            : []
        }
      />
      <p className={styles.line}>
        {reading.kind === "months" ? (
          <>
            Fetching Chess.com games · {reading.month} ·{" "}
            <span className={styles.strong}>
              month {reading.number} of {reading.total}
            </span>{" "}
            · {games(reading.games)}
          </>
        ) : (
          <>
            {reading.text} · {games(reading.games)}
          </>
        )}
      </p>
    </div>
  );
}
