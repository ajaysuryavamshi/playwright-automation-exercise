import { defineConfig, devices, type ReporterDescription } from '@playwright/test';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '.env') });

const pkg = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, 'package.json'), 'utf-8')
) as { name?: string };
const defaultSlug = (
  process.env.GITHUB_REPOSITORY?.split('/')[1] ||
  pkg.name ||
  path.basename(__dirname)
)
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '');
const projectSlug = process.env.PROJECT_SLUG || defaultSlug;
const projectName =
  process.env.PROJECT_NAME ||
  projectSlug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

const isCI = Boolean(
  process.env.CI && !['false', '0'].includes(process.env.CI.toLowerCase())
);
const headless =
  process.env.HEADLESS !== undefined
    ? !['false', '0'].includes(process.env.HEADLESS.toLowerCase())
    : isCI;
const enableBlobReport =
  process.env.ENABLE_BLOB_REPORT?.toLowerCase() === 'true' ||
  process.env.ENABLE_BLOB_REPORT === '1';

const reporters: ReporterDescription[] = [
  ['list'],
  ['html', { open: 'never' }],
  ['json', { outputFile: 'test-results/results.json' }],
  ['allure-playwright', { resultsDir: 'allure-results' }],
  ...(enableBlobReport
    ? ([['blob', { outputDir: 'blob-report' }]] as ReporterDescription[])
    : []),
  [
    './reporters/dashboard-reporter.ts',
    {
      projectSlug,
      projectName,
      env: process.env.TEST_ENV || (isCI ? 'ci' : 'local'),
      branch:
        process.env.GIT_BRANCH ||
        process.env.GITHUB_HEAD_REF ||
        process.env.GITHUB_REF_NAME ||
        'main',
      reportPath: 'test-results/results.json',
    },
  ],
];

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './tests',
  // timeout: 60 * 1000,
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: isCI,
  /* Retry on CI only */
  retries: isCI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: isCI ? 2 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: reporters,
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('')`. */
    baseURL: 'https://automationexercise.com',

    /* Run headed locally; stay headless on CI or when HEADLESS=true */
    headless,

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',

    screenshot: 'only-on-failure',
    video: 'retain-on-failure',


  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      testIgnore: /.*\.api\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },

    {
      name: 'firefox',
      testIgnore: /.*\.api\.spec\.ts/,
      use: { ...devices['Desktop Firefox'] },
    },

    {
      name: 'webkit',
      testIgnore: /.*\.api\.spec\.ts/,
      use: { ...devices['Desktop Safari'] },
    },

    {
      name: 'api',
      testMatch: /.*\.api\.spec\.ts/,
      use: {
        baseURL: 'https://automationexercise.com',
        extraHTTPHeaders: {
          Accept: 'application/json',
        },
      },
    },

    /* Test against mobile viewports. */
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },

    /* Test against branded browsers. */
    // {
    //   name: 'Microsoft Edge',
    //   use: { ...devices['Desktop Edge'], channel: 'msedge' },
    // },
    // {
    //   name: 'Google Chrome',
    //   use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    // },
  ],

  /* Run your local dev server before starting the tests */
  // webServer: {
  //   command: 'npm run start',
  //   url: 'http://localhost:3000',
  //   reuseExistingServer: !process.env.CI,
  // },
});
