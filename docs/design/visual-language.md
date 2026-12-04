# Visual language: "Bright coach"

From [Visual direction](https://github.com/ShmuelAmir/chess-openings/issues/141) (C), with the colour changes from [Accessibility baseline](https://github.com/ShmuelAmir/chess-openings/issues/150) and the values settled in [Design tokens and component inventory](https://github.com/ShmuelAmir/chess-openings/issues/151). Prototype: [`prototype/visual-direction`](https://github.com/ShmuelAmir/chess-openings/tree/prototype/visual-direction), `/prototype/visual?variant=C`. Every value named here is in [tokens.md](./tokens.md). Light theme only.

## Rules of use

- **One loud thing per screen.** The accent-filled primary button with its glow (`--shadow-primary`) is the next action: Practise N Due, Next gap, Sync now, Link and Sync. Other buttons are secondary or ghost.
- **Coral means Due.** The Due pill and badge, plus the earliest-miss bars and losses, which always carry text or a shape as well.
- **Green and red belong to the domain.** Pass and Book move are green, Fail and wrong move are red. Green text is always `#0b7a5a`, green graphics `#0f9e74`; the board's Book arrow alone is the brighter `#12b886`.
- **Words, not colour alone.** Verdicts, tags and results always say what they are ([accessibility.md](./accessibility.md#signals-that-never-rely-on-colour-alone)).

## Type

- **Plus Jakarta Sans** for everything. **JetBrains Mono** for move lines, You played / Book moves and move pills.
- Eight roles, from an 11px eyebrow to a 48px headline. Titles and big numbers are 800 weight with −0.02em tracking; body text is 400–600.

## Shape and density

- Airy. Each gap is its own white card. **Cards always have inner padding**: 14px 18px on a gap row, 16px in an expanded gap and on panels.
- Every card, tile, banner and flyout: 16px radius, soft shadow. The open card gets the accent border and a deeper shadow.
- Buttons, chips, tags and segmented controls are **pills**.
- 1.5px control borders. Decorative card borders and rules stay light. The phone dock and the verdict tray have rounded top corners and an upward shadow, not a rule.

## Board (react-chessboard)

- Periwinkle squares (light `#eceeff`, dark `#8f97e0`), 14px rounded corners and an accent-tinted shadow. Square corners at full width on phone.
- **Pieces:** react-chessboard's default set, the only one it bundles, with white pieces filled `#fff` and Black's unchanged ([Expanded gap detail and piece set](https://github.com/ShmuelAmir/chess-openings/issues/148)). No new piece art.
- Coordinates in Plus Jakarta Sans, 11px, 700: `#5c64b8` on light squares, navy on dark.
- Last move and pass: translucent amber; selected square a stronger amber; move targets an accent dot; a wrong move's squares translucent red.
- Arrows: Book moves mint, wrong moves red, **every arrow with a thin white outline** so it reads on both square colours.

## Charts (recharts)

- **Miss Rate:** a 3.5px accent monotone line, white dots with an accent ring, an accent gradient fill fading to transparent.
- **Miss Depth:** `--color-chart-bar` bars with 6px top corners; the earliest misses (2nd–3rd move) in coral, named in a legend.
- **Shared:** horizontal grid only, axis labels in the sans at 11px, rounded white tooltips. Series order: indigo, coral, mint, amber, violet, sky, slate, pink. Charts don't animate.

## Icons

`lucide-react`, through the Icon primitive: 1.5px stroke, `currentColor`, sizes 16 · 20 · 24. They replace the prototypes' emoji and Unicode glyphs (⟳ ⚠ ✓ ↗, the rail icons). The No Recall Gaps row's 🎯 becomes lucide's target icon, still small.
