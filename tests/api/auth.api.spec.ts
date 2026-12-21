import { test, expect } from '../../api/fixtures';
import { TestDataGenerator } from '../../utils/testDataGenerator';

test.describe('Automation Exercise API - Verify Login', () => {
  test(
    'API 7 - POST To Verify Login with valid details',
    {
      annotation: [
        { type: 'owner', description: 'ajay' },
        { type: 'priority', description: 'P1' },
        { type: 'severity', description: 'Critical' },
        { type: 'feature', description: 'Auth API' },
      ],
    },
    async ({ aeApi }) => {
      const user = TestDataGenerator.generateUser();
      let created = false;

      try {
        const createRes = await aeApi.createAccount(user);
        expect([200, 201]).toContain(createRes.status);
        expect(createRes.body.responseCode).toBe(201);
        created = true;

        const loginRes = await aeApi.verifyLogin({
          email: user.email,
          password: user.password,
        });

        expect(loginRes.status).toBe(200);
        expect(loginRes.body.responseCode).toBe(200);
        expect(loginRes.body.message).toBe('User exists!');
      } finally {
        if (created) {
          await aeApi.deleteAccount(user.email, user.password);
        }
      }
    }
  );

  test(
    'API 8 - POST To Verify Login without email parameter returns 400',
    {
      annotation: [
        { type: 'owner', description: 'ajay' },
        { type: 'priority', description: 'P2' },
        { type: 'severity', description: 'Major' },
        { type: 'feature', description: 'Auth API' },
      ],
    },
    async ({ aeApi }) => {
      const res = await aeApi.verifyLogin({
        password: TestDataGenerator.generatePassword(),
      });

      expect([200, 400]).toContain(res.status);
      expect(res.body.responseCode).toBe(400);
      expect(res.body.message).toBe(
        'Bad request, email or password parameter is missing in POST request.'
      );
    }
  );

  test(
    'API 9 - DELETE To Verify Login returns 405 Method Not Allowed',
    {
      annotation: [
        { type: 'owner', description: 'ajay' },
        { type: 'priority', description: 'P2' },
        { type: 'severity', description: 'Major' },
        { type: 'feature', description: 'Auth API' },
      ],
    },
    async ({ aeApi }) => {
      const res = await aeApi.deleteVerifyLogin();

      expect([200, 405]).toContain(res.status);
      expect(res.body.responseCode).toBe(405);
      expect(res.body.message).toBe('This request method is not supported.');
    }
  );

  test(
    'API 10 - POST To Verify Login with invalid details returns 404',
    {
      annotation: [
        { type: 'owner', description: 'ajay' },
        { type: 'priority', description: 'P1' },
        { type: 'severity', description: 'Major' },
        { type: 'feature', description: 'Auth API' },
      ],
    },
    async ({ aeApi }) => {
      const res = await aeApi.verifyLogin({
        email: TestDataGenerator.generateEmail('invalid-login'),
        password: TestDataGenerator.generatePassword(),
      });

      expect([200, 404]).toContain(res.status);
      expect(res.body.responseCode).toBe(404);
      expect(res.body.message).toBe('User not found!');
    }
  );
});
