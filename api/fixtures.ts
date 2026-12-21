import { test as base, expect } from '@playwright/test';
import { AutomationExerciseApiClient } from './client';

type ApiFixtures = {
  aeApi: AutomationExerciseApiClient;
};

export const test = base.extend<ApiFixtures>({
  aeApi: async ({ request }, use, testInfo) => {
    await use(new AutomationExerciseApiClient(request, testInfo));
  },
});

export { expect };
