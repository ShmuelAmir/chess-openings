import { TrendingDown, TrendingUp } from "lucide-react";
import type { GameFilters, RecallTotals } from "../backend/backend";
import { formatMissRate } from "../components/recall/format";
import { Banner } from "../ui/Banner";
import { Icon } from "../ui/Icon";
import { SegmentedControl } from "../ui/SegmentedControl";
import { VisuallyHidden } from "../ui/VisuallyHidden";
import { GameFiltersBar } from "./GameFilters";
import { MissRateSpark } from "./MissRateSpark";
import { PractiseSlot } from "./PractiseSlot";
import { missRateTrend, type PractiseSlot as Slot } from "./headerState";
import styles from "./RecallHeader.module.css";

export type RecallTab = "gaps" | "progress";

const TABS = [
  { value: "gaps", label: "Recall Gaps" },
  { value: "progress", label: "Progress" },
] as const;

type RecallHeaderProps = {
  /** The Study picked, or All Studies. */
  title: string;
  /** null until the view has loaded. */
  totals: RecallTotals | null;
  slot: Slot;
  onPractise: () => void;
  filters: GameFilters;
  onFiltersChange: (filters: GameFilters) => void;
  practising: boolean;
  /** "12 new games · 2 new gaps · …", or null for no banner. */
  sinceSync: string | null;
  onDismissSinceSync: () => void;
  tab: RecallTab;
  onTabChange: (tab: RecallTab) => void;
  /** On phone the dock holds the Practise slot and the Game Filters, and the title is for assistive tech only. */
  phone: boolean;
  /** No Study in the Repertoire: no Miss Rate, Practise slot, chips or tabs. */
  emptyRepertoire?: boolean;
  /** Chess.com months the last Sync couldn't fetch: "· N months missing". */
  missingMonths?: number | null;
};

/**
 * The Recall view's header: the title, the Miss Rate (which opens the
 * Progress tab), the Practise slot, the Game Filter chips, the "Since last
 * Sync" banner and the Recall Gaps | Progress tabs.
 */
export function RecallHeader({
  title,
  totals,
  slot,
  onPractise,
  filters,
  onFiltersChange,
  practising,
  sinceSync,
  onDismissSinceSync,
  tab,
  onTabChange,
  phone,
  emptyRepertoire = false,
  missingMonths = null,
}: RecallHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.top}>
        <div className={styles.heading}>
          {/* The Studies flyout focuses the title after a pick */}
          <h1
            className={phone ? styles.hiddenTitle : styles.title}
            data-page-title
            tabIndex={-1}
          >
            {title}
          </h1>
          {emptyRepertoire ? (
            <p className={styles.muted}>No Repertoire to check games against</p>
          ) : (
            totals && (
              <MissRate
                totals={totals}
                missingMonths={missingMonths}
                disabled={practising}
                onOpen={() => onTabChange("progress")}
              />
            )
          )}
        </div>
        {!phone && !emptyRepertoire && (
          <PractiseSlot slot={slot} onPractise={onPractise} />
        )}
      </div>
      {!phone && !emptyRepertoire && (
        <GameFiltersBar
          filters={filters}
          disabled={practising}
          onChange={onFiltersChange}
        />
      )}
      {sinceSync && (
        <Banner onDismiss={onDismissSinceSync}>
          <strong>Since last Sync:</strong> {sinceSync}
        </Banner>
      )}
      {!emptyRepertoire && (
        <SegmentedControl
          label="Recall view"
          className={styles.tabs}
          options={TABS}
          value={tab}
          disabled={practising}
          onChange={onTabChange}
        />
      )}
    </header>
  );
}

/** "Miss Rate 24% ↗ ↓ from 29% · 76 games", a button to the Progress tab. */
function MissRate({
  totals,
  missingMonths,
  disabled,
  onOpen,
}: {
  totals: RecallTotals;
  missingMonths: number | null;
  disabled: boolean;
  onOpen: () => void;
}) {
  const trend = missRateTrend(totals.trend);
  return (
    <button
      type="button"
      className={styles.missRate}
      disabled={disabled}
      onClick={onOpen}
    >
      Miss Rate{" "}
      <b className={styles.rate}>{formatMissRate(totals.miss_rate)}</b>
      <MissRateSpark trend={totals.trend} />
      {trend && trend.direction !== "flat" && (
        <span
          className={trend.direction === "down" ? styles.better : styles.worse}
        >
          <Icon
            icon={trend.direction === "down" ? TrendingDown : TrendingUp}
            size={16}
          />
          <VisuallyHidden>
            {trend.direction === "down" ? "down" : "up"}{" "}
          </VisuallyHidden>
          from {formatMissRate(trend.from)}
        </span>
      )}
      <span className={styles.muted}>
        · {totals.analysed} {totals.analysed === 1 ? "game" : "games"}
      </span>
      {missingMonths !== null && (
        <span className={styles.missing}>
          · {missingMonths} {missingMonths === 1 ? "month" : "months"} missing
        </span>
      )}
      <VisuallyHidden>. Show Progress</VisuallyHidden>
    </button>
  );
}
