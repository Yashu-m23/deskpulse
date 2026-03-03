import { BasePageModel } from './BasePageModel';

export class AgentTicketsPageModel extends BasePageModel {
  heading = this.page.getByRole('heading', { name: 'My queue' });
  viewButtons = this.page.getByRole('button', { name: 'View' });

  async goto() {
    await super.goto('/agent/tickets');
  }
}
