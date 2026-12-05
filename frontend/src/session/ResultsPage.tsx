import { useEffect, useRef } from "react";
import { RefreshCw } from "lucide-react";
import type { DrillAttempt, RecallGap, SyncResult } from "../backend/backend";
import { formatLine } from "../components/recall/format";
import { gapName } from "../recall/GapList";
import { sinceSyncText } from "../recall/headerState";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Icon } from "../ui/Icon";
import { resultRow, type ResultRow } from "./sessionText";
import styles from "./ResultsPage.module.css";

export type ResultsPageProps = {
  /** "Practice session done", or the off-schedule drill's. */
  eyebrow: string;
  gaps: readonly RecallGap[];
  attempts: Record<string, DrillAttempt>;
  /** What a Sync that finished during the session changed. */
  synced: SyncResult | null;
  onBack: () => void;
  phone: boolean;
};

const MARK: Record<ResultRow["outcome"], { symbol: string; word: string }> = {
  passed: { symbol: "✓", word: "Passed" },
  failed: { symbol: "✗", word: "Failed" },
  "not-reached": { symbol: "–", word: "Not reached" },
};

/**
 * Every gap of the queue with how it went, and Back to Recall view. No board.
 * The heading takes focus when it opens.
 */
export function ResultsPage({
  eyebrow,
  gaps,
  attempts,
  synced,
  onBack,
  phone,
}: ResultsPageProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const passed = gaps.filter((g) => attempts[g.position_key]?.passed).length;
  const back = (
    <Button variant="primary" size="lg" fullWidth={phone} onClick={onBack}>
      Back to Recall view
    </Button>
  );

  return (
    <div className={styles.page}>
      <div className={styles.column}>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h1 ref={heading} tabIndex={-1} className={styles.title}>
          {passed} of {gaps.length} passed
        </h1>
        <ol className={styles.list}>
          {gaps.map((gap) => {
            const row = resultRow(gap, attempts[gap.position_key]);
            return (
              <Card
                as="li"
                padding="row"
                key={gap.position_key}
                className={`${styles.row} ${styles[row.outcome]}`}
              >
                <span className={styles.mark} aria-hidden="true">
                  {MARK[row.outcome].symbol}
                </span>
                <span className={styles.main}>
                  <span className={styles.name}>{gapName(gap)}</span>
                  <span className={styles.line}>{formatLine(gap.path)}</span>
                </span>
                <span className={styles.outcome}>{row.text}</span>
              </Card>
            );
          })}
        </ol>
        {synced && <SyncDoneCard result={synced} />}
        {!phone && <div>{back}</div>}
      </div>
      {phone && <div className={styles.bottom}>{back}</div>}
    </div>
  );
}

/** Under the results: a Sync finished while the user practised. */
export function SyncDoneCard({ result }: { result: SyncResult }) {
  const changed = sinceSyncText(result);
  return (
    <Card className={styles.sync}>
      <span className={styles.syncIcon}>
        <Icon icon={RefreshCw} size={20} />
      </span>
      <p className={styles.syncText}>
        A Sync finished while you practised.
        {changed && ` ${changed}.`} You'll see them on the Recall view.
      </p>
    </Card>
  );
}
