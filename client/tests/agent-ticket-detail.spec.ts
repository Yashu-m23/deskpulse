import { test, expect, type Page } from '@playwright/test';

import { AgentTicketDetailPageModel } from './pages';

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

test.describe('Agent ticket detail', () => {
  test('posts internal note and updates status', async ({ page }) => {
    await seedAuth(page);
    await mockAuthMe(page);

    await page.route(`${API_BASE}/tickets/88`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 88,
          ticket_number: 'TCK-00088',
          requester_id: 12,
          requester_name: 'Ava Ng',
          requester_employee_id: 'EMP-0012',
          category: 'HARDWARE',
          priority: 'P1',
          status: 'ASSIGNED',
          assigned_agent_id: 22,
          subject: 'Laptop not booting',
          description: 'Blank screen',
          due_response_at: '2026-03-03T10:00:00Z',
          due_resolution_at: '2026-03-03T12:00:00Z',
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

    const messageItems: Array<Record<string, unknown>> = [];
    await page.route(`${API_BASE}/tickets/88/messages`, async route => {
      if (route.request().method() === 'POST') {
        const payload = JSON.parse(route.request().postData() ?? '{}');
        const message = {
          id: 201,
          ticket_id: 88,
          sender_id: payload.sender_id,
          message_body: payload.message_body,
          is_internal_note: payload.is_internal_note,
          created_at: '2026-03-03T10:00:00Z',
        };
        messageItems.push(message);
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(message),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: messageItems, total: messageItems.length }),
      });
    });

    await page.route(`${API_BASE}/tickets/88/status`, async route => {
      const payload = JSON.parse(route.request().postData() ?? '{}');
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 88,
          ticket_number: 'TCK-00088',
          requester_id: 12,
          category: 'HARDWARE',
          priority: 'P1',
          status: payload.status,
          assigned_agent_id: 22,
          subject: 'Laptop not booting',
          description: 'Blank screen',
          due_response_at: '2026-03-03T10:00:00Z',
          due_resolution_at: '2026-03-03T12:00:00Z',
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

    const detailPage = new AgentTicketDetailPageModel(page);
    await detailPage.goto(88);
    await expect(detailPage.conversationHeading).toBeVisible();
    await expect(page.getByText('Ava Ng (EMP-0012)')).toBeVisible();

    await detailPage.internalNoteCheckbox.check({ force: true });
    await detailPage.replyInput.fill('Internal note for team');
    await detailPage.sendButton.click();

    const statusDropdown = page.getByRole('combobox', { name: 'Update status' });
    await statusDropdown.click();
    await page.getByText('In progress').click();
    await detailPage.updateButton.click();

    await expect(page.getByText('Internal note for team')).toBeVisible();
  });
});
