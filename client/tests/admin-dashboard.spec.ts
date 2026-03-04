import { test, expect, type Page } from '@playwright/test';

import { AdminDashboardPageModel } from './pages';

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

const mockSummary = async (page: Page, timeWindow: string) => {
  await page.route(
    `${API_BASE}/admin/dashboard/summary?time_window=${timeWindow}`,
    async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          time_window: timeWindow,
          timezone: 'Asia/Kolkata',
          generated_at: '2026-03-04T10:12:00Z',
          range: {
            start: '2026-02-26T00:00:00+05:30',
            end: '2026-03-05T00:00:00+05:30',
          },
          tickets: {
            created_in_window: {
              total: 12,
              by_priority: { P1: 2, P2: 4, P3: 4, P4: 2 },
              by_category: { HARDWARE: 4, SOFTWARE: 4, NETWORK: 2, ACCESS_REQUEST: 2 },
            },
            open_now: {
              total: 5,
              by_status: {
                OPEN: 1,
                ASSIGNED: 1,
                IN_PROGRESS: 2,
                AWAITING_USER: 1,
                RESOLVED: 0,
              },
              by_priority: { P1: 1, P2: 1, P3: 2, P4: 1 },
            },
          },
          sla: { breached_open_now: { response: 1, resolution: 2 } },
          assets: { total: 10, assigned: 6 },
          kb: { total: 8, published: 5 },
          satisfaction: { avg_rating: 4.2, responses: 12 },
        }),
      });
    }
  );
};

test.describe('Admin dashboard', () => {
  test('renders summary tiles and tables', async ({ page }) => {
    await seedAuth(page);
    await mockAuthMe(page);
    await mockSummary(page, '7d');

    const dashboardPage = new AdminDashboardPageModel(page);
    await dashboardPage.goto();
    await dashboardPage.expectLoaded();

    await expect(page.getByText('Tickets created', { exact: true })).toBeVisible();
    await expect(page.getByText('Open tickets', { exact: true })).toBeVisible();
    await expect(page.getByText('Tickets created (Last 7 days)')).toBeVisible();
    await expect(page.getByText('By priority').first()).toBeVisible();
    await expect(page.getByText('Breached SLAs', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Warning' })).toBeVisible();
    await expect(page.getByTestId('kpi-icon-breached')).toBeVisible();
  });

  test('shows access denied on 403', async ({ page }) => {
    await seedAuth(page);
    await mockAuthMe(page);

    await page.route(`${API_BASE}/admin/dashboard/summary?time_window=7d`, async route => {
      await route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Insufficient role' }),
      });
    });

    await page.goto('http://localhost:5174/admin/dashboard');
    await expect(page.getByText('Access denied')).toBeVisible();
  });
});
