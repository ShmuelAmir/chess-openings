import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TrendMonth } from "../backend/backend";
import {
  axisTick,
  tokenNumber,
  tooltipStyle,
} from "../openingDistribution/chartStyle";
import { chartTheme } from "../tokens";
import { ChartData } from "../ui/ChartData";
import { missDepthBars, type MissDepthBar } from "./progressData";
import styles from "./ProgressPanel.module.css";

type BarKey = keyof MissDepthBar;

/**
 * Misses per move over the last 12 months, the earliest (2nd–3rd move) in the
 * hot colour. The legend under it names them, so the colour isn't the only
 * signal.
 */
export function MissDepthChart({
  trend,
  height,
}: {
  trend: readonly TrendMonth[];
  height: number;
}) {
  const bars = missDepthBars(trend);
  const radius = tokenNumber(chartTheme.barRadius);
  return (
    <>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart
          data={bars}
          margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
        >
          <CartesianGrid stroke={chartTheme.grid} vertical={false} />
          <XAxis
            dataKey={"move" satisfies BarKey}
            tick={axisTick}
            axisLine={false}
            tickLine={false}
            interval={0}
          />
          <YAxis
            tick={axisTick}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
          />
          <Tooltip
            {...tooltipStyle}
            separator=": "
            labelFormatter={(_label, payload) => {
              // Recharts types a bar's payload loosely; it is the row of
              // `data` the bar was drawn from, so a MissDepthBar
              const move = (payload[0]?.payload as MissDepthBar | undefined)
                ?.move;
              return move === "10+"
                ? "Your 10th move or later"
                : `Your ${move ?? ""} move`;
            }}
            formatter={(value) => [value, "Misses"]}
          />
          <Bar
            dataKey={"misses" satisfies BarKey}
            radius={[radius, radius, 0, 0]}
            isAnimationActive={false}
          >
            {bars.map((bar) => (
              <Cell
                key={bar.move}
                fill={bar.earliest ? chartTheme.barHot : chartTheme.bar}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <ChartData
        caption="Misses by the move you left the Book on"
        columns={["Move", "Misses"]}
        rows={bars.map((bar) => [bar.move, bar.misses])}
      />
      <ul className={styles.legend}>
        <li>
          <span
            className={`${styles.swatch} ${styles.swatchHot}`}
            aria-hidden="true"
          />
          2nd–3rd move: the earliest misses
        </li>
        <li>
          <span className={styles.swatch} aria-hidden="true" />
          Later moves
        </li>
      </ul>
    </>
  );
}
