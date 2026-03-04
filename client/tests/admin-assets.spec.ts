import { test, expect, type Page } from '@playwright/test';

import { AdminAssetDetailPageModel, AdminAssetsPageModel } from './pages';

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

test.describe('Admin assets', () => {
  test('assign flow updates asset', async ({ page }) => {
    await seedAuth(page);
    await mockAuthMe(page);

    await page.route(`${API_BASE}/assets?**`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [
            {
              id: 11,
              asset_tag: 'AST-0011',
              type: 'LAPTOP',
              brand: 'Dell',
              model: 'XPS',
              serial_number: 'SN-11',
              status: 'AVAILABLE',
              created_at: '2026-03-01T10:00:00Z',
              updated_at: '2026-03-02T10:00:00Z',
              current_owner: null,
            },
          ],
          total: 1,
        }),
      });
    });

    await page.route(`${API_BASE}/assets/11`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 11,
          asset_tag: 'AST-0011',
          type: 'LAPTOP',
          brand: 'Dell',
          model: 'XPS',
          serial_number: 'SN-11',
          status: 'AVAILABLE',
          created_at: '2026-03-01T10:00:00Z',
          updated_at: '2026-03-02T10:00:00Z',
          current_owner: null,
        }),
      });
    });

    await page.route(`${API_BASE}/assets/11/assignments`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: [], total: 0 }),
      });
    });

    await page.route(`${API_BASE}/users?**`, async route => {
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
            manager_id: null,
            role: 'EMPLOYEE',
            is_active: true,
            created_at: '2026-03-01T10:00:00Z',
            updated_at: '2026-03-01T10:00:00Z',
          },
        ]),
      });
    });

    await page.route(`${API_BASE}/assets/11/assign`, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 99,
          asset_id: 11,
          assigned_to: 42,
          assigned_at: '2026-03-02T12:00:00Z',
          returned_at: null,
        }),
      });
    });

    const listPage = new AdminAssetsPageModel(page);
    await listPage.goto();
    await listPage.expectLoaded();

    await listPage.firstRow.click();

    const detailPage = new AdminAssetDetailPageModel(page);
    await expect(detailPage.assignButton).toBeVisible();
    await detailPage.assignButton.click();
    await expect(detailPage.assignModal).toBeVisible();

    await page.getByRole('combobox', { name: 'Assign to' }).fill('Al');
    const listbox = page.getByRole('listbox');
    await expect(listbox.getByRole('option', { name: 'Alex Morgan (EMP-0042)' })).toBeVisible();
    await listbox.getByRole('option', { name: 'Alex Morgan (EMP-0042)' }).click();

    await detailPage.assignModal.getByRole('button', { name: 'Assign' }).click();
    await expect(detailPage.assignModal).toBeHidden();
  });
});
