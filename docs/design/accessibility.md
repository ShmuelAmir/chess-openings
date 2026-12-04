# Accessibility baseline

From [Accessibility baseline](https://github.com/ShmuelAmir/chess-openings/issues/150). The site meets **WCAG 2.2 AA**.

## Contrast

4.5:1 for text; 3:1 for large text (24px, or 19px bold), UI component boundaries, focus rings and graphics needed to read the screen. The board's square colours are exempt (chess convention); everything drawn on the board is not.

Changes from the Visual direction palette (the final values are in [tokens.md](./tokens.md)):

| Pair | Was | Now | Ratio |
| --- | --- | --- | --- |
| Text on the Due pill | white on `#ff6b4a` | navy `#1b1d3a` on the same coral | 5.81 |
| Pass text on its tint | `#0f9e74` | `#0b7a5a` | 4.80 |
| Fail text on its tint | `#e8453c` | `#c92a2a` | 4.69 |
| Muted text on the page | `#6b6f93` | `#666a8e` | 4.80 |
| Board coordinates | the opposite square's colour | `#5c64b8` on light squares, navy on dark | 4.59 / 5.98 |
| Wrong-move and Book arrows | red, mint `#12b886` | same colours, each with a thin white outline | reads on both square colours |
| Miss Depth bars on white | `#c7cbf7` | `#7c83d9` (earliest misses stay coral, named in a legend) | 3.44 |
| Control boundaries (switch off, text fields) | `#e4e6f3` | `#868aad` | 3.36 on white |

Card borders and rules stay `#e4e6f3`: they are decorative (cards also have a shadow), not control boundaries.

## Keyboard play during drills

A **"Type a move"** field in the status strip, in the Practice session and in "Drill this gap", on desktop and mid-width. It takes SAN (`Nf3`) or from-to (`g1f3`) and gives the same verdict as a board move, with an inline error for an illegal or unreadable move. It is never auto-focused. It is hidden on phone. Drag and click-to-move stay as they are.

## Focus states

Only on `:focus-visible`: a 2px accent outline, 2px offset, following the element's radius. On accent fills (the primary button, the active tab and segment) the ring sits outside a 2px white gap. Gap rows, chart cards, chips, the switch and the "Type a move" field all use the same ring.

## Hover to isolate

In the expanded gap, keyboard focus on a wrong-move or Book pill, an occurrence row or a timeline dot isolates its arrow exactly as hover does; moving focus away restores all arrows. The timeline is one Tab stop: the arrow keys move between its dots, Home and End jump to the first and last dates. On touch, a tap toggles isolation, and tapping the same item again, or anywhere else, clears it. The pills name every move in text, so the arrows are never the only carrier.

## Icon rail and Studies flyout

- Each rail item's accessible name includes its badge ("Recall, 5 Due"), with a tooltip on hover and focus.
- Focus order: Recall → Openings → Settings → Sync → avatar, then the main pane.
- The Recall icon carries `aria-expanded`. Opening the flyout (click, Enter or Space) moves focus to the current Study. Esc closes it and returns focus to the Recall icon. Tabbing past the last Study closes it and continues into the main pane. Choosing a Study closes it and focuses the Recall view's title. It doesn't trap focus.

## Verdict tray and sheets

- **Tray:** a polite `aria-live` region announcing the verdict in words ("Pass", or "Fail. You played Nc3; Book move is Nf3."). Focus moves to Next gap ("See results" on the last gap), so Enter continues. The board stays playable behind it, so it is not modal.
- **Sheets** (Game Filters, the phone Studies list): native `<dialog>` opened with `showModal()`, which brings focus trapping, Esc to close and focus returning to the opener. On open, focus goes to the first control. Each has a visible Close button and a title wired to `aria-labelledby`.

## Signals that never rely on colour alone

- Verdicts and New / Reopened / Closed tags carry words.
- Result dots have a shape per result (● win, ◐ draw, ○ loss) and an accessible name each.
- The win/draw/loss bar shows its percentages in text.
- A one-line legend names Miss Depth's coral earliest-miss bars.
- Every chart's numbers are also in text: a table for assistive tech beside the Miss Rate, Miss Depth and Top 5 over time charts, the "Every opening" table for the two bar charts, and the families' legend for the donut.

## Reduced motion

Under `prefers-reduced-motion`, the tray slide, the expand in place, the flyout and the board's piece animation become instant, or a fade of 150ms at most.

## How it's checked

No axe-core violations rated serious or critical on every page and state `make screenshot` covers, plus one keyboard-only run through the Recall loop (find a gap → drill → results).
