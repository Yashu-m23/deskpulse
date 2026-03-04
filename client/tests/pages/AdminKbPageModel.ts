import { expect, type Locator, type Page } from '@playwright/test';

import { BasePageModel } from './BasePageModel';

export class AdminKbPageModel extends BasePageModel {
  readonly heading: Locator;
  readonly newButton: Locator;
  readonly table: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Knowledge Base' });
    this.newButton = page.getByRole('button', { name: 'New article' });
    this.table = page.getByRole('table');
  }

  async goto() {
    await super.goto('/admin/kb');
  }

  async expectLoaded() {
    await expect(this.heading).toBeVisible();
  }
}
