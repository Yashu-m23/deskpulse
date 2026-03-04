import { BasePageModel } from './BasePageModel';

export class EmployeeKbPageModel extends BasePageModel {
  heading = this.page.getByRole('heading', { name: 'Knowledge Base' });
  searchInput = this.page.getByLabel('Search knowledge base');
  categoryDropdown = this.page.getByLabel('Category');
  articleTitles = this.page.locator('.kb-article-card h3');

  async goto() {
    await super.goto('/employee/kb');
  }
}
