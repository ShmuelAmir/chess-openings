import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import type { RecallTotals } from "../backend/backend";
import { formatMissRate } from "../components/recall/format";
import { ChartCard } from "../openingDistribution/ChartCard";
import { Icon } from "../ui/Icon";
import { MissDepthChart } from "./MissDepthChart";
import { MissRateChart } from "./MissRateChart";
import { missRateChange, ratedMonths } from "./progressData";
import styles from "./ProgressPanel.module.css";

const CHART_HEIGHT = { desktop: 220, phone: 170 };

type ProgressPanelProps = {
  totals: RecallTotals;
  /** The date range picked, "Last 3 months": the headline counts it, the charts don't. */
  period: string;
  phone: boolean;
};

/**
 * The Progress tab: the Miss Rate as a headline stat, then the monthly Miss
 * Rate and the Miss Depth over the last 12 months, side by side (stacked on
 * phone).
 */
export function ProgressPanel({ totals, period, phone }: ProgressPanelProps) {
  const height = phone ? CHART_HEIGHT.phone : CHART_HEIGHT.desktop;
  return (
    <div className={styles.panel}>
      <HeadlineStat totals={totals} period={period} />
      <div className={styles.charts}>
        <ChartCard title="Miss Rate by month">
          <p className={styles.caption}>The last 12 months, any date range</p>
          <MissRateChart trend={totals.trend} height={height} />
          {ratedMonths(totals.trend) < 2 && (
            <p className={styles.note}>
              The trend shows once you have 2 months of games
            </p>
          )}
        </ChartCard>
        <ChartCard title="Miss Depth">
          <p className={styles.caption}>
            Which move you leave the Book on, over the last 12 months
          </p>
          <MissDepthChart trend={totals.trend} height={height} />
        </ChartCard>
      </div>
    </div>
  );
}

/** "24%", what it counts, and how far it moved since the first month of the trend. */
function HeadlineStat({
  totals,
  period,
}: {
  totals: RecallTotals;
  period: string;
}) {
  const change = missRateChange(totals.trend);
  return (
    <div className={styles.headline}>
      <p className={styles.stat}>{formatMissRate(totals.miss_rate)}</p>
      <div className={styles.headlineText}>
        <p className={styles.headlineLabel}>
          Miss Rate · {period}
          <span className={styles.muted}>
            {" "}
            · {totals.analysed} {totals.analysed === 1 ? "game" : "games"}
          </span>
        </p>
        {change && <Change {...change} />}
      </div>
    </div>
  );
}

function Change({ points, since }: { points: number; since: string }) {
  if (points === 0)
    return (
      <p className={styles.change}>
        <Icon icon={Minus} size={16} />
        No change since {since}
      </p>
    );
  const down = points < 0;
  const size = Math.abs(points);
  return (
    <p className={`${styles.change} ${down ? styles.better : styles.worse}`}>
      <Icon icon={down ? TrendingDown : TrendingUp} size={16} />
      {down ? "Down" : "Up"} {size} {size === 1 ? "point" : "points"} since{" "}
      {since}
    </p>
  );
}
