import { BasePageModel } from './BasePageModel';

export class EmployeeTicketsPageModel extends BasePageModel {
  heading = this.page.getByRole('heading', { name: 'My tickets' });
  newTicketButton = this.page.getByRole('button', { name: 'New ticket' });
  viewButtons = this.page.getByRole('button', { name: 'View' });

  async goto() {
    await super.goto('/employee/tickets');
  }
}
