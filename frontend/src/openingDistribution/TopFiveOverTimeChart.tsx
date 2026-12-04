import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { OpeningTrendMonth } from "../backend/backend";
import { chartTheme } from "../tokens";
import { ChartData } from "../ui/ChartData";
import { axisTick, legendStyle, tokenNumber, tooltipStyle } from "./chartStyle";

const HEIGHT = 260;

/**
 * Games per month for the most played openings: the top one a thick accent
 * line, the rest thinner in the series colours, every point a white dot.
 */
export function TopFiveOverTimeChart({
  trends,
  names,
}: {
  trends: readonly OpeningTrendMonth[];
  names: readonly string[];
}) {
  const topStroke = tokenNumber(chartTheme.lineStroke);
  const stroke = tokenNumber(chartTheme.seriesStroke);
  return (
    <>
      <ResponsiveContainer width="100%" height={HEIGHT}>
        <LineChart
          data={[...trends]}
          margin={{ top: 10, right: 16, left: -16, bottom: 0 }}
        >
          <CartesianGrid stroke={chartTheme.grid} vertical={false} />
          <XAxis
            dataKey={"month" satisfies keyof OpeningTrendMonth}
            tick={axisTick}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={axisTick}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
          />
          <Tooltip {...tooltipStyle} cursor={{ stroke: chartTheme.grid }} />
          <Legend
            iconType="circle"
            itemSorter={null}
            wrapperStyle={legendStyle}
            formatter={(name: string) => (
              <span style={{ color: chartTheme.ink }}>{name}</span>
            )}
          />
          {names.map((name, i) => (
            <Line
              key={name}
              type="monotone"
              // The trend's keys are the top openings' names, known only at
              // runtime, so `satisfies` can't check this one
              dataKey={name}
              stroke={chartTheme.series[i % chartTheme.series.length]}
              strokeWidth={i === 0 ? topStroke : stroke}
              dot={{
                r: i === 0 ? 4 : 3,
                fill: chartTheme.dotFill,
                strokeWidth: 2,
              }}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
      <ChartData
        caption="Games per month for the most played openings"
        columns={["Month", ...names]}
        rows={trends.map((t) => [t.month, ...names.map((n) => t[n] ?? 0)])}
      />
    </>
  );
}
