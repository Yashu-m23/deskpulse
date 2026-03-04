import { expect, type Locator, type Page } from '@playwright/test';

import { BasePageModel } from './BasePageModel';

export class AdminDashboardPageModel extends BasePageModel {
  readonly heading: Locator;
  readonly windowDropdown: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Dashboard' });
    this.windowDropdown = page.getByRole('combobox', { name: 'Time range' });
  }

  async goto() {
    await super.goto('/admin/dashboard');
  }

  async expectLoaded() {
    await expect(this.heading).toBeVisible();
  }
}
