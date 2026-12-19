import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf-8'));
const defaultSlug = (
  process.env.GITHUB_REPOSITORY?.split('/')[1] ||
  pkg.name ||
  path.basename(rootDir)
)
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '');

const DASHBOARD_URL = (process.env.DASHBOARD_URL || 'http://localhost:3000').replace(/\/+$/, '');
const INGEST_API_KEY = process.env.INGEST_API_KEY;
const PROJECT_SLUG = process.env.PROJECT_SLUG || defaultSlug;
const PROJECT_NAME =
  process.env.PROJECT_NAME ||
  PROJECT_SLUG.split(/[-_]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
const ENV = process.env.TEST_ENV || 'local';
const BRANCH = process.env.GIT_BRANCH || 'main';
const REPORT_PATH = process.env.REPORT_PATH || 'test-results/results.json';

if (!INGEST_API_KEY) {
  console.error('Missing INGEST_API_KEY environment variable.');
  process.exit(1);
}

const report = JSON.parse(fs.readFileSync(REPORT_PATH, 'utf-8'));

const res = await fetch(`${DASHBOARD_URL}/api/runs/ingest`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': INGEST_API_KEY,
  },
  body: JSON.stringify({
    projectSlug: PROJECT_SLUG,
    projectName: PROJECT_NAME,
    env: ENV,
    branch: BRANCH,
    report,
  }),
});

if (!res.ok) {
  console.error('Upload failed:', res.status, await res.text());
  process.exit(1);
}

const data = await res.json();
console.log(`Uploaded run ${data.runId} (${data.status}) -> ${DASHBOARD_URL}/runs/${data.runId}`);
