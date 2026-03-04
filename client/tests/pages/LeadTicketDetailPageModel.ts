import { BasePageModel } from './BasePageModel';

export class LeadTicketDetailPageModel extends BasePageModel {
  reassignButton = this.page.getByRole('button', { name: 'Reassign ticket' });
  reassignModal = this.page.getByRole('dialog', { name: 'Reassign ticket' });
  reassignSubmit = this.reassignModal.getByRole('button', { name: 'Reassign', exact: true });
  successToast = this.page.getByText('Assignment updated');
}
