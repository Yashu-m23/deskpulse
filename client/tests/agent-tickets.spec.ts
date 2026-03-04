import { test, expect, type Page } from '@playwright/test';

import { AgentTicketsPageModel } from './pages';

const seedAuth = async (page: Page) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'deskpulse-auth',
      JSON.stringify({ state: { token: 'test-token' }, version: 0 })
    );
  });
};

const API_BASE = 'http://localhost:8000';

const mockAuthMe = async (page: Page) => {
  await page.route(`${API_BASE}/auth/me`, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        user_id: 22,
        employee_id: 'EMP-0022',
        email: 'agent@company.com',
        stored_role: 'SUPPORT_AGENT',
        active_role: 'SUPPORT_AGENT',
        allowed_roles: ['EMPLOYEE', 'SUPPORT_AGENT'],
        first_name: 'Avery',
        last_name: 'Agent',
      }),
    });
  });
};

test.describe('Agent tickets', () => {
  test('shows assigned queue and navigates to detail', async ({ page }) => {
    await seedAuth(page);
    await mockAuthMe(page);

    await page.route(`${API_BASE}/tickets**`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [
            {
              id: 51,
              ticket_number: 'TCK-00051',
              requester_id: 12,
              category: 'SOFTWARE',
              priority: 'P2',
              status: 'ASSIGNED',
              assigned_agent_id: 22,
              subject: 'VPN not connecting',
              description: 'VPN client times out',
              due_response_at: '2026-03-03T10:00:00Z',
              due_resolution_at: '2026-03-05T10:00:00Z',
              first_response_at: null,
              resolved_at: null,
              closed_at: null,
              created_at: '2026-03-03T09:00:00Z',
              updated_at: '2026-03-03T09:30:00Z',
              response_breached: false,
              resolution_breached: false,
            },
          ],
          total: 1,
        }),
      });
    });

    await page.route(`${API_BASE}/tickets/51`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 51,
          ticket_number: 'TCK-00051',
          requester_id: 12,
          category: 'SOFTWARE',
          priority: 'P2',
          status: 'ASSIGNED',
          assigned_agent_id: 22,
          subject: 'VPN not connecting',
          description: 'VPN client times out',
          due_response_at: '2026-03-03T10:00:00Z',
          due_resolution_at: '2026-03-05T10:00:00Z',
          first_response_at: null,
          resolved_at: null,
          closed_at: null,
          created_at: '2026-03-03T09:00:00Z',
          updated_at: '2026-03-03T09:30:00Z',
          response_breached: false,
          resolution_breached: false,
        }),
      });
    });

    await page.route(`${API_BASE}/tickets/51/messages`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: [], total: 0 }),
      });
    });

    const listPage = new AgentTicketsPageModel(page);
    await listPage.goto();
    await expect(listPage.heading).toBeVisible();
    await listPage.viewButtons.first().click();

    await expect(page).toHaveURL('http://localhost:5174/agent/tickets/51');
  });
});
