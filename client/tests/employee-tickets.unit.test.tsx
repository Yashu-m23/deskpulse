import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';

import { useAuthStore } from '@/stores/authStore';
import { renderWithProviders } from '@/test-utils';
import { TicketListContainer } from '@/features/employee-tickets';

const listTicketsMock = vi.fn();
vi.mock('@/api/tickets', () => ({
  listTickets: (...args: unknown[]) => listTicketsMock(...args),
}));

const baseTicket = {
  id: 1,
  ticket_number: 'TCK-0001',
  requester_id: 1,
  category: 'SOFTWARE',
  priority: 'P2',
  status: 'OPEN',
  assigned_agent_id: null,
  subject: 'VPN issue',
  description: 'VPN not connecting',
  due_response_at: '2026-03-03T10:00:00Z',
  due_resolution_at: '2026-03-04T10:00:00Z',
  first_response_at: null,
  resolved_at: null,
  closed_at: null,
  created_at: '2026-03-03T09:00:00Z',
  updated_at: '2026-03-03T09:30:00Z',
  response_breached: false,
  resolution_breached: false,
};

beforeEach(() => {
  listTicketsMock.mockResolvedValue({
    items: [baseTicket],
    total: 1,
    limit: 20,
    offset: 0,
  });
  useAuthStore.setState({
    token: 'token',
    userId: 1,
    employeeId: 'EMP-0001',
    email: 'user@company.com',
    storedRole: 'EMPLOYEE',
    activeRole: 'EMPLOYEE',
    isAuthenticated: true,
  });
});

describe('TicketListContainer', () => {
  it('renders tickets for employee', async () => {
    renderWithProviders(<TicketListContainer />, '/employee/tickets');

    await waitFor(() => {
      expect(screen.getByText('My tickets')).toBeInTheDocument();
    });

    expect(screen.getByText('VPN issue')).toBeInTheDocument();
  });

  it('passes filters and pagination from URL params', async () => {
    renderWithProviders(
      <TicketListContainer />,
      '/employee/tickets?status=RESOLVED&priority=P2&category=SOFTWARE&page=2&pageSize=10'
    );

    await waitFor(() => {
      expect(listTicketsMock).toHaveBeenCalled();
    });

    expect(listTicketsMock).toHaveBeenLastCalledWith(
      {
        requester_id: 1,
        status: 'RESOLVED',
        priority: 'P2',
        category: 'SOFTWARE',
        limit: 10,
        offset: 10,
      },
      'token'
    );
  });
});
