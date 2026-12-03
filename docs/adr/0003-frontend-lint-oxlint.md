# ADR-0003: The Frontend Is Linted by oxlint, Not ESLint

**Date:** 2026-12-03  
**Status:** Accepted  
**Context:** Enforcing the TypeScript and React rules that reviewers checked by hand (issue #102)

## Problem

ADR-0002 made the frontend strict TypeScript, but strict `tsc` misses two kinds of escape that the migration's review found:

1. An `any` that comes from library types, such as `response.json()` in `AuthContext`
2. A test assertion weakened with `?.`: `expect(view.getSnapshot().practice?.saveState).toBeNull()` passes when `practice` is null

Issue #102 asked for ESLint with typescript-eslint. The type-aware rules that catch the first kind (`no-unsafe-assignment`, `no-unsafe-member-access`, `no-unsafe-return`) need TypeScript's JS compiler API. The frontend runs TypeScript 7, the Go port, which doesn't ship that API, and typescript-eslint 8 supports only `typescript <6.1`.

## Options considered

1. **ESLint, with TypeScript 6.0 installed beside 7 for it.** Rejected: two TypeScript versions in `devDependencies`, one of them only for the linter, and the linter would see the code as 6.0 does rather than as `tsc` does.
2. **ESLint with syntactic rules only.** Rejected: it drops the `no-unsafe-*` rules, which were the point for the first kind of escape.
3. **oxlint, with type-aware rules from `oxlint-tsgolint`.** Chosen: its type-aware rules run on typescript-go, the same compiler as `tsc`, and it has every rule #102 lists except a selector rule for `expect(a?.b)`, which a JS plugin supplies.

## Solution

- **`make lint-frontend` runs oxlint** (`npm run lint:code`) between Prettier and `tsc`, with `frontend/.oxlintrc.json`. Type-aware mode is on, and warnings fail the run.
- **The `expect(a?.b)` rule is a local JS plugin**, `frontend/lint/expectPlugin.ts`, written against ESLint's plugin API, which oxlint's JS plugins implement. Node loads it with its built-in type stripping, so it stays TypeScript (Node 22.18 or later, which CI's Node 22 is).
- **Correctness rules oxlint turns on by default but #102 didn't ask for**, and that had hits on main (`no-floating-promises` and two React Compiler rules), were turned off at first. #125 turned them on: a fire-and-forget call that handles its own errors is marked with `void`, and an object an effect creates and disposes of goes through `useDisposable` (`src/useDisposable.ts`), which holds the one `set-state-in-effect` disable.
- **`@total-typescript/ts-reset`** (`src/reset.d.ts`) makes `res.json()`, `JSON.parse` and storage reads `unknown`. That covers the first kind of escape at the type level even where no lint rule looks.

## Consequences

- If typescript-eslint later supports TypeScript 7, moving back to ESLint is a config change: the rules carry over by name.
- oxlint's JS plugin API is alpha and not covered by semver, so an oxlint upgrade can break `expectPlugin.ts`. The rule is about forty lines.
