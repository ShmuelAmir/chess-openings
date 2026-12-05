# Opening Distribution and Settings

From [Opening Distribution and Settings screens](https://github.com/ShmuelAmir/chess-openings/issues/144) (Distribution A, Settings D) and [Mid-width layout, 900–1200px](https://github.com/ShmuelAmir/chess-openings/issues/147). Prototype: [`prototype/distribution-settings`](https://github.com/ShmuelAmir/chess-openings/tree/prototype/distribution-settings), `/openings?variant=A` and `/settings?variant=D` (add `&device=phone`). Both pages use `--size-pane-wide`.

## Opening Distribution: "Dashboard"

Desktop-first. On phone nothing may break, but it needn't be tuned.

### Top to bottom

1. **Header:** an eyebrow, "By Chess.com opening label", over the page title.
2. **Game Filters:** one row of pills under the title, split by thin rules:
   - date presets: Last week · Last month · Last 3 months · Last year · Custom (Custom shows two month inputs);
   - time-control toggle chips;
   - a Both / White / Black segmented control;
   - a "Rated only" chip.

   **Changes apply at once; there is no Apply button.** With no time control selected, the pane says "Pick at least one time control."
3. **Four headline tiles:** Games, Openings, Most played, Best score (5+ games) with a score pill.
4. **A 2×2 grid of chart cards:**
   - **Most played:** horizontal bars, the top opening in the accent and the rest in `--color-chart-bar`, with rounded ends. A Top 10 | All N segmented control in the card header.
   - **Results by opening:** 100%-stacked horizontal bars: wins, draws, losses in the result colours.
   - **Opening families:** a donut (inner radius 62%, rounded segments) with the game total in the middle, and a legend list with percentages.
   - **Top 5 over time:** monotone lines, the top opening a 3.5px accent line, the others 2.25px in the series colours, with white dots.
5. **"Every opening" table card:** Chess.com opening label · Games · W · D · L · a small win/draw/loss bar (percentages in text) · a score pill (result-win tone at 50% or more, result-loss below). It shares the Top 10 | All toggle.

**While loading,** the cards dim to 55% instead of being replaced by a spinner.

### Narrower widths

| Width | Change |
| --- | --- |
| 1000–1099px (mid-width) | As desktop, beside the icon rail |
| 900–999px | Tiles 2×2, **one chart card per row**; the table stays full width |
| < 900px (phone) | One column. The filter row folds into one full-width "Filters · N" button that opens the controls in a Sheet ("Game Filters"); each change still applies at once. Tiles 2×2. The table scrolls sideways |

## Settings

### Desktop: cards in a grid

**Studies** in the wide left column (about 1.5fr); **Accounts** and **Sync** stacked in the right column (min 320px).

- **Studies:** "N in Repertoire · M not repertoire" in the header, a one-line explanation, then one row per owned Study (Opening Name, with the study name under it when different) and a **"Not repertoire" switch** (accent when on). Rows marked not repertoire fade (`--color-surface-faded`).
- **Accounts:** one row per service with its one action: the Lichess username and **Sign out**; the linked Chess.com account and **Change**. Each has a one-line note on what it supplies.
- **Sync:** **⟳ Sync now** as the card's primary button, then a 2×2 of Last Sync · Games · Chess.com status · Lichess status (✓ Up to date / ⚠ Failed · retried on the next Sync / Not synced yet), and the note that a Sync also runs when the app opens and the last one is stale.

### Narrower widths

| Width | Change |
| --- | --- |
| 1000–1099px (mid-width) | The desktop grid |
| 900–999px | **Accounts | Sync side by side** on top, **Studies full width** under them |
| < 900px (phone) | See below |

### Phone

A segmented control, **Studies · Accounts · Sync**, shows one section at a time, opening on Studies.

- **Studies** is two stacked lists: **In Repertoire** (a white card) and **Not repertoire** (a dashed, tinted card), each with a count. A button on each row moves the Study across: "Not repertoire →" or "← Back to Repertoire".
- **Accounts** and **Sync** are larger versions of the desktop cards.

Desktop marks a Study with a switch; phone moves it between two lists. It is the same action in two forms, on purpose.
