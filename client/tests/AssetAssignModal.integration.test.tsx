import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

import { AssetAssignModal } from '@/features/admin-assets/components';

const user = {
  id: 1,
  employee_id: 'EMP-1',
  first_name: 'Ava',
  last_name: 'Stone',
  email: 'ava@example.com',
  department: 'IT',
  manager_id: null,
  role: 'EMPLOYEE',
  is_active: true,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

describe('AssetAssignModal', () => {
  it('disables submit when selecting current owner', () => {
    render(
      <AssetAssignModal
        open
        isSubmitting={false}
        ownerQuery="ava"
        ownerOptions={[user]}
        selectedOwner={user}
        currentOwner={user}
        isOwnerLoading={false}
        onOwnerQueryChange={() => {}}
        onOwnerSelect={() => {}}
        onClose={() => {}}
        onAssign={() => {}}
      />
    );

    expect(screen.getByRole('button', { name: 'Assign' })).toBeDisabled();
    expect(
      screen.getByText('This asset is already assigned to the selected user.')
    ).toBeInTheDocument();
  });
});
