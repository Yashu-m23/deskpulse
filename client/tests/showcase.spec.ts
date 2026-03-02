import { test } from '@playwright/test';
import { ShowcasePageModel } from './pages';

test.describe('Showcase', () => {
  test('renders the Carbon sample layout', async ({ page }) => {
    const showcase = new ShowcasePageModel(page);
    await showcase.goto();
    await showcase.shouldRender();
  });
});
