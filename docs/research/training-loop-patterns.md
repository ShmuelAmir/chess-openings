# Training-loop and board-layout patterns

Research for #137, part of the site redesign map (#136). It feeds the page-structure and Recall-loop-flow prototypes.

Scope: **patterns only**. Each pattern is named, sourced, and given its trade-offs, then mapped to this app's terms (Recall Gap, Due, Drill Attempt, Practice session, Recall view, Progress panel). Nothing here describes or copies how any one site looks.

Sources are first-party: product manuals and help centres (Anki, Chessable, WaniKani), and the open-source code of Lichess (`lichess-org/lila` for the web, `lichess-org/mobile` for the app), which records layout decisions exactly. Where a primary source didn't cover something, the doc says so and doesn't guess.

---

## 1. What the user lands on

### P1. Count-first launcher ("N due, one button")

The landing screen is a list of queues, each with its due count, and one primary action that starts the queue.

- Anki: each deck in the list shows that day's **New**, **Learn** and **Due** counts. Opening a deck shows an overview with the same counts and a single **Study Now** button. ([Anki manual: Studying](https://docs.ankiweb.net/studying.html))
- WaniKani: the dashboard has a "Today's Lessons" widget. "The number at the top of the widget shows you how many Lessons you have remaining today", and a **Start Lessons** button sits inside it. ([WaniKani Knowledge Guide: First Lessons](https://knowledge.wanikani.com/getting-started/first-lessons/)) WaniKani's dashboard redesign put "lessons, reviews, the next 24 hours, and level progress" at the top of the page ([community announcement](https://community.wanikani.com/t/the-new-dashboard-is-here/71904?page=25), a staff post, so less authoritative).
- Chessable: moves "ready to review" drive notifications and a review entry on the dashboard ([Chessable support: fast-forward time](https://support.chessable.com/en/articles/9043383-how-do-i-use-fast-forward-time-in-a-course-or-chapter), which notes tokens work only "when there are no moves that are due for review").

**Trade-offs.** The count answers "is there anything to do?" before anything else, and the button removes any hunting. When the count is zero the screen needs a real empty state (see P7), or it looks broken.

**For us.** The Recall view can lead with "N Recall Gaps Due" and a single **Practise** action that starts a Practice session. The ranked gap list and totals come after it. This fits map goal (1), "the next action never hunted for".

### P2. Straight-into-practice

The app opens directly on a drill, and the queue is implicit. Lichess puzzle training does this: `/training` shows a board with a puzzle ready, and "Continue training" loads the next one (`ui/puzzle/src/view/after.ts`). The puzzle menu (themes, dashboard, history) sits beside it, not in front of it. In the mobile app it is a separate tab screen (`lib/src/view/puzzle/puzzle_tab_screen.dart`).

**Trade-offs.** It works when the stock of items is endless and the items are interchangeable. It suits a finite, ranked, personal queue badly: the user can't see how much is Due or why this gap came first.

**For us.** Don't open on the drill. Practice is a mode entered from the Recall view (P1), not the landing page.

### P3. Separate stats screen, off the daily path

Long-term progress lives on its own screen, reached on purpose, not shown in the daily loop.

- Anki: statistics are a separate window, opened with the **Stats** button or the <kbd>T</kbd> key. It shows Today, Future Due, Reviews, and a True Retention table. ([Anki manual: Statistics](https://docs.ankiweb.net/stats.html))
- Lichess: the Puzzle Dashboard and History are menu entries next to training, not part of the puzzle screen (`puzzle_tab_screen.dart`, the `puzzlePuzzleDashboard` and `puzzleHistory` tiles).
- Chessable: "Difficult Moves" shows on the dashboard as a summary (only moves with "3 or more mistakes and a review score below level 4"), and the full list is under **Tools > Difficult Moves** ([Chessable support](https://support.chessable.com/en/articles/9044168-what-are-difficult-moves-and-how-can-they-help-me)). That is a summary-then-drill-down split.

**Trade-offs.** It keeps the daily screen short and clear. Progress is easy to forget, though, unless one headline number sits on the daily screen and links through to it (Chessable's summary-to-list split does this).

**For us.** The glossary already has this shape: the Miss Rate trend on the Recall view opens the Progress panel. Keep it: one headline (Miss Rate, plus its trend) in the loop, and the full monthly Miss Rate and Miss Depth one click away. Don't put the charts above the Due count.

---

## 2. The drill session

### P4. Prompt-then-feedback strip beside the board

A single status block next to the board always says whose turn it is and what to do, and the same block then turns into the feedback. Lichess uses one `puzzle__feedback` element with three states (`ui/puzzle/src/view/feedback.ts`):

- **init:** "Your turn", "Find the best move for White"
- **good:** a ✓ icon, "Best move!", "Keep going"
- **fail:** a ✗ icon, "That's not the move!", "Try something else"

"Learn from your mistakes" works the same way, with "You can do better", "Try another move for White" and "Good move" (`ui/analyse/src/retrospect/retroView.ts`). The mobile app puts this widget directly above the board in portrait (`PuzzleFeedbackWidget` in `puzzle_screen.dart`).

**Trade-offs.** The eye stays on one spot, and colour plus icon carries the result without reading. The one spot needs to be close to the board on a phone, or the feedback is missed.

**For us.** A Drill Attempt replays a line with the app playing the opponent's moves, so the strip should carry: the gap's position number in the line ("Move 6 of 6"), the instruction ("Play a Book move for Black"), and then pass or fail.

### P5. What happens on a wrong move: three models

| Model | Source | Behaviour |
| --- | --- | --- |
| **Retry in place** | Lichess puzzles, "Learn from your mistakes" | Wrong move is rejected, "Try something else"; hint, "View the solution" and "Skip this move" are offered. |
| **Show answer, revisit later in the session** | Chessable MoveTrainer | "If you make any moves wrong, the MoveTrainer® will take you back to them", and the full text shows after the first pass ([Chessable support: quiz course](https://support.chessable.com/en/articles/9043265-what-is-the-quiz-course-option)). The wrong move "will fall back to level one and will be due for review after 4 hours" ([Chessable support: Whole Variation vs Randomized](https://support.chessable.com/en/articles/9047490-review-whole-variation-vs-randomized)). |
| **Self-grade and requeue** | Anki | The answer is revealed, then the user picks Again / Hard / Good / Easy. Each button shows when the card will come back ([Anki manual: Studying](https://docs.ankiweb.net/studying.html)). |

**Trade-offs.** Retrying in place feels kind, but it blurs pass and fail. Show-and-revisit teaches the answer at the moment of failure and keeps the record honest. Self-grading doesn't fit move entry, because the board already knows whether the move was right.

**For us.** The glossary fixes the rule: an attempt "fails at the first wrong move", and a fail makes the gap Due again at once. So the fit is **show the Book move(s) at once** (any Book move is correct, so show all of them), record the fail, and offer "Next gap" plus an optional "Try again". The retry must not turn the fail into a pass. Anki's "show when it comes back" is worth borrowing: after a pass, say "Due again in 3 days".

### P6. Queue progress as a row of result chips

Lichess puzzle sessions show one small chip per puzzle done this session, coloured by result, with the current one marked and each linking back (`function session` in `ui/puzzle/src/view/main.ts`; `PuzzleSessionWidget` on mobile). "Learn from your mistakes" shows a plain `n / total` counter in its title (`retroView.ts`).

**Trade-offs.** Chips show both how far you are and how it went. The plain counter is smaller, and better when the total is known and small. WaniKani removed its in-session "Lesson Completed" count and before/after summary pages, saying their job is "now covered by the Extra Study feature and dashboard counts" ([WaniKani blog](https://blog.wanikani.com/posts/lessons-reviews-extra-study-updates/)). Less chrome is a legitimate choice.

**For us.** The Practice session's total is known (the Due Open gaps under the Game Filters), so a "3 / 8" counter plus pass/fail chips works.

### P7. Session end: summary, or straight back

Two models:

- **End card with one next action.** Lichess puzzles end on "Puzzle success" or "Puzzle complete" with a big **Continue training** (`after.ts`). Lichess practice ends on "Success!" with "Go to next exercise" or "Back to practice menu" (`studyPracticeView.ts`). "Learn from your mistakes" ends on "Done reviewing White mistakes" with "Do it again" and "Review Black mistakes" (`retroView.ts`).
- **Done-for-now screen that offers extra study.** Anki: "Congratulations! You have finished this deck for now", plus a pointer to Custom Study, kept because many users "don't want to stop after they've reviewed the material once" (Anki developer, [Anki Forums](https://forums.ankiweb.net/t/how-to-get-rid-of-congratulations/8618)). WaniKani: no summary page; the user goes back to the dashboard, and Extra Study (recent mistakes, which "don't affect the overall spaced repetition cycle") is the off-schedule option.

**Trade-offs.** A summary shows the session's result, which is the reward. Going straight back is faster, but the result is lost. The same empty screen showing for "never had anything" and "finished today" confuses users (the Anki forum thread above).

**For us.** End the Practice session on a short summary: passed and failed counts, which gaps failed (now Due again), and when the next gap is Due. Give one primary action, **Back to Recall view**, and a secondary option to drill a gap on demand, which matches "the user can still drill one on demand" for Closed gaps. "Nothing Due" on the Recall view and "session finished" must be different states, with different copy.

---

## 3. Board, move list and detail panel

### P8. Board-left, tools-right column grid (desktop)

Lichess's analysis, puzzle and game pages all use one CSS grid. The board takes a column sized to the viewport, and a fixed-range "table" column sits to its right holding moves, controls and feedback. On wide screens an optional third column for context goes on the **left** of the board. From `ui/analyse/css/_layout.scss`:

```
col2:  'board gauge tools'      col3:  'side . board gauge tools'
       'under .     controls'          'chat . board gauge tools'
       'under .     side'              'uchat . under . controls'
```

The puzzle page does the same (`ui/puzzle/css/_layout.scss`). Its session chips and controls sit under the tools column, and metadata goes to a left side column at col3. On desktop the tools column is set to the board's height (`height: var(---cg-height)`), so the move list scrolls inside a box the size of the board.

**Trade-offs.** The board stays the anchor, and the move list stays next to it at board height. Pages differ only in what fills the tools column. Detail that isn't needed mid-drill goes under the board or into the side column.

**For us.** In a Drill Attempt: board on the left, and on the right from top to bottom the feedback strip (P4), the line's moves, then session progress (P6) and controls. On a Recall Gap's detail: the board at the gap's position, with occurrences and Studies in the right column.

### P9. Phone collapse: single column, board first, sized to fit with its controls

At one column Lichess stacks `board`, `controls`, `tools`, `side`, ... (`_layout.scss`). The board's max width is set so the board **plus its control bar** fit the viewport height:

```
---main-max-width: calc(100vh - header height - col1 controls height)
```

The tools row gets `minmax(20em, 40vh)`. The puzzle page goes further and **hides the move list** entirely at one column (`&__moves { display: none; }` in `ui/puzzle/css/_layout.scss`). The game page swaps the vertical move list for a **horizontally scrolling move strip** (the comment in `ui/round/css/_app-layout.scss`: "required to display the overflowable horizontal move list"). The mobile app's `MoveList` has the same two modes, `inline` (horizontal scroll) and `stacked` (`lib/src/widgets/move_list.dart`).

**Trade-offs.** On a phone the board gets the whole width and the essentials stay on one screen without scrolling. The full move list is pushed down, hidden, or squeezed into one scrolling row. That's fine in a drill, where the moves are already known.

**For us.** In a Practice session on a phone: feedback strip, full-width board, a one-row move strip (or none), then the control bar. Nothing needed to answer may sit below the fold.

### P10. Bottom action bar in thumb reach (mobile)

The Lichess app puts every in-drill action in a `BottomBar` at the screen's bottom edge: Hint, View solution, Menu, Analysis, Continue training, and Previous/Next (`_BottomBar` in `lib/src/view/puzzle/puzzle_screen.dart`). In portrait the order is: feedback widget, board, session widget, bottom bar. The analysis layout takes a `bottomBar` too, and on iOS it can float over scrolling content like a toolbar (`analysis_layout.dart`, `bottomBarOverContent`).

**Trade-offs.** The thumb reaches every action without the hand leaving the board. Space is tight, so there's room for only about 3–5 labelled buttons, and secondary actions go into a menu.

**For us.** On a phone the Practice session's actions (Next gap, Show Book moves or Try again, Stop) go in a bottom bar. Stop doubles as the Practice session's "until the user stops" exit.

(Material and Apple's own guidance on bottom placement wasn't fetchable as text for this note, so this pattern rests on the Lichess source.)

---

## Summary table

| # | Pattern | Recommended for this app |
| --- | --- | --- |
| P1 | Count-first launcher | Yes: "N Due" + Practise leads the Recall view |
| P2 | Straight-into-practice | No: the queue is finite and ranked |
| P3 | Separate progress screen + headline | Yes: already the Miss Rate trend → Progress panel shape |
| P4 | Prompt-then-feedback strip | Yes |
| P5 | Wrong move: show answer, record fail | Yes (glossary forces fail-at-first-wrong-move) |
| P6 | Result chips / n-of-total | Yes |
| P7 | End summary with one next action | Yes; distinct "finished" vs "nothing Due" states |
| P8 | Board-left, tools-right, board-height move list | Yes (desktop) |
| P9 | Single column, board sized with controls, move list collapsed | Yes (phone) |
| P10 | Bottom action bar | Yes (phone) |
