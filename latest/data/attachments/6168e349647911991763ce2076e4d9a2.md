# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ui/login.spec.ts >> Automation Exercise - Login & Signup Page >> TC05 - should prevent login submission with invalid email format
- Location: tests/ui/login.spec.ts:53:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.fill: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('[data-qa="login-email"]')

```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test';
  2   | import { TestDataGenerator } from '../../utils/testDataGenerator';
  3   | 
  4   | const testUserEmail = process.env.TEST_USER_EMAIL;
  5   | const testUserPassword = process.env.TEST_USER_PASSWORD;
  6   | 
  7   | test.describe('Automation Exercise - Login & Signup Page', () => {
  8   |   test.beforeEach(async ({ page }) => {
  9   |     await page.goto('/login');
  10  |   });
  11  | 
  12  |   test('TC01 - should display Login and New User Signup forms', async ({ page }) => {
  13  |     await expect(page).toHaveURL(/\/login$/);
  14  |     await expect(page).toHaveTitle(/Automation Exercise - Signup \/ Login/i);
  15  | 
  16  |     await expect(page.getByRole('heading', { name: 'Login to your account' })).toBeVisible();
  17  |     await expect(page.locator('[data-qa="login-email"]')).toBeVisible();
  18  |     await expect(page.locator('[data-qa="login-password"]')).toBeVisible();
  19  |     await expect(page.locator('[data-qa="login-button"]')).toBeEnabled();
  20  | 
  21  |     await expect(page.getByRole('heading', { name: 'New User Signup!' })).toBeVisible();
  22  |     await expect(page.locator('[data-qa="signup-name"]')).toBeVisible();
  23  |     await expect(page.locator('[data-qa="signup-email"]')).toBeVisible();
  24  |     await expect(page.locator('[data-qa="signup-button"]')).toBeEnabled();
  25  |   });
  26  | 
  27  |   test('TC02 - should mask password input field', async ({ page }) => {
  28  |     const passwordInput = page.locator('[data-qa="login-password"]');
  29  |     await expect(passwordInput).toHaveAttribute('type', 'password');
  30  |   });
  31  | 
  32  |   test('TC03 - should prevent login submission when email and password are empty', async ({ page }) => {
  33  |     await page.locator('[data-qa="login-button"]').click();
  34  | 
  35  |     await expect(page).toHaveURL(/\/login$/);
  36  |     const isMissingEmail = await page
  37  |       .locator('[data-qa="login-email"]')
  38  |       .evaluate((el: HTMLInputElement) => el.validity.valueMissing);
  39  |     expect(isMissingEmail).toBe(true);
  40  |   });
  41  | 
  42  |   test('TC04 - should prevent login submission when password is empty', async ({ page }) => {
  43  |     await page.locator('[data-qa="login-email"]').fill(TestDataGenerator.generateEmail());
  44  |     await page.locator('[data-qa="login-button"]').click();
  45  | 
  46  |     await expect(page).toHaveURL(/\/login$/);
  47  |     const isMissingPassword = await page
  48  |       .locator('[data-qa="login-password"]')
  49  |       .evaluate((el: HTMLInputElement) => el.validity.valueMissing);
  50  |     expect(isMissingPassword).toBe(true);
  51  |   });
  52  | 
  53  |   test('TC05 - should prevent login submission with invalid email format', async ({ page }) => {
  54  |     const emailInput = page.locator('[data-qa="login-email"]');
> 55  |     await emailInput.fill(TestDataGenerator.generateInvalidEmail());
      |                      ^ Error: locator.fill: Test timeout of 30000ms exceeded.
  56  |     await page.locator('[data-qa="login-password"]').fill(TestDataGenerator.generatePassword());
  57  |     await page.locator('[data-qa="login-button"]').click();
  58  | 
  59  |     await expect(page).toHaveURL(/\/login$/);
  60  |     const hasTypeMismatch = await emailInput.evaluate(
  61  |       (el: HTMLInputElement) => el.validity.typeMismatch
  62  |     );
  63  |     expect(hasTypeMismatch).toBe(true);
  64  |   });
  65  | 
  66  |   test('TC06 - should show error message for incorrect login credentials', async ({ page }) => {
  67  |     await page.locator('[data-qa="login-email"]').fill(TestDataGenerator.generateEmail('nonexistent'));
  68  |     await page.locator('[data-qa="login-password"]').fill(TestDataGenerator.generatePassword());
  69  |     await page.locator('[data-qa="login-button"]').click();
  70  | 
  71  |     await expect(page).toHaveURL(/\/login$/);
  72  |     await expect(page.getByText('Your email or password is incorrect!')).toBeVisible();
  73  |   });
  74  | 
  75  |   test('TC07 - should prevent signup submission when name and email are empty', async ({ page }) => {
  76  |     await page.locator('[data-qa="signup-button"]').click();
  77  | 
  78  |     await expect(page).toHaveURL(/\/login$/);
  79  |     const isMissingName = await page
  80  |       .locator('[data-qa="signup-name"]')
  81  |       .evaluate((el: HTMLInputElement) => el.validity.valueMissing);
  82  |     expect(isMissingName).toBe(true);
  83  |   });
  84  | 
  85  |   test('TC08 - should prevent signup submission when email is empty', async ({ page }) => {
  86  |     await page.locator('[data-qa="signup-name"]').fill(TestDataGenerator.generateFullName());
  87  |     await page.locator('[data-qa="signup-button"]').click();
  88  | 
  89  |     await expect(page).toHaveURL(/\/login$/);
  90  |     const isMissingEmail = await page
  91  |       .locator('[data-qa="signup-email"]')
  92  |       .evaluate((el: HTMLInputElement) => el.validity.valueMissing);
  93  |     expect(isMissingEmail).toBe(true);
  94  |   });
  95  | 
  96  |   test('TC09 - should prevent signup submission with invalid email format', async ({ page }) => {
  97  |     const signupEmailInput = page.locator('[data-qa="signup-email"]');
  98  |     await page.locator('[data-qa="signup-name"]').fill(TestDataGenerator.generateFullName());
  99  |     await signupEmailInput.fill(TestDataGenerator.generateInvalidEmail());
  100 |     await page.locator('[data-qa="signup-button"]').click();
  101 | 
  102 |     await expect(page).toHaveURL(/\/login$/);
  103 |     const hasTypeMismatch = await signupEmailInput.evaluate(
  104 |       (el: HTMLInputElement) => el.validity.typeMismatch
  105 |     );
  106 |     expect(hasTypeMismatch).toBe(true);
  107 |   });
  108 | 
  109 |   test('TC10 - should navigate to account information page for a new signup email', async ({ page }) => {
  110 |     const name = TestDataGenerator.generateFullName();
  111 |     const uniqueEmail = TestDataGenerator.generateEmail();
  112 |     await page.locator('[data-qa="signup-name"]').fill(name);
  113 |     await page.locator('[data-qa="signup-email"]').fill(uniqueEmail);
  114 |     await page.locator('[data-qa="signup-button"]').click();
  115 | 
  116 |     await expect(page).toHaveURL(/\/signup$/);
  117 |     await expect(page.getByText(/enter account information/i)).toBeVisible();
  118 |   });
  119 | 
  120 |   test('TC11 - should show error when signing up with an existing email', async ({ page }) => {
  121 |     test.skip(!testUserEmail, 'Set TEST_USER_EMAIL to an existing account email to run this test.');
  122 | 
  123 |     await page.locator('[data-qa="signup-name"]').fill(TestDataGenerator.generateFullName());
  124 |     await page.locator('[data-qa="signup-email"]').fill(testUserEmail!);
  125 |     await page.locator('[data-qa="signup-button"]').click();
  126 | 
  127 |     await expect(page.getByText('Email Address already exist!')).toBeVisible();
  128 |   });
  129 | 
  130 |   test('TC12 - should log in and log out with valid credentials', async ({ page }) => {
  131 |     test.skip(
  132 |       !testUserEmail || !testUserPassword,
  133 |       'Set TEST_USER_EMAIL and TEST_USER_PASSWORD to valid credentials to run this test.'
  134 |     );
  135 | 
  136 |     await page.locator('[data-qa="login-email"]').fill(testUserEmail!);
  137 |     await page.locator('[data-qa="login-password"]').fill(testUserPassword!);
  138 |     await page.locator('[data-qa="login-button"]').click();
  139 | 
  140 |     await expect(page.getByText(/logged in as/i)).toBeVisible();
  141 |     await page.getByRole('link', { name: /logout/i }).click();
  142 |     await expect(page).toHaveURL(/\/login$/);
  143 |   });
  144 | 
  145 | 
  146 |   test('TC13 - should complete end-to-end user signup and delete the account', {
  147 |     annotation: [
  148 |       { type: 'owner', description: 'ajay' },
  149 |       { type: 'priority', description: 'P1' },
  150 |       { type: 'severity', description: 'Critical' },
  151 |       { type: 'feature', description: 'Login & Signup' },
  152 |       { type: 'story', description: 'AUTH-101' },
  153 |       { type: 'epic', description: 'AUTH-10' },
  154 |     ],
  155 |   },
```