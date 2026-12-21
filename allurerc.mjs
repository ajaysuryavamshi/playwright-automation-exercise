import { defineConfig } from "allure";

const historyBaseUrl = process.env.ALLURE_HISTORY_BASE_URL?.trim() || undefined;
const reportName =
  process.env.ALLURE_REPORT_NAME?.trim() || "Playwright Automation Exercise";

const ci =
  process.env.GITHUB_SERVER_URL &&
  process.env.GITHUB_REPOSITORY &&
  process.env.GITHUB_RUN_ID
    ? {
        type: "github",
        url: `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`,
        name: `GitHub Actions #${process.env.GITHUB_RUN_NUMBER || process.env.GITHUB_RUN_ID}`,
      }
    : undefined;

export default defineConfig({
  name: reportName,
  output: "./allure-report",
  historyPath: "./allure-history/history.jsonl",
  historyLimit: 30,
  ...(historyBaseUrl ? { historyBaseUrl } : {}),
  plugins: {
    awesome: {
      options: {
        reportName,
        singleFile: false,
        reportLanguage: "en",
        ...(ci ? { ci } : {}),
      },
    },
  },
});
