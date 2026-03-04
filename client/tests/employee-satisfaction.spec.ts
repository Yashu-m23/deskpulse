import { test, expect, type Page } from '@playwright/test';

import { EmployeeTicketDetailPageModel, EmployeeSurveyPageModel } from './pages';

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

const mockTicket = async (page: Page, ticketId: number, status: string) => {
  await page.route(`${API_BASE}/tickets/${ticketId}`, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: ticketId,
        ticket_number: 'TCK-00099',
        requester_id: 12,
        category: 'HARDWARE',
        priority: 'P3',
        status,
        assigned_agent_id: null,
        subject: "Laptop won't boot",
        description: 'Device shows a blank screen.',
        due_response_at: '2026-03-03T10:00:00Z',
        due_resolution_at: '2026-03-04T10:00:00Z',
        first_response_at: null,
        resolved_at: '2026-03-03T12:00:00Z',
        closed_at: null,
        created_at: '2026-03-03T09:00:00Z',
        updated_at: '2026-03-03T09:00:00Z',
        response_breached: false,
        resolution_breached: false,
      }),
    });
  });
};

const mockMessages = async (page: Page, ticketId: number) => {
  await page.route(`${API_BASE}/tickets/${ticketId}/messages`, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ items: [], total: 0 }),
    });
  });
};

test.describe('Employee satisfaction', () => {
  test('submits satisfaction from ticket detail CTA', async ({ page }) => {
    const ticketId = 99;
    await seedAuth(page);
    await mockAuthMe(page);
    await mockTicket(page, ticketId, 'RESOLVED');
    await mockMessages(page, ticketId);

    await page.route(`${API_BASE}/tickets/${ticketId}/satisfaction`, async route => {
      if (route.request().method() === 'POST') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ticket_id: ticketId,
            rating: 5,
            comment: 'Great help',
            submitted_by: 12,
            submitted_at: '2026-03-03T13:00:00Z',
          }),
        });
        return;
      }
      await route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Not found' }),
      });
    });

    const detailPage = new EmployeeTicketDetailPageModel(page);
    await detailPage.goto(ticketId);
    await detailPage.clickRateSupport();

    const surveyPage = new EmployeeSurveyPageModel(page);
    await surveyPage.shouldBeVisible();
    await surveyPage.selectRating(5);
    await surveyPage.submit();

    await surveyPage.shouldShowSuccess();
    await expect(page).toHaveURL(`http://localhost:5174/employee/surveys/${ticketId}`);
  });
});
