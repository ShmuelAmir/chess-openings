import type { TrendMonth } from "../backend/backend";
import { missRateRuns } from "../components/recall/format";
import styles from "./MissRateSpark.module.css";

const WIDTH = 72;
const HEIGHT = 20;
const PAD = 2;

export type MissRateSparkProps = {
  /** Oldest month first. */
  trend: TrendMonth[];
};

/**
 * The Miss Rate's last 12 months as a small line, beside the Miss Rate in the
 * Recall view's header. Months without a Miss Rate (too few games) are gaps in
 * the line. Decorative: the trend is also said in words beside it.
 */
export function MissRateSpark({ trend }: MissRateSparkProps) {
  if (trend.length === 0) return null;
  const step = trend.length > 1 ? (WIDTH - 2 * PAD) / (trend.length - 1) : 0;
  const points = trend.map((m, i) => ({
    ...m,
    x: PAD + i * step,
    // A higher Miss Rate sits higher
    y:
      m.miss_rate === null
        ? null
        : HEIGHT - PAD - m.miss_rate * (HEIGHT - 2 * PAD),
  }));

  return (
    <svg
      className={styles.spark}
      width={WIDTH}
      height={HEIGHT}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      aria-hidden="true"
      focusable="false"
    >
      {missRateRuns(points).map((run) => (
        <polyline
          key={run[0].month}
          className={styles.line}
          points={run.map((p) => `${p.x},${p.y}`).join(" ")}
        />
      ))}
      {points.map(
        (p) =>
          p.y !== null && (
            <circle
              key={p.month}
              className={styles.dot}
              cx={p.x}
              cy={p.y}
              r={1.5}
            />
          ),
      )}
    </svg>
  );
}
