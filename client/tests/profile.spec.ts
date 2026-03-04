import { test, expect, type Page } from '@playwright/test';

import { EmployeeTicketsPageModel, ProfilePageModel } from './pages';

const API_BASE = 'http://localhost:8000';

const seedAuth = async (page: Page, token = 'test-token') => {
  await page.addInitScript(authToken => {
    localStorage.setItem(
      'deskpulse-auth',
      JSON.stringify({ state: { token: authToken }, version: 0 })
    );
  }, token);
};

const mockEmployeeTickets = async (page: Page) => {
  await page.route(`${API_BASE}/tickets**`, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ items: [], total: 0 }),
    });
  });
};

test.describe('Profile', () => {
  test('header profile icon navigates to profile', async ({ page }) => {
    await seedAuth(page);
    await page.route(`${API_BASE}/auth/me`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user_id: 12,
          employee_id: 'EMP-0012',
          email: 'employee@company.com',
          stored_role: 'EMPLOYEE',
          active_role: 'EMPLOYEE',
          allowed_roles: ['EMPLOYEE'],
          first_name: 'Emma',
          last_name: 'Employee',
        }),
      });
    });
    await mockEmployeeTickets(page);

    const ticketsPage = new EmployeeTicketsPageModel(page);
    await ticketsPage.goto();

    await page.getByRole('button', { name: 'Profile' }).click();
    await expect(page).toHaveURL('http://localhost:5174/profile');
    const profilePage = new ProfilePageModel(page);
    await profilePage.shouldBeVisible();
  });

  test('switching role updates token and navigates home', async ({ page }) => {
    await seedAuth(page, 'admin-token');

    await page.route(`${API_BASE}/auth/me`, async route => {
      const authHeader = route.request().headers()['authorization'] || '';
      const isEmployeeToken = authHeader.includes('switched-token');
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user_id: 42,
          employee_id: 'EMP-0042',
          email: 'admin@company.com',
          stored_role: 'IT_ADMIN',
          active_role: isEmployeeToken ? 'EMPLOYEE' : 'IT_ADMIN',
          allowed_roles: ['EMPLOYEE', 'IT_ADMIN'],
          first_name: 'Isha',
          last_name: 'Admin',
        }),
      });
    });

    await page.route(`${API_BASE}/auth/switch-role`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          access_token: 'switched-token',
          token_type: 'bearer',
          active_role: 'EMPLOYEE',
        }),
      });
    });

    await mockEmployeeTickets(page);
    const profilePage = new ProfilePageModel(page);
    await profilePage.goto('/profile');
    await profilePage.shouldBeVisible();

    await profilePage.roleDropdown.click();
    await page.getByRole('option', { name: 'Employee' }).click();

    await expect(page).toHaveURL('http://localhost:5174/employee/tickets');

    const stored = await page.evaluate(() => localStorage.getItem('deskpulse-auth'));
    expect(stored).toContain('switched-token');
  });

  test('switch role failure shows error and keeps selection', async ({ page }) => {
    await seedAuth(page, 'admin-token');

    await page.route(`${API_BASE}/auth/me`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user_id: 42,
          employee_id: 'EMP-0042',
          email: 'admin@company.com',
          stored_role: 'IT_ADMIN',
          active_role: 'IT_ADMIN',
          allowed_roles: ['EMPLOYEE', 'IT_ADMIN'],
          first_name: 'Isha',
          last_name: 'Admin',
        }),
      });
    });

    await page.route(`${API_BASE}/auth/switch-role`, async route => {
      await route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Role not permitted' }),
      });
    });

    const profilePage = new ProfilePageModel(page);
    await profilePage.goto('/profile');
    await profilePage.shouldBeVisible();

    await profilePage.roleDropdown.click();
    await page.getByRole('option', { name: 'Employee' }).click();

    await expect(page.getByText('Role switch failed')).toBeVisible();
    await expect(page).toHaveURL('http://localhost:5174/profile');
  });
});
