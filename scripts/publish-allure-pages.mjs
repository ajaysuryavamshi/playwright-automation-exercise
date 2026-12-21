import fs from 'node:fs';
import path from 'node:path';

const GH_PAGES_DIR = path.resolve(process.env.GH_PAGES_DIR || '.gh-pages');
const ALLURE_REPORT_DIR = path.resolve(process.env.ALLURE_REPORT_DIR || 'allure-report');
const HISTORY_FILE = path.resolve(process.env.HISTORY_FILE || 'allure-history/history.jsonl');
const RUN_ID = process.env.RUN_ID || process.env.GITHUB_RUN_ID;
const RUN_NUMBER = process.env.RUN_NUMBER || process.env.GITHUB_RUN_NUMBER || RUN_ID;
const BRANCH = process.env.GIT_BRANCH || process.env.GITHUB_HEAD_REF || process.env.GITHUB_REF_NAME || 'main';
const COMMIT_SHA = process.env.COMMIT_SHA || process.env.GITHUB_SHA || '';
const TRIGGERED_BY = process.env.TRIGGERED_BY || process.env.GITHUB_ACTOR || '';
const CI_RUN_URL =
  process.env.CI_RUN_URL ||
  (process.env.GITHUB_SERVER_URL && process.env.GITHUB_REPOSITORY && process.env.GITHUB_RUN_ID
    ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
    : '');
const MAX_RUNS = Number.parseInt(process.env.MAX_RUNS || '30', 10);
const PAGES_BASE_URL = (process.env.PAGES_BASE_URL || '').replace(/\/+$/, '');
const REPORT_NAME = process.env.ALLURE_REPORT_NAME || 'Playwright Automation Exercise';

if (!RUN_ID) {
  console.error('Missing RUN_ID (or GITHUB_RUN_ID) environment variable.');
  process.exit(1);
}

if (!/^[A-Za-z0-9._-]+$/.test(RUN_ID)) {
  console.error(`Invalid RUN_ID "${RUN_ID}". Only alphanumeric, ".", "_", and "-" are allowed.`);
  process.exit(1);
}

if (!Number.isInteger(MAX_RUNS) || MAX_RUNS < 1) {
  console.error(`Invalid MAX_RUNS "${process.env.MAX_RUNS}". Must be a positive integer.`);
  process.exit(1);
}

const sourceDir = fs.existsSync(path.join(ALLURE_REPORT_DIR, 'index.html'))
  ? ALLURE_REPORT_DIR
  : fs.existsSync(path.join(ALLURE_REPORT_DIR, 'awesome', 'index.html'))
    ? path.join(ALLURE_REPORT_DIR, 'awesome')
    : null;

