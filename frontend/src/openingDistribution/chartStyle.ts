// What every Opening Distribution chart shares: ticks, tooltip, and the
// token numbers recharts wants as plain numbers. Colours come from
// `chartTheme` as `var()` references, which the browser resolves in SVG
// presentation attributes.
import type { CSSProperties } from "react";
import { chartTheme, type TokenRef } from "../tokens";

/** A token's value in pixels, for the props recharts takes only as numbers. */
export function tokenNumber(token: TokenRef): number {
  const name = token.slice("var(".length, -1);
  const value = getComputedStyle(document.documentElement).getPropertyValue(
    name,
  );
  return Number.parseFloat(value) || 0;
}

export const axisTick = {
  fill: chartTheme.axis,
  fontFamily: chartTheme.font,
  fontSize: chartTheme.tickSize,
};

/** Opening names down the side of a bar chart, in ink rather than axis grey. */
export const categoryTick = { ...axisTick, fill: chartTheme.ink };

export const tooltipStyle = {
  contentStyle: {
    background: chartTheme.tooltipBackground,
    border: "none",
    borderRadius: chartTheme.tooltipRadius,
    boxShadow: chartTheme.tooltipShadow,
    fontFamily: chartTheme.font,
    fontSize: "var(--text-caption-size)",
    // A long opening label wraps instead of pushing past a phone's edge
    whiteSpace: "normal",
  } satisfies CSSProperties,
  wrapperStyle: { maxWidth: "70%" } satisfies CSSProperties,
  cursor: { fill: chartTheme.grid },
};

/** The legend recharts draws under a chart. */
export const legendStyle: CSSProperties = {
  fontFamily: chartTheme.font,
  fontSize: "var(--text-label-size)",
  fontWeight: "var(--text-label-weight)",
  color: chartTheme.ink,
};

/** Each bar's height in the horizontal bar charts, gap included. */
export const BAR_ROW_HEIGHT = 30;
export const MIN_BAR_CHART_HEIGHT = 220;
/** The opening names' column in the horizontal bar charts. */
export const CATEGORY_AXIS_WIDTH = 150;
