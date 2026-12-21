import fs from 'fs';
import path from 'path';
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
  allureReportUrl?: string;
  batchSize?: number;
  flushIntervalMs?: number;
}

interface TestMetadata {
  owner?: string;
  priority?: string;
  severity?: string;
  feature?: string;
  story?: string;
  epic?: string;
  issue?: string;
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
  metadata?: TestMetadata;
  workerIndex?: number;
  startedAt?: string;
  apiLogs?: unknown[];
}

const ALLOWED_METADATA_KEYS = new Set([
  'owner',
  'priority',
  'severity',
  'feature',
  'story',
  'epic',
  'issue',
]);

const SECRET_KEY_RE =
  /password|passwd|secret|token|authorization|cookie|set-cookie|api[-_]?key|otp|pin|cvv|ssn|client[-_]?secret/i;

class DashboardReporter implements Reporter {
  private options: DashboardReporterOptions;
  private dashboardUrl: string;
  private apiKey?: string;
  private runId?: string;
  private startedAt = Date.now();
  private runKey?: string;
  private allureReportUrl?: string;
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
    this.allureReportUrl =
      options.allureReportUrl ||
      process.env.ALLURE_REPORT_URL ||
      undefined;
    this.batchSize = options.batchSize ?? 10;
    this.flushIntervalMs = options.flushIntervalMs ?? 2500;
  }

  private headers() {
    return {
      'Content-Type': 'application/json',
      'x-api-key': this.apiKey || '',
    };
  }

  private redact(value: unknown): unknown {
    if (typeof value === 'string') {
      const masked = value
        .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer ***REDACTED***')
        .replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, '***REDACTED_JWT***');
      return masked.length > 10_000 ? `${masked.slice(0, 10_000)}...[truncated]` : masked;
    }
    if (Array.isArray(value)) {
      return value.map((item) => this.redact(item));
    }
    if (value && typeof value === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value)) {
        out[k] = SECRET_KEY_RE.test(k) ? '***REDACTED***' : this.redact(v);
      }
      return out;
    }
    return value;
  }

  private extractApiLogs(result: TestResult): unknown[] | undefined {
    const logs: unknown[] = [];

    for (const att of result.attachments || []) {
      if (att.name !== 'api-log') continue;
      try {
        const raw = att.body
          ? att.body.toString('utf-8')
          : att.path && fs.existsSync(att.path)
            ? fs.readFileSync(att.path, 'utf-8')
            : null;
        if (!raw) continue;
        logs.push(this.redact(JSON.parse(raw)));
      } catch {
        // Ignore malformed api-log attachment
      }
    }

    return logs.length > 0 ? logs.slice(0, 50) : undefined;
  }

  private extractMetadata(test: TestCase, result: TestResult): TestMetadata | undefined {
    const metadata: Record<string, string> = {};
    const annotations = [...(test.annotations || []), ...(result.annotations || [])];

    for (const ann of annotations) {
      const key = ann.type.toLowerCase();
      if (ALLOWED_METADATA_KEYS.has(key) && ann.description) {
        metadata[key] = ann.description;
      }
    }

    return Object.keys(metadata).length > 0 ? (metadata as TestMetadata) : undefined;
  }

  private flush() {
    if (!this.runId || !this.apiKey || this.queue.length === 0) return;

    const batch = this.queue.splice(0, 100);
    const req = fetch(`${this.dashboardUrl}/api/runs/${this.runId}/events`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify({ events: batch }),
    })
      .then((res) => {
        if (!res.ok) {
          console.error('[DashboardReporter] Batch upload failed:', res.status);
        }
      })
      .catch((err) => {
        console.error('[DashboardReporter] Error sending batch:', err);
      });

    this.inFlight.push(req);
  }

  private async uploadArtifacts(
    runId: string,
    testTitle: string,
    browser: string,
    result: TestResult
  ) {
    if (!result.attachments?.length) return;

    for (const att of result.attachments) {
      if (att.name === 'api-log') continue;
      if (!att.path || !fs.existsSync(att.path)) continue;

      const contentType = att.contentType || 'application/octet-stream';
      const kind = contentType.startsWith('image/')
        ? 'screenshot'
        : contentType.startsWith('video/')
          ? 'video'
          : att.name.includes('trace') || att.path.endsWith('.zip')
            ? 'trace'
            : 'other';

      const stats = fs.statSync(att.path);
      const fileName = path.basename(att.path);

      try {
        const signRes = await fetch(`${this.dashboardUrl}/api/runs/${runId}/artifacts`, {
          method: 'POST',
          headers: this.headers(),
          body: JSON.stringify({
            testTitle,
            browser,
            kind,
            fileName,
            contentType,
            sizeBytes: stats.size,
          }),
        });

        if (!signRes.ok) {
          console.error('[DashboardReporter] Artifact sign failed:', signRes.status, fileName);
          continue;
        }

        const { uploadUrl } = await signRes.json();
        const buffer = fs.readFileSync(att.path);

        const putRes = await fetch(uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': contentType },
          body: buffer,
        });

        if (!putRes.ok) {
          console.error('[DashboardReporter] Artifact PUT failed:', putRes.status, fileName);
        }
      } catch (err) {
        console.error('[DashboardReporter] Error uploading artifact:', fileName, err);
      }
    }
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

    const commitSha =
      process.env.GITHUB_SHA ||
      process.env.CI_COMMIT_SHA ||
      undefined;

    const triggeredBy =
      process.env.GITHUB_ACTOR ||
      process.env.GITLAB_USER_LOGIN ||
      process.env.USER ||
      undefined;

    const ciRunUrl =
      process.env.CI_RUN_URL ||
      (process.env.GITHUB_SERVER_URL && process.env.GITHUB_REPOSITORY && process.env.GITHUB_RUN_ID
        ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
        : process.env.CI_PIPELINE_URL || undefined);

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
          commitSha,
          triggeredBy,
          ciRunUrl,
          ...(this.allureReportUrl ? { allureReportUrl: this.allureReportUrl } : {}),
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
      if (this.allureReportUrl) {
        console.log(`[DashboardReporter] Allure report URL -> ${this.allureReportUrl}`);
      }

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

    const specFile = test.location.file.split('/').pop() || test.location.file;
    const testTitle = test.titlePath().slice(2).join(' › ');
    const browser = test.parent.project()?.name || 'default';
    const metadata = this.extractMetadata(test, result);
    const apiLogs = this.extractApiLogs(result);

    this.queue.push({
      specFile,
      testTitle,
      browser,
      status,
      retryCount: result.retry,
      durationMs: result.duration,
      errorMessage: result.error?.message || null,
      stackTrace: result.error?.stack || null,
      shardIndex: this.shardIndex,
      metadata,
      workerIndex: result.workerIndex,
      startedAt: result.startTime ? result.startTime.toISOString() : undefined,
      apiLogs,
    });

    if (this.queue.length >= this.batchSize) {
      this.flush();
    }

    if (status === 'failed' || status === 'flaky') {
      this.inFlight.push(this.uploadArtifacts(this.runId, testTitle, browser, result));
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

    // Wait for both event batches and artifact uploads to complete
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
          ...(this.allureReportUrl ? { allureReportUrl: this.allureReportUrl } : {}),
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
