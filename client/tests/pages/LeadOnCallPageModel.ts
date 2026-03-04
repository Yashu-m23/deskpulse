import { BasePageModel } from './BasePageModel';

export class LeadOnCallPageModel extends BasePageModel {
  heading = this.page.getByRole('heading', { name: 'On-call schedule' });
  addShiftButton = this.page.getByRole('button', { name: 'Add shift' });
  editButtons = this.page.getByRole('button', { name: 'Edit' });

  async goto() {
    await super.goto('/lead/on-call');
  }
}
