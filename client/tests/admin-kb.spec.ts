import { test, expect, type Page } from '@playwright/test';

import { AdminKbEditorPageModel, AdminKbPageModel } from './pages';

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
        email: 'admin@company.com',
        stored_role: 'IT_ADMIN',
        active_role: 'IT_ADMIN',
        allowed_roles: ['EMPLOYEE', 'IT_ADMIN'],
        first_name: 'Isha',
        last_name: 'Admin',
      }),
    });
  });
};

test.describe('Admin KB', () => {
  test('create article flow', async ({ page }) => {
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
              content: 'Steps',
              category: 'NETWORK',
              search_keywords: null,
              search_vector: null,
              is_published: true,
              created_by: 12,
              created_at: '2026-03-01T00:00:00Z',
              updated_at: '2026-03-02T00:00:00Z',
            },
          ],
          total: 1,
          limit: 10,
          offset: 0,
        }),
      });
    });

    await page.route(`${API_BASE}/kb-articles`, async route => {
      if (route.request().method() !== 'POST') {
        await route.fallback();
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 77,
          title: 'Laptop Fix',
          content: 'Steps',
          category: 'HARDWARE',
          search_keywords: 'laptop reset',
          search_vector: null,
          is_published: true,
          created_by: 12,
          created_at: '2026-03-01T00:00:00Z',
          updated_at: '2026-03-02T00:00:00Z',
        }),
      });
    });

    await page.route(`${API_BASE}/kb-articles/77`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 77,
          title: 'Laptop Fix',
          content: 'Steps',
          category: 'HARDWARE',
          search_keywords: 'laptop reset',
          search_vector: null,
          is_published: true,
          created_by: 12,
          created_at: '2026-03-01T00:00:00Z',
          updated_at: '2026-03-02T00:00:00Z',
        }),
      });
    });

    const listPage = new AdminKbPageModel(page);
    await listPage.goto();
    await listPage.expectLoaded();

    await listPage.newButton.click();
    await expect(page).toHaveURL(/\/admin\/kb\/new/);

    const editorPage = new AdminKbEditorPageModel(page);
    await editorPage.expectLoaded();
    await editorPage.titleInput.fill('Laptop Fix');
    await editorPage.categoryDropdown.click();
    await page.getByText('Hardware').click();
    await editorPage.contentInput.fill('Steps');
    await editorPage.keywordsInput.fill('laptop reset');
    await page.getByText('Publish article').click();
    await editorPage.saveButton.click();

    await expect(page).toHaveURL(/\/admin\/kb\/77/);
  });

  test('unsaved changes guard blocks navigation', async ({ page }) => {
    await seedAuth(page);
    await mockAuthMe(page);

    await page.route(`${API_BASE}/kb-articles/99`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 99,
          title: 'VPN Reset',
          content: 'Steps',
          category: 'NETWORK',
          search_keywords: null,
          search_vector: null,
          is_published: false,
          created_by: 12,
          created_at: '2026-03-01T00:00:00Z',
          updated_at: '2026-03-02T00:00:00Z',
        }),
      });
    });

    await page.goto('http://localhost:5174/admin/kb/99');
    await expect(page.getByRole('heading', { name: 'Edit article' })).toBeVisible();

    await page.getByLabel('Title').fill('VPN Reset Updated');
    await page.getByRole('link', { name: 'Assets' }).click();

    await expect(page.getByText('Discard changes?')).toBeVisible();
  });

  test('shows access denied on 403', async ({ page }) => {
    await seedAuth(page);
    await mockAuthMe(page);

    await page.route(`${API_BASE}/kb-articles?**`, async route => {
      await route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Insufficient role' }),
      });
    });

    await page.goto('http://localhost:5174/admin/kb');
    await expect(page.getByText('Access denied')).toBeVisible();
  });
});
