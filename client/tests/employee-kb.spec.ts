import { expect, test, type Page } from '@playwright/test';

import { EmployeeKbPageModel } from './pages';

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

test.describe('Employee KB browser', () => {
  test('shows articles and supports search', async ({ page }) => {
    await seedAuth(page);
    await mockAuthMe(page);

    await page.route(`${API_BASE}/kb-articles?**`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [
            {
              id: 1,
              title: 'Reset VPN',
              content: 'VPN reset steps',
              category: 'SOFTWARE',
              search_keywords: null,
              search_vector: null,
              is_published: true,
              created_by: 1,
              created_at: '2026-03-01T00:00:00Z',
              updated_at: '2026-03-01T00:00:00Z',
            },
          ],
          total: 1,
        }),
      });
    });

    await page.route(`${API_BASE}/kb-articles/suggest**`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [
            {
              id: 2,
              title: 'Reset Wi-Fi',
              content: 'Wi-Fi reset steps',
              category: 'NETWORK',
              search_keywords: null,
              search_vector: null,
              is_published: true,
              created_by: 1,
              created_at: '2026-03-01T00:00:00Z',
              updated_at: '2026-03-01T00:00:00Z',
            },
          ],
          total: 1,
        }),
      });
    });

    const kbPage = new EmployeeKbPageModel(page);
    await kbPage.goto();

    await expect(kbPage.heading).toBeVisible();
    await expect(kbPage.articleTitles.first()).toContainText('Reset VPN');

    await kbPage.searchInput.fill('wifi');
    await expect(kbPage.articleTitles.first()).toContainText('Reset Wi-Fi');

    await page.getByRole('button', { name: 'See content' }).click();
    await expect(page.getByText('Wi-Fi reset steps')).toBeVisible();
  });
});
