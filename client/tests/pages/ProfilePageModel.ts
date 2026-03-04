import { expect, type Locator, type Page } from '@playwright/test';

import { BasePageModel } from './BasePageModel';

export class ProfilePageModel extends BasePageModel {
  readonly heading: Locator;
  readonly roleDropdown: Locator;
  readonly logoutButton: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Profile' });
    this.roleDropdown = page.getByRole('combobox', { name: 'Switch role' });
    this.logoutButton = page.getByRole('button', { name: 'Log out' });
  }

  async shouldBeVisible() {
    await expect(this.heading).toBeVisible();
  }
}
