import {
  Bar,
  BarChart,
  Legend,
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
  legendStyle,
  MIN_BAR_CHART_HEIGHT,
  tokenNumber,
  tooltipStyle,
} from "./chartStyle";
import { shortLabel } from "./shortLabel";

type RowKey = keyof OpeningDistributionRow;

const LEGEND_HEIGHT = 28;

/** Each opening's wins, draws and losses as one 100%-stacked bar. */
export function ResultsByOpeningChart({
  rows,
}: {
  rows: readonly OpeningDistributionRow[];
}) {
  const radius = tokenNumber(chartTheme.barRadius);
  return (
    <ResponsiveContainer
      width="100%"
      height={
        Math.max(MIN_BAR_CHART_HEIGHT, rows.length * BAR_ROW_HEIGHT) +
        LEGEND_HEIGHT
      }
    >
      <BarChart
        data={rows}
        layout="vertical"
        stackOffset="expand"
        margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
        barCategoryGap={6}
        maxBarSize={22}
      >
        <XAxis
          type="number"
          tick={axisTick}
          axisLine={false}
          tickLine={false}
          tickFormatter={(share: number) => `${Math.round(share * 100)}%`}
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
        <Tooltip {...tooltipStyle} />
        <Legend
          iconType="circle"
          itemSorter={null}
          wrapperStyle={legendStyle}
          formatter={(name: string) => (
            <span style={{ color: chartTheme.ink }}>{name}</span>
          )}
        />
        <Bar
          dataKey={"wins" satisfies RowKey}
          name="Wins"
          stackId="result"
          fill={chartTheme.win}
          radius={[radius, 0, 0, radius]}
          isAnimationActive={false}
        />
        <Bar
          dataKey={"draws" satisfies RowKey}
          name="Draws"
          stackId="result"
          fill={chartTheme.draw}
          isAnimationActive={false}
        />
        <Bar
          dataKey={"losses" satisfies RowKey}
          name="Losses"
          stackId="result"
          fill={chartTheme.loss}
          radius={[0, radius, radius, 0]}
          isAnimationActive={false}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
