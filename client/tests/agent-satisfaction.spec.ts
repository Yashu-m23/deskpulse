import { test, type Page } from '@playwright/test';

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
        user_id: 5,
        employee_id: 'EMP-0005',
        email: 'agent@company.com',
        stored_role: 'SUPPORT_AGENT',
        active_role: 'SUPPORT_AGENT',
        allowed_roles: ['SUPPORT_AGENT'],
        first_name: 'Sam',
        last_name: 'Support',
      }),
    });
  });
};

test.describe('Agent satisfaction summary', () => {
  test('renders responses list', async ({ page }) => {
    await seedAuth(page);
    await mockAuthMe(page);

    await page.route(`${API_BASE}/satisfaction/summary`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: [], total: 0 }),
      });
    });

    await page.route(`${API_BASE}/satisfaction/responses?**`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [
            {
              ticket_id: 7,
              ticket_number: 'TCK-0007',
              subject: 'Laptop issue',
              status: 'CLOSED',
              requester_id: 11,
              assignee_id: 5,
              assignee_name: 'Sam Support',
              rating: 5,
              comment: 'Great service',
              submitted_by: 11,
              submitted_at: '2026-03-02T11:30:00Z',
            },
          ],
          total: 1,
        }),
      });
    });

    const summaryPage = new SatisfactionSummaryPageModel(page, 'Satisfaction');
    await summaryPage.goto('/agent/satisfaction');
    await summaryPage.shouldBeVisible();
    await summaryPage.shouldShowAssignee('Sam Support');
  });
});