if (!sourceDir) {
  console.error(`Could not find index.html inside "${ALLURE_REPORT_DIR}" (or its awesome/ subfolder).`);
  process.exit(1);
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function replaceDir(src, dest) {
  fs.rmSync(dest, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(src, dest, { recursive: true });
}

const runsRootDir = path.join(GH_PAGES_DIR, 'runs');
const runTargetDir = path.join(runsRootDir, RUN_ID);
const latestDir = path.join(GH_PAGES_DIR, 'latest');
const historyTargetFile = path.join(GH_PAGES_DIR, 'history', 'history.jsonl');
const manifestPath = path.join(GH_PAGES_DIR, 'runs-manifest.json');

fs.mkdirSync(runsRootDir, { recursive: true });

// 1. Publish this execution's Allure report under runs/<RUN_ID>/ and latest/
replaceDir(sourceDir, runTargetDir);
replaceDir(sourceDir, latestDir);

// 2. Persist Allure 3 history file for future CI runs
if (fs.existsSync(HISTORY_FILE)) {
  fs.mkdirSync(path.dirname(historyTargetFile), { recursive: true });
  fs.copyFileSync(HISTORY_FILE, historyTargetFile);
}

// 3. Update runs manifest (newest first) and prune beyond MAX_RUNS
let existingRuns = [];
if (fs.existsSync(manifestPath)) {
  try {
    const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    if (Array.isArray(parsed)) {
      existingRuns = parsed;
    }
  } catch (err) {
    console.warn(`Warning: Failed to parse existing runs-manifest.json, recreating it: ${err}`);
  }
}

const entry = {
  runId: RUN_ID,
  runNumber: String(RUN_NUMBER),
  branch: BRANCH,
  commitSha: COMMIT_SHA ? COMMIT_SHA.slice(0, 7) : '',
  triggeredBy: TRIGGERED_BY,
  ciRunUrl: CI_RUN_URL,
  reportUrl: PAGES_BASE_URL ? `${PAGES_BASE_URL}/runs/${RUN_ID}/` : `./runs/${RUN_ID}/`,
  createdAt: new Date().toISOString(),
};

const updatedRuns = [entry, ...existingRuns.filter((r) => r && r.runId !== RUN_ID)].slice(0, MAX_RUNS);
const keptIds = new Set(updatedRuns.map((r) => r.runId));

// Remove pruned run folders from runs/
for (const dirent of fs.readdirSync(runsRootDir, { withFileTypes: true })) {
  if (dirent.isDirectory() && !keptIds.has(dirent.name)) {
    fs.rmSync(path.join(runsRootDir, dirent.name), { recursive: true, force: true });
    console.log(`Pruned old Allure report: runs/${dirent.name}/`);
  }
}

fs.writeFileSync(manifestPath, `${JSON.stringify(updatedRuns, null, 2)}\n`, 'utf-8');

// 4. Write .nojekyll so GitHub Pages serves all static assets verbatim
fs.writeFileSync(path.join(GH_PAGES_DIR, '.nojekyll'), '', 'utf-8');

// 5. Generate root index.html listing recent executions
const rowsHtml = updatedRuns
  .map((run) => {
    const href = `./runs/${encodeURIComponent(run.runId)}/`;
    const ciLink = run.ciRunUrl
      ? `<a href="${escapeHtml(run.ciRunUrl)}" target="_blank" rel="noopener noreferrer">Workflow</a>`
      : '—';
    return `<tr>
      <td><a href="${href}"><strong>#${escapeHtml(run.runNumber)}</strong> (${escapeHtml(run.runId)})</a></td>
      <td>${escapeHtml(run.branch)}</td>
      <td><code>${escapeHtml(run.commitSha || '—')}</code></td>
      <td>${escapeHtml(run.triggeredBy || '—')}</td>
      <td>${escapeHtml(run.createdAt)}</td>
      <td>${ciLink}</td>
    </tr>`;
  })
  .join('\n');

const indexHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(REPORT_NAME)} — Allure Report History</title>
  <style>
    :root { color-scheme: light dark; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 2rem auto; max-width: 960px; padding: 0 1rem; line-height: 1.5; }
    header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1.5rem; }
    h1 { font-size: 1.5rem; margin: 0; }
    .btn { display: inline-block; padding: 0.55rem 1rem; border-radius: 6px; background: #2563eb; color: #fff; text-decoration: none; font-weight: 600; }
    .btn:hover { background: #1d4ed8; }
    p.meta { margin: 0 0 1rem; opacity: 0.75; font-size: 0.92rem; }
    table { width: 100%; border-collapse: collapse; font-size: 0.92rem; }
    th, td { text-align: left; padding: 0.6rem 0.75rem; border-bottom: 1px solid rgba(128, 128, 128, 0.25); }
    th { font-weight: 600; opacity: 0.85; }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.85rem; }
    a { color: #2563eb; }
  </style>
</head>
<body>
  <header>
    <h1>${escapeHtml(REPORT_NAME)}</h1>
    <a class="btn" href="./latest/">Open Latest Report</a>
  </header>
  <p class="meta">Showing the last ${updatedRuns.length} execution(s) (retention limit: ${MAX_RUNS} runs).</p>
  <table>
    <thead>
      <tr>
        <th>Run</th>
        <th>Branch</th>
        <th>Commit</th>
        <th>Triggered By</th>
        <th>Published (UTC)</th>
        <th>CI</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>
</body>
</html>
`;

fs.writeFileSync(path.join(GH_PAGES_DIR, 'index.html'), indexHtml, 'utf-8');

console.log(`Published Allure report from ${sourceDir} -> runs/${RUN_ID}/ and latest/ (${updatedRuns.length}/${MAX_RUNS} runs retained).`);
