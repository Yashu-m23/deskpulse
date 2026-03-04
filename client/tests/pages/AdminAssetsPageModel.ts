import { expect, type Locator, type Page } from '@playwright/test';

import { BasePageModel } from './BasePageModel';

export class AdminAssetsPageModel extends BasePageModel {
  readonly heading: Locator;
  readonly createButton: Locator;
  readonly table: Locator;
  readonly firstRow: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Assets' });
    this.createButton = page.getByRole('button', { name: 'Create asset' });
    this.table = page.getByRole('table');
    this.firstRow = page.getByRole('row').nth(1);
  }

  async goto() {
    await super.goto('/admin/assets');
  }

  async expectLoaded() {
    await expect(this.heading).toBeVisible();
  }
}
