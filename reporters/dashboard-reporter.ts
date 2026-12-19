import type {
  Reporter,
  FullConfig,
  Suite,
  TestCase,
  TestResult,
  FullResult,
} from '@playwright/test/reporter';

interface DashboardReporterOptions {
  dashboardUrl?: string;
  apiKey?: string;
  projectSlug: string;
  projectName: string;
  env?: string;
  branch?: string;
  runKey?: string;
  batchSize?: number;
  flushIntervalMs?: number;
}

interface QueuedEvent {
  specFile: string;
  testTitle: string;
  browser: string;
  status: 'passed' | 'failed' | 'flaky' | 'skipped';
  retryCount: number;
  durationMs: number;
  errorMessage: string | null;
  stackTrace: string | null;
  shardIndex?: number;
}

class DashboardReporter implements Reporter {
  private options: DashboardReporterOptions;
  private dashboardUrl: string;
  private apiKey?: string;
  private runId?: string;
  private startedAt = Date.now();
  private runKey?: string;
  private shardIndex?: number;
  private shardTotal = 1;
  private batchSize: number;
  private flushIntervalMs: number;
  private queue: QueuedEvent[] = [];
  private flushTimer?: ReturnType<typeof setInterval>;
  private inFlight: Promise<void>[] = [];

  constructor(options: DashboardReporterOptions) {
    this.options = options;
    this.dashboardUrl =
      options.dashboardUrl || process.env.DASHBOARD_URL || 'http://localhost:3000';
    this.apiKey = options.apiKey || process.env.INGEST_API_KEY;
    this.runKey =
      options.runKey ||
      process.env.CI_RUN_KEY ||
      process.env.GITHUB_RUN_ID ||
      process.env.CI_PIPELINE_ID;
    this.batchSize = options.batchSize ?? 10;
    this.flushIntervalMs = options.flushIntervalMs ?? 2500;
  }

  private headers() {
    return {
      'Content-Type': 'application/json',
      'x-api-key': this.apiKey || '',
    };
  }

  private flush() {
    if (!this.runId || !this.apiKey || this.queue.length === 0) return;

    const batch = this.queue.splice(0, 100);
    const req = fetch(`${this.dashboardUrl}/api/runs/${this.runId}/events`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify({ events: batch }),
    })
      .then(async (res) => {
        if (!res.ok) {
          console.error(
            '[DashboardReporter] Batch upload failed:',
            res.status,
            await res.text()
          );
        }
      })

      .catch((err) => {
        console.error('[DashboardReporter] Error sending batch:', err);
      });

    this.inFlight.push(req);
  }

  async onBegin(config: FullConfig, suite: Suite) {
    this.startedAt = Date.now();

    if (config.shard) {
      this.shardIndex = config.shard.current;
      this.shardTotal = config.shard.total;
    }

    if (!this.apiKey) {
      console.warn('[DashboardReporter] Skipped live reporting: INGEST_API_KEY is not set.');
      return;
    }

    try {
      const res = await fetch(`${this.dashboardUrl}/api/runs/start`, {
        method: 'POST',
        headers: this.headers(),
        body: JSON.stringify({
          projectSlug: this.options.projectSlug,
          projectName: this.options.projectName,
          env: this.options.env || process.env.TEST_ENV || 'local',
          branch: this.options.branch || process.env.GIT_BRANCH || 'main',
          total: suite.allTests().length,
          runKey: this.runKey,
          shardIndex: this.shardIndex,
          shardTotal: this.shardTotal,
        }),
      });

      if (!res.ok) {
        console.error('[DashboardReporter] Failed to start run:', res.status, await res.text());
        return;
      }

      const data = await res.json();
      this.runId = data.runId;
      console.log(
        `[DashboardReporter] Live run started (shard ${this.shardIndex ?? 1}/${this.shardTotal}) -> ${this.dashboardUrl}/runs/${this.runId}`
      );

      this.flushTimer = setInterval(() => this.flush(), this.flushIntervalMs);
    } catch (err) {
      console.error('[DashboardReporter] Error starting run:', err);
    }
  }

  onTestEnd(test: TestCase, result: TestResult) {
    if (!this.runId || !this.apiKey) return;

    const status: QueuedEvent['status'] =
      result.status === 'passed' && result.retry > 0
        ? 'flaky'
        : result.status === 'passed'
          ? 'passed'
          : result.status === 'skipped'
            ? 'skipped'
            : 'failed';

    this.queue.push({
      specFile: test.location.file.split('/').pop() || test.location.file,
      testTitle: test.titlePath().slice(2).join(' › '),
      browser: test.parent.project()?.name || 'default',
      status,
      retryCount: result.retry,
      durationMs: result.duration,
      errorMessage: result.error?.message || null,
      stackTrace: result.error?.stack || null,
      shardIndex: this.shardIndex,
    });

    if (this.queue.length >= this.batchSize) {
      this.flush();
    }
  }

  async onEnd(result: FullResult) {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = undefined;
    }

    if (!this.runId || !this.apiKey) return;

    // Drain any remaining queued events
    while (this.queue.length > 0) {
      this.flush();
    }
    await Promise.allSettled(this.inFlight);

    const finalStatus = result.status === 'passed' ? 'passed' : 'failed';
    const durationMs = Date.now() - this.startedAt;

    try {
      await fetch(`${this.dashboardUrl}/api/runs/${this.runId}/finish`, {
        method: 'POST',
        headers: this.headers(),
        body: JSON.stringify({
          status: finalStatus,
          durationMs,
          shardIndex: this.shardIndex,
          shardTotal: this.shardTotal,
        }),
      });

      console.log(
        `[DashboardReporter] Live run finished (${finalStatus}) -> ${this.dashboardUrl}/runs/${this.runId}`
      );
    } catch (err) {
      console.error('[DashboardReporter] Error finishing run:', err);
    }
  }
}

export default DashboardReporter;
