import { test, expect, type Page } from '@playwright/test';

import { LeadOnCallPageModel } from './pages';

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

test.describe('Lead on-call', () => {
  test('creates an on-call shift', async ({ page }) => {
    await seedAuth(page);
    await mockAuthMe(page);

    type Shift = {
      id: number;
      agent_id: number;
      team_lead_id: number;
      starts_at: string;
      ends_at: string;
      created_at: string;
    };
    const shifts: Shift[] = [];
    await page.route(`${API_BASE}/on-call-shifts`, async route => {
      if (route.request().method() === 'POST') {
        const created = {
          id: 100,
          agent_id: 42,
          team_lead_id: 7,
          starts_at: '2026-03-03T09:00:00Z',
          ends_at: '2026-03-03T17:00:00Z',
          created_at: '2026-03-02T10:00:00Z',
        };
        shifts.push(created);
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(created),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(shifts),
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

    const onCallPage = new LeadOnCallPageModel(page);
    await onCallPage.goto();
    await expect(onCallPage.heading).toBeVisible();

    await onCallPage.addShiftButton.click();

    await page.getByRole('combobox', { name: 'Agent' }).click();
    await page.getByText('Alex Morgan').click();

    await page.getByLabel('Start date').fill('03/03/2026');
    await page.getByLabel('Start time').fill('09:00');
    await page.getByLabel('End date').fill('03/03/2026');
    await page.getByLabel('End time').fill('17:00');

    await page.getByRole('button', { name: 'Create shift' }).click();

    await expect(page.getByRole('cell', { name: 'Alex Morgan (EMP-0042)' })).toBeVisible();
  });
});
