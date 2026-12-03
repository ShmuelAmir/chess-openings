# ADR-0004: react-doctor's Rules Come In Through oxlint, Not Its CLI

**Date:** 2026-12-03  
**Status:** Accepted  
**Context:** Whether, and where, to use react-doctor (issue #128)

## Problem

oxlint's correctness rules (ADR-0003) catch broken hooks and unsafe types, but not React-specific bugs such as an effect that writes state for a request it has already replaced, or a `<select>` with no name. [react-doctor](https://github.com/millionco/react-doctor) has several hundred such rules. An audit of `main` with it found nothing that #127 missed, and 35 warnings from 18 rules oxlint doesn't run: a few real bugs, and mostly noise for this codebase (issue #128 has the table).

## Options considered

1. **Its CLI or GitHub Action, as a second check in CI.** Rejected:
   - By default it sends data off the machine: diagnostics, repo and commit to its score API, and dependency names to Socket.dev, a check that fails the run by default. The 0–100 score exists only on that server.
   - It pins its own oxlint (`<1.82`) and TypeScript (`<6`), so, like the ESLint option ADR-0003 rejected, it doesn't see the code as `tsc` 7 does.
   - Its own `rules-of-hooks` and `exhaustive-deps` report what `.oxlintrc.json` already enforces.
2. **Its agent skill or hooks** (`react-doctor install`). Rejected: agents already run `make lint-frontend`, and a second feedback path would read and write `.claude/` settings.
3. **Its oxlint plugin, `oxlint-plugin-react-doctor`, with chosen rules in `.oxlintrc.json`.** Chosen: the rules run in the existing gate, on the repo's oxlint, and nothing leaves the machine.

## Solution

- **Each react-doctor rule is turned on one at a time** in `.oxlintrc.json`, and only for a real hit in this codebase (or a pattern `CODING_STANDARDS.md` already asks for), with its reason beside it. The first four are `no-set-state-after-await-in-effect`, `no-fetch-response-used-without-status-check`, `control-has-associated-label` and `no-placeholder-only-field`.
- **oxlint's native `jsx-a11y` plugin is on** under the correctness category. Its `control-has-associated-label` misses unnamed `<select>`s and it has no placeholder rule, which is why react-doctor's two accessibility rules are added on top of it.
- **The plugin is pinned to an exact version.** At 0.x, any release can rename or add rules, so each upgrade is its own PR.
- **No `make doctor` target, CI Action, score or agent skill.** To audit again, run the CLI on a copy with `--no-score --no-supply-chain` and `adoptExistingLintConfig: false`, as issue #128 records.

## Consequences

- The plugin uses oxlint's JS plugin API, which is alpha and outside semver, as `frontend/lint/expectPlugin.ts` does. An oxlint upgrade can break it, and then the rules stop running until the plugin catches up.
- The package is pre-1.0, with a fast release rate, so a rule's behaviour can change between pinned versions.
- Rules that fit some code but are noise here (array-index keys on a static list, `Set` lookups for lists of four) stay off. Turning one on is its own change.
