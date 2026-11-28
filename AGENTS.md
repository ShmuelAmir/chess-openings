# Agent skills

## Agent skills

### Issue tracker

Issues are tracked as GitHub issues on `ShmuelAmir/chess-openings` (use the `gh` CLI). See `docs/agents/issue-tracker.md`.

### Triage labels

Uses standard triage labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`. The glossary holds domain language only. Layers, seams, caching and data flows live in `docs/architecture.md`.

### Environment

Before running checks, setting up a worktree, or looking for where shared types live, read `docs/agents/environment.md`: which `make` target runs what (one test file included), how a worktree gets its venv and node_modules, and where the frontend's domain types are.

### Checking UI changes

Whenever you change the frontend, run `make screenshot OUT=<absolute path>.png` and look at the PNG before you finish: the real Recall page on sample data, no Lichess sign-in or backend needed (`PAGE=/openings` for another page). `make dev-sample` serves the same thing at http://localhost:5174 to click through.

### Shell commands in a worktree

Work here usually runs in a git worktree, where a guard refuses any shell call it can't confirm stays inside it. Make each shell call one plain command, run from the worktree root with absolute paths. End each call on the command whose exit status you care about, so a closing `ls` or `grep` that finds nothing doesn't mark a good call failed. Calls the guard has refused, and what works instead:

| Refused                                        | Instead                                                                                    |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `for f in …; do git mv …; done`, or `a && b`   | One call per command: plain `mv` for each file, then one `git add -A`                      |
| `cat > file <<EOF` (a heredoc writing a file)  | Your file-editing tool (Write, Edit)                                                       |
| A loop or multi-line script inline             | Write it to a file under your scratch directory, then run that file                        |
| `git -C <path> …`, `cd … && git …`             | `git …` with no `-C` or `cd`: the shell already starts in the worktree root                |
| `git log … \| sed … \| git commit --amend -F -` | Write the message to a file under your scratch directory, then `git commit --amend -F <file>` |
