import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

import { AdminAssetsListView } from '@/features/admin-assets/components';

describe('AdminAssetsListView', () => {
  it('renders empty state copy when no assets', () => {
    render(
      <AdminAssetsListView
        assets={[]}
        total={0}
        error={null}
        isLoading={false}
        status={null}
        type={null}
        search=""
        ownerQuery=""
        selectedOwner={null}
        ownerOptions={[]}
        isOwnerLoading={false}
        page={1}
        pageSize={10}
        onStatusChange={() => {}}
        onTypeChange={() => {}}
        onSearchChange={() => {}}
        onOwnerQueryChange={() => {}}
        onOwnerSelect={() => {}}
        onCreate={() => {}}
        onPageChange={() => {}}
        onView={() => {}}
      />
    );

    expect(screen.getByText('No assets found')).toBeInTheDocument();
    expect(
      screen.getByText('Try adjusting filters or create a new asset.')
    ).toBeInTheDocument();
  });

  it('renders Updated At column', () => {
    render(
      <AdminAssetsListView
        assets={[
          {
            id: 1,
            asset_tag: 'AST-0001',
            type: 'LAPTOP',
            brand: 'Dell',
            model: 'XPS',
            serial_number: 'SN-001',
            status: 'AVAILABLE',
            created_at: '2026-03-01T10:00:00Z',
            updated_at: '2026-03-02T10:00:00Z',
            current_owner: null,
          },
        ]}
        total={1}
        error={null}
        isLoading={false}
        status={null}
        type={null}
        search=""
        ownerQuery=""
        selectedOwner={null}
        ownerOptions={[]}
        isOwnerLoading={false}
        page={1}
        pageSize={10}
        onStatusChange={() => {}}
        onTypeChange={() => {}}
        onSearchChange={() => {}}
        onOwnerQueryChange={() => {}}
        onOwnerSelect={() => {}}
        onCreate={() => {}}
        onPageChange={() => {}}
        onView={() => {}}
      />
    );

    expect(screen.getByText('Updated At')).toBeInTheDocument();
  });
});
