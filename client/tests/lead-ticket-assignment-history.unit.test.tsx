import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test-utils';

import { TicketAssignmentHistoryTable } from '@/features/lead-tickets/components';

describe('TicketAssignmentHistoryTable', () => {
  it('renders assignment history with current tag', () => {
    const assignments = [
      {
        id: 1,
        ticket_id: 101,
        assigned_at: '2026-03-04T10:00:00Z',
        unassigned_at: null,
        assigned_to_user: {
          id: 7,
          employee_id: 'EMP-0007',
          first_name: 'Ava',
          last_name: 'Agent',
        },
      },
      {
        id: 2,
        ticket_id: 101,
        assigned_at: '2026-03-03T09:00:00Z',
        unassigned_at: '2026-03-04T09:30:00Z',
        assigned_to_user: {
          id: 8,
          employee_id: 'EMP-0008',
          first_name: 'Sam',
          last_name: 'Support',
        },
      },
    ];

    const { getByText } = renderWithProviders(
      <TicketAssignmentHistoryTable assignments={assignments} />
    );

    expect(getByText('Reassignment history')).toBeInTheDocument();
    expect(getByText('Ava Agent (EMP-0007)')).toBeInTheDocument();
    expect(getByText('Sam Support (EMP-0008)')).toBeInTheDocument();
    expect(getByText('Current')).toBeInTheDocument();
  });
});
