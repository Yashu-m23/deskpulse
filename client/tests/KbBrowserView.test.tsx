import { screen } from '@testing-library/react';

import { renderWithProviders } from '@/test-utils';

import { KbBrowserView } from '@/features/employee-kb/components/KbBrowserView';

const categories = [
  { id: 'all', label: 'All' },
  { id: 'hardware', label: 'Hardware', value: 'HARDWARE' },
];

describe('KbBrowserView', () => {
  it('renders empty state when no articles', () => {
    renderWithProviders(
      <KbBrowserView
        searchValue=""
        onSearchChange={() => {}}
        category={categories[0]}
        categories={categories}
        onCategoryChange={() => {}}
        articles={[]}
        isLoading={false}
        error={null}
        isSearching={false}
        expandedId={null}
        onToggleExpand={() => {}}
      />
    );

    expect(screen.getByText('No articles available')).toBeInTheDocument();
  });
});
