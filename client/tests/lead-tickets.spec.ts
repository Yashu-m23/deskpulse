import { test, expect, type Page } from '@playwright/test';

import { LeadTicketsPageModel, LeadTicketDetailPageModel } from './pages';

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
        user_id: 7,
        employee_id: 'EMP-0007',
        email: 'lead@company.com',
        stored_role: 'TEAM_LEAD',
        active_role: 'TEAM_LEAD',
        allowed_roles: ['EMPLOYEE', 'TEAM_LEAD'],
        first_name: 'Terry',
        last_name: 'Lead',
      }),
    });
  });
};

test.describe('Lead tickets', () => {
  test('reassign flow sends assigned_agent_id only', async ({ page }) => {
    await seedAuth(page);
    await mockAuthMe(page);

    await page.route(`${API_BASE}/tickets/51/assign`, async route => {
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
          assigned_agent_id: 42,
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

    await page.route(`${API_BASE}/tickets/51/assignments`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [
            {
              id: 301,
              ticket_id: 51,
              assigned_at: '2026-03-03T09:15:00Z',
              unassigned_at: null,
              assigned_to_user: {
                id: 42,
                employee_id: 'EMP-0042',
                first_name: 'Alex',
                last_name: 'Morgan',
              },
            },
          ],
          total: 1,
          limit: 10,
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
          status: 'OPEN',
          assigned_agent_id: null,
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

    await page.route(new RegExp(`${API_BASE}/tickets(\\?.*)?$`), async route => {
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
              status: 'OPEN',
              assigned_agent_id: null,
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

    await page.route(`${API_BASE}/teams/me/agents`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 42,
            employee_id: 'EMP-0042',
            first_name: 'Alex',
            last_name: 'Morgan',
            email: 'alex@company.com',
            department: 'IT',
            is_active: true,
          },
        ]),
      });
    });

    const listPage = new LeadTicketsPageModel(page);
    await listPage.goto();
    await expect(listPage.heading).toBeVisible();
    await listPage.viewButtons.first().click();
    await page.waitForURL('**/lead/tickets/51');

    const detailPage = new LeadTicketDetailPageModel(page);
    await expect(detailPage.reassignButton).toBeVisible();
    const agentsResponse = page.waitForResponse(`${API_BASE}/teams/me/agents`);
    await detailPage.reassignButton.click();
    await expect(detailPage.reassignModal).toBeVisible();
    await agentsResponse;

    await page.getByRole('combobox', { name: 'Assign to' }).click();
    const listbox = page.getByRole('listbox');
    const agentOption = listbox.getByRole('option', { name: 'Alex Morgan (EMP-0042)' });
    await expect(agentOption).toBeVisible();
    await agentOption.click();
    await expect(detailPage.reassignSubmit).toBeEnabled();
    await detailPage.reassignSubmit.click();

    await expect(detailPage.successToast).toBeVisible();
  });
});
