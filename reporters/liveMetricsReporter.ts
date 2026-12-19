import fs from 'node:fs';
import path from 'node:path';
import type {
  FullConfig,
  FullResult,
  Reporter,
  Suite,
  TestCase,
  TestResult,
} from '@playwright/test/reporter';

type DisplayStatus = 'Not Started' | 'Executing' | 'Retrying' | 'Passed' | 'Failed' | 'Skipped';
type FinalOutcome = 'passed' | 'failed' | 'skipped';

interface TestEntry {
  id: string;
  project: string;
  title: string;
  status: DisplayStatus;
  durationMs: number;
  retry: number;
}

interface LiveMetrics {
  totalTests: number;
  executed: number;
  passed: number;
  failed: number;
  skipped: number;
  executing: number;
  notStarted: number;
  elapsedMs: number;
  completed: boolean;
  overallStatus?: FullResult['status'];
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function getTestLabel(test: TestCase): { project: string; title: string } {
  const project = test.parent?.project()?.name ?? 'default';
  // titlePath is ['', projectName, fileName, ...describeTitles, testTitle]
  const titleParts = test.titlePath().slice(2).filter(Boolean);
  return {
    project,
    title: titleParts.join(' › ') || test.title,
  };
}

class LiveMetricsReporter implements Reporter {
  private totalTests = 0;
  private startTime = 0;
  private outputDir = path.resolve(process.cwd(), 'test-results');
  private runningIds = new Set<string>();
  private finalOutcomes = new Map<string, FinalOutcome>();
  private entries = new Map<string, TestEntry>();

  printsToStdio(): boolean {
    return true;
  }

  onBegin(config: FullConfig, suite: Suite): void {
    this.startTime = Date.now();
    this.outputDir = config.projects[0]?.outputDir ?? path.resolve(process.cwd(), 'test-results');
    this.runningIds.clear();
    this.finalOutcomes.clear();
    this.entries.clear();

    const allTests = suite.allTests();
    this.totalTests = allTests.length;

    for (const test of allTests) {
      const { project, title } = getTestLabel(test);
      this.entries.set(test.id, {
        id: test.id,
        project,
        title,
        status: 'Not Started',
        durationMs: 0,
        retry: 0,
      });
    }

    const metrics = this.computeMetrics(false);
    this.writeLiveArtifacts(metrics);
    console.log('\n=== Live Execution Metrics Started ===');
    console.log(`Dashboard: ${path.join(this.outputDir, 'live-metrics.html')}`);
    console.log(this.formatMetricsLine(metrics));
  }

  onTestBegin(test: TestCase, result: TestResult): void {
    this.runningIds.add(test.id);
    const entry = this.entries.get(test.id);
    if (entry) {
      entry.status = 'Executing';
      entry.retry = result.retry;
    }

    const metrics = this.computeMetrics(false);
    this.writeLiveArtifacts(metrics);
    const { project, title } = getTestLabel(test);
    const retryTag = result.retry > 0 ? ` (retry #${result.retry})` : '';
    console.log(`[START] [${project}] ${title}${retryTag}`);
    console.log(this.formatMetricsLine(metrics));
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    this.runningIds.delete(test.id);
    const entry = this.entries.get(test.id);
    const { project, title } = getTestLabel(test);
    const duration = formatDuration(result.duration);

    if (result.status === 'passed') {
      this.finalOutcomes.set(test.id, 'passed');
      if (entry) {
        entry.status = 'Passed';
        entry.durationMs = result.duration;
        entry.retry = result.retry;
      }
      console.log(`[PASS]  [${project}] ${title} (${duration})`);
    } else if (result.status === 'skipped') {
      this.finalOutcomes.set(test.id, 'skipped');
      if (entry) {
        entry.status = 'Skipped';
        entry.durationMs = result.duration;
        entry.retry = result.retry;
      }
      console.log(`[SKIP]  [${project}] ${title}`);
    } else if (result.retry < test.retries) {
      // Test will be retried; do not count it as finally executed yet.
      if (entry) {
        entry.status = 'Retrying';
        entry.durationMs = result.duration;
        entry.retry = result.retry;
      }
      console.log(`[RETRY] [${project}] ${title} (attempt ${result.retry + 1}/${test.retries + 1})`);
    } else {
      this.finalOutcomes.set(test.id, 'failed');
      if (entry) {
        entry.status = 'Failed';
        entry.durationMs = result.duration;
        entry.retry = result.retry;
      }
      console.log(`[FAIL]  [${project}] ${title} (${duration})`);
    }

    const metrics = this.computeMetrics(false);
    this.writeLiveArtifacts(metrics);
    console.log(this.formatMetricsLine(metrics));
  }

