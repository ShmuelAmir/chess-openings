# Structure and navigation

From [Page structure and navigation](https://github.com/ShmuelAmir/chess-openings/issues/138) (variant D), [Phone layout for the gap list and practice](https://github.com/ShmuelAmir/chess-openings/issues/140) (C) and [Mid-width layout, 900–1200px](https://github.com/ShmuelAmir/chess-openings/issues/147) (A).

## Screens

| Screen | What it is | Reached from |
| --- | --- | --- |
| Setup page | The only screen until the first Sync ends: three steps, no navigation. See [setup-and-empty-states.md](./setup-and-empty-states.md) | First visit, signed out |
| **Recall view** (home) | The Recall Gap list and the Progress panel, as two tabs under one header, scoped to the Study picked. See [recall.md](./recall.md) | Navigation: Recall |
| Practice session | A full-screen mode with no site navigation. It ends on the results page and returns to the Recall view | Practise N Due, or a drill button in an expanded gap |
| Results page | Part of the Practice session | The end of a session |
| Opening Distribution | Dashboard of Chess.com opening labels. See [distribution-and-settings.md](./distribution-and-settings.md) | Navigation |
| Settings | Studies ("Not repertoire" switches), linked accounts, Sync | Navigation |

The Studies list and the Progress panel are part of the Recall view, as the glossary says, so neither gets its own page.

## Where things live

- **Study filter:** picking a Study in the Studies list *is* the Study filter. The list has All Studies on top, then White and Black groups. Each Study shows a Due badge.
- **The other Game Filters** (time control, date preset, rated) are a chip row in the Recall view's header on desktop and mid-width, and one "Filters · N" sheet on phone. The Opening Distribution keeps its own filters (Color and explicit dates), as the glossary defines them there.
- **Sync and the account:** at the foot of the navigation. Last Sync, "⚠ Partial Sync · Retry" and "⚠ Sync failed · Retry" all go there. The account menu opens from the avatar.
- **Progress panel:** the Progress tab next to Recall Gaps. The Miss Rate in the header links to it.

## Three layouts

| Width | Layout | Query |
| --- | --- | --- |
| < 900px | Phone | `PHONE_QUERY` |
| 900–1099px | Mid-width | between the two |
| ≥ 1100px | Desktop | `DESKTOP_QUERY` |

Opening Distribution and Settings also reflow at 1000px, inside mid-width. The build uses ordinary viewport media queries. The mid-width prototype's container queries were only there so a frame could stand in for the window. Query values are in [tokens.md](./tokens.md#breakpoints).

### Desktop shell (≥ 1100px)

A left sidebar (`--size-sidebar`) on the surface colour:

1. Logo.
2. **Recall**, with the Studies list nested under it (All Studies, then White and Black groups, each Study with its Due badge).
3. **Opening Distribution**.
4. **Settings**.
5. At the foot: the linked Chess.com account, the Sync status (Last Sync, or a warning with Retry), and the avatar.

The main pane is to the right, up to `--size-main-max` (`--size-pane-wide` on Opening Distribution and Settings).

### Mid-width shell (900–1099px)

- The sidebar becomes a **72px icon rail** with the logo mark at the top. Below it are three buttons, each an icon over a 10.5px label: **Recall** (with the coral Due badge on its corner), **Openings**, **Settings**. The active button has the accent-tint background and accent text, at `--radius-inner`.
- At the foot: **Sync** (an icon button whose tooltip says when the last Sync ran) and the avatar. A Partial or failed Sync puts a warning badge on the Sync button, and the warning goes in its tooltip and accessible name; clicking it retries (see [Filled in while assembling](./README.md#filled-in-while-assembling)).
- The **Studies list** moves into a **flyout**: a 270px card at `--radius-card` with `--shadow-popover`, beside the rail. Clicking Recall while on the Recall view opens it, and picking a Study closes it. It holds the same rows as the sidebar list, with Due counts. Focus rules are in [accessibility.md](./accessibility.md#icon-rail-and-studies-flyout).

### Phone shell (< 900px)

- **Bottom tabs:** Recall, Distribution, Settings.
- On the Recall view, a **dock** above the tabs holds every control: the Study switcher ("All Studies ▾", which opens the Studies list as a sheet) beside "Filters · N", then a full-width Practise N Due. On phone the Study switcher replaces the page title. See [recall.md](./recall.md#phone).
- Sync warnings are a chip in the top bar ("⚠ Partial · Retry", "⚠ Sync failed · Retry").
- Everything you tap on the Recall view and in a session sits in the bottom third. Stop is out of easy reach on purpose.

The Practice session has no shell in any layout.
