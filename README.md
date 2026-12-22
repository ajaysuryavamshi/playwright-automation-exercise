# Playwright Automation Exercise

End-to-end UI and API test automation framework for [automationexercise.com](https://automationexercise.com), built with **Playwright (`1.66.1`)**, **TypeScript**, **Allure 3**, a custom live **Dashboard Reporter**, **Docker / Docker Compose**, and sharded **GitHub Actions CI**.

---

## Project Structure

```text
.
├── api/                         # API client, typed models, and fixtures
├── reporters/
│   └── dashboard-reporter.ts    # Live event & artifact reporter (supports sharding)
├── scripts/
│   ├── publish-allure-pages.mjs # Publishes Allure 3 report + history to gh-pages
│   └── upload-report.mjs        # Batch upload fallback using test-results/results.json
├── tests/
│   ├── api/                     # API specs (account, auth, brands, products)
│   └── ui/                      # UI specs (login)
├── utils/                       # API logger and test data generator
├── .dockerignore
├── .env.example                 # Template for local environment variables
├── .github/workflows/
│   └── playwright.yml           # Containerized, sharded CI + report merging
├── allurerc.mjs                 # Allure 3 config (history limit: 30)
├── Dockerfile                   # Pinned Playwright image with non-root pwuser
├── docker-compose.yml           # Execution profiles, report mounts & viewer services
├── package.json
└── playwright.config.ts
```

---

## Prerequisites

- **Local runs:** Node.js (v24 recommended, matching CI) and npm
- **Docker runs:** Docker Desktop / Docker Engine with Compose v2

---

## Environment Configuration

Copy the template file and fill in values as needed:

```bash
cp .env.example .env
```

> `.env` is gitignored and excluded via `.dockerignore` so secrets are never baked into Docker images.

### Key Environment Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `DASHBOARD_URL` | `http://localhost:3000` | Target URL for live Dashboard reporting |
| `INGEST_API_KEY` | *(unset)* | API key for `DashboardReporter` (skipped with a warning when unset) |
| `TEST_USER_EMAIL` / `TEST_USER_PASSWORD` | *(unset)* | Optional credentials for skipped login/duplicate-signup tests (TC11, TC12) |
| `HEADLESS` | `true` in Docker, else `isCI` | Overrides headless mode independently from `CI` (`true`/`false`/`1`/`0`) |
| `CI` | *(unset)* | When truthy (not `false`/`0`/empty), enables `forbidOnly`, `retries: 2`, `workers: 2`, and `env: 'ci'` |
| `TEST_ENV` | `docker` (Compose) / `ci` / `local` | Environment label reported to the Dashboard |
| `GIT_BRANCH` | `main` (or CI ref) | Branch label reported to the Dashboard |
| `PROJECT_SLUG` / `PROJECT_NAME` | derived from `package.json` | Optional Dashboard project identifier overrides |
| `ENABLE_BLOB_REPORT` | *(unset)* | Set to `true` or `1` to emit `blob-report/` for sharded report merging |
| `ALLURE_REPORT_URL` | *(unset)* | Links the Allure report URL in `DashboardReporter` |
| `ALLURE_HISTORY_BASE_URL` / `ALLURE_REPORT_NAME` | *(unset)* | Optional Allure 3 config overrides in `allurerc.mjs` |

### Docker Compose Tuning Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `DOCKER_CPUS` / `DOCKER_MEM` | `2` / `4g` | CPU & memory limits for `tests` and `ui` |
| `DOCKER_API_CPUS` / `DOCKER_API_MEM` | `1` / `1g` | CPU & memory limits for `api` |
| `DOCKER_ALLURE_CPUS` / `DOCKER_ALLURE_MEM` | `1` / `2g` | CPU & memory limits for `allure` generation |
| `DOCKER_ALLURE_VIEW_MEM` | `1g` | Memory limit for `allure-view` |
| `ALLURE_PORT` | `5050` | Host port for `allure-view` |
| `REPORT_PORT` | `9323` | Host port for Playwright HTML `report` |

---

## Local Execution (Without Docker)

```bash
# Install dependencies and browsers
npm ci
npx playwright install --with-deps

# Run tests
npm test                  # All projects (chromium, firefox, webkit, api)
npm run test:ui           # Browser projects only
npm run test:api          # API project only
npm run test:headed       # All tests headed
npm run test:login        # Single login spec headed

# Run a specific browser or filtered tests
npx playwright test --project=chromium
npx playwright test --grep "API 1"
```

### Local Reports

```bash
# Playwright HTML report
npx playwright show-report

# Allure 3 report
npm run allure:generate   # Generates ./allure-report and updates ./allure-history/history.jsonl
npm run allure:open       # Opens generated ./allure-report
npm run allure:serve      # Serves report from ./allure-results

# Optional batch upload to Dashboard from test-results/results.json
node scripts/upload-report.mjs
```

---

## Docker Execution (Recommended: Docker Compose)

The Compose setup reuses a single image (`playwright-automation-exercise:latest`), pinned to `mcr.microsoft.com/playwright:v1.66.1-noble` (matching `@playwright/test` `1.66.1`), runs as non-root `pwuser`, loads `.env` automatically (`required: false`), and configures `init: true` + `ipc: host` for browser stability.

### Quick npm Scripts

```bash
npm run docker:build         # Build the Docker image
npm run docker:test          # Run full suite (chromium, firefox, webkit, api)
npm run docker:test:ui       # Run browser UI suites only
npm run docker:test:api      # Run API suite only
npm run docker:allure        # Generate Allure 3 report & update trend history
npm run docker:allure:serve  # Serve Allure report at http://localhost:5050
npm run docker:report        # Serve Playwright HTML report at http://localhost:9323
npm run docker:clean         # Stop & remove containers across all profiles
```

### Compose Services & Custom Overrides

| Service | Profile | Command | Notes |
| --- | --- | --- | --- |
| `tests` | *(default)* | `npm test` | Full suite, `ipc: host` |
| `ui` | `ui` | `npm run test:ui` | Browser projects only, `ipc: host` |
| `api` | `api` | `npm run test:api` | API tests only, lighter resource limits |
| `allure` | `allure` | `npm run allure:generate` | Generates `./allure-report` and updates `./allure-history` |
| `allure-view` | `allure-view` | `npx allure serve --host 0.0.0.0 --port 5050` | Serves `./allure-report` or falls back to `./allure-results` |
| `report` | `report` | `npx playwright show-report playwright-report --host 0.0.0.0 --port 9323` | Read-only mount of `./playwright-report` |

Examples:

```bash
# Single browser project
docker compose run --rm ui npx playwright test --project=chromium

# Specific spec or grep filter
docker compose run --rm ui npx playwright test tests/ui/login.spec.ts --grep "TC"

# Enable CI behavior (forbidOnly, retries: 2, workers: 2) inside Docker
CI=true npm run docker:test

# Override Dashboard metadata tags
TEST_ENV=staging GIT_BRANCH=feature/login npm run docker:test

# Serve reports via profiles (equivalent to the npm scripts above)
docker compose --profile allure-view up
docker compose --profile report up

# Custom host ports
ALLURE_PORT=8080 npm run docker:allure:serve
REPORT_PORT=9324 npm run docker:report
```

> If using `docker compose run` directly for `report` or `allure-view`, always include `--service-ports` so ports are published to the host.

### Direct `docker build` / `docker run`

If you run the image without Compose, pass `--env-file .env` so `DashboardReporter` receives `DASHBOARD_URL` and `INGEST_API_KEY`:

```bash
# Build
docker build -t playwright-automation-exercise .

# Full suite (with Dashboard reporting)
docker run --rm --init --ipc=host --env-file .env playwright-automation-exercise

# API suite only (with Dashboard reporting)
docker run --rm --init --env-file .env playwright-automation-exercise npx playwright test --project=api

# Optional metadata overrides
docker run --rm --init --ipc=host --env-file .env \
  -e TEST_ENV=docker \
  -e GIT_BRANCH=main \
  playwright-automation-exercise
```

---

## Reports, Artifacts & History

Docker Compose bind-mounts these host directories (all gitignored):

- `./playwright-report` — Playwright HTML report
- `./test-results` — JSON report (`results.json`), screenshots, videos, and traces on failure/retry
- `./allure-results` — Raw Allure result files
- `./allure-report` — Generated Allure 3 HTML report
- `./allure-history` — Persistent `history.jsonl` trend file (last 30 runs)

### Helpful Tips
- **Fresh Allure results:** because `./allure-results` is bind-mounted, previous run files persist until cleared. Run `rm -rf allure-results/*` before a clean run (keep `./allure-history/` to preserve trends).
- **Localhost Dashboard from Docker:** if `DASHBOARD_URL` points to a server running on your host machine, use `http://host.docker.internal:3000` (Compose includes `extra_hosts: ["host.docker.internal:host-gateway"]`).
- **Linux permissions:** pre-create the 5 report directories owned by UID `1001` (`pwuser`) so Docker does not create them as `root`.
- **Restricted container hosts:** if `ipc: host` is disallowed, remove `ipc: host` in `docker-compose.yml` and set `shm_size: "2gb"`.

---

## CI/CD (GitHub Actions)

[.github/workflows/playwright.yml](.github/workflows/playwright.yml) runs on pushes/PRs to `main` and manual `workflow_dispatch`:

1. **`test` job (sharded, containerized):**
   - Runs inside `mcr.microsoft.com/playwright:v1.66.1-noble` with `--init --ipc=host` (no `setup-node` or `playwright install --with-deps` step needed).
   - Splits execution across 2 shards (`matrix.shardIndex: [1, 2]`, `fail-fast: false`) with `CI=true`, `HEADLESS=true`, and `ENABLE_BLOB_REPORT=true`.
   - Streams all shards into a single live Dashboard run using `GITHUB_RUN_ID` as `runKey`.
   - Uploads `blob-report-shard-*` and `allure-results-shard-*` (1-day retention).
2. **`report` job (merge & publish):**
   - Runs after all shards finish (`if: !cancelled()`).
   - Downloads and merges shard blob reports into one `playwright-report/` via `npx playwright merge-reports --reporter html ./all-blob-reports`.
   - Restores `history/history.jsonl` from `gh-pages`, generates the combined Allure 3 report, publishes it to GitHub Pages via `scripts/publish-allure-pages.mjs` (retaining the last 30 runs), and uploads unified `playwright-report` and `allure-report` artifacts (14-day retention).

### Required GitHub Secrets (for live Dashboard reporting)
- `DASHBOARD_URL`
- `INGEST_API_KEY`
