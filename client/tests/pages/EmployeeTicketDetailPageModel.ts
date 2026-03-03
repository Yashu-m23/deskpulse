import { BasePageModel } from './BasePageModel';

export class EmployeeTicketDetailPageModel extends BasePageModel {
  replyInput = this.page.getByLabel('Add a reply');
  sendButton = this.page.getByRole('button', { name: 'Send reply' });

  async goto(ticketId = 1) {
    await super.goto(`/employee/tickets/${ticketId}`);
  }

  async typeReply(value: string) {
    await this.replyInput.fill(value);
  }
}
