# Chess Opening Analyzer - Makefile

# A git worktree has no venv or node_modules of its own, so the test and lint
# targets fall back to the main checkout's copies. The code they check still
# comes from here.
MAIN_ROOT := $(shell dirname "$$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null || echo .git)")
find-dep = $(firstword $(wildcard $(CURDIR)/$1 $(MAIN_ROOT)/$1))
PYTEST := $(call find-dep,backend/venv/bin/pytest)
RUFF := $(call find-dep,backend/venv/bin/ruff)
NO_VENV := No Python venv in backend/ here or in the main checkout ($(MAIN_ROOT)). Run 'make install-all'.
# Vitest leaves a cache in frontend/node_modules/.vite, so look for an installed
# binary rather than the folder.
VITEST := $(call find-dep,frontend/node_modules/.bin/vitest)
NODE_MODULES := $(VITEST:%/.bin/vitest=%)

# Backend commands
# `.` rather than `source`: make runs recipes in /bin/sh, which is dash on
# Ubuntu (and the CI runner) and has no `source`.
run:
	cd backend && . venv/bin/activate && uvicorn main:app --reload

install:
	cd backend && python3 -m venv venv && . venv/bin/activate && pip install -r requirements-dev.txt

# TESTS narrows test-backend (paths relative to backend/) or test-frontend
# (relative to frontend/) to some files: make test-backend TESTS=tests/test_sync.py
# Give it to one of them, not to `make test`, which passes it to both.
test-backend:
	@test -n "$(PYTEST)" || { echo "$(NO_VENV)" >&2; exit 1; }
	cd backend && $(PYTEST) $(TESTS)

# Backend, frontend and repo-script suites
test: test-backend test-frontend test-scripts

test-scripts:
	@test -n "$(PYTEST)" || { echo "$(NO_VENV)" >&2; exit 1; }
	$(PYTEST) -q scripts

# Frontend commands
dev:
	cd frontend && npm run dev

# The frontend on sample data, no Lichess sign-in or backend (port 5174)
dev-sample:
	cd frontend && npm run dev:sample

build:
	cd frontend && npm run build

# A PNG of the sample-mode frontend, the Recall page unless PAGE names another,
# WIDTH pixels wide (default 1440; 390 is phone, 1000 mid-width):
#   make screenshot OUT=/abs/path/recall.png [PAGE=/openings] [WIDTH=390]
# PAGE may pick a sample state: PAGE='/?sample=no-gaps' (docs/agents/environment.md)
screenshot:
	@test -n "$(OUT)" || { echo "Say where to save it: make screenshot OUT=path/to/shot.png [PAGE=/openings] [WIDTH=390]" >&2; exit 1; }
	$(ensure-node-modules)
	scripts/screenshot.sh "$(OUT)" "$(or $(PAGE),/)" "$(or $(WIDTH),1440)"

# Outside the main checkout, link ./node_modules to the main checkout's copy:
# Node finds it by walking up from frontend/, and a later `npm ci` in
# frontend/ makes its own folder instead of writing through the link.
# Only if that copy was installed from this checkout's lockfile, though
# (scripts/check_node_modules.py): a branch that adds or bumps a package needs
# its own, so one is installed in frontend/ here, which every later run uses.
# When this checkout's own copy is stale, the message says what to run.
CHECK_NODE_MODULES := python3 scripts/check_node_modules.py frontend/package-lock.json "$(NODE_MODULES)"
define ensure-node-modules
	@test -n "$(NODE_MODULES)" || { echo "No node_modules in frontend/ here or in the main checkout ($(MAIN_ROOT)). Run 'make install-all'." >&2; exit 1; }
	@if [ "$(NODE_MODULES)" = "$(CURDIR)/frontend/node_modules" ]; then \
		$(CHECK_NODE_MODULES) || { echo "frontend/node_modules doesn't match frontend/package-lock.json. Run 'npm ci --prefix frontend'." >&2; exit 1; }; \
	elif $(CHECK_NODE_MODULES); then \
		if [ -L node_modules ] || [ ! -e node_modules ]; then ln -sfn "$(NODE_MODULES)" node_modules; fi; \
	else \
		echo "The main checkout's node_modules differs from this checkout's frontend/package-lock.json (above), so installing one in frontend/ here." >&2; \
		npm ci --prefix frontend --prefer-offline --no-audit --no-fund || { echo "That install failed. Run 'npm ci --prefix frontend' here." >&2; exit 1; }; \
	fi
endef

test-frontend:
	$(ensure-node-modules)
	cd frontend && npm test -- $(TESTS)

# Lint and format (ruff for the backend, Prettier, oxlint and tsc for the frontend, and a check
# that every Markdown doc named in code or docs exists).
# `lint` only checks; `format` rewrites files. Both report every half and every
# check before failing, so one problem doesn't hide another.
lint:
	@$(MAKE) -k lint-backend lint-frontend lint-docs

lint-backend:
	@test -n "$(RUFF)" || { echo "$(NO_VENV)" >&2; exit 1; }
	cd backend && $(RUFF) check .; s=$$?; $(RUFF) format --check . && exit $$s

# Prettier, oxlint (frontend/.oxlintrc.json), the TypeScript type check, then a
# check that src/ holds no JavaScript; fails if any does. tsc skips .js files, so
# without the last check a stray one would pass unchecked
# (docs/adr/0002-frontend-typescript.md).
lint-frontend:
	$(ensure-node-modules)
	cd frontend && npm run lint; s=$$?; npm run lint:code || s=1; npm run typecheck || s=1; \
	js=$$(find src -name '*.js' -o -name '*.jsx'); \
	if [ -n "$$js" ]; then echo "JavaScript in frontend/src; the frontend is TypeScript only:" >&2; echo "$$js" >&2; s=1; fi; \
	exit $$s

lint-docs:
	python3 scripts/check_md_links.py

format:
	@$(MAKE) -k format-backend format-frontend

# --exit-zero: errors ruff can't fix are reported but don't stop the formatter.
format-backend:
	@test -n "$(RUFF)" || { echo "$(NO_VENV)" >&2; exit 1; }
	cd backend && $(RUFF) check --fix --exit-zero . && $(RUFF) format .

format-frontend:
	cd frontend && npm run format

# Dependency audit: fails on any frontend dependency with a high or critical
# advisory. Not --omit=dev: vite and vitest are dev dependencies, and a
# vulnerable dev server or test runner still matters.
audit-frontend:
	cd frontend && npm audit --audit-level=high

# Install all dependencies. npm ci installs exactly the lockfile and fails if
# package.json and the lockfile disagree; CI runs install-frontend too.
install-all: install install-frontend

install-frontend:
	cd frontend && npm ci

.PHONY: run install test test-backend test-frontend test-scripts dev dev-sample build screenshot install-all \
	install-frontend lint lint-backend lint-frontend lint-docs format format-backend format-frontend \
	audit-frontend
