# Pin to the exact @playwright/test version in package-lock.json (1.66.1)
# to avoid browser binary mismatches.
FROM mcr.microsoft.com/playwright:v1.66.1-noble

# Create workspace owned by Playwright's built-in non-root user
WORKDIR /app
RUN chown pwuser:pwuser /app

USER pwuser

# Layer-cached dependency installation:
# only re-runs when package.json or package-lock.json changes.
COPY --chown=pwuser:pwuser package.json package-lock.json ./
RUN npm ci

# Copy framework source files (filtered by .dockerignore)
COPY --chown=pwuser:pwuser . .

# Pre-create report/artifact directories with pwuser ownership
RUN mkdir -p test-results playwright-report allure-results allure-report allure-history

# Ensure headless execution inside the container without forcing CI=true
# (playwright.config.ts decouples HEADLESS from CI; pass -e CI=true for retries/forbidOnly)
ENV HEADLESS=true

# Default command runs the full Playwright test suite
CMD ["npx", "playwright", "test"]
