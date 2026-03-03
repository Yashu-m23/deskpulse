import { BasePageModel } from './BasePageModel';

export class EmployeeTicketCreatePageModel extends BasePageModel {
  subjectInput = this.page.getByLabel('Subject');
  descriptionInput = this.page.getByLabel('Description');
  submitButton = this.page.getByRole('button', { name: 'Submit ticket' });

  async goto() {
    await super.goto('/employee/tickets/new');
  }

  async fillSubject(value: string) {
    await this.subjectInput.fill(value);
  }

  async fillDescription(value: string) {
    await this.descriptionInput.fill(value);
  }
}
