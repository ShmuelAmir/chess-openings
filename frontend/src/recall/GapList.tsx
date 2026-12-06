import { useId, type ReactNode } from "react";
import { ChevronDown, Target } from "lucide-react";
import type { RecallGap, RecallTotals } from "../backend/backend";
import { formatDate, formatLine } from "../components/recall/format";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Chip } from "../ui/Chip";
import { Icon } from "../ui/Icon";
import { Pill, type PillTone } from "../ui/Pill";
import { Skeleton } from "../ui/Skeleton";
import { VisuallyHidden } from "../ui/VisuallyHidden";
import type { GapTag } from "./recallView";
import styles from "./GapList.module.css";

const TAGS: Record<GapTag, { label: string; tone: PillTone }> = {
  new: { label: "New", tone: "new" },
  reopened: { label: "Reopened", tone: "reopened" },
  closed: { label: "Closed", tone: "closed" },
};

type GapListProps = {
  gaps: readonly RecallGap[];
  tags: Record<string, GapTag>;
  /** The Due gaps' position keys; null while unknown. */
  due: readonly string[] | null;
  expandedKey: string | null;
  onToggle: (positionKey: string) => void;
  /** What an expanded row shows under it. */
  detail: (gap: RecallGap) => ReactNode;
  /** A reload is under way: the rows dim. */
  loading: boolean;
};

/** One card per gap, in ranking order. A row expands in place. */
export function GapList({
  gaps,
  tags,
  due,
  expandedKey,
  onToggle,
  detail,
  loading,
}: GapListProps) {
  const dueKeys = new Set(due ?? []);
  return (
    <ol
      className={`${styles.list} ${loading ? styles.dim : ""}`}
      aria-label="Recall Gaps"
      aria-busy={loading}
      // scripts/screenshot.sh waits for it on the plain Recall page
      data-gap-list
    >
      {gaps.map((gap, i) => (
        <GapRow
          key={gap.position_key}
          gap={gap}
          rank={i + 1}
          tag={tags[gap.position_key]}
          due={dueKeys.has(gap.position_key)}
          expanded={gap.position_key === expandedKey}
          onToggle={() => onToggle(gap.position_key)}
        >
          {gap.position_key === expandedKey && detail(gap)}
        </GapRow>
      ))}
    </ol>
  );
}

export function gapName(gap: RecallGap): string {
  return gap.studies.map((s) => s.name).join(", ") || "Recall Gap";
}

function GapRow({
  gap,
  rank,
  tag,
  due,
  expanded,
  onToggle,
  children,
}: {
  gap: RecallGap;
  rank: number;
  tag: GapTag | undefined;
  due: boolean;
  expanded: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const detailId = useId();
  const closed = gap.status === "closed";
  return (
    <Card
      as="li"
      padding="row"
      state={expanded ? "open" : closed ? "faded" : undefined}
      className={styles.card}
    >
      <button
        type="button"
        className={styles.row}
        aria-expanded={expanded}
        aria-controls={expanded ? detailId : undefined}
        onClick={onToggle}
      >
        <span className={styles.rank}>
          <VisuallyHidden>Rank </VisuallyHidden>
          {rank}
        </span>
        <span className={styles.main}>
          <span className={styles.name}>
            <span className={styles.nameText}>{gapName(gap)}</span>
            {tag && (
              <Pill tone={TAGS[tag].tone} size="sm">
                {TAGS[tag].label}
              </Pill>
            )}
          </span>
          <span className={styles.line}>{formatLine(gap.path)}</span>
        </span>
        <span className={styles.side}>
          <span className={styles.count}>
            {gap.occurrences}×<VisuallyHidden> seen</VisuallyHidden>
          </span>
          {due ? (
            <Pill tone="due" size="sm">
              Due
            </Pill>
          ) : (
            <span className={styles.status}>
              {closed
                ? `Closed ${formatDate(gap.closed_at)}`
                : `${gap.progress}/${gap.games_to_close} since last miss`}
            </span>
          )}
        </span>
        <Icon
          icon={ChevronDown}
          size={20}
          className={`${styles.chevron} ${expanded ? styles.up : ""}`}
        />
      </button>
      {expanded && (
        <div id={detailId} className={styles.detail}>
          {children}
        </div>
      )}
    </Card>
  );
}

/** Grey rows while the Recall view first loads. */
export function GapListSkeleton() {
  return (
    <div className={styles.list} aria-busy="true">
      <VisuallyHidden>Loading your Recall Gaps</VisuallyHidden>
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} shape="row" />
      ))}
    </div>
  );
}

function ShowClosed({
  closedCount,
  showClosed,
  onToggle,
}: {
  closedCount: number;
  showClosed: boolean;
  onToggle: () => void;
}) {
  return closedCount > 0 ? (
    <Chip pressed={showClosed} onClick={onToggle}>
      Show Closed ({closedCount})
    </Chip>
  ) : null;
}

type ClosedToggle = {
  closedCount: number;
  showClosed: boolean;
  onToggleClosed: () => void;
};

/**
 * Under the list, or in its place: the totals; No Recall Gaps with the
 * totals; or No Recall Gaps for these filters with Clear filters.
 */
export function GapTotalsRow(
  props: ClosedToggle &
    (
      | { kind: "totals"; totals: RecallTotals }
      | {
          kind: "empty";
          totals: RecallTotals;
          /** The one Study picked, if any. */
          study: string | null;
          onShowAllStudies: () => void;
        }
      | { kind: "filtered"; onClearFilters: () => void }
    ),
) {
  const closed = (
    <ShowClosed
      closedCount={props.closedCount}
      showClosed={props.showClosed}
      onToggle={props.onToggleClosed}
    />
  );
  switch (props.kind) {
    case "totals": {
      const { totals } = props;
      return (
        <div className={styles.totals}>
          <span>
            {totals.analysed} {totals.analysed === 1 ? "game" : "games"}{" "}
            analysed · {totals.open_gaps} Open · {totals.closed_in_range} Closed
            in range · opponent left book {totals.opponent_left_book} · book
            completed {totals.book_completed}
          </span>
          {closed}
        </div>
      );
    }
    case "empty": {
      const { totals } = props;
      return (
        <Card className={styles.empty}>
          <div className={styles.emptyHead}>
            <span className={styles.tile}>
              <Icon icon={Target} size={20} />
            </span>
            <h2 className={styles.emptyTitle}>
              {props.study
                ? `No Recall Gaps in ${props.study}`
                : "No Recall Gaps"}
            </h2>
            {props.study && (
              <Button size="sm" onClick={props.onShowAllStudies}>
                Show All Studies
              </Button>
            )}
          </div>
          <dl className={styles.cells}>
            <Cell label="Games analysed" value={totals.analysed} />
            <Cell label="Player errors" value={0} />
            <Cell
              label="Opponent left book"
              value={totals.opponent_left_book}
            />
            <Cell label="Book completed" value={totals.book_completed} />
          </dl>
          {props.closedCount > 0 && (
            <div className={styles.emptyFoot}>{closed}</div>
          )}
        </Card>
      );
    }
    case "filtered":
      return (
        <Card className={styles.filtered}>
          <h2 className={styles.emptyTitle}>
            No Recall Gaps for these filters
          </h2>
          <Button size="sm" onClick={props.onClearFilters}>
            Clear filters
          </Button>
          {closed}
        </Card>
      );
  }
}

function Cell({ label, value }: { label: string; value: number }) {
  return (
    <div className={styles.cell}>
      <dt className={styles.cellLabel}>{label}</dt>
      <dd className={styles.cellValue}>{value}</dd>
    </div>
  );
}
