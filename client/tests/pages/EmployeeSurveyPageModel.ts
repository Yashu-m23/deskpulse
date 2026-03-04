import { expect, type Locator, type Page } from '@playwright/test';

import { BasePageModel } from './BasePageModel';

export class EmployeeSurveyPageModel extends BasePageModel {
  private readonly heading: Locator;
  private readonly submitButton: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Rate your support experience' });
    this.submitButton = page.getByRole('button', { name: 'Submit feedback' });
  }

  async goto(ticketId: number) {
    await super.goto(`/employee/surveys/${ticketId}`);
  }

  async selectRating(value: number) {
    await this.page.getByTestId(`rating-star-${value}`).click();
  }

  async submit() {
    await this.submitButton.click();
  }

  async shouldBeVisible() {
    await expect(this.heading).toBeVisible();
  }

  async shouldShowSuccess() {
    await expect(this.page.getByText('Thanks for your feedback!')).toBeVisible();
  }

  async shouldShowAlreadySubmitted() {
    await expect(this.page.getByText('Survey already submitted for this ticket.')).toBeVisible();
  }
}
