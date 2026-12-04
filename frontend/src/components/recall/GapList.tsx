import {
  formatLine,
  formatDate,
  formatMissRate,
  formatStatus,
  formatSyncChanges,
} from "./format";
import type {
  RecallGap,
  RecallTotals,
  SyncResult,
} from "../../backend/backend";
import Sparkline from "./Sparkline";

type GapListProps = {
  gaps: RecallGap[];
  closedCount: number;
  showClosed: boolean;
  onToggleClosed: () => void;
  totals: RecallTotals;
  selectedKey: string | undefined;
  onSelect: (positionKey: string) => void;
  loading: boolean;
  syncing: boolean;
  syncResult: SyncResult | null;
  practicing: boolean;
  onPractice: () => void;
  /** Opens the Progress panel; null while it can't be opened. */
  onOpenProgress: (() => void) | null;
};

export default function GapList({
  gaps,
  closedCount,
  showClosed,
  onToggleClosed,
  totals,
  selectedKey,
  onSelect,
  loading,
  syncing,
  syncResult,
  practicing,
  onPractice,
  onOpenProgress,
}: GapListProps) {
  const openCount = gaps.filter((gap) => gap.status === "open").length;
  const changes = syncing ? null : formatSyncChanges(syncResult);
  return (
    <>
      <div className="rv-listhead">
        <span className="rv-listtitle">
          {/* The Recall view's title: the Studies flyout focuses it after a pick */}
          <strong data-page-title tabIndex={-1}>
            {openCount} open Recall {openCount === 1 ? "Gap" : "Gaps"}
          </strong>
          <span className="rv-listactions">
            {closedCount > 0 && (
              <label className="rv-switch">
                <input
                  type="checkbox"
                  checked={showClosed}
                  onChange={onToggleClosed}
                />
                <span className="rv-switch-track" />
                Show closed ({closedCount})
              </label>
            )}
            {!practicing && (
              <button
                className="rv-session"
                onClick={onPractice}
                disabled={openCount === 0}
              >
                Practice due gaps
              </button>
            )}
          </span>
        </span>
        <span className="rv-missrate">
          <span>
            Miss Rate <b>{formatMissRate(totals.miss_rate)}</b> ·{" "}
            {totals.analysed} {totals.analysed === 1 ? "game" : "games"}
          </span>
          <button
            className="rv-missrate-open"
            onClick={onOpenProgress ?? undefined}
            disabled={!onOpenProgress}
            title="Show progress: Miss Rate and Miss Depth by month"
          >
            <Sparkline trend={totals.trend} />
          </button>
          <span className="rv-muted">
            {totals.open_gaps} Open · {totals.closed_in_range} Closed in range
          </span>
        </span>
        <span className="rv-muted">
          opponent left book {totals.opponent_left_book} · book completed{" "}
          {totals.book_completed}
          {syncing ? " · Syncing…" : loading && " · updating…"}
        </span>
        {changes && <span className="rv-changes">{changes}</span>}
      </div>

      {gaps.length === 0 && (
        <div className="empty-state">
          <p>
            {closedCount > 0
              ? "Every Recall Gap for these filters is closed"
              : "No Recall Gaps for these filters"}
          </p>
        </div>
      )}

      <div className="rv-rows">
        {gaps.map((gap, i) => (
          <button
            key={gap.position_key}
            type="button"
            className={[
              "rv-row",
              gap.position_key === selectedKey && "active",
              gap.status === "closed" && "closed",
            ]
              .filter(Boolean)
              .join(" ")}
            onClick={() => onSelect(gap.position_key)}
          >
            <span className="rv-rank">{i + 1}</span>
            <span className="rv-main">
              <span className="rv-title">
                {gap.studies.map((s) => s.name).join(", ")}
                <span className={`rv-dot ${gap.color}`} />
              </span>
              <span className="rv-line">{formatLine(gap.path)}</span>
              <span className="rv-moves">
                you:{" "}
                {gap.wrong_moves.map((m) => `${m.san}×${m.count}`).join(", ")} ·
                book: {gap.book_moves.join(" / ")}
              </span>
            </span>
            <span className="rv-count">
              <b>{gap.occurrences}×</b>
              <span className="rv-muted">{formatDate(gap.last_seen)}</span>
              <span className="rv-muted">{formatStatus(gap)}</span>
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