  onEnd(result: FullResult): void {
    const metrics = this.computeMetrics(true, result.status);
    this.writeLiveArtifacts(metrics);
    this.writeGitHubSummary(metrics);

    console.log('\n=== Final Execution Metrics ===');
    console.log(`Status       : ${result.status.toUpperCase()}`);
    console.log(`Duration     : ${formatDuration(metrics.elapsedMs)}`);
    console.log(`Total Tests  : ${metrics.totalTests}`);
    console.log(`Executed     : ${metrics.executed}`);
    console.log(`Passed       : ${metrics.passed}`);
    console.log(`Failed       : ${metrics.failed}`);
    console.log(`Skipped      : ${metrics.skipped}`);
    console.log(`Executing    : ${metrics.executing}`);
    console.log(`Not Started  : ${metrics.notStarted}`);
    console.log(`Dashboard    : ${path.join(this.outputDir, 'live-metrics.html')}\n`);
  }

  private computeMetrics(completed: boolean, overallStatus?: FullResult['status']): LiveMetrics {
    let passed = 0;
    let failed = 0;
    let skipped = 0;

    for (const outcome of this.finalOutcomes.values()) {
      if (outcome === 'passed') passed++;
      else if (outcome === 'failed') failed++;
      else if (outcome === 'skipped') skipped++;
    }

    const executed = passed + failed + skipped;
    const executing = this.runningIds.size;
    const notStarted = Math.max(0, this.totalTests - executed - executing);

    return {
      totalTests: this.totalTests,
      executed,
      passed,
      failed,
      skipped,
      executing,
      notStarted,
      elapsedMs: Date.now() - this.startTime,
      completed,
      overallStatus,
    };
  }

  private formatMetricsLine(m: LiveMetrics): string {
    return (
      `Metrics | Total: ${m.totalTests} | Executed: ${m.executed} | ` +
      `Passed: ${m.passed} | Failed: ${m.failed} | Skipped: ${m.skipped} | ` +
      `Executing: ${m.executing} | Not Started: ${m.notStarted}`
    );
  }

  private writeLiveArtifacts(metrics: LiveMetrics): void {
    try {
      fs.mkdirSync(this.outputDir, { recursive: true });
      const payload = {
        ...metrics,
        updatedAt: new Date().toISOString(),
        tests: Array.from(this.entries.values()),
      };
      fs.writeFileSync(
        path.join(this.outputDir, 'live-metrics.json'),
        JSON.stringify(payload, null, 2),
        'utf-8'
      );
      fs.writeFileSync(
        path.join(this.outputDir, 'live-metrics.html'),
        this.renderHtml(metrics),
        'utf-8'
      );
    } catch {
      // Do not fail test execution if artifact writing encounters a filesystem issue.
    }
  }

  private writeGitHubSummary(metrics: LiveMetrics): void {
    const summaryPath = process.env.GITHUB_STEP_SUMMARY;
    if (!summaryPath) return;

    const lines = [
      '## Playwright Execution Metrics',
      '',
      '| Total Tests | Executed | Passed | Failed | Skipped | Executing | Not Started | Duration | Status |',
      '| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |',
      `| ${metrics.totalTests} | ${metrics.executed} | ${metrics.passed} | ${metrics.failed} | ${metrics.skipped} | ${metrics.executing} | ${metrics.notStarted} | ${formatDuration(metrics.elapsedMs)} | ${metrics.overallStatus ?? 'unknown'} |`,
      '',
    ];

    try {
      fs.appendFileSync(summaryPath, lines.join('\n'), 'utf-8');
    } catch {
      // Ignore summary write errors.
    }
  }

