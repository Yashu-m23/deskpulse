import { test, expect, type Page } from '@playwright/test';

import {
  EmployeeTicketCreatePageModel,
  EmployeeTicketDetailPageModel,
  EmployeeTicketsPageModel,
} from './pages';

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

test.describe('Employee tickets', () => {
  test('creates ticket with KB acknowledgement flow', async ({ page }) => {
    await seedAuth(page);
    await mockAuthMe(page);

    await page.route(`${API_BASE}/kb-articles/suggest**`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [
            {
              id: 3,
              title: 'Resetting a locked device',
              content: 'Step 1: Hold power. Step 2: Restart.',
              category: 'HARDWARE',
              search_keywords: null,
              search_vector: null,
              is_published: true,
              created_by: 1,
              created_at: '2026-01-01T00:00:00Z',
              updated_at: '2026-01-01T00:00:00Z',
            },
          ],
          total: 1,
        }),
      });
    });

    await page.route(`${API_BASE}/tickets`, async route => {
      if (route.request().method() === 'POST') {
        const payload = JSON.parse(route.request().postData() ?? '{}');
        if (!payload.kb_acknowledged) {
          await route.fulfill({
            status: 409,
            contentType: 'application/json',
            body: JSON.stringify({
              detail: {
                message: 'KB suggestions must be reviewed before submitting.',
                requires_kb_ack: true,
                kb_suggestions: [],
              },
            }),
          });
          return;
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 99,
            ticket_number: 'TCK-00099',
            requester_id: 12,
            category: payload.category,
            priority: 'P3',
            status: 'OPEN',
            assigned_agent_id: null,
            subject: payload.subject,
            description: payload.description,
            due_response_at: '2026-03-03T10:00:00Z',
            due_resolution_at: '2026-03-04T10:00:00Z',
            first_response_at: null,
            resolved_at: null,
            closed_at: null,
            created_at: '2026-03-03T09:00:00Z',
            updated_at: '2026-03-03T09:00:00Z',
            response_breached: false,
            resolution_breached: false,
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: [], total: 0 }),
      });
    });

    await page.route(`${API_BASE}/tickets/99`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 99,
          ticket_number: 'TCK-00099',
          requester_id: 12,
          category: 'HARDWARE',
          priority: 'P3',
          status: 'OPEN',
          assigned_agent_id: null,
          subject: "Laptop won't boot",
          description: 'Device shows a blank screen.',
          due_response_at: '2026-03-03T10:00:00Z',
          due_resolution_at: '2026-03-04T10:00:00Z',
          first_response_at: null,
          resolved_at: null,
          closed_at: null,
          created_at: '2026-03-03T09:00:00Z',
          updated_at: '2026-03-03T09:00:00Z',
          response_breached: false,
          resolution_breached: false,
        }),
      });
    });

    await page.route(`${API_BASE}/tickets/99/satisfaction`, async route => {
      await route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Not found' }),
      });
    });

    await page.route(`${API_BASE}/tickets/99/messages`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: [], total: 0 }),
      });
    });

    const createPage = new EmployeeTicketCreatePageModel(page);
    await createPage.goto();
    await createPage.fillSubject("Laptop won't boot");
    await createPage.fillDescription('Device shows a blank screen.');
    await page.getByRole('button', { name: 'See content' }).click();
    await expect(page.getByText('Step 1: Hold power.')).toBeVisible();
    await createPage.submitButton.click();

    await expect(page.getByLabel('Proceed anyway')).toBeVisible();
    await page.getByLabel('Proceed anyway').check({ force: true });
    await createPage.submitButton.click();

    await expect(page).toHaveURL('http://localhost:5174/employee/tickets/99');
  });

  test('shows ticket list and navigates to detail', async ({ page }) => {
    await seedAuth(page);
    await mockAuthMe(page);

    await page.route(`${API_BASE}/tickets?**`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [
            {
              id: 21,
              ticket_number: 'TCK-00021',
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

    await page.route(`${API_BASE}/tickets/21`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 21,
          ticket_number: 'TCK-00021',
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

    await page.route(`${API_BASE}/tickets/21/messages`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: [], total: 0 }),
      });
    });

    await page.route(`${API_BASE}/tickets/21/satisfaction`, async route => {
      await route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Not found' }),
      });
    });

    const listPage = new EmployeeTicketsPageModel(page);
    await listPage.goto();
    await expect(listPage.heading).toBeVisible();
    await listPage.viewButtons.first().click();

    await expect(page).toHaveURL('http://localhost:5174/employee/tickets/21');
  });

  test('posts a reply from ticket detail', async ({ page }) => {
    await seedAuth(page);
    await mockAuthMe(page);

    await page.route(`${API_BASE}/tickets/55`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 55,
          ticket_number: 'TCK-00055',
          requester_id: 12,
          category: 'NETWORK',
          priority: 'P3',
          status: 'IN_PROGRESS',
          assigned_agent_id: 4,
          subject: 'Wi-Fi issues',
          description: 'Frequent disconnects',
          due_response_at: '2026-03-03T10:00:00Z',
          due_resolution_at: '2026-03-05T10:00:00Z',
          first_response_at: '2026-03-03T09:30:00Z',
          resolved_at: null,
          closed_at: null,
          created_at: '2026-03-03T09:00:00Z',
          updated_at: '2026-03-03T09:30:00Z',
          response_breached: false,
          resolution_breached: false,
        }),
      });
    });

    await page.route(`${API_BASE}/tickets/55/messages`, async route => {
      if (route.request().method() === 'POST') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 1001,
            ticket_id: 55,
            sender_id: 12,
            message_body: 'Any updates?',
            is_internal_note: false,
            created_at: '2026-03-03T10:15:00Z',
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: [], total: 0 }),
      });
    });

    const detailPage = new EmployeeTicketDetailPageModel(page);
    await detailPage.goto(55);
    await detailPage.typeReply('Any updates?');
    await detailPage.sendButton.click();

    await expect(detailPage.replyInput).toHaveValue('');
    await expect(detailPage.sendButton).toBeDisabled();
  });
});
