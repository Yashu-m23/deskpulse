import { expect, type Locator, type Page } from '@playwright/test';

import { BasePageModel } from './BasePageModel';

export class AdminSlaPoliciesPageModel extends BasePageModel {
  readonly heading: Locator;
  readonly table: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'SLA policies' });
    this.table = page.getByRole('table');
  }

  async goto() {
    await super.goto('/admin/sla-policies');
  }

  async expectLoaded() {
    await expect(this.heading).toBeVisible();
  }
}
