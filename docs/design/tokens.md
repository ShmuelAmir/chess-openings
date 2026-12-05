# Design tokens

From [Design tokens and component inventory](https://github.com/ShmuelAmir/chess-openings/issues/151), which includes the colour changes from [Accessibility baseline](https://github.com/ShmuelAmir/chess-openings/issues/150). The mechanism is [ADR-0005](../adr/0005-styling-plain-css-tokens.md): `tokens.css` holds every value as custom properties on `:root`, and `tokens.ts` exports typed `var()` references for react-chessboard and recharts. Where a prototype disagrees with this file, this file wins.

## Rules

- **One tier, roles only.** Every raw value appears once, in `tokens.css`. There is no palette layer (no `--indigo-600`). Two roles that share a value today still get a property each.
- **Names:** `--<category>-<role>[-<modifier>]`. Categories: `color`, `font`, `text`, `weight`, `space`, `radius`, `shadow`, `border`, `motion`, `z`, `size` (plus the composite `pad-` and `gap-` roles and `focus-ring-`).
- **Domain colours carry glossary names** (Due, Pass, Fail, Book move, wrong move, game result), never a generic `success` or `danger`. Each has up to four parts: `-fill`, `-on` (text on the fill), `-text` (text on white or a tint), `-tint`.
- **`tokens.ts`** exports `boardTheme` and `chartTheme`, every value a `var(--…)` reference. react-chessboard and recharts read only from these.

## Breakpoints

Custom properties can't go in `@media`, so breakpoints aren't tokens:

- `tokens.ts` exports `PHONE_QUERY` = `(max-width: 899.98px)` and `DESKTOP_QUERY` = `(min-width: 1100px)`. Mid-width is the range between them. CSS writes the same queries literally. The `.98` follows ADR-0005, so a fractional width at browser zoom never falls between two layouts.
- The 1000px step is a literal `(max-width: 999.98px)` in the Opening Distribution and Settings modules only.
- `tokens.css` lists all three in a comment.

## Colour

| Token | Value | Use |
| --- | --- | --- |
| `--color-page` | `#f4f5fb` | Page background |
| `--color-surface` | `#ffffff` | Cards, sidebar, rail, sheets, dock, tray |
| `--color-surface-hover` | `#fafaff` | Row and rail-button hover |
| `--color-surface-inset` | `#f4f5fb` | Cells inside a card (Sync 2×2, empty totals) |
| `--color-surface-faded` | `#f8f8fc` | A Study marked not repertoire |
| `--color-ink` | `#1b1d3a` | Text |
| `--color-ink-muted` | `#666a8e` | Secondary text |
| `--color-rule` | `#e4e6f3` | Card borders and rules (decorative) |
| `--color-rule-soft` | `#f0f1f9` | Row dividers inside a card or table |
| `--color-control-border` | `#868aad` | Switch track off, text fields (3:1) |
| `--color-track` | `#e9eaf5` | Segmented-control track, meter and progress tracks |
| `--color-skeleton` | `#e9eaf5` | Skeleton bars |
| `--color-scrim` | `rgba(27,29,58,.35)` | Behind a sheet |
| `--color-accent` | `#4f46e5` | Actions, active tab, links |
| `--color-on-accent` | `#ffffff` | Text on accent |
| `--color-accent-tint` | `#ecebfd` | Active nav, chip on, tags |
| `--color-accent-border` | `#c9c6fb` | Chip on, open gap card |
| `--color-accent-bright` | `#6d64ff` | Start of the Sync progress gradient |
| `--color-focus` | `#4f46e5` | Focus ring |
| `--color-due-fill` / `--color-due-on` | `#ff6b4a` / `#1b1d3a` | Due pill and badge: navy text on coral |
| `--color-pass-text` / `-tint` / `-graphic` | `#0b7a5a` / `#e3f8f0` / `#0f9e74` | Pass verdict text, its background, icons |
| `--color-fail-text` / `-tint` / `-graphic` | `#c92a2a` / `#ffe9e6` / `#e8453c` | Fail verdict, save failed, load errors |
| `--color-book-text` / `-tint` | `#0b7a5a` / `#e3f8f0` | Book-move pills, the "also Book" note |
| `--color-wrong-text` / `-tint` | `#c92a2a` / `#ffe9e6` | Wrong-move pills |
| `--color-result-win` / `-draw` / `-loss` | `#0f9e74` / `#868aad` / `#ff6b4a` | Results bar, dot timeline |
| `--color-result-win-text` / `-win-tint` | `#0b7a5a` / `#e3f8f0` | Score pill at 50% or more, Sync "✓ Up to date" |
| `--color-result-loss-text` / `-loss-tint` | `#c2410c` / `#fff1ec` | Score pill under 50% |
| `--color-warning-text` / `-tint` | `#8a2a17` / `#fff1ec` | ⚠ Partial Sync, Sync failed, warning strips |
| `--color-notice-tint` / `-border` | `#fff4e5` / `#ffd9a8` | "Since last Sync" banner |
| `--color-brand-chesscom` | `#5d9948` | Chess.com account icon only |

### Board (`boardTheme`)

| Token | Value |
| --- | --- |
| `--color-board-light` / `--color-board-dark` | `#eceeff` / `#8f97e0` |
| `--color-board-coord-on-light` / `-on-dark` | `#5c64b8` / `#1b1d3a` |
| `--color-board-piece-white` | `#ffffff` |
| `--color-board-last-move` / `--color-board-selected` | `rgba(255,196,0,.5)` / `rgba(255,196,0,.65)` |
| `--color-board-target` | `rgba(79,70,229,.45)` (dot) |
| `--color-board-wrong-square` | `rgba(250,82,82,.55)` |
| `--color-board-arrow-book` / `-arrow-wrong` | `#12b886` / `rgba(232,69,60,.85)` |
| `--color-board-arrow-outline` | `#ffffff` (thin outline on every arrow) |

### Charts (`chartTheme`)

| Token | Value |
| --- | --- |
| `--color-chart-line` | `#4f46e5` (Miss Rate, top opening) |
| `--color-chart-area` | `rgba(79,70,229,.2)`, fading to transparent |
| `--color-chart-grid` | `#eef0fb` |
| `--color-chart-axis` | `#666a8e` |
| `--color-chart-bar` | `#7c83d9` (Miss Depth bars, the "rest" bars in Most played) |
| `--color-chart-bar-hot` | `#ff6b4a` (earliest misses, named in a legend) |
| `--color-series-1` … `-8` | `#4f46e5` indigo, `#ff6b4a` coral, `#0f9e74` mint, `#f5a524` amber, `#a855f7` violet, `#0ea5e9` sky, `#94a3b8` slate, `#e879f9` pink |

JS-only numbers, such as the Miss Rate stroke width (3.5px, `--size-chart-line-stroke`) and the other lines in Top 5 over time (2.25px, `--size-chart-series-stroke`), are custom properties too (ADR-0005). The Miss Rate spark's line is `--size-spark-stroke` (2px).

## Type

- `--font-sans`: "Plus Jakarta Sans", system-ui, sans-serif.
- `--font-mono`: "JetBrains Mono", ui-monospace, monospace.
- `@fontsource` weights: Sans 400 / 600 / 700 / 800, Mono 400 / 600.
- Weights: `--weight-regular` 400, `--weight-semibold` 600, `--weight-bold` 700, `--weight-heavy` 800.

Each role sets `-size`, and where needed `-weight`, `-tracking` and `-leading`:

| Role | Size | Weight / tracking / leading | Used for |
| --- | --- | --- | --- |
| `--text-eyebrow` | 11 | 700, uppercase, 0.08em | Eyebrows, tags, badges, table headers, axis ticks, coordinates |
| `--text-caption` | 12 | 600 | Chips, small pills, tooltips |
| `--text-label` | 13 | 600 | Nav, pills, segments, legend, table cells, banner |
| `--text-body` | 14 | 400, leading 1.45 | Body |
| `--text-title` | 17 | 800, −0.02em | Gap titles, card and panel titles, big buttons |
| `--text-stat` | 24 | 800, −0.02em, leading 1.1 | Tile values, totals, donut centre |
| `--text-page-title` | 28 (phone 22) | 800, −0.02em, leading 1.15 | Page title |
| `--text-headline` | 48 (phone 36) | 800, −0.02em, leading 1 | Miss Rate headline, Due count |

Phone sizes override the property in a `PHONE_QUERY` block, not with `clamp()`, because the pane's width jumps at each breakpoint.

## Spacing

- A 2px grid: `--space-2` `-4` `-6` `-8` `-10` `-12` `-14` `-16` `-20` `-24` `-28` `-32` `-48`. Odd prototype paddings round down (7px 14px → 6px 14px).
- Composite roles: `--pad-main` 28px 36px (phone 16px), `--pad-gap-row` 14px 18px, `--pad-card` 16px, `--gap-cards` 10px, `--gap-section` 14px.

## Radius

| Token | Value | Use |
| --- | --- | --- |
| `--radius-pill` | 999px | Buttons, chips, pills, segments, inputs, meters |
| `--radius-card` | 16px | Every card, tile, banner, strip, flyout, menu |
| `--radius-sheet` | 20px | Top corners of sheet, dock, tray |
| `--radius-board` | 14px | Board; 0 at full width on phone |
| `--radius-inner` | 12px | Nav links, queue items, list boxes inside a card, tooltips, inset cells |
| `--radius-small` | 8px | Logo mark, step number, small icons |
| `--radius-bar` | 6px | Chart bar ends |
| `--radius-round` | 50% | Avatar, dots, switch knob |

## Border and focus

- `--border-control` 1.5px (chips, buttons, inputs, dashed dividers), `--border-hairline` 1px (table rows). The sidebar's hairline is a real border, not a shadow.
- `--focus-ring-width` 2px, `--focus-ring-offset` 2px. On accent fills the ring sits outside a 2px white gap ([accessibility.md](./accessibility.md#focus-states)).

## Shadow

| Token | Value | Use |
| --- | --- | --- |
| `--shadow-card` | `0 2px 10px rgba(27,29,58,.06)` | Cards, tiles |
| `--shadow-card-open` | `0 8px 24px rgba(79,70,229,.12)` | Open gap |
| `--shadow-raised` | `0 1px 4px rgba(27,29,58,.12)` | Selected segment |
| `--shadow-primary` | `0 8px 20px rgba(79,70,229,.35)` | Primary button glow |
| `--shadow-board` | `0 10px 30px rgba(79,70,229,.18)` | Board |
| `--shadow-popover` | `0 12px 30px rgba(27,29,58,.18)` | Flyout, account menu, tooltip |
| `--shadow-dock` | `0 -6px 20px rgba(27,29,58,.06)` | Phone dock, tray |
| `--shadow-sheet` | `0 -10px 30px rgba(27,29,58,.15)` | Sheet |
| `--shadow-knob` | `0 1px 3px rgba(27,29,58,.25)` | Switch knob, timeline dot |

## Motion and layers

- `--motion-fast` 150ms ease: switch, hover, the 55% loading dim.
- `--motion-base` 220ms cubic-bezier(.2,.8,.2,1): tray slide, expand in place, flyout.
- `--motion-spin` 1s linear infinite: the Sync icon's turn while a Sync runs. `--motion-pulse` 1.4s ease-in-out infinite: the skeleton's pulse.
- Under `prefers-reduced-motion`, `--motion-base` becomes a 150ms fade, the spin and the pulse stop, and the board's piece animation is off. Charts never animate.
- The shared animations (the spin, and the rise of a Tray or Sheet with its reduced-motion fade) live once, in `ui/motion.module.css`; a module takes one with `composes`.
- `--opacity-loading` 0.55 (the loading dim), `--opacity-disabled` 0.6 (disabled chips and segments), `--opacity-isolate-dim` 0.35 (what isolating a move dims in the expanded gap).
- `--z-sticky` 10 (phone dock), `--z-popover` 20 (flyout, menu, tooltip), `--z-toast` 30 (reserved; no approved screen uses a toast). Sheets are native `<dialog>` in the top layer and need none.

## Size

| Token | Value |
| --- | --- |
| `--size-sidebar` | 248px |
| `--size-rail` | 72px |
| `--size-flyout` | 270px |
| `--size-main-max` | 1080px |
| `--size-pane-wide` | 1180px (Opening Distribution, Settings) |
| `--size-board-detail` | 320px (expanded gap; 240px at mid-width) |
| `--size-board-session` | min(520px, 46vw) (mid-width up to 560px; phone full width, tablet capped at 600px) |
| `--size-occurrence-list` | 220px (the expanded gap's occurrences list, phone) |
| `--size-queue` | 220px |
| `--size-session-side` | 300px (mid-width 280px) |
| `--size-results` | 640px |
| `--size-settings-side` | 320px (Settings' right column, at least) |
| `--size-empty-card` | 620px |
| `--size-setup-copy` | 480px (the setup page's copy and steps column, at most) |
| `--size-touch` | 44px minimum tap height on phone; the big dock button is 52px |
| `--size-avatar` | 32px |
| `--size-switch` | 38×22px, knob 16px |
| `--size-dot` | 12px |
| `--size-pip` | 22×8px |
| `--size-meter` | 10px |
| `--size-donut` | 200px (phone 150px): the Opening families donut |
