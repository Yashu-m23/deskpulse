import { fireEvent, screen } from '@testing-library/react';

import { renderWithProviders } from '@/test-utils';

import type { KbArticleRead } from '@/features/employee-tickets/types';
import { KbSuggestionPanel } from '@/features/employee-tickets/components/KbSuggestionPanel';

const buildArticle = (overrides: Partial<KbArticleRead> = {}): KbArticleRead => ({
  id: 1,
  title: 'Resetting VPN',
  content: 'Step 1: Open settings.\nStep 2: Reset.',
  category: 'SOFTWARE',
  search_keywords: null,
  search_vector: null,
  is_published: true,
  created_by: 1,
  created_at: '2026-03-01T00:00:00Z',
  updated_at: '2026-03-01T00:00:00Z',
  ...overrides,
});

describe('KbSuggestionPanel', () => {
  it('toggles content visibility for a suggestion', () => {
    renderWithProviders(
      <KbSuggestionPanel
        title="Suggestions"
        suggestions={[buildArticle()]}
      />
    );

    expect(screen.queryByText('Step 1: Open settings.')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'See content' }));
    expect(screen.getByText(/Step 1: Open settings\./)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Hide content' }));
    expect(screen.queryByText('Step 1: Open settings.')).not.toBeInTheDocument();
  });

  it('keeps only one suggestion expanded at a time', () => {
    renderWithProviders(
      <KbSuggestionPanel
        title="Suggestions"
        suggestions={[
          buildArticle({ id: 1, title: 'Article 1', content: 'First article' }),
          buildArticle({ id: 2, title: 'Article 2', content: 'Second article' }),
        ]}
      />
    );

    fireEvent.click(screen.getAllByRole('button', { name: 'See content' })[0]);
    expect(screen.getByText('First article')).toBeInTheDocument();

    const secondItem = screen.getByText('Article 2').closest('li');
    if (!secondItem) {
      throw new Error('Second article row not found');
    }
    fireEvent.click(
      secondItem.querySelector('button') ?? (() => {
        throw new Error('Second article button not found');
      })()
    );
    expect(screen.queryByText('First article')).not.toBeInTheDocument();
    expect(screen.getByText('Second article')).toBeInTheDocument();
  });
});
