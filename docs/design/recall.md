# The Recall loop on screen

Find a gap → practise → see progress. From [Recall loop flow on screen](https://github.com/ShmuelAmir/chess-openings/issues/139), [Phone layout for the gap list and practice](https://github.com/ShmuelAmir/chess-openings/issues/140), [Expanded gap detail and piece set](https://github.com/ShmuelAmir/chess-openings/issues/148), [Mid-width layout](https://github.com/ShmuelAmir/chess-openings/issues/147) and [Full-fidelity gaps in the Recall screens](https://github.com/ShmuelAmir/chess-openings/issues/149). It follows the research patterns P1–P10 from [Training-loop and board-layout patterns](https://github.com/ShmuelAmir/chess-openings/issues/137).

The look is the Visual direction prototype's (`/prototype/visual?variant=C`, screens recall · progress · session · results), with the changes listed in [README.md](./README.md#later-decisions-win).

## Recall view

### Header (desktop and mid-width)

Top to bottom:

1. **Title:** the Study picked, or All Studies (`--text-page-title`).
2. **Miss Rate** with its trend inline. It links to the Progress tab.
3. **The Practise slot.** It holds the one next action, or the reason there isn't one:
   - **Practise N Due**: the primary button, the one loud thing on the page.
   - **"✓ Nothing Due · next gap Due in N days"** when Open gaps exist and none is Due. It *replaces* the button; it is not a greyed-out button. Its wording differs from the end of a session.
   - "No Recall Gaps", "No Recall Gaps for these filters", or a loading pill. See [the states below](#states) and [setup-and-empty-states.md](./setup-and-empty-states.md).
4. **Game Filter chips**, one row: time control, date preset, rated. The Study filter is the Studies list, not a chip.
5. **"Since last Sync" banner**, when a Sync changed something: "Since last Sync: 12 new games · 2 new gaps · 1 reopened · 1 Closed". It can be dismissed.
6. **Recall Gaps | Progress**, a segmented control.

### Recall Gap list

- One white card per gap, in ranking order, padded `--pad-gap-row`, `--gap-cards` apart.
- Rows a Sync affected carry a **New**, **Reopened** or **Closed** tag (a Pill tone, in words).
- Clicking a row **expands it in place** (the open card gets the accent border and `--shadow-card-open`). There is no side panel and no separate gap page.

### Expanded gap (C, "Board-led")

**Desktop and mid-width:**

- **Board** on the left (`--size-board-detail`, 320px; 240px at mid-width) at the gap's position. A red arrow for every wrong move and a mint arrow for each Book move, each arrow with a thin white outline.
- **Beside it, a column as tall as the board:**
  1. **Moves row:** each wrong move as a wrong-tone pill with its count (`e6 ×6`), then "→ Book" and the Book moves as book-tone pills.
  2. **"When" timeline:** the date range as an eyebrow, then one dot per occurrence on a line, placed by date. The dot's colour and shape give the result (● win, ◐ draw, ○ loss).
  3. **Occurrences list:** in a bordered box that scrolls inside the remaining height, so the card never grows, however many occurrences there are. Each row: the move played (small pill), date and time control, result, and ↗ to the game.
  4. **Close progress:** two pips and "N of 2 real games with a Book move since the last miss", or the Closed wording.
  5. **Actions:** "Drill this gap" when the gap is Due, "Drill off-schedule" when it isn't or it's Closed; and "Open in <Study> ↗".
- **Isolate:** hovering, focusing or tapping a move pill, occurrence row or timeline dot isolates that move's arrow and dims the other moves, dots and rows. Details in [accessibility.md](./accessibility.md#hover-to-isolate).

**Phone:** the same order, stacked. The board is full card width. The occurrences list scrolls at about 220px high. With no hover, every arrow stays shown unless a tap isolates one.

### Phone

- No page title: the top starts with Miss Rate, the "since last Sync" banner and the Recall Gaps | Progress tabs.
- **The dock**, above the bottom tabs, with rounded top corners (`--radius-sheet`) and `--shadow-dock`:
  - Row 1: the Study switcher ("All Studies ▾" → the Studies sheet) beside "Filters · N" (→ one Game Filters sheet: time control, period, rated, as big chips, with Done).
  - Row 2: a full-width Practise N Due (52px tall). Every other Practise-slot state takes the same slot.

## Progress panel

The Progress tab in the Recall view, under every Game Filter except the date range.

- A **headline stat** (`--text-headline`) for the Miss Rate.
- **Miss Rate chart:** the monthly Miss Rate over the last 12 months. The chart style is in [visual-language.md](./visual-language.md#charts).
- **Miss Depth chart:** bars per move, with the earliest misses (2nd–3rd move) in the hot colour and named in a one-line legend.
- Desktop and mid-width: the two panels side by side. Phone: stacked.
- **Fewer than 2 months of data:** the single point, no line, and the note "The trend shows once you have 2 months of games".

## Practice session

Full-screen, no site navigation, scoped to the Study and Game Filters picked. The Game Filters can't change during it. Stop ends it early.

### Desktop (≥ 1100px)

Three columns: **queue | board | side column**.

- **Queue column** (`--size-queue`), left of the board: every gap in the session in ranking order. Each one ticks ✓ or ✗ as you go, and the current one is marked.
- **Board** (`--size-board-session`).
- **Side column** (`--size-session-side`): the gap name, the **status strip**, the line, and **Next gap**.

### Mid-width (900–1099px)

The queue column becomes a **row of pill chips above the board**, led by a "Queue" eyebrow. The current chip is in the accent colour, and passes and fails show ✓ or ✗. Below it, the board (up to 560px) and a 280px side column.

### Phone

Top to bottom: a status line ("Practising: All Studies · 1 of 5", with **Stop** as a text link at top right); the queue as **named chips** that scroll sideways and tick ✓ or ✗ (you read them, you don't tap them); the line on one row with the overflow faded out; the **prompt**; then the board, **full width, edge to edge** (square corners). On a tablet in portrait the board is capped at 600px and centred.

After the gap's move, the **verdict tray** rises from the bottom, coloured by the verdict. It holds the verdict, your move, the Book moves, and **Next gap** ("See results" on the last gap). On a fail: "✗ Not a Book move · You played e6 · Book: a6 · Fail recorded · Due again now", with the Book-move arrow on the board.

The session fits a 375×667 screen without scrolling: full-width board, prompt and fail tray.

### A Drill Attempt, move by move

A Drill Attempt replays the line of the gap's most recent occurrence from move 1 (`frontend/src/recall/drill.ts`, unchanged). The app plays the opponent's moves. The status strip (the prompt row and tray on phone) reads:

| Moment | Strip |
| --- | --- |
| The user's turn before the gap | "Move 3 of 6 · Play a Book move for Black" |
| At the gap | "Move 6 of 6 · The gap: play a Book move" |
| The opponent's turn | No state of its own: the move animates in |
| Another Book move than the game's | A mint note, "Nc3 is also Book · following your game's line", until the next move |
| A wrong move before the gap | Fail colours: "✗ Nf3 is not Book · attempt failed · play one of Nc3 / d4", with Book arrows. Then the strip returns to the prompt, and the user plays a Book move to carry on to the gap. The attempt stays failed |
| Pass at the gap | The pass verdict; the last-move highlight |
| Fail at the gap | Your move and the Book moves, the wrong move's squares marked, the Book-move arrow. **No retry**: Next gap is the only way on |
| Saving the attempt | "Saving…" under the verdict; Next gap is disabled until it's saved |
| The save failed | "Couldn't save this attempt · Retry" in the fail colour |

So every attempt ends at the gap. On desktop and mid-width the strip also has the **"Type a move"** field ([accessibility.md](./accessibility.md#keyboard-play-during-drills)).

**Long lines** wrap in the strip (monospace, up to three lines, with the earliest moves cut to "…"). In rows and chips they're cut with a fade.

## Results page

A full list of every gap in the queue:

- **passed**: Due again in N days;
- **failed at move N**: Due again now;
- **not reached**: still Due.

The only action is **Back to Recall view** (in a bottom bar on phone). The copy never reads like "Nothing Due". If a Sync finished during the session, a card sits under the results ([setup-and-empty-states.md](./setup-and-empty-states.md)). Stopping before any attempt has finished skips the results page and goes straight back to the Recall view. The results page shows no board.

## Drills on demand

Started from the expanded gap. Same full-screen mode, **without the queue** (no column, no chips).

- **"Drill this gap"** (the gap is Due): ends without a results page. **Drill again** and **Back to Recall view** appear in the strip or tray.
- **"Drill off-schedule"** (not Due, or Closed): ends on a one-row results page. A Closed gap is told it stays Closed, because only real games close or reopen a gap.

## States

States the prototypes don't draw, from Full-fidelity gaps. Empty and first-run states are in [setup-and-empty-states.md](./setup-and-empty-states.md).

| State | What shows |
| --- | --- |
| Recall view loading | Skeleton rows in the list, a grey pill in the Practise slot |
| Session loading | Full screen: an empty board, grey queue chips, "Loading the Due gaps…" |
| The gaps fail to load | An EmptyCard in the pane: "Couldn't load your Recall Gaps · Retry" |
| The queue fails to load | The same card, full screen, with Retry and Back to Recall view |
| The filters hide every gap | Practise slot: "No Recall Gaps for these filters", no button. One row in the list with **Clear filters**, no totals |
| A Sync fails outright | "⚠ Sync failed · Retry" where Partial Sync goes: the sidebar foot (a warning badge on the rail's Sync button at mid-width, a top-bar chip on phone) |
