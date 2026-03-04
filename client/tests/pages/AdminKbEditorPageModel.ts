import { expect, type Locator, type Page } from '@playwright/test';

import { BasePageModel } from './BasePageModel';

export class AdminKbEditorPageModel extends BasePageModel {
  readonly heading: Locator;
  readonly titleInput: Locator;
  readonly contentInput: Locator;
  readonly categoryDropdown: Locator;
  readonly keywordsInput: Locator;
  readonly publishToggle: Locator;
  readonly saveButton: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading');
    this.titleInput = page.locator('#kb-title');
    this.contentInput = page.locator('#kb-content');
    this.categoryDropdown = page.getByRole('combobox', { name: 'Category' });
    this.keywordsInput = page.locator('#kb-keywords');
    this.publishToggle = page.getByLabel('Publish article');
    this.saveButton = page.getByRole('button', { name: /Create|Save/ });
  }

  async expectLoaded() {
    await expect(this.heading).toBeVisible();
  }
}
