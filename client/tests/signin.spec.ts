import { test, expect } from '@playwright/test';

import { SignInPageModel } from './pages';

test.describe('Sign in', () => {
  test('disables submit until fields are filled', async ({ page }) => {
    const signIn = new SignInPageModel(page);
    await signIn.goto();
    await expect(signIn.submitButton).toBeDisabled();
    await signIn.fillEmail('jane@company.com');
    await signIn.fillPassword('password');
    await expect(signIn.submitButton).toBeEnabled();
  });

  test('signs in and stores token', async ({ page }) => {
    await page.route('**/auth/login', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          access_token: 'test-token',
          token_type: 'bearer',
          active_role: 'EMPLOYEE',
          user_id: 42,
          employee_id: 'EMP-0042',
        }),
      });
    });

    await page.route('**/auth/me', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user_id: 42,
          employee_id: 'EMP-0042',
          email: 'jane@company.com',
          stored_role: 'EMPLOYEE',
          active_role: 'EMPLOYEE',
          allowed_roles: ['EMPLOYEE'],
          first_name: 'Jane',
          last_name: 'Employee',
        }),
      });
    });

    const signIn = new SignInPageModel(page);
    await signIn.goto();
    await signIn.fillEmail('jane@company.com');
    await signIn.fillPassword('password');
    await signIn.submit();

    await expect(page).toHaveURL('http://localhost:5174/employee/tickets');

    const stored = await page.evaluate(() => localStorage.getItem('deskpulse-auth'));
    expect(stored).toContain('test-token');
  });

  test('shows error for invalid credentials', async ({ page }) => {
    await page.route('**/auth/login', async route => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Invalid credentials' }),
      });
    });

    const signIn = new SignInPageModel(page);
    await signIn.goto();
    await signIn.fillEmail('bad@company.com');
    await signIn.fillPassword('wrong');
    await signIn.submit();

    await expect(signIn.errorNotification).toBeVisible();
    await expect(page.getByText('401 Invalid credentials')).toBeVisible();
  });
});
