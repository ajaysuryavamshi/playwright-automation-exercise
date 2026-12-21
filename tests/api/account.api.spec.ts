import { test, expect } from '../../api/fixtures';
import type { UserDetailResponse } from '../../api/types';
import { TestDataGenerator, type TestUser } from '../../utils/testDataGenerator';

test.describe('Automation Exercise API - Account Lifecycle', () => {
  test(
    'API 11, 14, 13, 12 - Create, get, update, and delete user account',
    {
      annotation: [
        { type: 'owner', description: 'ajay' },
        { type: 'priority', description: 'P1' },
        { type: 'severity', description: 'Critical' },
        { type: 'feature', description: 'Account API' },
      ],
    },
    async ({ aeApi }) => {
      const user = TestDataGenerator.generateUser();
      let shouldCleanup = false;

      try {
        // API 11: POST To Create/Register User Account
        const createRes = await aeApi.createAccount(user);
        expect([200, 201]).toContain(createRes.status);
        expect(createRes.body.responseCode).toBe(201);
        expect(createRes.body.message).toBe('User created!');
        shouldCleanup = true;

        // API 14: GET user account detail by email
        const getCreatedRes = await aeApi.getUserDetailByEmail(user.email);
        const createdDetail = getCreatedRes.body as UserDetailResponse;
        expect(getCreatedRes.status).toBe(200);
        expect(createdDetail.responseCode).toBe(200);
        expect(createdDetail.user).toEqual(
          expect.objectContaining({
            id: expect.any(Number),
            name: user.name,
            email: user.email,
            title: user.title,
            first_name: user.firstName,
            last_name: user.lastName,
            company: user.company,
            address1: user.address1,
            address2: user.address2,
            country: user.country,
            state: user.state,
            city: user.city,
            zipcode: user.zipcode,
          })
        );

        // API 13: PUT To Update User Account
        const updatedUser: TestUser = {
          ...user,
          company: `${user.company} Updated`,
          city: 'Seattle',
          address1: '999 Updated Automation Blvd',
          zipcode: TestDataGenerator.generateZipcode(),
        };
        const updateRes = await aeApi.updateAccount(updatedUser);
        expect(updateRes.status).toBe(200);
        expect(updateRes.body.responseCode).toBe(200);
        expect(updateRes.body.message).toBe('User updated!');

        // Verify updates persisted via API 14
        const getUpdatedRes = await aeApi.getUserDetailByEmail(user.email);
        const updatedDetail = getUpdatedRes.body as UserDetailResponse;
        expect(getUpdatedRes.status).toBe(200);
        expect(updatedDetail.responseCode).toBe(200);
        expect(updatedDetail.user).toEqual(
          expect.objectContaining({
            email: user.email,
            company: updatedUser.company,
            city: updatedUser.city,
            address1: updatedUser.address1,
            zipcode: updatedUser.zipcode,
          })
        );

        // API 12: DELETE To Delete User Account
        const deleteRes = await aeApi.deleteAccount(user.email, user.password);
        expect(deleteRes.status).toBe(200);
        expect(deleteRes.body.responseCode).toBe(200);
        expect(deleteRes.body.message).toBe('Account deleted!');
        shouldCleanup = false;

        // Confirm account no longer exists via Verify Login (API 10 behavior)
        const postDeleteLogin = await aeApi.verifyLogin({
          email: user.email,
          password: user.password,
        });
        expect([200, 404]).toContain(postDeleteLogin.status);
        expect(postDeleteLogin.body.responseCode).toBe(404);
        expect(postDeleteLogin.body.message).toBe('User not found!');
      } finally {
        if (shouldCleanup) {
          await aeApi.deleteAccount(user.email, user.password);
        }
      }
    }
  );
});
