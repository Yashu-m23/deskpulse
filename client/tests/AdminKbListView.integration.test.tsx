import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

import { AdminKbListView } from '@/features/admin-kb/components';

const categories = [
  { id: 'all', label: 'All', value: undefined },
  { id: 'network', label: 'Network', value: 'NETWORK' as const },
];

describe('AdminKbListView', () => {
  it('renders empty state copy when no articles', () => {
    render(
      <AdminKbListView
        articles={[]}
        total={0}
        error={null}
        isLoading={false}
        search=""
        statusFilter="ALL"
        category={categories[0]}
        categories={categories}
        page={1}
        pageSize={10}
        onSearchChange={() => {}}
        onStatusChange={() => {}}
        onCategoryChange={() => {}}
        onCreate={() => {}}
        onPageChange={() => {}}
        onView={() => {}}
      />
    );

    expect(screen.getByText('No articles found')).toBeInTheDocument();
    expect(
      screen.getByText('Try adjusting filters or create a new article.')
    ).toBeInTheDocument();
  });

  it('renders status tag in table', () => {
    render(
      <AdminKbListView
        articles={[
          {
            id: 1,
            title: 'VPN Reset',
            content: 'Steps',
            category: 'NETWORK',
            search_keywords: null,
            search_vector: null,
            is_published: false,
            created_by: 1,
            created_at: '2026-03-01T00:00:00Z',
            updated_at: '2026-03-02T00:00:00Z',
          },
        ]}
        total={1}
        error={null}
        isLoading={false}
        search=""
        statusFilter="ALL"
        category={categories[0]}
        categories={categories}
        page={1}
        pageSize={10}
        onSearchChange={() => {}}
        onStatusChange={() => {}}
        onCategoryChange={() => {}}
        onCreate={() => {}}
        onPageChange={() => {}}
        onView={() => {}}
      />
    );

    expect(screen.getByText('Draft')).toBeInTheDocument();
  });
});
