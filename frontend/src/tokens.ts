/*
 * Typed references to the design tokens in tokens.css (ADR-0005,
 * docs/design/tokens.md). Every value is a `var(--…)` string the browser
 * resolves, never a raw value: react-chessboard and recharts read their
 * colours only from `boardTheme` and `chartTheme`.
 */

/** A reference to one custom property in tokens.css. */
export type TokenRef = `var(--${string})`;

const ref = <Name extends string>(name: Name) => `var(--${name})` as const;

/** Phone layout, for `matchMedia`. CSS writes `@media (max-width: 899.98px)`. */
export const PHONE_QUERY = "(max-width: 899.98px)";
/** Desktop layout; mid-width is the range between this and PHONE_QUERY. */
export const DESKTOP_QUERY = "(min-width: 1100px)";

export const boardTheme = {
  light: ref("color-board-light"),
  dark: ref("color-board-dark"),
  coordOnLight: ref("color-board-coord-on-light"),
  coordOnDark: ref("color-board-coord-on-dark"),
  pieceWhite: ref("color-board-piece-white"),
  lastMove: ref("color-board-last-move"),
  selected: ref("color-board-selected"),
  target: ref("color-board-target"),
  wrongSquare: ref("color-board-wrong-square"),
  arrowBook: ref("color-board-arrow-book"),
  arrowWrong: ref("color-board-arrow-wrong"),
  arrowOutline: ref("color-board-arrow-outline"),
  radius: ref("radius-board"),
  shadow: ref("shadow-board"),
  coordFont: ref("font-sans"),
  coordSize: ref("text-eyebrow-size"),
  coordWeight: ref("text-eyebrow-weight"),
} as const satisfies Record<string, TokenRef>;

export const chartTheme = {
  line: ref("color-chart-line"),
  lineStroke: ref("size-chart-line-stroke"),
  /** The other lines beside the top one (Top 5 over time). */
  seriesStroke: ref("size-chart-series-stroke"),
  area: ref("color-chart-area"),
  areaEnd: ref("color-chart-area-end"),
  grid: ref("color-chart-grid"),
  axis: ref("color-chart-axis"),
  bar: ref("color-chart-bar"),
  win: ref("color-result-win"),
  draw: ref("color-result-draw"),
  loss: ref("color-result-loss"),
  ink: ref("color-ink"),
  barHot: ref("color-chart-bar-hot"),
  barRadius: ref("radius-bar"),
  dotFill: ref("color-surface"),
  font: ref("font-sans"),
  tickSize: ref("text-eyebrow-size"),
  tooltipBackground: ref("color-surface"),
  tooltipRadius: ref("radius-inner"),
  tooltipShadow: ref("shadow-popover"),
  /** Series colours, in order: indigo, coral, mint, amber, violet, sky, slate, pink. */
  series: [
    ref("color-series-1"),
    ref("color-series-2"),
    ref("color-series-3"),
    ref("color-series-4"),
    ref("color-series-5"),
    ref("color-series-6"),
    ref("color-series-7"),
    ref("color-series-8"),
  ],
} as const satisfies Record<string, TokenRef | readonly TokenRef[]>;
