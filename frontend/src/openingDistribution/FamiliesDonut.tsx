import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { OpeningCategory } from "../backend/backend";
import { chartTheme } from "../tokens";
import { tokenNumber, tooltipStyle } from "./chartStyle";
import styles from "./FamiliesDonut.module.css";

type CategoryKey = keyof OpeningCategory;

const seriesColor = (i: number) =>
  chartTheme.series[i % chartTheme.series.length] ?? chartTheme.line;

/**
 * Games per opening family as a donut with the total in the middle, and a
 * legend list naming each family with its share in text.
 */
export function FamiliesDonut({
  categories,
  totalGames,
}: {
  categories: readonly OpeningCategory[];
  totalGames: number;
}) {
  const counted = categories.reduce((sum, c) => sum + c.count, 0) || 1;
  const radius = tokenNumber(chartTheme.barRadius);
  return (
    <div className={styles.donut}>
      <div className={styles.ring}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={[...categories]}
              dataKey={"count" satisfies CategoryKey}
              nameKey={"category" satisfies CategoryKey}
              innerRadius="62%"
              outerRadius="100%"
              paddingAngle={2}
              cornerRadius={radius}
              stroke="none"
              isAnimationActive={false}
            >
              {categories.map((c, i) => (
                <Cell key={c.category} fill={seriesColor(i)} />
              ))}
            </Pie>
            <Tooltip
              {...tooltipStyle}
              formatter={(value, name) => [`${String(value)} games`, name]}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className={styles.middle}>
          <span className={styles.total}>{totalGames}</span>
          <span className={styles.unit}>games</span>
        </div>
      </div>
      <ul className={styles.legend}>
        {categories.map((c, i) => (
          <li key={c.category} className={styles.item}>
            <span
              className={styles.swatch}
              style={{ background: seriesColor(i) }}
            />
            <span className={styles.name}>{c.category}</span>
            <span className={styles.share}>
              {Math.round((c.count / counted) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
