import { type Locator, type Page } from '@playwright/test';

import { BasePageModel } from './BasePageModel';

export class AdminAssetDetailPageModel extends BasePageModel {
  readonly assignButton: Locator;
  readonly returnButton: Locator;
  readonly retireButton: Locator;
  readonly assignModal: Locator;
  readonly returnModal: Locator;
  readonly retireModal: Locator;

  constructor(page: Page) {
    super(page);
    this.assignButton = page.getByRole('button', { name: 'Assign asset' });
    this.returnButton = page.getByRole('button', { name: 'Return asset' });
    this.retireButton = page.getByRole('button', { name: 'Retire asset' });
    this.assignModal = page.getByRole('dialog', { name: 'Assign asset' });
    this.returnModal = page.getByRole('dialog', { name: 'Return asset' });
    this.retireModal = page.getByRole('dialog', { name: 'Retire asset' });
  }

  async goto(assetId: number) {
    await super.goto(`/admin/assets/${assetId}`);
  }
}
