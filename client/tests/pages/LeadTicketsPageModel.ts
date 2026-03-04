import { BasePageModel } from './BasePageModel';

export class LeadTicketsPageModel extends BasePageModel {
  heading = this.page.getByRole('heading', { name: 'Team tickets' });
  breachedCard = this.page.getByRole('button', { name: /Breached/i });
  viewButtons = this.page.getByRole('button', { name: 'View' });

  async goto() {
    await super.goto('/lead/tickets');
  }
}