  private renderHtml(metrics: LiveMetrics): string {
    const pct =
      metrics.totalTests > 0
        ? Math.round((metrics.executed / metrics.totalTests) * 100)
        : 0;
    const refreshTag = metrics.completed ? '' : '<meta http-equiv="refresh" content="1">';
    const statusText = metrics.completed
      ? `Completed (${(metrics.overallStatus ?? 'finished').toUpperCase()})`
      : 'Running Live (auto-refreshing every 1s)';

    const rows = Array.from(this.entries.values())
      .map((entry) => {
        const badgeClass = entry.status.toLowerCase().replace(/\s+/g, '-');
        const duration = entry.durationMs > 0 ? formatDuration(entry.durationMs) : '-';
        return `
          <tr>
            <td>${escapeHtml(entry.project)}</td>
            <td>${escapeHtml(entry.title)}</td>
            <td><span class="badge ${badgeClass}">${escapeHtml(entry.status)}</span></td>
            <td>${entry.retry > 0 ? `#${entry.retry}` : '-'}</td>
            <td>${duration}</td>
          </tr>`;
      })
      .join('\n');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  ${refreshTag}
  <title>Playwright Live Execution Metrics</title>
  <style>
    :root { color-scheme: light dark; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    body { margin: 0; padding: 24px; background: #0f172a; color: #e2e8f0; }
    .container { max-width: 1120px; margin: 0 auto; }
    header { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
    h1 { margin: 0; font-size: 1.5rem; }
    .subtitle { font-size: 0.9rem; color: #94a3b8; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(135px, 1fr)); gap: 12px; margin-bottom: 16px; }
    .card { background: #1e293b; border: 1px solid #334155; border-radius: 10px; padding: 14px; }
    .label { font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.04em; color: #94a3b8; }
    .value { font-size: 1.9rem; font-weight: 700; margin-top: 6px; }
    .passed { color: #4ade80; }
    .failed { color: #f87171; }
    .skipped { color: #fbbf24; }
    .executing { color: #38bdf8; }
    .not-started { color: #cbd5e1; }
    .progress-wrap { background: #1e293b; border-radius: 999px; height: 12px; overflow: hidden; margin-bottom: 20px; border: 1px solid #334155; }
    .progress-bar { height: 100%; background: linear-gradient(90deg, #38bdf8, #4ade80); width: ${pct}%; }
    table { width: 100%; border-collapse: collapse; background: #1e293b; border: 1px solid #334155; border-radius: 10px; overflow: hidden; }
    th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid #334155; font-size: 0.9rem; }
    th { background: #0b1220; color: #94a3b8; font-weight: 600; }
    tr:last-child td { border-bottom: none; }
    .badge { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 0.78rem; font-weight: 600; }
    .badge.passed { background: #14532d; color: #86efac; }
    .badge.failed { background: #7f1d1d; color: #fca5a5; }
    .badge.skipped { background: #78350f; color: #fde68a; }
    .badge.executing { background: #0c4a6e; color: #7dd3fc; }
    .badge.retrying { background: #4c1d95; color: #c4b5fd; }
    .badge.not-started { background: #334155; color: #cbd5e1; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>Playwright Live Execution Metrics</h1>
      <div class="subtitle">${escapeHtml(statusText)} &middot; ${pct}% complete &middot; Elapsed: ${formatDuration(metrics.elapsedMs)}</div>
    </header>
    <div class="grid">
      <div class="card"><div class="label">Total Tests</div><div class="value">${metrics.totalTests}</div></div>
      <div class="card"><div class="label">Executed</div><div class="value">${metrics.executed}</div></div>
      <div class="card"><div class="label">Passed</div><div class="value passed">${metrics.passed}</div></div>
      <div class="card"><div class="label">Failed</div><div class="value failed">${metrics.failed}</div></div>
      <div class="card"><div class="label">Skipped</div><div class="value skipped">${metrics.skipped}</div></div>
      <div class="card"><div class="label">Executing</div><div class="value executing">${metrics.executing}</div></div>
      <div class="card"><div class="label">Not Started</div><div class="value not-started">${metrics.notStarted}</div></div>
    </div>
    <div class="progress-wrap"><div class="progress-bar"></div></div>
    <table>
      <thead>
        <tr>
          <th>Browser</th>
          <th>Test Case</th>
          <th>Status</th>
          <th>Retry</th>
          <th>Duration</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
    </table>
  </div>
</body>
</html>`;
  }
}

export default LiveMetricsReporter;
