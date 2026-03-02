import { expect, type Locator, type Page } from '@playwright/test';
import { BasePageModel } from './BasePageModel';

export class ShowcasePageModel extends BasePageModel {
  readonly title: Locator;
  readonly createTicketButton: Locator;
  readonly knowledgeBaseButton: Locator;
  readonly requesterEmailInput: Locator;

  constructor(page: Page) {
    super(page);
    this.title = page.getByRole('heading', { name: 'DeskPulse UI Kit' });
    this.createTicketButton = page.getByRole('button', { name: 'Create ticket' });
    this.knowledgeBaseButton = page.getByRole('button', {
      name: 'View knowledge base',
    });
    this.requesterEmailInput = page.getByLabel('Requester email');
  }

  async goto() {
    await super.goto('/');
  }

  async shouldRender() {
    await expect(this.title).toBeVisible();
    await expect(this.createTicketButton).toBeVisible();
    await expect(this.knowledgeBaseButton).toBeVisible();
    await expect(this.requesterEmailInput).toBeVisible();
  }
}
