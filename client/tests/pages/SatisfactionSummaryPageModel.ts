import { expect, type Locator, type Page } from '@playwright/test';

import { BasePageModel } from './BasePageModel';

export class SatisfactionSummaryPageModel extends BasePageModel {
  private readonly heading: Locator;

  constructor(page: Page, headingText: string) {
    super(page);
    this.heading = page.getByRole('heading', { name: headingText, exact: true });
  }

  async goto(path: string) {
    await super.goto(path);
  }

  async shouldBeVisible() {
    await expect(this.heading).toBeVisible();
  }

  async shouldShowAssignee(name: string) {
    await expect(this.page.getByRole('cell', { name }).first()).toBeVisible();
  }
}
