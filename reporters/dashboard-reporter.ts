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
}

class DashboardReporter implements Reporter {
  private options: DashboardReporterOptions;
  private dashboardUrl: string;
  private apiKey?: string;
  private runId?: string;
  private startedAt = Date.now();
  private pendingRequests: Promise<void>[] = [];

  constructor(options: DashboardReporterOptions) {
    this.options = options;
    this.dashboardUrl = (
      options.dashboardUrl || process.env.DASHBOARD_URL || 'http://localhost:3000'
    ).replace(/\/+$/, '');
    this.apiKey = options.apiKey || process.env.INGEST_API_KEY;
  }

  private headers() {
    return {
      'Content-Type': 'application/json',
      'x-api-key': this.apiKey || '',
    };
  }

  async onBegin(_config: FullConfig, suite: Suite) {
    this.startedAt = Date.now();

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
        }),
      });

      if (!res.ok) {
        console.error('[DashboardReporter] Failed to start run:', res.status, await res.text());
        return;
      }

      const data = await res.json();
      this.runId = data.runId;
      console.log(`[DashboardReporter] Live run started -> ${this.dashboardUrl}/runs/${this.runId}`);
    } catch (err) {
      console.error('[DashboardReporter] Error starting run:', err);
    }
  }

  onTestEnd(test: TestCase, result: TestResult) {
    if (!this.runId || !this.apiKey) return;

    const status =
      result.status === 'passed' && result.retry > 0
        ? 'flaky'
        : result.status === 'passed'
          ? 'passed'
          : result.status === 'skipped'
            ? 'skipped'
            : 'failed';

    const payload = {
      specFile: test.location.file.split('/').pop() || test.location.file,
      testTitle: test.titlePath().slice(2).join(' › '),
      browser: test.parent.project()?.name || 'default',
      status,
      retryCount: result.retry,
      durationMs: result.duration,
      errorMessage: result.error?.message || null,
      stackTrace: result.error?.stack || null,
    };

    const req = fetch(`${this.dashboardUrl}/api/runs/${this.runId}/event`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    })
      .then((res) => {
        if (!res.ok) {
          console.error('[DashboardReporter] Event upload failed:', res.status);
        }
      })
      .catch((err) => {
        console.error('[DashboardReporter] Error sending event:', err);
      });

    this.pendingRequests.push(req);
  }

  async onEnd(result: FullResult) {
    if (!this.runId || !this.apiKey) return;

    await Promise.allSettled(this.pendingRequests);

    const finalStatus = result.status === 'passed' ? 'passed' : 'failed';
    const durationMs = Date.now() - this.startedAt;

    try {
      await fetch(`${this.dashboardUrl}/api/runs/${this.runId}/finish`, {
        method: 'POST',
        headers: this.headers(),
        body: JSON.stringify({ status: finalStatus, durationMs }),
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