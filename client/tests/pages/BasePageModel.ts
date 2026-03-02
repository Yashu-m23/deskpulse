import type { Page } from '@playwright/test';

export class BasePageModel {
  constructor(protected readonly page: Page) {}

  async goto(path: string) {
    await this.page.goto(path);
  }
}
