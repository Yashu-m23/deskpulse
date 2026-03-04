import { test, type Page } from '@playwright/test';

import { EmployeeSurveyPageModel } from './pages';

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
        email: 'employee@company.com',
        stored_role: 'EMPLOYEE',
        active_role: 'EMPLOYEE',
        allowed_roles: ['EMPLOYEE'],
        first_name: 'Emma',
        last_name: 'Employee',
      }),
    });
  });
};

test.describe('Employee satisfaction 409', () => {
  test('shows already submitted state', async ({ page }) => {
    const ticketId = 77;
    await seedAuth(page);
    await mockAuthMe(page);

    await page.route(`${API_BASE}/tickets/${ticketId}`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: ticketId,
          ticket_number: 'TCK-00077',
          requester_id: 12,
          category: 'SOFTWARE',
          priority: 'P3',
          status: 'CLOSED',
          assigned_agent_id: null,
          subject: 'VPN issue',
          description: 'VPN not connecting',
          due_response_at: '2026-03-03T10:00:00Z',
          due_resolution_at: '2026-03-04T10:00:00Z',
          first_response_at: null,
          resolved_at: '2026-03-03T12:00:00Z',
          closed_at: '2026-03-03T13:00:00Z',
          created_at: '2026-03-03T09:00:00Z',
          updated_at: '2026-03-03T13:00:00Z',
          response_breached: false,
          resolution_breached: false,
        }),
      });
    });

    await page.route(`${API_BASE}/tickets/${ticketId}/satisfaction`, async route => {
      await route.fulfill({
        status: 409,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Satisfaction already submitted' }),
      });
    });

    const surveyPage = new EmployeeSurveyPageModel(page);
    await surveyPage.goto(ticketId);
    await surveyPage.selectRating(4);
    await surveyPage.submit();
    await surveyPage.shouldShowAlreadySubmitted();
  });
});
