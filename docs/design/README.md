# Design spec: the site redesign

The approved design for the whole site: what each page is, how the Recall loop runs on screen, how it looks, and how it adapts to phone, mid-width and desktop. Building it is a separate effort. This spec says **what** to build; the reasons live in the decision tickets each section links to, on the map [Map: Redesign the site](https://github.com/ShmuelAmir/chess-openings/issues/136).

Domain words are the ones in [GLOSSARY.md](../../GLOSSARY.md). The redesign adds no feature and removes none.

## Goals, in order

1. The Recall loop (find a gap → practise → see progress) is obvious, and the next action is never hunted for.
2. The look stops feeling amateurish.

## Reading order

| File | Covers |
| --- | --- |
| [structure.md](./structure.md) | Pages, navigation, the shell in each layout, the three layouts and their breakpoints |
| [recall.md](./recall.md) | The Recall view, the expanded gap, the Progress panel, the Practice session, drills on demand, the results page, and their loading, saving and error states |
| [setup-and-empty-states.md](./setup-and-empty-states.md) | First run (the setup page) and every state where the Recall view has nothing to show |
| [distribution-and-settings.md](./distribution-and-settings.md) | The Opening Distribution dashboard and Settings |
| [visual-language.md](./visual-language.md) | "Bright coach": how colour, type, shape, the board and the charts are used |
| [tokens.md](./tokens.md) | Every value, as role-named custom properties in `tokens.css` and the typed references in `tokens.ts` |
| [components.md](./components.md) | Shared primitives in `frontend/src/ui/` and the feature components per page |
| [accessibility.md](./accessibility.md) | The WCAG 2.2 AA baseline: contrast, keyboard play, focus, live regions, motion, how it's checked |

Styling mechanism: [ADR-0005, plain CSS around design tokens](../adr/0005-styling-plain-css-tokens.md).

## Where each part comes from

Prototypes live on throwaway branches that are never merged. To view one, check out its branch, run `make dev-sample`, and open the path at `http://localhost:5174`.

| Decision ticket | What it settled | Prototype |
| --- | --- | --- |
| [Training-loop and board-layout patterns](https://github.com/ShmuelAmir/chess-openings/issues/137) | Research: patterns P1–P10 | [findings](https://github.com/ShmuelAmir/chess-openings/blob/research/training-loop-patterns/docs/research/training-loop-patterns.md) |
| [Page structure and navigation](https://github.com/ShmuelAmir/chess-openings/issues/138) | Variant D: sidebar and scoped header | [`prototype/page-structure`](https://github.com/ShmuelAmir/chess-openings/tree/prototype/page-structure), `/prototype/structure?variant=D` |
| [Recall loop flow on screen](https://github.com/ShmuelAmir/chess-openings/issues/139) | Landing from A, session from C | [`prototype/recall-loop`](https://github.com/ShmuelAmir/chess-openings/tree/prototype/recall-loop), `/prototype/recall-loop?variant=D` |
| [Phone layout for the gap list and practice](https://github.com/ShmuelAmir/chess-openings/issues/140) | C, "Thumb dock" | [`prototype/phone-layout`](https://github.com/ShmuelAmir/chess-openings/tree/prototype/phone-layout), `/prototype/phone?variant=C` |
| [Visual direction](https://github.com/ShmuelAmir/chess-openings/issues/141) | C, "Bright coach" | [`prototype/visual-direction`](https://github.com/ShmuelAmir/chess-openings/tree/prototype/visual-direction), `/prototype/visual?variant=C` |
| [First-run and empty states](https://github.com/ShmuelAmir/chess-openings/issues/142) | Setup page from A, in-app states from B | [`prototype/empty-states`](https://github.com/ShmuelAmir/chess-openings/tree/prototype/empty-states), `/prototype/empty` |
| [Styling technology](https://github.com/ShmuelAmir/chess-openings/issues/143) | Plain CSS and tokens (ADR-0005) | none |
| [Opening Distribution and Settings screens](https://github.com/ShmuelAmir/chess-openings/issues/144) | Distribution A, Settings D | [`prototype/distribution-settings`](https://github.com/ShmuelAmir/chess-openings/tree/prototype/distribution-settings), `/openings?variant=A`, `/settings?variant=D` |
| [Mid-width layout, 900–1200px](https://github.com/ShmuelAmir/chess-openings/issues/147) | A, "Icon rail" | [`prototype/mid-width`](https://github.com/ShmuelAmir/chess-openings/tree/prototype/mid-width), `/prototype/midwidth?variant=A` |
| [Expanded gap detail and piece set](https://github.com/ShmuelAmir/chess-openings/issues/148) | C, "Board-led"; default pieces | [`prototype/gap-detail`](https://github.com/ShmuelAmir/chess-openings/tree/prototype/gap-detail), `/prototype/gap-detail?variant=C` |
| [Full-fidelity gaps in the Recall screens](https://github.com/ShmuelAmir/chess-openings/issues/149) | The drill's line replay; loading, saving and error states | none |
| [Accessibility baseline](https://github.com/ShmuelAmir/chess-openings/issues/150) | WCAG 2.2 AA and the colour changes | none |
| [Design tokens and component inventory](https://github.com/ShmuelAmir/chess-openings/issues/151) | Token list and component inventory | none |

## Later decisions win

Some tickets narrowed earlier ones. This spec always states the later decision. The prototypes don't all show it:

- **Breakpoints:** Phone layout decided one breakpoint at 900px. Mid-width layout made it three layouts, at 900px and 1100px, with a pane step at 1000px.
- **Expanded gap on phone:** Phone layout's 45%-wide board is replaced by a full-card-width board (Expanded gap detail).
- **"No retry":** a wrong move before the gap fails the attempt, but the user plays a Book move and goes on to the gap. "No retry" means no second attempt at the gap (Full-fidelity gaps).
- **End of "Drill this gap":** no results page. Drill again and Back to Recall view appear in the strip or tray instead. "Drill off-schedule" still ends on a results page (Full-fidelity gaps, narrowing Recall loop flow).
- **Colours:** the Due pill takes navy text, and the Pass, Fail, muted, coordinate, Miss Depth and control-border colours are darker than in Visual direction and its prototype (Accessibility baseline). [tokens.md](./tokens.md) has the final values.
- **Values in general:** where a prototype and [tokens.md](./tokens.md) disagree (a 76px rail, an 18px card radius, a 500 weight), tokens.md wins.

## Filled in while assembling

No ticket settled these two. The spec takes the choices below:

- **Sync warnings at mid-width.** The sidebar foot and the phone top bar are decided, but the rail is not. The spec puts "⚠ Partial Sync" and "⚠ Sync failed" on the rail's Sync button: a warning badge, the warning in its tooltip and accessible name, and a click that retries.
- **Query values.** ADR-0005 writes the phone query as `max-width: 899.98px`; the tokens ticket wrote `899px`. The spec keeps the ADR's `.98` form for every max-width query, so a fractional width at browser zoom never lands between two layouts.
