import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act } from '@testing-library/react';

import { useAuthStore } from '@/stores/authStore';
import { renderWithProviders } from '@/test-utils';
import { LeadTicketListContainer } from '@/features/lead-tickets';

type CapturedProps = {
  summaryCounts: { breached: number; dueSoon: number; unassigned: number };
  tickets: Array<{ id: number }>;
  onStatusChange: (
    value:
      | 'OPEN'
      | 'ASSIGNED'
      | 'IN_PROGRESS'
      | 'AWAITING_USER'
      | 'RESOLVED'
      | 'CLOSED'
      | null
  ) => void;
  onSlaFilterChange: (value: 'ALL' | 'BREACHED' | 'DUE_SOON') => void;
};

let capturedProps: CapturedProps | null = null;

vi.mock('@/features/lead-tickets/components', () => ({
  LeadTicketListView: (props: CapturedProps) => {
    capturedProps = props;
    return <div>Lead tickets</div>;
  },
  LeadSummarySkeleton: () => <div>Loading</div>,
}));

vi.mock('@/features/lead-tickets/hooks', () => ({
  useLeadTicketsQuery: () => ({
    data: {
      items: [
        {
          id: 1,
          ticket_number: 'TCK-0001',
          requester_id: 11,
          category: 'SOFTWARE',
          priority: 'P2',
          status: 'OPEN',
          assigned_agent_id: null,
          subject: 'VPN issue',
          description: 'VPN not connecting',
          due_response_at: '2026-03-03T12:00:00Z',
          due_resolution_at: '2026-03-04T12:00:00Z',
          first_response_at: null,
          resolved_at: null,
          closed_at: null,
          created_at: '2026-03-03T09:00:00Z',
          updated_at: '2026-03-03T09:30:00Z',
          response_breached: true,
          resolution_breached: false,
        },
        {
          id: 2,
          ticket_number: 'TCK-0002',
          requester_id: 12,
          category: 'HARDWARE',
          priority: 'P1',
          status: 'ASSIGNED',
          assigned_agent_id: 42,
          subject: 'Laptop issue',
          description: 'Battery failing',
          due_response_at: '2026-03-03T11:00:00Z',
          due_resolution_at: '2026-03-03T18:00:00Z',
          first_response_at: null,
          resolved_at: null,
          closed_at: null,
          created_at: '2026-03-03T08:00:00Z',
          updated_at: '2026-03-03T09:10:00Z',
          response_breached: false,
          resolution_breached: false,
        },
      ],
      total: 2,
    },
    isLoading: false,
    error: null,
  }),
}));

describe('LeadTicketListContainer', () => {
  it('computes summary counts and applies SLA + status filters', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(new Date('2026-03-03T10:00:00Z').getTime());

    useAuthStore.setState({
      token: 'token',
      userId: 7,
      employeeId: 'EMP-0007',
      email: 'lead@company.com',
      storedRole: 'TEAM_LEAD',
      activeRole: 'TEAM_LEAD',
      isAuthenticated: true,
    });

    renderWithProviders(<LeadTicketListContainer />);

    expect(capturedProps?.summaryCounts).toEqual({
      breached: 1,
      dueSoon: 1,
      unassigned: 1,
    });

    act(() => {
      capturedProps?.onStatusChange('OPEN');
      capturedProps?.onSlaFilterChange('BREACHED');
    });

    expect(capturedProps?.tickets).toHaveLength(1);
    expect(capturedProps?.tickets[0].id).toBe(1);
  });
});
