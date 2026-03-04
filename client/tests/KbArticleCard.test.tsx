import { fireEvent, screen } from '@testing-library/react';
import { vi } from 'vitest';

import { renderWithProviders } from '@/test-utils';

import { KbArticleCard } from '@/features/employee-kb/components/KbArticleCard';

const article = {
  id: 1,
  title: 'Resetting VPN',
  content: 'Step 1: Open settings.',
  category: 'SOFTWARE',
  search_keywords: null,
  search_vector: null,
  is_published: true,
  created_by: 1,
  created_at: '2026-03-01T00:00:00Z',
  updated_at: '2026-03-01T00:00:00Z',
};

describe('KbArticleCard', () => {
  it('toggles content visibility', () => {
    const onToggle = vi.fn();
    renderWithProviders(
      <KbArticleCard article={article} isExpanded={false} onToggle={onToggle} />
    );

    fireEvent.click(screen.getByRole('button', { name: 'See content' }));
    expect(onToggle).toHaveBeenCalled();
  });
});
