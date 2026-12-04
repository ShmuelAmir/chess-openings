# ADR-0005: The Frontend Is Styled with Plain CSS Around Design Tokens

**Date:** 2026-12-04  
**Status:** Accepted  
**Context:** How the redesign builds the "Bright coach" visual direction (issues #141, #143)

## Problem

The redesign replaces every stylesheet, so the build can pick any styling technology without a migration penalty. The direction needs pill buttons, segmented controls, rounded cards, phone sheets and a bottom tray, one breakpoint at 900px, and a themed react-chessboard and recharts. Those two libraries take style values as props and style objects, not classes, so the board, the charts and the CSS have to read the same values from one place.

## Options considered

1. **Tailwind, with the palette and type scale as its theme.** Rejected: the board and charts still need values outside class names, so it doesn't remove the need for a second route to the tokens. It also adds a dependency and a build step for a theme with one breakpoint and few kinds of component.
2. **A themed component library (Mantine, Chakra, MUI…).** Rejected: its default look works against pills, 16px cards and Plus Jakarta Sans 800. It's a large dependency for a small app, and the behaviour it would give (sheets, focus trapping) is available natively.
3. **Plain CSS around design tokens as custom properties.** Chosen: no new dependency, and all five redesign prototypes were already written this way.

## Solution

- **`tokens.css` is the only place values are written:** custom properties on `:root`, named by role (`--ink`, `--surface`, `--action`, `--due`, `--pass`, `--miss`, board and chart roles). Raw palette values appear only inside it. Numbers that only JS uses, like the Miss Rate line's stroke width, are custom properties too.
- **`tokens.ts` exports typed references, not values:** `board.dark = "var(--board-dark)"`, `chart.line = "var(--chart-line)"`. react-chessboard's style objects, the piece renderers and recharts' `stroke`/`fill`/`stopColor` take these strings, and the browser resolves them.
- **Scoping is a CSS Module per component.** The only global CSS is `tokens.css`, the font faces and a reset.
- **The breakpoint is written literally:** `@media (max-width: 899.98px)`, since custom properties can't be used in media queries. `tokens.ts` exports a matching `PHONE_QUERY` for `matchMedia`.
- **Sheets and controls use native elements:** `<dialog>` with `showModal()` for the Studies and Game Filters sheets. The verdict tray is a non-modal `aria-live` region, because the board stays playable behind it. Segmented controls and tabs are radio inputs.
- **Fonts are self-hosted** with `@fontsource` (Plus Jakarta Sans, JetBrains Mono), loading only the weights the type scale uses.

## Consequences

- Dark mode isn't designed, but role-named tokens make it a second block of values under a selector, not a rewrite.
- If the accessibility baseline finds a gap in native `<dialog>` behaviour, a headless library (such as Radix) can be added for those components alone. Styling stays as it is.
- Changing the breakpoint means editing every media query plus `PHONE_QUERY`. With one breakpoint that's a search-and-replace.
