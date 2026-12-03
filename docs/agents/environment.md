# Working environment

What an agent needs to build, check and look at a change here, so it doesn't have to re-derive it from the Makefile and config files each run.

## Dependencies in a worktree

A fresh git worktree has no `backend/venv` or `frontend/node_modules`. The Makefile finds them for you, so run checks through `make`, not `npm` or `pytest` directly:

- **Python:** `pytest` and `ruff` come from this checkout's `backend/venv`, or else the main checkout's. A worktree never needs its own venv unless it changes `backend/requirements*.txt`; then run `make install` in it.
- **Node:** the frontend targets (`test-frontend`, `lint-frontend`, `screenshot`) check the main checkout's `node_modules` against this checkout's `frontend/package-lock.json` (`scripts/check_node_modules.py`). If they match, they link `./node_modules` to it. If they differ (your branch, or main, changed a package), they run `npm ci` into `frontend/node_modules` here once, and every later run uses that. The one command to run yourself, when a target says so, is `npm ci --prefix frontend`.

## Checks

| What                   | Command                                                          |
| ---------------------- | ---------------------------------------------------------------- |
| Everything CI runs     | `make -k test lint`                                              |
| One frontend test file | `make test-frontend TESTS=src/recall/recallView.test.ts`         |
| One backend test file  | `make test-backend TESTS=tests/test_sync.py`                     |
| Frontend lint and types | `make lint-frontend` (Prettier, oxlint, `tsc`, and no `.js` under `src/`) |
| Repo scripts' tests    | `make test-scripts`                                              |
| Format                 | `make format` (rewrites files)                                   |

CI (`.github/workflows/ci.yml`) runs `make -k test lint` on Python 3.11 and Node 22, so a passing local run is the bar.

## Looking at a UI change

`make screenshot OUT=/abs/path/shot.png` saves a PNG of the sample-mode Recall page: no Lichess sign-in, no backend. Add `PAGE=/openings` or `PAGE=/settings` for another page; every page runs on the sample account's data. It serves on a free port, so it runs beside `make dev-sample` (port 5174) and other worktrees, and stops the server afterwards. Playwright is pinned in `scripts/screenshot.sh`, and its Chromium is cached per user, so nothing is installed into the repo.

## Where things live

- **Frontend domain types and the API contract:** `frontend/src/backend/backend.ts` (the `Backend`, `LichessBackend` and `SignIn` seams and every API type they take and return). Their adapters, `httpBackend.ts` (both HTTP ones) and `memoryAdapter.ts` (the generic memory one), sit beside it. A change to an API response updates these types and the backend's contract test in the same PR (`CODING_STANDARDS.md`).
- **Frontend tests:** `src/**/*.test.ts`, run in Node with no DOM. Behaviour is tested at the `Backend` and `LichessBackend` seams over the memory adapters, and the HTTP adapters over a stubbed `fetch`, not through components (`docs/architecture.md`, "Frontend backend seam").
- **Who is signed in:** `frontend/src/user/user.ts` (the User module, tested in `user.test.ts`); React reads it through `user/UserContext.tsx`.
- **Sample data:** `frontend/src/sample/sampleAccount.ts`.
- **Backend layers and data flows:** `docs/architecture.md`.
