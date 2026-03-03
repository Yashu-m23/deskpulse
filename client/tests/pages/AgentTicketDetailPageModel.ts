import { BasePageModel } from './BasePageModel';

export class AgentTicketDetailPageModel extends BasePageModel {
  conversationHeading = this.page.getByRole('heading', { name: 'Conversation' });
  updateButton = this.page.getByRole('button', { name: 'Update status' });
  sendButton = this.page.getByRole('button', { name: 'Send update' });
  replyInput = this.page.getByLabel('Add a reply');
  internalNoteCheckbox = this.page.getByLabel('Internal note (not visible to requester)');

  async goto(ticketId: number) {
    await super.goto(`/agent/tickets/${ticketId}`);
  }
}
