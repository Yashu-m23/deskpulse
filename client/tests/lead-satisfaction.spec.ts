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
        user_id: 7,
        employee_id: 'EMP-0007',
        email: 'lead@company.com',
        stored_role: 'TEAM_LEAD',
        active_role: 'TEAM_LEAD',
        allowed_roles: ['TEAM_LEAD'],
        first_name: 'Liam',
        last_name: 'Lead',
      }),
    });
  });
};

test.describe('Lead satisfaction summary', () => {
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
              assignee_id: null,
              assignee_name: null,
              average_rating: 4.1,
              total_responses: 3,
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
              ticket_id: 2,
              ticket_number: 'TCK-0002',
              subject: 'Email issue',
              status: 'CLOSED',
              requester_id: 11,
              assignee_id: null,
              assignee_name: null,
              rating: 3,
              comment: null,
              submitted_by: 11,
              submitted_at: '2026-03-02T11:30:00Z',
            },
          ],
          total: 1,
        }),
      });
    });

    const summaryPage = new SatisfactionSummaryPageModel(page, 'Satisfaction');
    await summaryPage.goto('/lead/satisfaction');
    await summaryPage.shouldBeVisible();
    await summaryPage.shouldShowAssignee('Unassigned');
  });
});
