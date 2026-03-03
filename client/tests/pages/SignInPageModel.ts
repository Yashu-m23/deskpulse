import { expect, type Locator, type Page } from '@playwright/test';

import { BasePageModel } from './BasePageModel';

export class SignInPageModel extends BasePageModel {
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly errorNotification: Locator;

  constructor(page: Page) {
    super(page);
    this.emailInput = page.getByLabel('Work email');
    this.passwordInput = page.getByRole('textbox', { name: 'Password' });
    this.submitButton = page.getByRole('button', { name: 'Sign in' });
    this.errorNotification = page.getByText('Sign-in failed');
  }

  async goto() {
    await super.goto('/sign-in');
  }

  async submit() {
    await this.submitButton.click();
  }

  async fillEmail(value: string) {
    await this.emailInput.fill(value);
  }

  async fillPassword(value: string) {
    await this.passwordInput.fill(value);
  }

  async shouldShowValidationErrors() {
    await expect(this.page.getByText('Email is required.')).toBeVisible();
    await expect(this.page.getByText('Password is required.')).toBeVisible();
  }
}
