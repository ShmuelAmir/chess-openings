# First run and empty states

From [First-run and empty states](https://github.com/ShmuelAmir/chess-openings/issues/142): the setup page from variant A, the in-app states from B, plus C's icon. Prototype: [`prototype/empty-states`](https://github.com/ShmuelAmir/chess-openings/tree/prototype/empty-states), `/prototype/empty`.

**The rule:** until the first Sync ends, the setup page is the only screen. After that the shell is always there, and the header's Practise slot holds the one next action, or the reason there isn't one.

## Setup page

The whole screen, with no navigation. Three steps, one page:

| Step | Shows | Action |
| --- | --- | --- |
| 1. Signed out | "Find where you leave your Repertoire", with a board showing a Recall Gap | **Sign in with Lichess** |
| 2. No linked Chess.com account | Step 1 ticks off with the Studies found: "Signed in as … · 4 Studies (2 White, 2 Black)" | A Chess.com username field and **Link and Sync** |
| 3. First Sync running | A progress bar by Chess.com month, "month 14 of 36 · 412 games so far", and "You can close this tab; the Sync keeps going." | None. The page becomes the Recall view when the Sync ends |

Phone: the steps stack, with no board.

## In-app states

| State | Where and what it says | Action |
| --- | --- | --- |
| Partial Sync | Sidebar foot: "⚠ Partial Sync · Retry" in the warning colours. The header's Miss Rate line adds "· N months missing". No banner, so the list stays usable. Phone: a "⚠ Partial · Retry" chip in the top bar | Retry (runs a Sync) |
| No Recall Gaps, All Studies | Practise slot: "No Recall Gaps", no button. The tabs stay, so Progress is reachable. The list holds one row: the target icon in a small (~32px) rounded tile beside "No Recall Gaps", then the totals: games analysed · 0 player errors · opponent left book · book completed | None |
| No Recall Gaps, one Study | As above, with the heading "No Recall Gaps in <Study>" | **Show All Studies** |
| Nothing Due | Practise slot: "✓ Nothing Due · next gap Due in N days" | None |
| No Studies in the Repertoire | The pane: a centred EmptyCard, "Your Repertoire is empty". The Studies list says "No Studies". No filter chips and no Practise slot | None owned: **Create a Study on Lichess ↗** (then Sync). All marked "not repertoire": **Manage Studies in Settings** |
| A Sync finished during practice | The results page: a card under the results, "A Sync finished while you practised. 3 new games · 1 new gap · 1 reopened. You'll see them on the Recall view." | Back to Recall view, which then shows the "since last Sync" banner and the row tags |

On phone the No Studies card and the results-page card sit in the scroll area.

Loading and error states (skeletons, load failures, a Sync that fails outright, filters that hide every gap) are in [recall.md](./recall.md#states).
