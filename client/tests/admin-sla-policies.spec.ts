import { test, expect, type Page } from '@playwright/test';

import { AdminSlaPoliciesPageModel } from './pages';

const API_BASE = 'http://localhost:8000';

const seedAuth = async (page: Page) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'deskpulse-auth',
      JSON.stringify({ state: { token: 'test-token' }, version: 0 })
    );
  });
};

const mockAuthMe = async (page: Page) => {
  await page.route(`${API_BASE}/auth/me`, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        user_id: 12,
        employee_id: 'EMP-0012',
        email: 'admin@company.com',
        stored_role: 'IT_ADMIN',
        active_role: 'IT_ADMIN',
        allowed_roles: ['EMPLOYEE', 'IT_ADMIN'],
        first_name: 'Isha',
        last_name: 'Admin',
      }),
    });
  });
};

test.describe('Admin SLA policies', () => {
  test('edit policy flow', async ({ page }) => {
    await seedAuth(page);
    await mockAuthMe(page);

    await page.route(`${API_BASE}/sla-policies`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            priority: 'P1',
            response_hours: 1,
            resolution_hours: 4,
            updated_at: '2026-03-03T10:00:00Z',
          },
          {
            priority: 'P2',
            response_hours: 2,
            resolution_hours: 8,
            updated_at: '2026-03-03T10:00:00Z',
          },
          {
            priority: 'P3',
            response_hours: 4,
            resolution_hours: 12,
            updated_at: '2026-03-03T10:00:00Z',
          },
          {
            priority: 'P4',
            response_hours: 8,
            resolution_hours: 24,
            updated_at: '2026-03-03T10:00:00Z',
          },
        ]),
      });
    });

    await page.route(`${API_BASE}/sla-policies/P1`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          priority: 'P1',
          response_hours: 2,
          resolution_hours: 6,
          updated_at: '2026-03-03T11:00:00Z',
        }),
      });
    });

    const slaPage = new AdminSlaPoliciesPageModel(page);
    await slaPage.goto();
    await slaPage.expectLoaded();

    const editButtons = page.getByRole('button', { name: 'Edit' });
    await editButtons.first().click();

    await page.getByLabel('Response hours').fill('2');
    await page.getByLabel('Resolution hours').fill('6');
    await page.getByRole('button', { name: 'Save' }).click();

    await expect(page.getByRole('button', { name: 'Edit' }).first()).toBeVisible();
  });

  test('blocks save when response exceeds resolution', async ({ page }) => {
    await seedAuth(page);
    await mockAuthMe(page);

    await page.route(`${API_BASE}/sla-policies`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            priority: 'P1',
            response_hours: 1,
            resolution_hours: 4,
            updated_at: '2026-03-03T10:00:00Z',
          },
        ]),
      });
    });

    const slaPage = new AdminSlaPoliciesPageModel(page);
    await slaPage.goto();
    await slaPage.expectLoaded();

    await page.getByRole('button', { name: 'Edit' }).click();
    await page.getByLabel('Response hours').fill('10');
    await page.getByLabel('Resolution hours').fill('5');
    await page.getByRole('button', { name: 'Save' }).click();

    await expect(
      page.getByText('Response hours must be less than or equal to resolution hours.')
    ).toBeVisible();
  });

  test('shows access denied on 403', async ({ page }) => {
    await seedAuth(page);
    await mockAuthMe(page);

    await page.route(`${API_BASE}/sla-policies`, async route => {
      await route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Insufficient role' }),
      });
    });

    await page.goto('http://localhost:5174/admin/sla-policies');
    await expect(page.getByText('Access denied')).toBeVisible();
  });
});
