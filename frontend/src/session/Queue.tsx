import type { DrillAttempt, RecallGap } from "../backend/backend";
import { gapName } from "../recall/GapList";
import { VisuallyHidden } from "../ui/VisuallyHidden";
import styles from "./Queue.module.css";

export type QueueProps = {
  queue: readonly RecallGap[];
  index: number;
  attempts: Record<string, DrillAttempt>;
};

type Mark = "pass" | "fail" | "current" | "waiting";

function mark(
  gap: RecallGap,
  i: number,
  { index, attempts }: Omit<QueueProps, "queue">,
): Mark {
  const attempt = attempts[gap.position_key];
  if (attempt) return attempt.passed ? "pass" : "fail";
  return i === index ? "current" : "waiting";
}

const SYMBOL: Record<Mark, string> = {
  pass: "✓",
  fail: "✗",
  current: "▸",
  waiting: "",
};
const WORDS: Record<Mark, string> = {
  pass: "passed",
  fail: "failed",
  current: "current",
  waiting: "not yet",
};

/** Desktop: every gap of the session down the left of the board, ticking off as it goes. */
export function QueueColumn(props: QueueProps) {
  return (
    <nav className={styles.column} aria-label="Queue">
      <p className={styles.eyebrow}>Queue</p>
      <ol className={styles.list}>
        {props.queue.map((gap, i) => {
          const m = mark(gap, i, props);
          return (
            <li
              key={gap.position_key}
              className={`${styles.item} ${styles[m] ?? ""}`}
              aria-current={m === "current" ? "step" : undefined}
            >
              <span className={styles.mark} aria-hidden="true">
                {SYMBOL[m]}
              </span>
              <span className={styles.name}>{gapName(gap)}</span>
              <VisuallyHidden>, {WORDS[m]}</VisuallyHidden>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/**
 * Mid-width and phone: the queue as a row of chips above the board. They are
 * read, not tapped. On phone the row scrolls sideways, so it takes focus to
 * be scrolled by keyboard.
 */
export function QueueChips({
  phone,
  ...props
}: QueueProps & { phone: boolean }) {
  return (
    <div className={`${styles.chipsRow} ${phone ? styles.phone : ""}`}>
      {!phone && (
        <p className={styles.eyebrow} aria-hidden="true">
          Queue
        </p>
      )}
      <ol
        className={styles.chips}
        aria-label="Queue"
        // A row that scrolls must be reachable by keyboard to be scrolled
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={phone ? 0 : undefined}
      >
        {props.queue.map((gap, i) => {
          const m = mark(gap, i, props);
          return (
            <li
              key={gap.position_key}
              className={`${styles.chip} ${styles[m] ?? ""}`}
              aria-current={m === "current" ? "step" : undefined}
            >
              {SYMBOL[m] && m !== "current" && (
                <span aria-hidden="true">{SYMBOL[m]} </span>
              )}
              {gapName(gap)}
              <VisuallyHidden>, {WORDS[m]}</VisuallyHidden>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Session loading: grey chips in place of the queue. */
export function QueueSkeleton() {
  return (
    <div className={styles.chipsRow} aria-hidden="true">
      <div className={styles.chips}>
        {[0, 1, 2].map((i) => (
          <span key={i} className={`${styles.chip} ${styles.grey}`} />
        ))}
      </div>
    </div>
  );
}
