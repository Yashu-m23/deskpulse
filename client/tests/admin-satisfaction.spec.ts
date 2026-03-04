import { test, expect, type Page } from '@playwright/test';

import { SatisfactionSummaryPageModel } from './pages';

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
        user_id: 1,
        employee_id: 'EMP-0001',
        email: 'admin@company.com',
        stored_role: 'IT_ADMIN',
        active_role: 'IT_ADMIN',
        allowed_roles: ['IT_ADMIN'],
        first_name: 'Isha',
        last_name: 'Admin',
      }),
    });
  });
};

test.describe('Admin satisfaction summary', () => {
  test('renders summary table', async ({ page }) => {
    await seedAuth(page);
    await mockAuthMe(page);

    await page.route(`${API_BASE}/satisfaction/summary`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [
            {
              assignee_id: 12,
              assignee_name: 'Ava Agent',
              average_rating: 4.5,
              total_responses: 8,
            },
          ],
          total: 1,
        }),
      });
    });

    await page.route(`${API_BASE}/satisfaction/responses?**`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [
            {
              ticket_id: 1,
              ticket_number: 'TCK-0001',
              subject: 'VPN issue',
              status: 'CLOSED',
              requester_id: 10,
              assignee_id: 12,
              assignee_name: 'Ava Agent',
              rating: 4,
              comment: 'Quick fix',
              submitted_by: 10,
              submitted_at: '2026-03-03T12:30:00Z',
            },
          ],
          total: 1,
        }),
      });
    });

    const summaryPage = new SatisfactionSummaryPageModel(page, 'Satisfaction');
    await summaryPage.goto('/admin/satisfaction');
    await summaryPage.shouldBeVisible();
    await summaryPage.shouldShowAssignee('Ava Agent');
    await page.getByText('TCK-0001 — VPN issue').click();
    await expect(
      page.getByRole('heading', { name: 'Satisfaction response', exact: true })
    ).toBeVisible();
  });
});
