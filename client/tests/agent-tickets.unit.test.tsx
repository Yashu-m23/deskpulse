import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';

import { useAuthStore } from '@/stores/authStore';
import { renderWithProviders } from '@/test-utils';
import { AgentTicketListContainer } from '@/features/agent-tickets';

const listAgentTicketsMock = vi.fn();
vi.mock('@/features/agent-tickets/api', () => ({
  listAgentTickets: (...args: unknown[]) => listAgentTicketsMock(...args),
}));

beforeEach(() => {
  listAgentTicketsMock.mockResolvedValue({
    items: [
      {
        id: 1,
        ticket_number: 'TCK-0001',
        requester_id: 11,
        category: 'SOFTWARE',
        priority: 'P2',
        status: 'ASSIGNED',
        assigned_agent_id: 2,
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
      },
    ],
    total: 1,
    limit: 20,
    offset: 0,
  });
  useAuthStore.setState({
    token: 'token',
    userId: 2,
    employeeId: 'EMP-0002',
    email: 'agent@company.com',
    storedRole: 'SUPPORT_AGENT',
    activeRole: 'SUPPORT_AGENT',
    isAuthenticated: true,
  });
});

describe('AgentTicketListContainer', () => {
  it('renders assigned tickets for agent', async () => {
    renderWithProviders(<AgentTicketListContainer />, '/agent/tickets');

    await waitFor(() => {
      expect(screen.getByText('My queue')).toBeInTheDocument();
    });

    expect(screen.getByText('VPN issue')).toBeInTheDocument();
  });
});
