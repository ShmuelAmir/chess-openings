# Component inventory

From [Design tokens and component inventory](https://github.com/ShmuelAmir/chess-openings/issues/151). Every component gets a CSS Module beside it ([ADR-0005](../adr/0005-styling-plain-css-tokens.md)). The only global CSS is `tokens.css`, the font faces and a reset.

## Shared primitives: `frontend/src/ui/`

A component goes here only when two or more features use it. They are split by behaviour, not shape.

| Component | Variants and states | Notes |
| --- | --- | --- |
| Button | primary (glow) · secondary · ghost; sm · md · lg; full-width; disabled | One primary per screen ([visual-language.md](./visual-language.md#rules-of-use)) |
| Chip | a toggle with `aria-pressed`; on · off | Game Filter chips |
| Pill | a static label with a tone: neutral · accent · due · pass · fail · book · wrong · new · reopened · closed · result-win · result-loss; sm · md; a mono option for moves | The score pill, Due badge, move pills and row tags are all Pill tones |
| SegmentedControl | radio inputs; md · sm | Recall Gaps \| Progress, Top 10 \| All, Both / White / Black, phone Settings sections |
| Switch | on · off · disabled | "Not repertoire" |
| TextField | text · month; error; the control border | Chess.com username, month inputs, "Type a move" |
| Card | padding row · panel; states open · faded · dashed | Gap rows, panels, settings cards |
| Tile | label, value, optional Pill; surface · inset | Headline tiles, totals, the Sync 2×2 |
| Meter | a pill track with one or more segments | Sync progress, the win/draw/loss bar |
| Banner | notice · warning · info; dismissible | "Since last Sync" |
| EmptyCard | icon, title, body, actions; in the pane or full screen | Empty Repertoire, gaps or queue failed to load |
| Skeleton | row · bar · pill | Loading list, the Practise-slot pill |
| Sheet | native `<dialog>`, title, Close | Game Filters, phone Studies list |
| Tray | bottom, `aria-live` polite, pass · fail | The phone verdict tray |
| Popover | anchored, Esc closes, returns focus | Studies flyout, account menu |
| Tooltip | on hover and focus | Rail labels, last Sync time |
| Table | header, rows, row hover, horizontal scroll on phone | "Every opening" |
| ChartData | a chart's numbers as a table for assistive tech only | Miss Rate, Miss Depth, Top 5 over time |
| Board | wraps react-chessboard: reads `boardTheme`, draws outlined arrows, highlights, the isolate state | Every board |
| Icon | wraps `lucide-react`: 1.5px stroke, 16 · 20 · 24, `currentColor`, `aria-hidden` unless it's the only label | About 15 icons |

`lucide-react` is the one new dependency. It is an icon set, not a component library, so ADR-0005 holds.

## Feature components

Each lives in its feature's folder.

- **Shell:** AppShell (switches between sidebar, rail and phone tabs by query), Sidebar, IconRail, StudiesNav (the Studies list with Due badges, shared by the sidebar, the flyout and the phone sheet), StudiesFlyout, PhoneTabBar, SyncFoot (Last Sync, ⚠ Partial Sync · Retry, ⚠ Sync failed · Retry), AccountMenu.
- **Setup:** SetupPage, SetupSteps (keeps its own numbered square), SyncProgress (by month).
- **Recall view:** RecallHeader, PractiseSlot, GameFiltersBar, GameFiltersSheet, SinceSyncBanner, GapList, GapRow, GapDetail, MovePills, ResultTimeline, OccurrenceList, CloseProgressPips, GapTotalsRow, PhoneDock.
  - PractiseSlot states: Practise N Due · ✓ Nothing Due · next in N days · No Recall Gaps · No Recall Gaps for these filters · loading.
  - GapTotalsRow covers both the totals row and the Clear filters row.
- **Progress panel:** MissRateChart, MissDepthChart (with its legend), HeadlineStat.
- **Practice session:** SessionScreen, QueueColumn, QueueChips (mid-width and phone), StatusStrip, VerdictTray, ResultsPage, SyncDoneCard.
  - StatusStrip covers the prompt, the verdict, "also Book", saving, save failed, and the "Type a move" field.
- **Opening Distribution:** DistributionFilters (the pill row, or "Filters · N" on phone), HeadlineTiles, ChartCard, MostPlayedChart, ResultsByOpeningChart, FamiliesDonut, TopFiveOverTimeChart, OpeningTable, WDLBar (a Meter with percentages in text).
- **Settings:** StudiesCard (switch list), StudiesLists (phone's two lists), AccountsCard, SyncCard, SettingsSections (phone segmented control).

Not carried over from the prototypes: toasts (no approved screen uses one).
