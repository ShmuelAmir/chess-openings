# Chess Opening Analyzer

Compare your Chess.com games against your Chessly repertoire (stored in Lichess Studies) and find the first move you deviated from book.

## Features

- 🔐 Connect your Lichess account via OAuth
- 📚 Select your repertoire studies (one per opening)
- 🎮 Fetch games from Chess.com with filters (date, time control, rated)
- 🔍 Find the first deviation in each game
- ✅ Shows what you played vs. what you should have played
- ⚠️ Detects when opponent left your book

## Setup

### Prerequisites

- Python 3.11+
- Node.js 18+
- A Lichess account with your repertoire saved as Studies

### Local Development

1. **Clone and install backend dependencies:**

```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

2. **Install frontend dependencies:**

```bash
cd frontend
npm ci
```

3. **Start the backend:**

```bash
cd backend
uvicorn main:app --reload --port 8000
```

4. **Start the frontend (separate terminal):**

```bash
cd frontend
npm run dev
```

5. **Open http://localhost:5173**

To try the frontend without signing in to Lichess or running the backend, `make dev-sample` (or `npm run dev:sample` in `frontend/`) serves it at http://localhost:5174 on sample data: the Recall page, its Study filter, Gap Detail, the Progress panel and practice drills all work.

### Running Tests

Backend tests use pytest and need no network access:

```bash
cd backend
pip install -r requirements-dev.txt
pytest
```

Frontend tests use Vitest:

```bash
cd frontend
npm test
```

From the repo root, `make test` runs both suites. It also works from a git worktree: when the worktree has no venv or `node_modules` of its own, it uses the main checkout's copies; [docs/agents/environment.md](docs/agents/environment.md) has the details and how to run one test file.

### Lint and format

Ruff lints and formats the backend; Prettier formats the frontend. From the repo root:

```bash
make lint     # check only; fails on lint errors, unsorted imports or unformatted files
make format   # rewrite files to fix what lint reports
```

`make lint` also runs `scripts/check_md_links.py`, which fails when a comment, docstring or doc names a `*.md` file that exists neither next to it nor at the repo root, and prints the file and line. Paths inside fenced code blocks and URLs are skipped; a doc mentioned on purpose without existing goes in `OPTIONAL_DOCS` in that script.

### CI

GitHub Actions (`.github/workflows/ci.yml`) runs `make test` and `make lint` on every pull request and every push to `main`, after a fresh install of both halves. A PR is green only when both pass, so running those two targets locally checks the same things.

### Creating Your Repertoire on Lichess

1. Go to [lichess.org/study](https://lichess.org/study)
2. Create one study per opening (e.g., "Italian Game", "Sicilian Defense")
3. Add your Chessly moves as chapters
4. For each opponent move, enter your one correct response
5. Save and make sure you're logged in when using this app

## Environment variables

The backend reads these; local development needs none of them.

| Variable                | What it is                                                                                                                                                             | Default                          |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| `REDIRECT_URI`          | Where Lichess sends the browser back after sign-in: the app's URL + `/callback`                                                                                         | `http://localhost:5173/callback` |
| `LICHESS_CLIENT_ID`     | The OAuth client id shown to Lichess                                                                                                                                    | `chess-opening-analyzer`         |
| `ALLOWED_LICHESS_USERS` | The only Lichess accounts let in, comma-separated, case-insensitive (e.g. `alice,Bob`). Any other account gets a 403, "This app is private.", and is signed out | unset: every account is let in   |
| `DB_PATH`               | The SQLite file that holds everything stored (cached games, exclusions, Drill Attempts, sync times), e.g. a file on the host's persistent volume. Its folder must exist | `backend/chess_games.db`         |

## Deployment to Railway

The app runs as one Railway service built from the `Dockerfile`: the frontend is built into `backend/static`, and uvicorn serves it and the API on Railway's `PORT`, in one process. Paths that are no file (`/callback`, `/openings`, …) get `index.html`, so the frontend's router takes them.

1. Create a service from this GitHub repo. Railway finds the `Dockerfile` on its own.
2. Attach a volume, e.g. at `/data`.
3. Set the variables:
   - `DB_PATH`: a file inside the volume, e.g. `/data/chess_games.db`
   - `REDIRECT_URI`: the service's URL + `/callback`, e.g. `https://<service>.up.railway.app/callback`
   - `ALLOWED_LICHESS_USERS`: your Lichess username. Unset, anyone with a Lichess account can sign in.
4. In Settings → Source, keep auto-deploys from `main` on and turn on **Wait for CI**. A merge to `main` then deploys only after the CI workflow passes on that commit. Railway may hold the toggle as a staged change: apply it, or it stays off.
5. Deploy.

To try the image locally: `docker build -t chess-openings . && docker run -p 8000:8000 chess-openings`, then open http://localhost:8000. Signing in there needs `-e REDIRECT_URI=http://localhost:8000/callback`.

## Tech Stack

- **Backend:** FastAPI, python-chess, httpx
- **Frontend:** React, Vite
- **APIs:** Lichess API, Chess.com Public API
- **Hosting:** Railway (Free plan), SQLite on a Railway volume

## License

MIT
