import { test, expect } from '@playwright/test';
import { TestDataGenerator } from '../../utils/testDataGenerator';

const testUserEmail = process.env.TEST_USER_EMAIL;
const testUserPassword = process.env.TEST_USER_PASSWORD;

test.describe('Automation Exercise - Login & Signup Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
  });

  test('TC01 - should display Login and New User Signup forms', async ({ page }) => {
    await expect(page).toHaveURL(/\/login$/);
    await expect(page).toHaveTitle(/Automation Exercise - Signup \/ Login/i);

    await expect(page.getByRole('heading', { name: 'Login to your account' })).toBeVisible();
    await expect(page.locator('[data-qa="login-email"]')).toBeVisible();
    await expect(page.locator('[data-qa="login-password"]')).toBeVisible();
    await expect(page.locator('[data-qa="login-button"]')).toBeEnabled();

    await expect(page.getByRole('heading', { name: 'New User Signup!' })).toBeVisible();
    await expect(page.locator('[data-qa="signup-name"]')).toBeVisible();
    await expect(page.locator('[data-qa="signup-email"]')).toBeVisible();
    await expect(page.locator('[data-qa="signup-button"]')).toBeEnabled();
  });

  test('TC02 - should mask password input field', async ({ page }) => {
    const passwordInput = page.locator('[data-qa="login-password"]');
    await expect(passwordInput).toHaveAttribute('type', 'password');
  });

  test('TC03 - should prevent login submission when email and password are empty', async ({ page }) => {
    await page.locator('[data-qa="login-button"]').click();

    await expect(page).toHaveURL(/\/login$/);
    const isMissingEmail = await page
      .locator('[data-qa="login-email"]')
      .evaluate((el: HTMLInputElement) => el.validity.valueMissing);
    expect(isMissingEmail).toBe(true);
  });

  test('TC04 - should prevent login submission when password is empty', async ({ page }) => {
    await page.locator('[data-qa="login-email"]').fill(TestDataGenerator.generateEmail());
    await page.locator('[data-qa="login-button"]').click();

    await expect(page).toHaveURL(/\/login$/);
    const isMissingPassword = await page
      .locator('[data-qa="login-password"]')
      .evaluate((el: HTMLInputElement) => el.validity.valueMissing);
    expect(isMissingPassword).toBe(true);
  });

  test('TC05 - should prevent login submission with invalid email format', async ({ page }) => {
    const emailInput = page.locator('[data-qa="login-email"]');
    await emailInput.fill(TestDataGenerator.generateInvalidEmail());
    await page.locator('[data-qa="login-password"]').fill(TestDataGenerator.generatePassword());
    await page.locator('[data-qa="login-button"]').click();

    await expect(page).toHaveURL(/\/login$/);
    const hasTypeMismatch = await emailInput.evaluate(
      (el: HTMLInputElement) => el.validity.typeMismatch
    );
    expect(hasTypeMismatch).toBe(true);
  });

  test('TC06 - should show error message for incorrect login credentials', async ({ page }) => {
    await page.locator('[data-qa="login-email"]').fill(TestDataGenerator.generateEmail('nonexistent'));
    await page.locator('[data-qa="login-password"]').fill(TestDataGenerator.generatePassword());
    await page.locator('[data-qa="login-button"]').click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText('Your email or password is incorrect!')).toBeVisible();
  });

  test('TC07 - should prevent signup submission when name and email are empty', async ({ page }) => {
    await page.locator('[data-qa="signup-button"]').click();

    await expect(page).toHaveURL(/\/login$/);
    const isMissingName = await page
      .locator('[data-qa="signup-name"]')
      .evaluate((el: HTMLInputElement) => el.validity.valueMissing);
    expect(isMissingName).toBe(true);
  });

  test('TC08 - should prevent signup submission when email is empty', async ({ page }) => {
    await page.locator('[data-qa="signup-name"]').fill(TestDataGenerator.generateFullName());
    await page.locator('[data-qa="signup-button"]').click();

    await expect(page).toHaveURL(/\/login$/);
    const isMissingEmail = await page
      .locator('[data-qa="signup-email"]')
      .evaluate((el: HTMLInputElement) => el.validity.valueMissing);
    expect(isMissingEmail).toBe(true);
  });

  test('TC09 - should prevent signup submission with invalid email format', async ({ page }) => {
    const signupEmailInput = page.locator('[data-qa="signup-email"]');
    await page.locator('[data-qa="signup-name"]').fill(TestDataGenerator.generateFullName());
    await signupEmailInput.fill(TestDataGenerator.generateInvalidEmail());
    await page.locator('[data-qa="signup-button"]').click();

    await expect(page).toHaveURL(/\/login$/);
    const hasTypeMismatch = await signupEmailInput.evaluate(
      (el: HTMLInputElement) => el.validity.typeMismatch
    );
    expect(hasTypeMismatch).toBe(true);
  });

  test('TC10 - should navigate to account information page for a new signup email', async ({ page }) => {
    const name = TestDataGenerator.generateFullName();
    const uniqueEmail = TestDataGenerator.generateEmail();
    await page.locator('[data-qa="signup-name"]').fill(name);
    await page.locator('[data-qa="signup-email"]').fill(uniqueEmail);
    await page.locator('[data-qa="signup-button"]').click();

    await expect(page).toHaveURL(/\/signup$/);
    await expect(page.getByText(/enter account information/i)).toBeVisible();
  });

  test('TC11 - should show error when signing up with an existing email', async ({ page }) => {
    test.skip(!testUserEmail, 'Set TEST_USER_EMAIL to an existing account email to run this test.');

    await page.locator('[data-qa="signup-name"]').fill(TestDataGenerator.generateFullName());
    await page.locator('[data-qa="signup-email"]').fill(testUserEmail!);
    await page.locator('[data-qa="signup-button"]').click();

    await expect(page.getByText('Email Address already exist!')).toBeVisible();
  });

  test('TC12 - should log in and log out with valid credentials', async ({ page }) => {
    test.skip(
      !testUserEmail || !testUserPassword,
      'Set TEST_USER_EMAIL and TEST_USER_PASSWORD to valid credentials to run this test.'
    );

    await page.locator('[data-qa="login-email"]').fill(testUserEmail!);
    await page.locator('[data-qa="login-password"]').fill(testUserPassword!);
    await page.locator('[data-qa="login-button"]').click();

    await expect(page.getByText(/logged in as/i)).toBeVisible();
    await page.getByRole('link', { name: /logout/i }).click();
    await expect(page).toHaveURL(/\/login$/);
  });


  test('TC13 - should complete end-to-end user signup and delete the account', {
    annotation: [
      { type: 'owner', description: 'ajay' },
      { type: 'priority', description: 'P1' },
      { type: 'severity', description: 'Critical' },
      { type: 'feature', description: 'Login & Signup' },
      { type: 'story', description: 'AUTH-101' },
      { type: 'epic', description: 'AUTH-10' },
    ],
  },
    async ({ page }) => {
      const user = TestDataGenerator.generateUser();

      // Step 1: Initial Signup form on /login
      await page.locator('[data-qa="signup-name"]').fill(user.name);
      await page.locator('[data-qa="signup-email"]').fill(user.email);
      await page.locator('[data-qa="signup-button"]').click();

      await expect(page).toHaveURL(/\/signup$/);
      await expect(page.getByText(/enter account information/i)).toBeVisible();
      await expect(page.locator('[data-qa="name"]')).toHaveValue(user.name);
      await expect(page.locator('[data-qa="email"]')).toHaveValue(user.email);

      // Step 2: Account & Address Information form
      const genderRadio = user.title === 'Mr' ? '#id_gender1' : '#id_gender2';
      await page.locator(genderRadio).check();
      await page.locator('[data-qa="password"]').fill(user.password);
      await page.locator('[data-qa="days"]').selectOption(user.day);
      await page.locator('[data-qa="months"]').selectOption({ label: user.month });
      await page.locator('[data-qa="years"]').selectOption(user.year);

      await page.locator('#newsletter').check();
      await page.locator('#optin').check();

      await page.locator('[data-qa="first_name"]').fill(user.firstName);
      await page.locator('[data-qa="last_name"]').fill(user.lastName);
      await page.locator('[data-qa="company"]').fill(user.company);
      await page.locator('[data-qa="address"]').fill(user.address1);
      await page.locator('[data-qa="address2"]').fill(user.address2);
      await page.locator('[data-qa="country"]').selectOption(user.country);
      await page.locator('[data-qa="state"]').fill(user.state);
      await page.locator('[data-qa="city"]').fill(user.city);
      await page.locator('[data-qa="zipcode"]').fill(user.zipcode);
      await page.locator('[data-qa="mobile_number"]').fill(user.mobileNumber);

      await page.locator('[data-qa="create-account"]').click();

      // Step 3: Verify account creation and active session
      await expect(page).toHaveURL(/\/account_created$/);
      await expect(page.locator('[data-qa="account-created"]')).toContainText(/account created!/i);
      await page.locator('[data-qa="continue-button"]').click();

      await expect(page.getByText(`Logged in as ${user.name}`)).toBeVisible();

      // Step 4: Clean up by deleting the created test account
      await page.getByRole('link', { name: /delete account/i }).click();
      await expect(page).toHaveURL(/\/delete_account$/);
      await expect(page.locator('[data-qa="account-deleted"]')).toContainText(/account deleted!/i);
      await page.locator('[data-qa="continue-button"]').click();
      await expect(page).toHaveURL(/\/$/);
    });
});
