import { useId } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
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
import { missRatePoints, type MissRatePoint } from "./progressData";

type PointKey = keyof MissRatePoint;

/**
 * The monthly Miss Rate over the last 12 months: a thick accent line over an
 * accent fill that fades out, white dots with an accent ring. A month with too
 * few games is a break in the line.
 */
export function MissRateChart({
  trend,
  height,
}: {
  trend: readonly TrendMonth[];
  height: number;
}) {
  const points = missRatePoints(trend);
  // useId's characters aren't all allowed in url(#…)
  const gradientId = `miss-rate-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const highest = Math.max(0, ...points.map((p) => p.rate ?? 0));
  // Round tens, with room above the highest point
  const step = highest + 5 > 50 ? 20 : 10;
  const top = Math.max(step, Math.ceil((highest + 5) / step) * step);
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);
  return (
    <>
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart
          data={points}
          margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={chartTheme.area} />
              <stop offset="100%" stopColor={chartTheme.areaEnd} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={chartTheme.grid} vertical={false} />
          <XAxis
            dataKey={"label" satisfies PointKey}
            tick={axisTick}
            axisLine={false}
            tickLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            domain={[0, top]}
            ticks={ticks}
            tick={axisTick}
            axisLine={false}
            tickLine={false}
            unit="%"
            allowDecimals={false}
          />
          <Tooltip
            {...tooltipStyle}
            separator=": "
            cursor={{ stroke: chartTheme.grid }}
            // Recharts types a point's payload loosely; it is the row of
            // `data` the point was drawn from, so a MissRatePoint
            labelFormatter={(_label, payload) =>
              (payload[0]?.payload as MissRatePoint | undefined)?.name ?? ""
            }
            formatter={(value, _name, item) => {
              // The row of `data` again, as above
              const { games } = item.payload as MissRatePoint;
              return [
                `${String(value)}% of ${games} ${games === 1 ? "game" : "games"}`,
                "Miss Rate",
              ];
            }}
          />
          <Area
            type="monotone"
            dataKey={"rate" satisfies PointKey}
            name="Miss Rate"
            stroke={chartTheme.line}
            strokeWidth={tokenNumber(chartTheme.lineStroke)}
            fill={`url(#${gradientId})`}
            dot={{
              r: 4,
              fill: chartTheme.dotFill,
              stroke: chartTheme.line,
              strokeWidth: 2,
            }}
            activeDot={{
              r: 5,
              fill: chartTheme.dotFill,
              stroke: chartTheme.line,
              strokeWidth: 2,
            }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
      <ChartData
        caption="Miss Rate by month"
        columns={["Month", "Miss Rate", "Games"]}
        rows={points.map((p) => [
          p.name,
          p.rate === null ? "too few games" : `${p.rate}%`,
          p.games,
        ])}
      />
    </>
  );
}
