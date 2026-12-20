import type { TestInfo } from '@playwright/test';

export interface ApiLogEntry {
  method: string;
  url: string;
  status?: number | null;
  durationMs?: number;
  requestHeaders?: Record<string, unknown>;
  requestBody?: unknown;
  responseHeaders?: Record<string, unknown>;
  responseBody?: unknown;
}

export async function attachApiLog(testInfo: TestInfo, entry: ApiLogEntry) {
  await testInfo.attach('api-log', {
    contentType: 'application/json',
    body: Buffer.from(JSON.stringify(entry), 'utf-8'),
  });
}
