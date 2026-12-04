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
import type { OpeningDistributionRow } from "../backend/backend";
import { chartTheme } from "../tokens";
import {
  axisTick,
  BAR_ROW_HEIGHT,
  CATEGORY_AXIS_WIDTH,
  categoryTick,
  MIN_BAR_CHART_HEIGHT,
  tokenNumber,
  tooltipStyle,
} from "./chartStyle";
import { shortLabel } from "./shortLabel";

type RowKey = keyof OpeningDistributionRow;

/** Games per opening as horizontal bars, the most played in the accent. */
export function MostPlayedChart({
  rows,
}: {
  rows: readonly OpeningDistributionRow[];
}) {
  const radius = tokenNumber(chartTheme.barRadius);
  return (
    <ResponsiveContainer
      width="100%"
      height={Math.max(MIN_BAR_CHART_HEIGHT, rows.length * BAR_ROW_HEIGHT)}
    >
      <BarChart
        data={rows}
        layout="vertical"
        margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
        barCategoryGap={6}
        maxBarSize={22}
      >
        <CartesianGrid stroke={chartTheme.grid} horizontal={false} />
        <XAxis
          type="number"
          tick={axisTick}
          axisLine={false}
          tickLine={false}
          allowDecimals={false}
        />
        <YAxis
          type="category"
          dataKey={"opening" satisfies RowKey}
          width={CATEGORY_AXIS_WIDTH}
          tick={categoryTick}
          tickFormatter={shortLabel}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip {...tooltipStyle} formatter={(value) => [value, "Games"]} />
        <Bar
          dataKey={"games" satisfies RowKey}
          radius={[0, radius, radius, 0]}
          isAnimationActive={false}
        >
          {rows.map((row, i) => (
            <Cell
              key={row.opening}
              fill={i === 0 ? chartTheme.line : chartTheme.bar}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
